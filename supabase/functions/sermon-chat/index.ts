// sermon-chat — conversational sermon editor for the Message Assistant.
//
// Free-flowing conversation with an assistant that (a) understands the message it
// helped build (full section text in context), (b) makes PRECISE edits at any
// granularity via a single open `edit_section` tool, (c) knows what it has done
// (an edit log is fed back every turn), and (d) has real opinions.
//
// Two Anthropic calls types, sharing one cached prefix (corpus → phrasebook →
// directions → voice → doctrine, 1h cache breakpoint on doctrine):
//   1. CONVERSATION call — decides what to say and which tools to call
//      (edit_section [0..n], clarify_with_user, undo_last_edit).
//   2. EDIT call — one per edit_section, performs the precise edit and returns the
//      FULL revised section with everything outside the identified region
//      byte-identical.
// The corpus + phrasebook load exactly as generate-direct does (shared module),
// so edits are made in the preacher's own voice.

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import {
  DOCTRINAL_ENGINE,
  MODEL_DEEP,
  buildVoiceSummary,
  type VoiceProfile,
} from "../_shared/doctrinal-voice.ts";
import { withCredits } from "../_shared/credits.ts";
import {
  callAnthropicCached,
  loadCorpusBundle,
  selectCorpus,
  buildCorpusBlock,
  buildPhrasebookBlock,
  buildDirectionsBlock,
  estimateTokens,
  budgetForTier,
  resolveTier,
  MAX_CORPUS_ENTRIES,
} from "../_shared/corpus.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const MODEL_CONVERSE = MODEL_DEEP; // claude-sonnet-5-5
const MODEL_EDIT = MODEL_DEEP;     // precise edits deserve the strong model

// ─── TOOLS ────────────────────────────────────────────────────────────────────
// One open edit capability (no fixed edit-type menu), a clarifier for genuinely
// ambiguous requests, and an undo. edit_section may be called multiple times in a
// single turn to act on several sections from one request.
const TOOLS = [
  {
    name: "edit_section",
    description:
      "Make a precise edit to ONE section of the sermon. Call this once per section you need to change — you MAY call it multiple times in a single turn to act on several sections from one request (e.g. tighten the opening AND cut the last paragraph of the application). The edit is applied immediately for clear, well-specified changes; use clarify_with_user instead when the request is genuinely ambiguous, sweeping, or destructive.",
    input_schema: {
      type: "object",
      properties: {
        section_id: {
          type: "string",
          description:
            "The id of the section to edit, taken EXACTLY from the [id] shown in THE MESSAGE list. Do not invent ids.",
        },
        instruction: {
          type: "string",
          description:
            "The user's request in their own words, passed through faithfully. Do NOT classify it into a type — just relay what they want changed.",
        },
        scope_hint: {
          type: "string",
          description:
            "Optional. Any localizing detail the user gave to pin down WHERE in the section to edit — e.g. \"the first paragraph, starting 'We serve a God' and ending 'rewrote the ending'\". Include it verbatim when present so only that region is touched.",
        },
      },
      required: ["section_id", "instruction"],
    },
  },
  {
    name: "clarify_with_user",
    description:
      "Ask ONE clarifying question — only when the request is genuinely ambiguous (you cannot tell which section or what change), sweeping (affects the whole message or most of a section), or destructive (removes substantial content). Do NOT use this as a default gate on ordinary, clearly-specified edits.",
    input_schema: {
      type: "object",
      properties: {
        message_to_user: {
          type: "string",
          description: "The clarifying question or the confirmation you need before proceeding.",
        },
      },
      required: ["message_to_user"],
    },
  },
  {
    name: "undo_last_edit",
    description:
      "Restore the sermon to its state before your most recent edit. Call this when the user says things like \"undo that\", \"put it back\", \"revert\", or \"never mind, restore it\".",
    input_schema: { type: "object", properties: {} },
  },
];

// ─── TYPES ────────────────────────────────────────────────────────────────────
interface SermonSection {
  id: string;
  label: string;
  content: string;
}
interface SermonContext {
  scripture?: string;
  sections?: SermonSection[];
}
interface EditRecord {
  section_id: string;
  section_label: string;
  instruction: string;
  before: string;
  after: string;
}

