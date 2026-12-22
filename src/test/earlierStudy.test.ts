import { describe, expect, it, vi } from "vitest";
vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));
import { toEarlierStudy } from "@/hooks/useEarlierStudy";

/** A study left while it was being written was paid for, finished on the server, and never seen. */
const NOW = Date.parse("2026-12-22T12:00:00Z");
const row = (status: string, minutesAgo: number, input_payload: unknown = { scripture: "James 1:5", study_mode: "verse", output_style: "deep" }) =>
  ({ id: "job-1", status, created_at: new Date(NOW - minutesAgo * 60_000).toISOString(), input_payload });

describe("the study a member left", () => {
  it("offers a finished one and one still running", () => {
    expect(toEarlierStudy(row("completed", 60), null, NOW)).toMatchObject({ id: "job-1", input: "James 1:5", studyMode: "verse", running: false });
    expect(toEarlierStudy(row("processing", 1), null, NOW)?.running).toBe(true);
  });
  it("stops once it is saved or put away", () => {
    expect(toEarlierStudy(row("completed", 60), "job-1", NOW)).toBeNull();
  });
  it("never offers a failed, dead or old one", () => {
    expect(toEarlierStudy(row("failed", 1), null, NOW)).toBeNull();
    expect(toEarlierStudy(row("processing", 30), null, NOW)).toBeNull();
    expect(toEarlierStudy(row("completed", 60 * 25), null, NOW)).toBeNull();
    expect(toEarlierStudy(row("completed", 1, null), null, NOW)).toBeNull();
    expect(toEarlierStudy(undefined, null, NOW)).toBeNull();
  });
});
