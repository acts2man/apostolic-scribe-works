import { describe, it, expect } from "vitest";
import { readAnthropic } from "../../supabase/functions/_shared/meter";
import { computeCostUsd } from "../../supabase/functions/_shared/usage";

const sse = (events: unknown[]) =>
  new Response(events.map((e) => `event: x\ndata: ${JSON.stringify(e)}\n\n`).join(""), { headers: { "content-type": "text/event-stream" } });

describe("metering reads Anthropic usage exactly", () => {
  it("streamed: input and cache from the start, output from the final delta", async () => {
    const r = await readAnthropic(sse([
      { type: "message_start", message: { model: "claude-sonnet-5-5", usage: { input_tokens: 1200, cache_read_input_tokens: 5000, cache_creation_input_tokens: 300, output_tokens: 1 } } },
      { type: "content_block_delta", delta: { text: "hi" } },
      { type: "message_delta", usage: { output_tokens: 777 } },
    ]));
    expect(r.model).toBe("claude-sonnet-5-5");
    expect(r.usage).toMatchObject({ input_tokens: 1200, cache_read_input_tokens: 5000, cache_creation_input_tokens: 300, output_tokens: 777 });
  });
  it("plain JSON", async () => {
    const r = await readAnthropic(new Response(JSON.stringify({ model: "claude-haiku-5-5", usage: { input_tokens: 10, output_tokens: 20 } }), { headers: { "content-type": "application/json" } }));
    expect(r.usage).toEqual({ input_tokens: 10, output_tokens: 20 });
  });
  it("prices every token class", () => {
    // 1M of each class on Sonnet 5.5: input 2 + output 10 + cache read 0.10 + 1h write 4
    const c = computeCostUsd("claude-sonnet-5-5", { input_tokens: 1e6, output_tokens: 1e6, cache_read_input_tokens: 1e6, cache_creation_input_tokens: 1e6 });
    expect(c).toBeCloseTo(2 + 10 + 0.1 + 4, 5);
  });
});
