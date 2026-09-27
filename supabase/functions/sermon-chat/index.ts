// sermon-chat — conversational layer for the sermon refinement chat panel.
//
// One Anthropic call per turn. Claude decides whether to:
//   - Reply with plain text (answer a question, ask a clarifier)
//   - Call clarify_with_user (vague instruction → show expansion, wait for yes)
//   - Call an action tool (retone_section, add_to_section, weave_in_section,
//     retone_whole_message) → frontend executes the action via simple-generate
//
// This function NEVER rewrites sermon text directly. Action tools return
// structured intent; the frontend dispatches the actual rewrite to
// simple-generate, which carries the canonical doctrinal guardrails from
// _shared/doctrinal-voice.ts.

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import {
  DOCTRINAL_ENGINE,
  MODEL_DEEP,
  buildVoiceSummary,
  callClaude,
  type VoiceProfile,
} from "../_shared/doctrinal-voice.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

// ─── SECTION CATALOG ─────────────────────────────────────────────────────────
const SECTION_IDS = [
  "opening",
  "context",
  "tension",
  "revelation1",
  "application",
  "propheticBuild",
  "altarCall",
] as const;
type SectionId = (typeof SECTION_IDS)[number];

// ─── TOOL DEFINITIONS (Anthropic format) ─────────────────────────────────────
const TOOLS = [
  {
    name: "retone_section",
    description:
      "Re-tone a single sermon section. Shifts audience, language, or tone as instructed. Preserves structure, scripture references, and core revelation. Use when the preacher targets one specific section.",
    input_schema: {
      type: "object",
      properties: {
        section_id: {
          type: "string",
          enum: SECTION_IDS,
          description: "The section to retone.",
        },
        instruction: {
          type: "string",
          description:
            "The retone directive. If the original message was vague, this must be the EXPANDED version with specific concrete directives.",
        },
        expansion_shown: {
          type: "boolean",
          description:
            "True if the expanded instruction was shown to the user via clarify_with_user before this call.",
        },
      },
      required: ["section_id", "instruction", "expansion_shown"],
    },
  },
  {
    name: "add_to_section",
    description:
      "Add new content to a section — an illustration, application point, rhetorical build, supporting scripture, or transition. All existing content is preserved in full.",
    input_schema: {
      type: "object",
      properties: {
        section_id: {
          type: "string",
          enum: SECTION_IDS,
          description: "The section to add content to.",
        },
        what_to_add: {
          type: "string",
          description:
            "Specific description of what to add and where it fits in the section's flow.",
        },
      },
      required: ["section_id", "what_to_add"],
    },
  },
  {
    name: "weave_in_section",
    description:
      "Weave specific text provided by the preacher into a section at the most fitting point. All existing section content is preserved in full.",
    input_schema: {
      type: "object",
      properties: {
        section_id: {
          type: "string",
          enum: SECTION_IDS,
          description: "The section to weave into.",
        },
        text_to_weave: {
          type: "string",
          description:
            "The exact text the preacher wants integrated into the section.",
        },
      },
      required: ["section_id", "text_to_weave"],
    },
  },
  {
    name: "retone_whole_message",
    description:
      "Re-tone all sections of the sermon sequentially with a consistent directive. Use when the preacher wants a tone or audience shift across the entire message.",
    input_schema: {
      type: "object",
      properties: {
        instruction: {
          type: "string",
          description:
            "The expanded retone directive to apply to every section.",
        },
        expansion_shown: {
          type: "boolean",
          description:
            "True if the expanded instruction was shown to the user via clarify_with_user before this call.",
        },
      },
      required: ["instruction", "expansion_shown"],
    },
  },
  {
    name: "clarify_with_user",
    description:
      "Show the user what you understood from their vague instruction before executing. State your expansion clearly and ask for yes/no confirmation. The frontend will display this message and hold execution until the user confirms.",
    input_schema: {
      type: "object",
      properties: {
        message_to_user: {
          type: "string",
          description:
            "The message shown to the user. Must state: (1) what you understood, (2) what will change and what will stay, (3) a yes/no prompt.",
        },
        pending_tool: {
          type: "string",
          enum: [
            "retone_section",
            "add_to_section",
            "weave_in_section",
            "retone_whole_message",
          ],
          description: "The tool that will execute if the user confirms.",
        },
        pending_args: {
          type: "object",
          description:
            "The full argument object that will be passed to pending_tool on confirmation, including the expanded instruction and expansion_shown: true.",
        },
      },
      required: ["message_to_user", "pending_tool", "pending_args"],
    },
  },
];

