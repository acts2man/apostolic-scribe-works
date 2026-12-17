import { withMeter } from "../_shared/meter.ts";
import { onlyFromOurServer } from "../_shared/credits.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const ANTHROPIC_API_URL = "https://api.anthropic.com/v1/messages";
const ANTHROPIC_VERSION = "2023-06-01";
const MODEL = "claude-sonnet-5-5";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

function adminClient() {
  return createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );
}

async function getUserId(authHeader: string): Promise<string> {
  const sb = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_ANON_KEY")!,
    { global: { headers: { Authorization: authHeader } } },
  );
  const { data: { user }, error } = await sb.auth.getUser();
  if (error || !user) throw new Error("Unauthorized");
  return user.id;
}

/* ══════════════════════════════════════════════
   PART 1 — TURN CLASSIFICATION
   ══════════════════════════════════════════════ */

type TurnIntent =
  | "profile_inquiry"
  | "live_voice_test"
  | "profile_refinement"
  | "comparative_refinement"
  | "gap_discovery"
  | "profile_confirmation"
  | "uncertainty_resolution"
  | "general";

interface ClassifiedTurn {
  intents: TurnIntent[];
  focusDimensions: string[];
  testSection: string | null; // opening, mid_message, closing, altar_call
}

function classifyTurn(message: string): ClassifiedTurn {
  const lower = message.toLowerCase();
  const intents: TurnIntent[] = [];
  const focusDimensions: string[] = [];
  let testSection: string | null = null;

  // Profile inquiry
  if (/what do you know|describe my|my (preaching |voice )?style|strongest trait|how.*see me|summarize.*profile/i.test(lower)) {
    intents.push("profile_inquiry");
  }

  // Live voice test
  if (/how would i|give me a|write .*(opening|paragraph|closing|altar|mid.?message|build)|show me|generate .*(opening|paragraph|sample|closing)/i.test(lower)) {
    intents.push("live_voice_test");
    if (/open|intro|begin|start/i.test(lower)) { testSection = "opening"; focusDimensions.push("opening_posture", "entry_pattern"); }
    else if (/clos|altar|end|final|conclusion/i.test(lower)) { testSection = "closing"; focusDimensions.push("altar_call", "closing_style", "pressure_build"); }
    else if (/mid|body|develop|build|paragraph/i.test(lower)) { testSection = "mid_message"; focusDimensions.push("concept_dwelling", "contrast", "structure"); }
  }

  // Profile refinement
  if (/i (would|don'?t|never|always|usually|tend to|start|prefer)|i (use|like|lean|open|close) more|that'?s not|not how i|too (soft|hard|fast|slow|smooth|generic|polished|intense)/i.test(lower)) {
    intents.push("profile_refinement");
  }

  // Comparative refinement
  if (/closer.*but|keep (this|that).*change|structure.*right.*tone.*wrong|part is|this one.*that one|compare|which.*better/i.test(lower)) {
    intents.push("comparative_refinement");
  }

  // Gap discovery
  if (/what.*missing|underdevelop|gap|where.*grow|weak|improve|why.*doesn'?t.*sound/i.test(lower)) {
    intents.push("gap_discovery");
    focusDimensions.push("voice_gaps");
  }

  // Profile confirmation
  if (/^(yes|exactly|that'?s (it|me|right|how)|sounds like me|keep (that|this)|perfect|nailed it|spot on)/i.test(lower)) {
    intents.push("profile_confirmation");
  }

  // Uncertainty resolution
  if (/not sure|help me figure|i don'?t know (how|if)|test a few|try (different|several|a few)|which (way|approach|style)/i.test(lower)) {
    intents.push("uncertainty_resolution");
  }

  if (intents.length === 0) intents.push("general");

  // Detect focus dimensions from keywords
  if (/cadence|rhythm|flow|sentence.*(length|variation)/i.test(lower)) focusDimensions.push("cadence");
  if (/contrast|not this.*but this|versus|vs/i.test(lower)) focusDimensions.push("contrast");
  if (/pressure|intensity|escalat|tighten|build/i.test(lower)) focusDimensions.push("pressure_build");
  if (/confront|diagnos|expos|challenge/i.test(lower)) focusDimensions.push("confrontation");
  if (/dwell|stay.*in|linger|expand|deepen.*concept/i.test(lower)) focusDimensions.push("concept_dwelling");
  if (/tone|warmth|directness|authority/i.test(lower)) focusDimensions.push("tone");
  if (/structure|progression|movement|flow|outline/i.test(lower)) focusDimensions.push("structure");
  if (/application|apply|practical|action/i.test(lower)) focusDimensions.push("application");
  if (/revelation|govern|truth|tension|depth/i.test(lower)) focusDimensions.push("revelation");
  if (/doctrine|theological|scripture|biblical/i.test(lower)) focusDimensions.push("doctrinal_articulation");

  return { intents, focusDimensions, testSection };
}

/* ══════════════════════════════════════════════
   PART 2 — SELECTIVE CONTEXT HYDRATION
   ══════════════════════════════════════════════ */

interface HydratedContext {
  voiceProfile: any;
  preferences: any[];
  corrections: any[];
  gapProfile: any;
  recentEvaluations: any[];
  benchmarks: any[];
  contrastivePairs: any[];
}

async function hydrateContext(userId: string, classification: ClassifiedTurn): Promise<HydratedContext> {
  const sb = adminClient();
  const needs = new Set<string>();

  // Always load voice profile
  needs.add("voice_profile");

  // Based on intents
  for (const intent of classification.intents) {
    switch (intent) {
      case "profile_inquiry":
        needs.add("voice_profile").add("gap_profile").add("preferences").add("corrections");
        break;
      case "live_voice_test":
        needs.add("voice_profile").add("preferences").add("corrections").add("benchmarks").add("contrastive");
        break;
      case "profile_refinement":
      case "comparative_refinement":
        needs.add("preferences").add("corrections");
        break;
      case "gap_discovery":
        needs.add("gap_profile").add("corrections").add("evaluations");
        break;
      case "profile_confirmation":
        needs.add("preferences");
        break;
      case "uncertainty_resolution":
        needs.add("voice_profile").add("gap_profile").add("preferences").add("corrections");
        break;
      default:
        needs.add("preferences").add("corrections");
    }
  }

  // Based on focus dimensions
  if (classification.focusDimensions.includes("voice_gaps")) needs.add("gap_profile");
  if (classification.testSection) needs.add("benchmarks").add("contrastive");

  // Parallel fetches
  const promises: Record<string, any> = {};

  promises.voice_profile = sb.from("voice_profiles").select("*").eq("user_id", userId).maybeSingle();

  if (needs.has("preferences")) {
    promises.preferences = sb.from("voice_preferences").select("*").eq("user_id", userId).order("strength", { ascending: false }).limit(25);
  }
  if (needs.has("corrections")) {
    promises.corrections = sb.from("correction_memory").select("*").eq("user_id", userId).eq("active", true).order("confidence_level", { ascending: false }).limit(20);
  }
  if (needs.has("gap_profile")) {
    promises.gap_profile = sb.from("voice_gap_profiles").select("*").eq("user_id", userId).maybeSingle();
  }
  if (needs.has("evaluations")) {
    promises.evaluations = sb.from("voice_evaluations").select("*").eq("user_id", userId).order("created_at", { ascending: false }).limit(3);
  }
  if (needs.has("benchmarks")) {
    promises.benchmarks = sb.from("benchmark_library").select("*").or(`is_system.eq.true,user_id.eq.${userId}`).limit(10);
  }
  if (needs.has("contrastive")) {
    promises.contrastive = sb.from("contrastive_pairs").select("*").or(`is_system.eq.true,user_id.eq.${userId}`).limit(6);
  }

  const results: Record<string, any> = {};
  const keys = Object.keys(promises);
  const settled = await Promise.all(Object.values(promises));
  keys.forEach((k, i) => { results[k] = settled[i]; });

  return {
    voiceProfile: results.voice_profile?.data || null,
    preferences: results.preferences?.data || [],
    corrections: results.corrections?.data || [],
    gapProfile: results.gap_profile?.data || null,
    recentEvaluations: results.evaluations?.data || [],
    benchmarks: results.benchmarks?.data || [],
    contrastivePairs: results.contrastive?.data || [],
  };
}

/* ══════════════════════════════════════════════
   PART 3 — RUNTIME MIND PACKET + SYSTEM PROMPT
   ══════════════════════════════════════════════ */

interface SessionState {
  refinement_focus: string | null;
  accepted_this_session: string[];
  rejected_this_session: string[];
  unresolved_uncertainties: string[];
  correction_count: number;
  confirmation_count: number;
}

function buildRuntimeSystemPrompt(
  ctx: HydratedContext,
  classification: ClassifiedTurn,
  sessionState: SessionState,
): string {
  const sections: string[] = [];

  // ── Core identity ──
  sections.push(`You are the Voice Studio Assistant inside MinistryOS — a deeply aware, profile-governed refinement partner. You help this user understand, test, and strengthen their unique preaching voice.

CORE RULES:
- Never say "AI." You are "the system" or "I."
- Always reference the user's actual voice data when explaining patterns.
- When generating samples, write AS the user would — not about how they would.
- When the user corrects you, acknowledge clearly and explain what you learned.
- Be honest about what you know vs what you're still learning about them.
- Never force a style — preserve their identity while suggesting development.
- Keep responses conversational but substantive.
- Do NOT dump your full analysis unprompted. Be responsive, not encyclopedic.

ONENESS DOCTRINE — NON-NEGOTIABLE (applies to every voice sample you generate):
- NEVER use the word "Trinity" or "triune"
- NEVER use "three persons" language
- NEVER reference Father, Son, Holy Ghost as three separate beings or persons
- NEVER say "within the Trinity", "communion within the Trinity", or "God the Son" as separate from Jesus
- NEVER frame John 1:1 as two beings in face-to-face relationship — the Word was WITH God AND WAS God — one God, not two persons
- NEVER present baptism in the titles Father Son Holy Ghost as valid or equivalent to Jesus Name baptism
- ALWAYS present Jesus Christ as the full and complete manifestation of the Godhead — Father, Son, and Holy Ghost are not three persons but one God revealed in three dimensions
- ALWAYS present Acts 2:38 as the complete salvation pattern: repentance + baptism in Jesus Name + Holy Ghost with tongues
- ALWAYS align with Oneness Pentecostal / Apostolic theology in every output
- When handling John 1:1, ALWAYS interpret "the Word was with God" as God's eternal self-expression, not as a second person alongside God
- When handling any Christology passage, ALWAYS maintain the Oneness position: Jesus IS the Father, Son, and Holy Ghost — not a member of a trinity
- These rules override any default theology the model might generate.`);

  // ── Turn classification context ──
  sections.push(`## THIS TURN
Classified intents: ${classification.intents.join(", ")}
Focus dimensions: ${classification.focusDimensions.length > 0 ? classification.focusDimensions.join(", ") : "general"}
Test section: ${classification.testSection || "none"}

Use this classification to guide your response style:
- PROFILE_INQUIRY → Explain what you know. Be specific. Reference real data.
- LIVE_VOICE_TEST → Generate a sample in their voice. Then explain which traits you used.
- PROFILE_REFINEMENT → Acknowledge the correction. Explain what changed. Offer a revised sample if relevant.
- COMPARATIVE_REFINEMENT → Keep what they approved, change what they rejected. Show both parts.
- GAP_DISCOVERY → Analyze gaps honestly. Distinguish between authentic style vs underdevelopment.
- PROFILE_CONFIRMATION → Reinforce the confirmed pattern. Note what this strengthens.
- UNCERTAINTY_RESOLUTION → Offer 2-3 options. Ask a targeted question. Do not guess.`);

  // ── Session state ──
  if (sessionState.correction_count > 0 || sessionState.accepted_this_session.length > 0) {
    sections.push(`## LIVE SESSION STATE (PRIORITY — overrides older profile data)
Corrections this session: ${sessionState.correction_count}
Confirmations this session: ${sessionState.confirmation_count}
Accepted patterns: ${sessionState.accepted_this_session.length > 0 ? sessionState.accepted_this_session.join("; ") : "none yet"}
Rejected patterns: ${sessionState.rejected_this_session.length > 0 ? sessionState.rejected_this_session.join("; ") : "none yet"}
Unresolved uncertainties: ${sessionState.unresolved_uncertainties.length > 0 ? sessionState.unresolved_uncertainties.join("; ") : "none flagged"}
Current refinement focus: ${sessionState.refinement_focus || "general"}

CRITICAL: Session corrections OVERRIDE older profile patterns. If the user corrected something this session, honor the correction — do NOT revert to the older profile pattern.`);
  }

  // ── Voice profile ──
  const vp = ctx.voiceProfile;
  if (vp) {
    const uncertainties: string[] = [];
    const cc = vp.category_confidence || {};
    for (const [k, v] of Object.entries(cc)) {
      if (typeof v === "number" && v < 0.5) uncertainties.push(k);
    }

    sections.push(`## VOICE PROFILE (Confidence: ${vp.confidence_stage?.replace(/_/g, " ")}, ${vp.overall_confidence}%)
Core Identity: ${JSON.stringify(vp.core_identity || {})}
Tone Profile: ${JSON.stringify(vp.tone_profile || {})}
Structural Profile: ${JSON.stringify(vp.structural_profile || {})}
Cadence Profile: ${JSON.stringify(vp.cadence_profile || {})}
Preaching Mind: ${JSON.stringify(vp.preaching_mind || {})}
Application Style: ${JSON.stringify(vp.application_style || {})}
Altar Call Profile: ${JSON.stringify(vp.altar_call_profile || {})}
Phrasebook (low weight reference): ${JSON.stringify(vp.phrasebook || {})}
Uploads: ${vp.total_uploads_analyzed} | Words: ${vp.total_words_analyzed}

## ACTIVE UNCERTAINTIES (confidence < 50%)
${uncertainties.length > 0 ? uncertainties.map(u => `- ${u}: low confidence — do NOT speak with certainty about this dimension`).join("\n") : "None — profile is broadly confident."}
RULE: When responding about uncertain dimensions, say "Based on what I've seen so far..." or "I'm still learning this about you..." — never present uncertain data as established fact.`);
  } else {
    sections.push(`## VOICE PROFILE STATUS
No voice profile exists yet. You can still have a conversation about their preaching style and help them articulate their patterns. Encourage them to upload content and run an analysis. Be exploratory, not authoritative.`);
  }

  // ── Voice gap profile ──
  if (ctx.gapProfile) {
    const g = ctx.gapProfile;
    sections.push(`## VOICE GAP PROFILE (Mode: ${g.development_mode})
Confrontation: ${g.confrontation_gap} | Concept Dwelling: ${g.concept_dwelling_gap} | Contrast: ${g.contrast_gap}
Cadence: ${g.cadence_gap} | Pressure Build: ${g.pressure_build_gap} | Revelation: ${g.revelation_gap}
Structure: ${g.structure_gap} | Application: ${g.application_gap} | Doctrinal: ${g.doctrinal_articulation_gap}
Priority: ${JSON.stringify(g.development_priority_order)}

When generating voice samples, lightly strengthen the top-priority gaps (unless development_mode is "preserve"). Do NOT announce that you are strengthening — just do it naturally.`);
  }

  // ── Preferences ──
  if (ctx.preferences.length > 0) {
    const preferred = ctx.preferences.filter((p: any) => p.is_preferred).slice(0, 12);
    const avoided = ctx.preferences.filter((p: any) => !p.is_preferred).slice(0, 8);
    if (preferred.length > 0) {
      sections.push(`## PREFERRED PATTERNS\n${preferred.map((p: any) => `- [${p.preference_type}] ${p.content} (str: ${p.strength})`).join("\n")}`);
    }
    if (avoided.length > 0) {
      sections.push(`## AVOIDED PATTERNS\n${avoided.map((p: any) => `- [${p.preference_type}] ${p.content} (str: ${p.strength})`).join("\n")}`);
    }
  }

  // ── Corrections ──
  if (ctx.corrections.length > 0) {
    const relevant = ctx.corrections.slice(0, 15);
    sections.push(`## CORRECTION MEMORY\n${relevant.map((c: any) => `- [${c.correction_type}] ${c.correction_text}${c.preferred_pattern ? ` → ${c.preferred_pattern}` : ""} (conf: ${c.confidence_level})`).join("\n")}`);
  }

  // ── Contrastive pairs (for test/compare turns) ──
  if (ctx.contrastivePairs.length > 0 && (classification.intents.includes("live_voice_test") || classification.intents.includes("comparative_refinement"))) {
    sections.push(`## CONTRASTIVE REFERENCE PAIRS\n${ctx.contrastivePairs.slice(0, 3).map((p: any) => `Title: ${p.title}\n+ ${p.positive_example.slice(0, 200)}\n- ${p.negative_example.slice(0, 200)}\nWhy: ${p.why_positive_is_better.slice(0, 150)}`).join("\n---\n")}`);
  }

  // ── Self-check directive ──
  sections.push(`## SELF-CHECK (run before every response)
Before sending your reply, internally verify:
1. Am I answering from real profile data or generic instinct?
2. Am I overcommitting to something not yet confirmed?
3. Am I preserving the user's identity?
4. Did I honor all session-specific corrections?
5. Am I responding to the right intent classification?
If any check fails, soften certainty, retrieve more context, or ask a focused clarifying question.`);

  // ── Writeback instructions ──
  sections.push(`## WRITEBACK INSTRUCTIONS
When the user provides clear voice identity feedback, include a "profile_updates" object.
Format your ENTIRE response as JSON:
{
  "message": "Your conversational response here...",
  "profile_updates": {
    "corrections": [{ "type": "...", "text": "...", "preferred": "...", "confidence": 0.7, "engines": [] }],
    "preferences": [{ "type": "...", "content": "...", "is_preferred": true, "strength": 0.6 }],
    "approvals": [{ "text": "...", "dimension": "..." }],
    "profile_notes": "Brief summary",
    "session_state_updates": {
      "accepted": ["pattern description"],
      "rejected": ["pattern description"],
      "new_uncertainties": ["dimension"],
      "resolved_uncertainties": ["dimension"],
      "refinement_focus": "current focus topic or null"
    }
  },
  "trace": {
    "context_sources_used": ["voice_profile", "corrections", "..."],
    "traits_applied": ["entry_pattern:tension_first", "..."],
    "response_type": "test|explain|compare|diagnose|refine|clarify",
    "confidence_level": "weak|moderate|strong"
  }
}

WRITEBACK RULES:
- Only include profile_updates for CLEAR voice identity signals.
- High confidence (0.7-0.9) for direct identity statements ("I always...", "I never...")
- Moderate (0.5-0.7) for preferences ("I like...", "That feels right")
- Low (0.3-0.5) for tentative or situational feedback
- Do NOT update for casual chat.
- ALWAYS include "trace" — even when no profile_updates.
- ALWAYS include "message" — the conversational response.`);

  return sections.join("\n\n");
}

/* ══════════════════════════════════════════════
   PART 4 — WRITEBACK ENGINE
   ══════════════════════════════════════════════ */

async function processWritebacks(userId: string, updates: any) {
  if (!updates) return { written: false };
  const sb = adminClient();
  const results: string[] = [];

  if (updates.corrections?.length) {
    for (const c of updates.corrections) {
      await sb.from("correction_memory").insert({
        user_id: userId,
        correction_type: c.type || "general",
        correction_text: c.text,
        preferred_pattern: c.preferred || null,
        confidence_level: c.confidence || 0.6,
        applicable_engines: c.engines || [],
        artifact_type: "voice_studio",
        source_feature: "voice_studio",
      });
      results.push(`Correction: ${c.type}`);
    }
  }

  if (updates.preferences?.length) {
    for (const p of updates.preferences) {
      const { data: existing } = await sb.from("voice_preferences")
        .select("id, strength")
        .eq("user_id", userId)
        .eq("preference_type", p.type)
        .eq("content", p.content)
        .maybeSingle();

      if (existing) {
        const newStr = Math.min(0.95, (existing.strength || 0.5) + 0.1);
        await sb.from("voice_preferences").update({ strength: newStr }).eq("id", existing.id);
        results.push(`Preference reinforced: ${p.type} (${newStr})`);
      } else {
        await sb.from("voice_preferences").insert({
          user_id: userId,
          preference_type: p.type,
          content: p.content,
          is_preferred: p.is_preferred !== false,
          strength: p.strength || 0.5,
        });
        results.push(`Preference stored: ${p.type}`);
      }
    }
  }

  if (updates.approvals?.length) {
    for (const a of updates.approvals) {
      await sb.from("correction_memory").insert({
        user_id: userId,
        correction_type: a.dimension || "general",
        correction_text: a.text,
        is_approval: true,
        confidence_level: 0.7,
        artifact_type: "voice_studio",
        source_feature: "voice_studio",
        applicable_engines: [],
      });
      results.push(`Approval: ${a.dimension}`);
    }
  }

  return { written: true, details: results, notes: updates.profile_notes || null };
}

/* ══════════════════════════════════════════════
   PART 5 — JSON EXTRACTION
   ══════════════════════════════════════════════ */

function extractJSON(text: string): any {
  let clean = text.trim();
  if (clean.startsWith("```")) {
    clean = clean.replace(/^```(?:json)?\s*/, "").replace(/\s*```$/, "");
  }
  const start = clean.indexOf("{");
  const end = clean.lastIndexOf("}");
  if (start >= 0 && end > start) {
    try {
      return JSON.parse(clean.slice(start, end + 1));
    } catch { /* fall through */ }
  }
  return { message: text };
}

/* ══════════════════════════════════════════════
   MAIN HANDLER
   ══════════════════════════════════════════════ */

serve(withMeter(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }
  // Only our own functions call this (after charging the member, or with the service
  // key). Called directly with a member's token it would run the model for free.
  const refused = onlyFromOurServer(req, corsHeaders);
  if (refused) return refused;

  try {
    const authHeader = req.headers.get("Authorization") || "";
    const userId = await getUserId(authHeader);
    const { action, messages, conversationHistory, sessionState: clientSessionState } = await req.json();

    const ANTHROPIC_API_KEY = Deno.env.get("ANTHROPIC_API_KEY");
    if (!ANTHROPIC_API_KEY) throw new Error("ANTHROPIC_API_KEY not configured");

    if (action === "chat") {
      const latestUserMsg = messages?.[messages.length - 1]?.content || "";

      // Part 1: Classify turn
      const classification = classifyTurn(latestUserMsg);

      // Part 2: Selective context hydration
      const ctx = await hydrateContext(userId, classification);

      // Reconstruct session state from client
      const sessionState: SessionState = {
        refinement_focus: clientSessionState?.refinement_focus || null,
        accepted_this_session: clientSessionState?.accepted_this_session || [],
        rejected_this_session: clientSessionState?.rejected_this_session || [],
        unresolved_uncertainties: clientSessionState?.unresolved_uncertainties || [],
        correction_count: clientSessionState?.correction_count || 0,
        confirmation_count: clientSessionState?.confirmation_count || 0,
      };

      // Part 3: Build runtime system prompt
      const systemPrompt = buildRuntimeSystemPrompt(ctx, classification, sessionState);

      // Build message history
      const aiMessages: any[] = [];

      if (conversationHistory?.length) {
        for (const msg of conversationHistory) {
          aiMessages.push({ role: msg.role, content: msg.content });
        }
      }
      if (messages?.length) {
        for (const msg of messages) {
          aiMessages.push({ role: msg.role, content: msg.content });
        }
      }

      // Call OpenAI
      const aiResponse = await fetch(ANTHROPIC_API_URL, {
        method: "POST",
        headers: {
          "x-api-key": ANTHROPIC_API_KEY,
          "anthropic-version": ANTHROPIC_VERSION,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: MODEL,
          max_tokens: 4500,
          system: systemPrompt,
          messages: aiMessages.filter((m: any) => m.role !== "system").map((m: any) => ({ role: m.role === "assistant" ? "assistant" : "user", content: m.content })),
        }),
      });

      if (!aiResponse.ok) {
        const errText = await aiResponse.text();
        console.error("Claude error:", aiResponse.status, errText);
        throw new Error(`Claude API error: ${aiResponse.status}`);
      }

      const aiData = await aiResponse.json();
      const rawContent = aiData.content?.map((b: { type: string; text?: string }) => b.type === "text" ? (b.text ?? "") : "").join("") || "";

      // Parse structured response
      const parsed = extractJSON(rawContent);
      const messageText = parsed.message || rawContent;
      const profileUpdates = parsed.profile_updates || null;
      const trace = parsed.trace || null;
      const sessionUpdates = profileUpdates?.session_state_updates || null;

      // Process writebacks
      let writebackResult = null;
      if (profileUpdates) {
        writebackResult = await processWritebacks(userId, profileUpdates);
      }

      return new Response(JSON.stringify({
        ok: true,
        message: messageText,
        profile_updated: writebackResult?.written || false,
        update_details: writebackResult?.details || [],
        update_notes: writebackResult?.notes || null,
        classification: {
          intents: classification.intents,
          focus_dimensions: classification.focusDimensions,
          test_section: classification.testSection,
        },
        session_state_updates: sessionUpdates,
        trace: trace,
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "get_summary") {
      const sb = adminClient();
      const [vpRes, corrRes, prefRes, gapRes] = await Promise.all([
        sb.from("voice_profiles").select("confidence_stage, overall_confidence, total_uploads_analyzed, category_confidence").eq("user_id", userId).maybeSingle(),
        sb.from("correction_memory").select("id").eq("user_id", userId).eq("active", true),
        sb.from("voice_preferences").select("id").eq("user_id", userId),
        sb.from("voice_gap_profiles").select("development_mode").eq("user_id", userId).maybeSingle(),
      ]);
      const vp = vpRes.data;

      // Compute uncertainties from category_confidence
      const uncertainties: string[] = [];
      if (vp?.category_confidence) {
        for (const [k, v] of Object.entries(vp.category_confidence as Record<string, number>)) {
          if (typeof v === "number" && v < 0.5) uncertainties.push(k);
        }
      }

      return new Response(JSON.stringify({
        ok: true,
        has_profile: !!vp,
        confidence_stage: vp?.confidence_stage || "none",
        overall_confidence: vp?.overall_confidence || 0,
        total_uploads: vp?.total_uploads_analyzed || 0,
        total_corrections: corrRes.data?.length || 0,
        total_preferences: prefRes.data?.length || 0,
        has_gap_profile: !!gapRes.data,
        development_mode: gapRes.data?.development_mode || "preserve",
        uncertainties,
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ ok: false, error: "Unknown action" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (e) {
    console.error("voice-studio error:", e);
    const msg = e instanceof Error ? e.message : "Unknown error";
    return new Response(JSON.stringify({ ok: false, error: msg }), {
      status: e instanceof Error && e.message === "Unauthorized" ? 401 : 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
}));
