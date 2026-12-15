import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { requireUser } from "../_shared/auth.ts";
import { withCredits } from "../_shared/credits.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const MAX_CHARS = 3200;

function cleanForSpeech(input: string): string {
  return input
    // Strip code fences
    .replace(/```[\s\S]*?```/g, "")
    // Inline code
    .replace(/`([^`]+)`/g, "$1")
    // Bold/italic markers
    .replace(/\*\*/g, "")
    .replace(/__/g, "")
    .replace(/(^|\s)\*(\S[^*]*\S)\*/g, "$1$2")
    .replace(/(^|\s)_(\S[^_]*\S)_/g, "$1$2")
    // Headings
    .replace(/^#{1,6}\s+/gm, "")
    // Blockquote markers
    .replace(/^>\s?/gm, "")
    // Horizontal rules
    .replace(/^-{3,}$/gm, "")
    // Bullet markers at line starts
    .replace(/^\s*[-*+]\s+/gm, "")
    // Numbered list markers
    .replace(/^\s*\d+\.\s+/gm, "")
    // Markdown links [text](url) -> text
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    // Collapse whitespace
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

serve(withCredits(corsHeaders, "read_aloud", async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  // The gateway accepts the public anon key, so check the caller here (see _shared/auth.ts).
  const caller = await requireUser(req, corsHeaders);
  if (!caller.ok) return caller.response;

  try {
    const body = await req.json().catch(() => ({}));
    const rawText = typeof body?.text === "string" ? body.text : "";
    const voice = typeof body?.voice === "string" ? body.voice : "onyx";
    const speed =
      typeof body?.speed === "number" && body.speed > 0 && body.speed <= 2
        ? body.speed
        : 0.95;

    const openaiKey = Deno.env.get("OPENAI_API_KEY") ?? "";
    if (!openaiKey) {
      return new Response(
        JSON.stringify({ success: false, error: "OPENAI_API_KEY not configured" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const cleanText = cleanForSpeech(rawText).slice(0, MAX_CHARS);
    if (!cleanText) {
      return new Response(
        JSON.stringify({ success: false, error: "Empty text" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const response = await fetch("https://api.openai.com/v1/audio/speech", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${openaiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "tts-1",
        voice,
        input: cleanText,
        speed,
        response_format: "mp3",
      }),
    });

    if (!response.ok) {
      const err = await response.text().catch(() => "");
      return new Response(
        JSON.stringify({
          success: false,
          error: `TTS error ${response.status}: ${err.slice(0, 300)}`,
        }),
        { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const audioBuffer = await response.arrayBuffer();
    // Encode in chunks to avoid stack overflow on large buffers
    const bytes = new Uint8Array(audioBuffer);
    let binary = "";
    const chunkSize = 0x8000;
    for (let i = 0; i < bytes.length; i += chunkSize) {
      binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
    }
    const base64Audio = btoa(binary);

    return new Response(
      JSON.stringify({
        success: true,
        audio: base64Audio,
        contentType: "audio/mpeg",
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (err: any) {
    return new Response(
      JSON.stringify({ success: false, error: err?.message ?? String(err) }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
}));
