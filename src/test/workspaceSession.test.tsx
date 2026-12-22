import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

/** One table with the live unique index: one active row per member and key. */
const db = vi.hoisted(() => ({ rows: [] as Record<string, unknown>[], readFails: 0, reads: 0 }));
vi.mock("@/contexts/AuthContext", () => { const user = { id: "u1" }; return { useAuth: () => ({ user }) }; });
vi.mock("@/integrations/supabase/client", () => {
  const from = () => {
    let op = "read", body: Record<string, unknown> = {};
    const where: Record<string, unknown> = {};
    const run = async () => {
      const hit = db.rows.filter((r) => Object.entries(where).every(([k, v]) => r[k] === v));
      if (op === "read") {
        db.reads += 1;
        if (db.readFails > 0) { db.readFails -= 1; return { data: null, error: { message: "down" } }; }
        return { data: hit[0] ?? null, error: null };
      }
      if (op === "insert") {
        if (db.rows.some((r) => r.status === "active" && r.workspace_key === body.workspace_key)) return { data: null, error: { code: "23505", message: "duplicate" } };
        const row = { id: `s${db.rows.length + 1}`, ...body }; db.rows.push(row); return { data: row, error: null };
      }
      hit.forEach((r) => Object.assign(r, body));
      return { data: hit[0] ?? null, error: null };
    };
    const q: Record<string, unknown> = {
      eq: (k: string, v: unknown) => { where[k] = v; return q; },
      insert: (b: Record<string, unknown>) => { op = "insert"; body = b; return q; },
      update: (b: Record<string, unknown>) => { op = "update"; body = b; return q; },
      maybeSingle: run, single: run, then: (ok: (v: unknown) => unknown) => run().then(ok),
    };
    for (const k of ["select", "order", "limit"]) q[k] = () => q;
    return q;
  };
  return { supabase: { from } };
});

import { useWorkspaceSession } from "@/hooks/useWorkspaceSession";
const start = () => renderHook(() => useWorkspaceSession({ sessionType: "sermon_builder", workspaceKey: "k", debounceMs: 5 }));
const old = () => ({ id: "s1", user_id: "u1", workspace_key: "k", status: "active", active_payload: { text: "yesterday's sermon" } });

describe("unfinished work survives a bad connection", () => {
  beforeEach(() => { db.rows = []; db.readFails = 0; db.reads = 0; });

  it("tries again when the first read fails, instead of opening blank", async () => {
    db.rows = [old()]; db.readFails = 1;
    const { result } = start();
    await waitFor(() => expect(result.current.isSettled).toBe(true), { timeout: 3000 });
    expect(result.current.session?.active_payload.text).toBe("yesterday's sermon");
  });

  it("keeps both the unread earlier work and the new work", async () => {
    db.rows = [old()]; db.readFails = 3;
    const { result } = start();
    await waitFor(() => expect(result.current.isSettled).toBe(true), { timeout: 4000 });
    await act(async () => { await result.current.saveSession({ active_payload: { text: "today" } }); });
    expect(db.rows.map((r) => [r.status, (r.active_payload as { text: string }).text])).toEqual([["archived", "yesterday's sermon"], ["active", "today"]]);
    expect(result.current.session?.id).toBe("s2");
  });

  it("goes on saving when another tab made the row first", async () => {
    const { result } = start();
    await waitFor(() => expect(result.current.isSettled).toBe(true));
    db.rows = [old()];
    await act(async () => { await result.current.saveSession({ active_payload: { text: "mine" } }); });
    expect(db.rows).toHaveLength(1);
    expect((db.rows[0].active_payload as { text: string }).text).toBe("mine");
    expect(result.current.session?.id).toBe("s1");
  });
});
