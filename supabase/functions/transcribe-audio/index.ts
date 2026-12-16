import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { requireUser } from "../_shared/auth.ts";
import { withCredits } from "../_shared/credits.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(withCredits(corsHeaders, (b) => {
  // About 1 MB of recorded audio per minute; transcription is priced per minute.
  const chars = typeof b?.audioBase64 === "string" ? b.audioBase64.length : 0;
  return { feature: "transcription", units: Math.max(1, Math.ceil((chars * 0.75) / 1_000_000)) };
}, async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  // The gateway accepts the public anon key, so check the caller here (see _shared/auth.ts).
  const caller = await requireUser(req, corsHeaders);
  if (!caller.ok) return caller.response;

  try {
    const OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY");
    if (!OPENAI_API_KEY) throw new Error("OPENAI_API_KEY not configured");

    const { audioBase64, mimeType } = await req.json();
    if (!audioBase64) {
      return new Response(JSON.stringify({ error: "No audio data provided" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Whisper accepts at most 25 MB of audio; base64 adds a third. Refuse larger
    // bodies here instead of decoding them in memory and paying for a failed call.
    if (typeof audioBase64 !== "string" || audioBase64.length > 34_000_000) {
      return new Response(JSON.stringify({ error: "That recording is too large to transcribe. Please record a shorter piece." }), {
        status: 413,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    console.log("Transcription request received, audio size:", audioBase64.length, "mime:", mimeType);

    // Decode base64 to binary
    const binaryData = Uint8Array.from(atob(audioBase64), c => c.charCodeAt(0));

    // Determine file extension
    const ext = mimeType?.includes("mp4") ? "mp4" : mimeType?.includes("wav") ? "wav" : "webm";

    // Build multipart form data for Whisper API
    const formData = new FormData();
    formData.append("file", new Blob([binaryData], { type: mimeType || "audio/webm" }), `audio.${ext}`);
    formData.append("model", "whisper-1");
    formData.append("language", "en");
    // verbose_json adds the audio length, which is what Whisper is billed on (the text field is unchanged).
    formData.append("response_format", "verbose_json");

    const response = await fetch("https://api.openai.com/v1/audio/transcriptions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${OPENAI_API_KEY}`,
      },
      body: formData,
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error("Whisper API error:", response.status, errText);
      return new Response(
        JSON.stringify({ error: "Transcription failed. Please try again." }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const result = await response.json();
    const transcript = result.text?.trim() || "";

    console.log("Transcription complete, length:", transcript.length);

    if (!transcript) {
      return new Response(
        JSON.stringify({ transcript: "", noSpeech: true }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({ transcript }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e) {
    console.error("Transcription error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Transcription failed" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
}));