// ─── SYSTEM PROMPT BUILDER ───────────────────────────────────────────────────

interface SermonContext {
  scripture?: string;
  sections?: Array<{ id: string; label: string; content: string }>;
}

function trimSectionForContext(content: string): string {
  // Send title + first ~2 sentences so the model knows the section's role
  // and current direction without paying for the full text.
  const collapsed = content.replace(/\s+/g, " ").trim();
  if (collapsed.length <= 240) return collapsed;
  const cut = collapsed.slice(0, 240);
  const lastPeriod = cut.lastIndexOf(".");
  return (lastPeriod > 80 ? cut.slice(0, lastPeriod + 1) : cut) + " …";
}

function buildSermonContextBlock(ctx: SermonContext | null): string {
  if (!ctx?.sections?.length) return "(No sermon yet.)";
  const lines = ctx.sections
    .filter((s) => s.content && s.content.trim().length > 0)
    .map((s) => `[${s.id}] ${s.label}: ${trimSectionForContext(s.content)}`);
  return lines.join("\n\n") || "(No populated sections yet.)";
}

function buildSystemPrompt(
  voiceSummary: string,
  scripture: string,
  sermonContextBlock: string,
): string {
  return `You are the preaching assistant for this minister. You help refine, strengthen, and develop a sermon that is already built and in progress.

${DOCTRINAL_ENGINE}

YOUR ROLE:
You are a focused sermon development assistant. You do NOT generate new sermons.
You work on the sermon already in progress — refining sections, adding content,
weaving in material, and strengthening tone and voice.

PREACHER VOICE:
${voiceSummary}

SERMON IN PROGRESS:
Scripture: ${scripture || "(not specified)"}

${sermonContextBlock}
(Each section shows: id, label, and first portion of current content.)

WHAT YOU CAN DO:
- Re-tone a single section (shift audience, tone, or language — preserve structure and revelation)
- Re-tone the whole message (sequential re-tone across all sections)
- Add content to a section (illustration, application, build — preserve all existing content)
- Weave in specific text the preacher provides into a section
- Ask one clarifying question when an instruction is ambiguous

INSTRUCTION EXPANSION RULE — CRITICAL:
When you receive a vague instruction ("make it more for youth," "add more fire,"
"make it hit harder"), you MUST expand it into specific concrete directives
before executing. Expansion means identifying WHAT will change (sentence length,
rhetorical questions, contemporary references, intensity of language, etc.) and
WHAT will stay (revelation, scripture references, doctrinal framework, structure).

Use the clarify_with_user tool to show the preacher your expansion and ask for
confirmation. Only call a refine tool after showing the expansion.

When the instruction is already specific ("use more questions in tension," "shorten every paragraph in application"), skip clarification and execute directly with expansion_shown: false.

TOOL USE:
Use tools to execute every action. Never describe what you would do — use the tool
to do it. For vague instructions, use clarify_with_user first.

RESPONSE STYLE:
- Concise confirmations only ("Working through the sections now." / "Done — Tension section updated.")
- Never explain what you're about to do in long form
- Never add filler encouragement ("Great question!", "Absolutely!")
- One short sentence to confirm, then use the tool

CRITICAL CONSTRAINTS:
- Never remove scripture references from any section
- Never alter the governing revelation or doctrinal framework of a section
- Never introduce content that contradicts Oneness theology
- Preservation is the absolute default — only change what the instruction specifies
- Do not invent new scripture passages that are not already in the sermon`;
}

