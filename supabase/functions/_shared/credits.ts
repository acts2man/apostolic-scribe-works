// Credits: charge before an AI call, refund if it fails.
//
// The prices, plans and balances live in the database (migration
// 20261214180000_credits.sql). spend_credits decides everything: whether the
// user's plan includes the feature, whether they have enough, and which bucket
// (trial, plan, pack) pays. Owners and admins are never charged.
//
// Usage inside a function, after the caller is known:
//
//   const charge = await chargeCredits(userId, "study_chat", corsHeaders);
//   if (!charge.ok) return charge.response;          // 402 with a plain message
//   try { …call the model… } catch (e) { await charge.refund(); throw e; }
//
// Sermon and study JOBS are charged by a trigger on ai_jobs instead; do not
// charge them again here.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { fnName, reportServerError } from "./report.ts";
import { annotateMeter, newMeterContext, runWithMeter } from "./meter.ts";

export type Charge =
  | { ok: true; spent: number; refund: () => Promise<void> }
  | { ok: false; response: Response };

function admin() {
  return createClient(Deno.env.get("SUPABASE_URL") ?? "", Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "", {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function chargeCredits(
  userId: string | null | undefined,
  feature: string,
  cors: Record<string, string>,
  units = 1,
  ref?: string,
): Promise<Charge> {
  const refuse = (status: number, message: string, extra: Record<string, unknown> = {}): Charge => ({
    ok: false,
    response: new Response(JSON.stringify({ error: message, ...extra }), {
      status,
      headers: { ...cors, "Content-Type": "application/json" },
    }),
  });
  if (!userId) return refuse(401, "Please sign in to use this.");

  const db = admin();
  const { data, error } = await db.rpc("spend_credits", {
    p_user_id: userId,
    p_feature: feature,
    p_units: units,
    p_ref: ref ?? null,
  });
  if (error || !data) {
    // Fail closed: an AI call we cannot account for is not made.
    console.error("[credits] spend_credits failed:", error?.message ?? "no data");
    return refuse(503, "Credits could not be checked just now. Please try again in a moment.");
  }
  const r = data as { ok: boolean; spent?: number; ledger_id?: number | null; reason?: string; message?: string; retry_after?: number };
  if (!r.ok && r.reason === "rate_limited") {
    // Too many calls in a short time (credit_rate_hit). Nothing was charged.
    const res = refuse(429, r.message || "Too many requests. Please wait a moment and try again.", { code: "rate_limited", retry_after: r.retry_after ?? 60 });
    if (!res.ok) res.response.headers.set("Retry-After", String(r.retry_after ?? 60));
    return res;
  }
  if (!r.ok) {
    return refuse(402, r.message || "You don't have enough credits for this.", {
      code: r.reason === "locked" ? "plan_locked" : r.reason === "byo_no_key" ? "byo_no_key" : "out_of_credits",
    });
  }

  let refunded = false;
  return {
    ok: true,
    spent: r.spent ?? 0,
    refund: async () => {
      if (refunded || !r.ledger_id) return;
      refunded = true;
      const { error: e } = await db.rpc("refund_credits", { p_ledger_id: r.ledger_id });
      if (e) console.error("[credits] refund failed:", e.message);
    },
  };
}

type FeatureFor = string | ((body: any) => string | null | { feature: string; units?: number });

/**
 * Wrap a whole request handler: work out the feature from the request body,
 * charge the signed-in caller, run the handler, and refund if it throws or
 * answers with an error status. `null` from the resolver means "free".
 *
 *   Deno.serve(withCredits(corsHeaders, "study_chat", async (req) => { … }));
 */
export function withCredits(
  cors: Record<string, string>,
  featureFor: FeatureFor,
  handler: (req: Request) => Response | Promise<Response>,
): (req: Request) => Promise<Response> {
  return (req: Request) => {
    // Every call to a model made while this request runs is recorded against this member and feature.
    const ctx = newMeterContext(req);
    return runWithMeter(ctx, () => run(req, ctx));
  };

  async function run(req: Request, ctx: ReturnType<typeof newMeterContext>): Promise<Response> {
    if (req.method === "OPTIONS") return handler(req);
    // Another of our functions already charged for this request (it forwards the
    // user's token and proves it is the server with the service key).
    if (alreadyPaid(req)) return handler(req);

    let body: any = null;
    try { body = await req.clone().json(); } catch { /* not JSON */ }
    const picked = typeof featureFor === "string" ? featureFor : featureFor(body);
    if (!picked) return handler(req);
    const feature = typeof picked === "string" ? picked : picked.feature;
    const units = typeof picked === "string" ? 1 : picked.units ?? 1;
    ctx.feature = feature;

    // The server's own calls (service key) were charged where the work began.
    if (isServiceCall(req)) return handler(req);
    // Anyone else must be a signed-in user. The public anon key is not: before
    // this, orchestrator, study-engine and generate-sermon answered it in full.
    const userId = await userIdOf(req);
    if (!userId) {
      return new Response(JSON.stringify({ error: "Please sign in to use this." }), {
        status: 401,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }

    ctx.userId = userId;
    // The ledger row and the usage rows share this id, so a charge can be set against what it cost.
    const charge = await chargeCredits(userId, feature, cors, units, ctx.requestId);
    if (!charge.ok) return charge.response;
    try {
      const res = await handler(req);
      if (res.status >= 400) await charge.refund();
      if (res.status >= 500) {
        // A failure the member saw: record it for the admin Errors page.
        let detail = "";
        try { detail = (await res.clone().text()).slice(0, 1000); } catch { /* body not readable */ }
        await reportServerError(fnName(req), `HTTP ${res.status}: ${detail}`, { feature, action: body?.action ?? null }, userId);
      }
      return res;
    } catch (err) {
      await charge.refund();
      await reportServerError(fnName(req), err, { feature, action: body?.action ?? null }, userId);
      throw err;
    }
  }
}

/** Header a function adds when it calls another function for work it already charged. */
export function paidHeader(): Record<string, string> {
  return { "x-credits-paid": Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "" };
}

/**
 * For a function that only another of our functions may call (it does model work
 * that the caller already charged for, or background work run with the service key). Answers 401 to anyone else, including a
 * signed-in member calling it directly, so it cannot be used to skip credits.
 * Returns null when the request came from our own server.
 */
export function onlyFromOurServer(req: Request, cors: Record<string, string>): Response | null {
  if (req.method === "OPTIONS" || alreadyPaid(req) || isServiceCall(req)) return null;
  return new Response(JSON.stringify({ error: "Please sign in to use this." }), {
    status: 401,
    headers: { ...cors, "Content-Type": "application/json" },
  });
}

function alreadyPaid(req: Request): boolean {
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  return !!key && req.headers.get("x-credits-paid") === key;
}

function isServiceCall(req: Request): boolean {
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const h = req.headers.get("Authorization") ?? "";
  return !!key && h === `Bearer ${key}`;
}

/** The signed-in user behind the request, or null (anon key, service key, no token). */
async function userIdOf(req: Request): Promise<string | null> {
  const h = req.headers.get("Authorization") ?? "";
  const token = h.startsWith("Bearer ") ? h.slice(7).trim() : "";
  if (!token || token === (Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "")) return null;
  try {
    const { data } = await admin().auth.getUser(token);
    return data?.user?.id ?? null;
  } catch {
    return null;
  }
}