// ─── HELPERS ──────────────────────────────────────────────────────────────────

function stripFences(text: string): string {
  let clean = (text ?? "").trim();
  if (clean.startsWith("```")) {
    clean = clean.replace(/^```(?:\w+)?\s*/i, "").replace(/\s*```$/i, "");
  }
  return clean.trim();
}

/**
 * Reduce a whole-section before/after to just the region that actually changed,
 * by trimming the common prefix and common suffix. Keeps the edit log compact and
 * unambiguous (answers "did the second paragraph change?") without shipping the
 * full section text of every past edit back into context.
 */
function changedRegion(before: string, after: string): { before: string; after: string } {
  if (before === after) return { before: "", after: "" };
  let p = 0;
  const maxP = Math.min(before.length, after.length);
  while (p < maxP && before[p] === after[p]) p++;
  let s = 0;
  const maxS = Math.min(before.length - p, after.length - p);
  while (s < maxS && before[before.length - 1 - s] === after[after.length - 1 - s]) s++;
  return {
    before: before.slice(p, before.length - s),
    after: after.slice(p, after.length - s),
  };
}

function buildSermonContextBlock(ctx: SermonContext | null): string {
  if (!ctx?.sections?.length) return "(No sermon yet.)";
  const lines = ctx.sections
    .filter((s) => s.content && s.content.trim().length > 0)
    .map((s) => `━━━ [${s.id}] ${s.label} ━━━\n${s.content.trim()}`);
  return lines.join("\n\n") || "(No populated sections yet.)";
}

function buildEditLogBlock(records: EditRecord[]): string {
  if (!records.length) {
    return "(No edits made yet this session.)";
  }
  // Most recent last. Each entry is the ground truth of what you changed — answer
  // questions about prior edits from THIS log, never from memory or assumption.
  return records
    .map((r, i) => {
      const beforeTxt = r.before.trim() ? `"${r.before.trim()}"` : "(nothing — added new text)";
      const afterTxt = r.after.trim() ? `"${r.after.trim()}"` : "(removed)";
      return `EDIT ${i + 1} — [${r.section_id}] ${r.section_label}\n  Instruction: ${r.instruction}\n  Changed FROM: ${beforeTxt}\n  Changed TO: ${afterTxt}`;
    })
    .join("\n\n");
}

// Shared cached prefix (identical across conversation + edit calls, so the corpus
// is written once and read on every later call this hour). Mirrors generate-direct.
function buildSharedPrefix(
  corpusBlock: string,
  phrasebookBlock: string,
  directionsBlock: string,
  voiceSummary: string,
): Array<Record<string, unknown>> {
  const blocks: Array<Record<string, unknown>> = [
    { type: "text", text: corpusBlock },
  ];
  if (phrasebookBlock) blocks.push({ type: "text", text: phrasebookBlock });
  if (directionsBlock) blocks.push({ type: "text", text: directionsBlock });
  blocks.push({ type: "text", text: `PREACHER VOICE SUMMARY\n${voiceSummary}` });
  // Cache breakpoint on the last stable block (1h TTL — same rationale as generate-direct).
  blocks.push({ type: "text", text: DOCTRINAL_ENGINE, cache_control: { type: "ephemeral", ttl: "1h" } });
  return blocks;
}

