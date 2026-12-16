// Admin "View As", the server half for functions that only LOOK at a member's account (billing history,
// plan status). The browser sends `x-view-as: <impersonation_log id>`; the database decides whether that
// admin really may view that member (view_as_target(): this admin's own open session, under 12 hours).
// Returns the viewed member's id, or null when there is no header or it is not valid for the caller.
// A function using this must refuse every write while it is set.

export async function viewAsTarget(req: Request): Promise<string | null> {
  const logId = req.headers.get("x-view-as");
  const auth = req.headers.get("Authorization");
  if (!logId || !auth) return null;
  try {
    const r = await fetch(`${Deno.env.get("SUPABASE_URL") ?? ""}/rest/v1/rpc/view_as_target`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
        Authorization: auth,
        "x-view-as": logId,
      },
      body: "{}",
    });
    if (!r.ok) return null;
    const v = await r.json();
    return typeof v === "string" && v ? v : null;
  } catch {
    return null;
  }
}
