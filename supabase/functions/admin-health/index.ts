// Admin-only health probe for provider credentials.
//
// Reports whether each secret is CONFIGURED and whether it actually WORKS, by
// making the cheapest possible authenticated call to each provider. It never
// returns a key value, a prefix, or a length — only booleans and the provider's
// own error text on failure.
//
// Caller must hold the 'admin' role; this is checked against user_roles using
// the caller's own JWT, not a client-supplied id.

import { withMeter } from "../_shared/meter.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";

type Probe = {
  name: string;
  provider: string;
  configured: boolean;
  working: boolean | null; // null = not probed
  detail: string;
};

async function probeAnthropic(key: string): Promise<Probe> {
  const base: Probe = {
    name: "ANTHROPIC_API_KEY",
    provider: "Anthropic",
    configured: !!key,
    working: null,
    detail: "",
  };
  if (!key) return { ...base, detail: "Not set. All generation will fail." };
  try {
    // One token on the cheapest model: enough to prove the key authenticates.
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": key,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-haiku-5-5",
        max_tokens: 1,
        messages: [{ role: "user", content: "hi" }],
      }),
    });
    if (r.ok) return { ...base, working: true, detail: "Authenticated successfully." };
    const text = await r.text();
    return { ...base, working: false, detail: `HTTP ${r.status}: ${text.slice(0, 200)}` };
  } catch (e) {
    return { ...base, working: false, detail: String(e).slice(0, 200) };
  }
}

async function probeOpenAI(key: string): Promise<Probe> {
  const base: Probe = {
    name: "OPENAI_API_KEY",
    provider: "OpenAI",
    configured: !!key,
    working: null,
    detail: "",
  };
  if (!key) return { ...base, detail: "Not set. Embeddings, Whisper and TTS will fail." };
  try {
    const r = await fetch("https://api.openai.com/v1/models", {
      headers: { authorization: `Bearer ${key}` },
    });
    if (r.ok) return { ...base, working: true, detail: "Authenticated successfully." };
    const text = await r.text();
    return { ...base, working: false, detail: `HTTP ${r.status}: ${text.slice(0, 200)}` };
  } catch (e) {
    return { ...base, working: false, detail: String(e).slice(0, 200) };
  }
}

function probeOptional(name: string, provider: string, powers: string): Probe {
  const v = Deno.env.get(name) ?? "";
  return {
    name,
    provider,
    configured: !!v,
    working: null,
    detail: v ? "Configured. Not probed." : `Not configured. ${powers}`,
  };
}

Deno.serve(withMeter(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });

  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { ...CORS, "content-type": "application/json" },
    });

  try {
    const token = (req.headers.get("authorization") ?? "").replace("Bearer ", "").trim();
    if (!token) return json({ error: "Missing authorization header" }, 401);

    const admin = createClient(SUPABASE_URL, SERVICE_KEY);
    const { data: userData, error: userErr } = await admin.auth.getUser(token);
    if (userErr || !userData?.user) return json({ error: "Invalid session" }, 401);

    const { data: role } = await admin
      .from("user_roles")
      .select("role")
      .eq("user_id", userData.user.id)
      .eq("role", "admin")
      .maybeSingle();
    if (!role) return json({ error: "Admin role required" }, 403);

    const [anthropic, openai] = await Promise.all([
      probeAnthropic(Deno.env.get("ANTHROPIC_API_KEY") ?? ""),
      probeOpenAI(Deno.env.get("OPENAI_API_KEY") ?? ""),
    ]);

    const probes: Probe[] = [
      anthropic,
      openai,
      probeOptional(
        "STRIPE_SECRET_KEY",
        "Stripe",
        "Billing is not active; checkout and the customer portal are unavailable.",
      ),
      {
        name: "SUPABASE_SERVICE_ROLE_KEY",
        provider: "Supabase",
        configured: !!SERVICE_KEY,
        working: !!SERVICE_KEY,
        detail: SERVICE_KEY
          ? "In use by this probe, so it is working."
          : "Not set. Backend writes, including usage logging, will fail.",
      },
    ];

    return json({ checked_at: new Date().toISOString(), probes });
  } catch (e) {
    return json({ error: String(e).slice(0, 300) }, 500);
  }
}));