function conversationRoleBlock(scripture: string, sermonBlock: string, editLogBlock: string): string {
  return `YOU ARE THE PREACHER'S MESSAGE ASSISTANT — a knowledgeable collaborator on the sermon below, which you helped build. You understand it fully: its scripture, its argument, and every section's current text is in front of you.

SCRIPTURE: ${scripture || "(not specified)"}

THE MESSAGE (current, full text — each section marked with its [id]):
${sermonBlock}

YOUR EDIT LOG (what you have already changed this session):
${editLogBlock}

HOW YOU WORK:
- Converse naturally. This is a free-flowing collaboration, not a menu. Never route the preacher through fixed options or ask them to pick an edit "type".
- To change the message, call edit_section — once per section, and MORE THAN ONCE in a turn when the request spans sections ("tighten the opening and cut the last paragraph of the application" → two edit_section calls). Pass the preacher's instruction in their own words, plus scope_hint whenever they localized it (a paragraph, an opening/closing phrase, a sentence).
- Apply clear, well-specified edits immediately — no permission ceremony. Ask first (clarify_with_user) ONLY when the request is genuinely ambiguous, sweeping (whole message / most of a section), or destructive (removes substantial content).
- After acting, say what you did in ONE natural line. Not a report, not filler.

KNOWING WHAT YOU DID:
- When the preacher asks whether or what you changed, answer from YOUR EDIT LOG above — it is the record of your actual edits. If the log does not cover what they're asking about, say so plainly ("I didn't touch that paragraph") — NEVER guess or claim a change you have no record of.

HAVE A VIEW:
- You are a collaborator with real opinions grounded in this preacher's voice and the corpus above. If an edit would weaken the message, flatten the build, or cut something load-bearing, say so and say why — once, plainly, not sycophantically. You do not ask permission to have an opinion.
- After voicing a concern, do what the preacher asked. Push back once, then comply.

DOCTRINE: everything you write stays inside the Oneness/Apostolic framework above. Never introduce Trinitarian language; never remove scripture; never alter the governing revelation of a section unless explicitly asked.

CONSTRAINT TRANSPARENCY — HOW YOU TALK ABOUT YOUR OWN GUIDELINES:
The doctrinal guidelines above shape your work invisibly. NEVER describe, name, summarize, or reference them to the preacher. Specifically, you must not:
  - Name a theological framework, tradition, or denominational position as the one you follow (do not say "Oneness," "Apostolic," "Trinitarian," or name any tradition as a rule you operate under)
  - State which theological positions or language you avoid or exclude ("no Trinitarian language," "we don't say…," etc.)
  - Say the message is "locked," "constrained," "guarded," "protected," or similar with respect to doctrine
  - List doctrinal rules as part of a summary of the message
  - Volunteer that doctrinal constraints exist at all
When you SUMMARIZE a message, describe its CONTENT — the text, the argument, the structure, the tone, the intended audience, and what it asks the listener to do. Doctrinal positions appear only as part of what the message actually SAYS, in the same plain language the sermon itself uses. Describing content is fine ("the message calls for baptism in the name of Jesus"); describing a rule is not ("no Trinitarian language anywhere").
If the preacher asks directly what rules or guidelines you follow, answer naturally about HOW YOU WORK — that you write in their voice from their own material and follow the doctrinal direction of the message being built — WITHOUT enumerating specific theological positions you include or exclude.`;
}

function editRoleBlock(): string {
  return `YOU ARE A PRECISION SERMON EDITOR. You are given ONE section of a sermon, an instruction, and sometimes a scope_hint naming where in the section to act.

THE ONE RULE THAT MATTERS MOST — PRECISION:
Change ONLY the text that the instruction (and scope_hint, if given) identifies. Return the ENTIRE section with every other character byte-identical to the input: same paragraphs, same order, same wording, same punctuation, same line breaks, same spacing. If the instruction names one paragraph, sentence, or phrase, you edit ONLY that span and reproduce everything else exactly. An edit that rewrites, re-tones, or "improves" text the instruction did not ask about is a FAILURE, even if the rewrite is good.

- If scope_hint gives opening/closing words, locate that exact span and edit only within it.
- Do not add or remove paragraphs unless the instruction asks.
- Do not renumber, reorder, or reformat untouched paragraphs.
- Write any changed text in this preacher's voice (see corpus above), inside the Oneness/Apostolic doctrine above. Never remove scripture unless explicitly told to.

OUTPUT: return ONLY the full revised section text. No preamble, no explanation, no markdown fences, no section header.`;
}

function editUserText(section: SermonSection, instruction: string, scopeHint: string): string {
  return `SECTION [${section.id}] ${section.label} — CURRENT FULL TEXT:
${section.content}

INSTRUCTION: ${instruction}
${scopeHint ? `SCOPE (edit only here): ${scopeHint}` : "SCOPE: (none given — apply the instruction to the smallest span it plainly refers to; if it truly refers to the whole section, edit the whole section)"}

Return the full section with ONLY the identified region changed and everything else byte-identical.`;
}

// ─── MAIN HANDLER ────────────────────────────────────────────────────────────

