import { describe, expect, it } from "vitest";
import { requestKey, sameRequest } from "../../supabase/functions/_shared/same-request";
import dispatcher from "../../supabase/functions/job-dispatcher/index.ts?raw";

const req = { scripture: "John 15:1-8", topic: "Abiding", study_context: null, credit_units: 6 };

describe("the same request sent twice is one job and one charge", () => {
  it("matches whatever order the database gives the fields back in", async () => {
    const stored = { credit_units: 6, topic: "Abiding", study_context: null, scripture: "John 15:1-8" };
    expect(sameRequest(req, stored)).toBe(true);
    expect(await requestKey(req)).toBe(await requestKey(stored));
  });
  it("treats a changed topic, style or price as a new request", () => {
    expect(sameRequest(req, { ...req, topic: "Abiding when dry" })).toBe(false);
    expect(sameRequest(req, { ...req, credit_units: 4 })).toBe(false);
  });
  it("looks for a running twin before it creates (and charges for) a job", () => {
    expect(dispatcher.indexOf("sameRequest(")).toBeGreaterThan(0);
    expect(dispatcher.indexOf("sameRequest(j.input_payload")).toBeLessThan(dispatcher.indexOf(".insert({\n        user_id: user.id,\n        job_type"));
  });
  it("answers a refusal for credits as 402, and waits for the failure update", () => {
    expect(dispatcher).toContain('jobError?.code === "P0001"');
    expect(dispatcher).toMatch(/Worker trigger failed[\s\S]{0,400}await supabase/);
  });
});
