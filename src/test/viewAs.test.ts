import { describe, expect, it } from "vitest";
import { decideViewAs, savedViewAsIsFresh, MAX_VIEW_AS_AGE_MS } from "@/lib/viewAs";

const B = "https://example.supabase.co";
const d = (path: string, method = "GET") => decideViewAs(B + path, method, B).kind;

describe("View As request guard", () => {
  it("adds the header to database reads", () => {
    expect(d("/rest/v1/sermons?select=*")).toBe("header");
    expect(d("/rest/v1/sermons?select=*", "HEAD")).toBe("header");
  });
  it("lets the admin edit the member's own records, with the header", () => {
    for (const m of ["POST", "PATCH", "DELETE"]) expect(d("/rest/v1/notes", m)).toBe("header");
    expect(d("/rest/v1/profiles?on_conflict=user_id", "POST")).toBe("header");
  });
  it("keeps Victory, PIN, roles, credits, billing and help desk closed", () => {
    for (const t of ["victory_watches", "victory_pin_credentials", "byo_plans", "user_roles", "credit_ledger", "subscriptions", "ai_jobs", "support_tickets"])
      expect(d(`/rest/v1/${t}`, "PATCH")).toBe("block");
    expect(d("/rest/v1/victory_watches?select=*")).toBe("header");
  });
  it("lets read-only RPCs through with the header and blocks the rest", () => {
    expect(d("/rest/v1/rpc/my_credits", "POST")).toBe("header");
    expect(d("/rest/v1/rpc/stop_impersonation", "POST")).toBe("header");
    expect(d("/rest/v1/rpc/rank_voice_corpus", "POST")).toBe("block");
    expect(d("/rest/v1/rpc/admin_set_byo", "POST")).toBe("block");
  });
  it("blocks edge functions except plain look-ups", () => {
    for (const f of ["study-engine", "job-dispatcher", "create-checkout", "byo-key", "victory-pin", "tts"])
      expect(d(`/functions/v1/${f}`, "POST")).toBe("block");
    expect(d("/functions/v1/generate-interlinear", "POST")).toBe("pass");
  });
  it("shows a member's billing and plan status (the server allows only reads there)", () => {
    expect(d("/functions/v1/account-billing", "POST")).toBe("header");
    expect(d("/functions/v1/manage-plan", "POST")).toBe("header");
  });
  it("blocks uploads and account changes, keeps the sign-in alive", () => {
    expect(d("/storage/v1/object/avatars/x.png", "POST")).toBe("block");
    expect(d("/storage/v1/object/sign/sermon-audio/a.mp3", "POST")).toBe("pass");
    expect(d("/auth/v1/user", "PUT")).toBe("block");
    expect(d("/auth/v1/token?grant_type=refresh_token", "POST")).toBe("pass");
    expect(d("/auth/v1/logout", "POST")).toBe("pass");
  });
  it("leaves other hosts alone", () => {
    expect(decideViewAs("https://api.stripe.com/v1/x", "POST", B).kind).toBe("pass");
  });
  it("forgets a saved session after 30 minutes without use", () => {
    const now = Date.now();
    expect(savedViewAsIsFresh({ target_id: "t", log_id: "l", started_at: now - 1000, active_at: now - 1000 }, now)).toBe(true);
    expect(savedViewAsIsFresh({ target_id: "t", log_id: "l", started_at: now - MAX_VIEW_AS_AGE_MS - 5, active_at: now - MAX_VIEW_AS_AGE_MS - 5 }, now)).toBe(false);
  });
});