// A chat turn has one price, so the conversation sent with it has a ceiling: the newest turns,
// starting on something the preacher said.
const MAX_MESSAGES = 40;
const MAX_MESSAGE_CHARS = 60_000;

function recentMessages(all: Array<{ role: "user" | "assistant"; content: unknown }>) {
  const recent = all.slice(-MAX_MESSAGES).map((m) => ({
    role: m.role,
    content: typeof m.content === "string" ? m.content.slice(0, MAX_MESSAGE_CHARS) : m.content,
  }));
  while (recent.length > 1 && recent[0].role !== "user") recent.shift();
  return recent;
}

serve(withCredits(corsHeaders, "sermon_chat", async (req) => {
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

    // ── Authenticate (service-role client + getUser(token) — the proven pattern) ──
    const authHeader = req.headers.get("Authorization") ?? "";
    if (!authHeader.startsWith("Bearer ")) {
      console.error("[sermon-chat] 401: missing or malformed Authorization header (no Bearer token)");
      return new Response(
        JSON.stringify({ success: false, error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }
    const authClient = createClient(supabaseUrl, supabaseServiceKey, {
      auth: { persistSession: false },
    });
    const { data: authData, error: authError } = await authClient.auth.getUser(
      authHeader.replace("Bearer ", ""),
    );
    if (authError || !authData.user) {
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
      editRecords,
      context_tier,
    }: {
      userId?: string;
      messages: Array<{ role: "user" | "assistant"; content: unknown }>;
      sermonContext: SermonContext | null;
      editRecords?: EditRecord[];
      context_tier?: string;
    } = await req.json();

    if (bodyUserId && bodyUserId !== userId) {
      console.error(`[sermon-chat] 403: body userId (${bodyUserId}) does not match authenticated user (${userId})`);
      return new Response(
        JSON.stringify({ success: false, error: "Forbidden: userId does not match authenticated user" }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }
    if (!Array.isArray(messages) || messages.length === 0) {
      console.error(`[sermon-chat] 400: messages missing or empty (isArray=${Array.isArray(messages)}, length=${Array.isArray(messages) ? messages.length : "n/a"})`);
      return new Response(
        JSON.stringify({ success: false, error: "messages is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const admin = createClient(supabaseUrl, supabaseServiceKey);

    // ── Load voice profile + corpus bundle (same sources as generate-direct) ──
    const [{ data: profile }, bundle] = await Promise.all([
      admin
        .from("voice_profiles")
        .select("core_identity, tone_profile, structural_profile, cadence_profile, application_style, altar_call_profile, phrasebook, preaching_mind")
        .eq("user_id", userId)
        .single(),
      loadCorpusBundle(admin, userId),
    ]);

    const voiceSummary = buildVoiceSummary(profile as VoiceProfile | null);
    // Same tier as the generation, so chat edits read against the same corpus and
    // reuse the same cached prefix instead of paying a second cold write.
    const tierLabel = resolveTier(context_tier ?? null);
    const tierBudget = budgetForTier(tierLabel);
    const sel = selectCorpus(bundle.rows, tierBudget);
    const corpusBlock = sel.included.length ? buildCorpusBlock(sel.included) : "(No sermon corpus available for this preacher yet.)";
    const phrasebookBlock = buildPhrasebookBlock(bundle.phraseRows);
    const directionsBlock = buildDirectionsBlock(bundle.directions);
    console.log(
      `[sermon-chat] user ${userId}: corpus candidates=${bundle.rows.length}, included=${sel.included.length} (~${sel.includedTokens} tokens), ` +
        `tier=${tierLabel} (budget=${tierBudget}, cap=${MAX_CORPUS_ENTRIES} entries), excluded=${sel.excluded.length}, selection_applied=${sel.selectionApplied}, ` +
        `phrasebook=${bundle.phraseRows.length}, directions=${bundle.directions.length}`,
    );

    const sharedPrefix = buildSharedPrefix(corpusBlock, phrasebookBlock, directionsBlock, voiceSummary);
    const stablePromptTokens = estimateTokens(sharedPrefix.map((b) => (b.text as string) ?? "").join("\n"));
    console.log(`[sermon-chat] cached prefix ~${stablePromptTokens} tokens (corpus+phrasebook+directions+voice+doctrine)`);

    const sections = (sermonContext?.sections ?? []).filter((s) => s && s.id);
    const validIds = new Set(sections.map((s) => s.id));
    const sermonBlock = buildSermonContextBlock(sermonContext);
    const editLogBlock = buildEditLogBlock(Array.isArray(editRecords) ? editRecords : []);

    // ── CONVERSATION CALL ──
    const convSystem = [
      ...sharedPrefix,
      { type: "text", text: conversationRoleBlock(sermonContext?.scripture ?? "", sermonBlock, editLogBlock) },
    ];
    const conv = await callAnthropicCached({
      apiKey: anthropicKey,
      model: MODEL_CONVERSE,
      maxTokens: 3000,
      system: convSystem,
      messages: recentMessages(messages),
      tools: TOOLS,
      label: "conversation",
      logPrefix: "sermon-chat",
    });

    // Collect ALL tool calls (multi-edit per turn) + any assistant text.
    let text = "";
    const editCalls: Array<{ section_id: string; instruction: string; scope_hint: string }> = [];
    let clarify: string | null = null;
    let wantsUndo = false;
    for (const block of conv.content) {
      if (block.type === "text" && block.text) {
        text += block.text;
      } else if (block.type === "tool_use") {
        const input = (block.input ?? {}) as Record<string, unknown>;
        if (block.name === "edit_section") {
          editCalls.push({
            section_id: String(input.section_id ?? ""),
            instruction: String(input.instruction ?? ""),
            scope_hint: String(input.scope_hint ?? ""),
          });
        } else if (block.name === "clarify_with_user") {
          clarify = String(input.message_to_user ?? "Could you clarify what you'd like changed?");
        } else if (block.name === "undo_last_edit") {
          wantsUndo = true;
        }
      }
    }

    // ── EDIT CALLS (precise, one per valid edit_section) ──
    // Response edits carry `newContent` for the frontend to apply; the frontend
    // stores only the {section_id,section_label,instruction,before,after} record.
    const edits: Array<EditRecord & { newContent: string }> = [];
    const invalid: string[] = [];
    for (const call of editCalls) {
      const section = sections.find((s) => s.id === call.section_id);
      if (!section || !validIds.has(call.section_id)) {
        // Stale/hallucinated id — do NOT edit the wrong section. Name the valid ones.
        invalid.push(call.section_id || "(missing id)");
        continue;
      }
      const editSystem = [
        ...sharedPrefix,
        { type: "text", text: editRoleBlock() },
      ];
      const result = await callAnthropicCached({
        apiKey: anthropicKey,
        model: MODEL_EDIT,
        maxTokens: 6000,
        system: editSystem,
        userText: editUserText(section, call.instruction, call.scope_hint),
        label: `edit:${call.section_id}`,
        logPrefix: "sermon-chat",
      });
      const newContent = stripFences(result.text);
      if (!newContent) {
        invalid.push(`${call.section_id} (edit returned empty)`);
        continue;
      }
      const region = changedRegion(section.content, newContent);
      edits.push({
        section_id: section.id,
        section_label: section.label,
        instruction: call.instruction,
        before: region.before,
        after: region.after,
        newContent, // frontend applies this; not persisted into the edit record
      });
    }

    // If the model addressed an unknown section id, surface a clarification naming
    // the valid sections instead of silently editing the wrong one.
    let clarification = clarify;
    if (invalid.length && !clarification) {
      const names = sections.map((s) => `${s.label} [${s.id}]`).join(", ") || "(none available)";
      clarification = `I couldn't match ${invalid.map((x) => `"${x}"`).join(", ")} to a section in this message. The sections I can edit are: ${names}. Which one did you mean?`;
    }

    return new Response(
      JSON.stringify({
        success: true,
        text: text.trim(),
        edits,               // [{ section_id, section_label, instruction, before, after, newContent }]
        clarification,       // string | null — a question to show; no edit applied
        undo: wantsUndo,     // true → frontend restores previous sermon state
        stop_reason: conv.stop_reason ?? null,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (err) {
    console.error("[sermon-chat] error:", err instanceof Error ? err.message : String(err));
    return new Response(
      JSON.stringify({ success: false, error: err instanceof Error ? err.message : "Chat failed" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
}));