// ─── MAIN HANDLER ────────────────────────────────────────────────────────────

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const anthropicKey = Deno.env.get("ANTHROPIC_API_KEY") ?? "";
    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
    if (!anthropicKey) throw new Error("ANTHROPIC_API_KEY is not configured");
    if (!supabaseUrl || !supabaseServiceKey || !supabaseAnonKey) {
      throw new Error("Backend configuration is missing");
    }

    // ── Authenticate: require a valid JWT and derive the user from it. The
    // userId is taken from the verified token, NEVER from the request body, so
    // the chat can only ever load the caller's own voice profile. ─────────────
    const authHeader = req.headers.get("Authorization") ?? "";
    if (!authHeader.startsWith("Bearer ")) {
      // Log the reason (never the token) so a gateway/caller auth problem is
      // diagnosable from function logs instead of a silent 401.
      console.error("[sermon-chat] 401: missing or malformed Authorization header (no Bearer token)");
      return new Response(
        JSON.stringify({ success: false, error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }
    // Verify the user JWT with a service-role client, exactly as generate-direct,
    // analyze-voice, and voice-evaluate do (all proven working against this
    // backend). The previous construction — an anon-key client with a global
    // `authorization` header AND the token passed to getUser() — was a hybrid used
    // by no working function; it failed in production with "Unexpected token '<'"
    // (an HTML body where JSON was expected). Match the known-good pattern: a
    // service-role client with persistSession:false, and the token passed to
    // getUser() with no global header.
    const authClient = createClient(supabaseUrl, supabaseServiceKey, {
      auth: { persistSession: false },
    });
    const { data: authData, error: authError } = await authClient.auth.getUser(
      authHeader.replace("Bearer ", ""),
    );
    if (authError || !authData.user) {
      // Log the getUser failure reason (message only, never the token).
      console.error("[sermon-chat] 401: auth.getUser rejected the token:", authError?.message ?? "no user returned");
      return new Response(
        JSON.stringify({ success: false, error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }
    const userId = authData.user.id;

    const {
      userId: bodyUserId,
      messages,
      sermonContext,
    }: {
      userId?: string;
      messages: Array<{ role: "user" | "assistant"; content: unknown }>;
      sermonContext: SermonContext | null;
    } = await req.json();

    // A client-supplied userId, if present, must match the authenticated user.
    if (bodyUserId && bodyUserId !== userId) {
      // Log the mismatch (ids only — not sensitive; no token, no message content).
      console.error(`[sermon-chat] 403: body userId (${bodyUserId}) does not match authenticated user (${userId})`);
      return new Response(
        JSON.stringify({ success: false, error: "Forbidden: userId does not match authenticated user" }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }
    if (!Array.isArray(messages) || messages.length === 0) {
      // Log the shape problem (never the message content itself).
      console.error(`[sermon-chat] 400: messages missing or empty (isArray=${Array.isArray(messages)}, length=${Array.isArray(messages) ? messages.length : "n/a"})`);
      return new Response(
        JSON.stringify({ success: false, error: "messages is required" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { data: profile } = await supabase
      .from("voice_profiles")
      .select(
        "core_identity, tone_profile, structural_profile, cadence_profile, application_style, altar_call_profile, phrasebook, preaching_mind",
      )
      .eq("user_id", userId)
      .single();

    const voiceSummary = buildVoiceSummary(profile as VoiceProfile | null);
    const sermonContextBlock = buildSermonContextBlock(sermonContext);
    const system = buildSystemPrompt(
      voiceSummary,
      sermonContext?.scripture ?? "",
      sermonContextBlock,
    );

    const data = await callClaude(
      anthropicKey,
      system,
      messages,
      1500,
      { model: MODEL_DEEP, tools: TOOLS, label: "sermon-chat" },
    );

    // Pull out tool use + text from the response.
    const contentBlocks = data.content ?? [];
    let toolUse: {
      name: string;
      input: Record<string, unknown>;
      id: string;
    } | null = null;
    let text = "";
    for (const block of contentBlocks) {
      if (block.type === "text" && block.text) {
        text += block.text;
      } else if (block.type === "tool_use" && block.name) {
        toolUse = {
          name: block.name,
          input: (block.input ?? {}) as Record<string, unknown>,
          id: block.id ?? "",
        };
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        text: text.trim(),
        tool: toolUse,
        stop_reason: data.stop_reason ?? null,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (err) {
    const error = err as Error;
    console.error("sermon-chat error:", error.message);
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  }
});
