import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { withCredits } from "../_shared/credits.ts";

// ═══════════════════════════════════════════════════════════════
//  KINGDOM OS — ADAPTIVE USER PROFILE ENGINE
//
//  Actions:
//   get_profile    — retrieve or initialize user adaptive profile
//   update_signal  — ingest a behavioral signal and update profile
//   set_template   — apply a starter template
//   get_summary    — return simplified profile summary for UI
//   learn_from_corrections — bulk-learn from correction_memory
//   learn_from_history — analyze sermons/studies/notes for patterns
// ═══════════════════════════════════════════════════════════════

const ANTHROPIC_API_URL = "https://api.anthropic.com/v1/messages";
const ANTHROPIC_VERSION = "2023-06-01";
const MODEL_DEEP = "claude-sonnet-5-5";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// Plan check and rate limit, at 0 credits (migration 20261215100000_background_metering.sql).
const metered = (h: (req: Request) => Response | Promise<Response>) => withCredits(corsHeaders, "sermon_learning", h);


// ─── Starter Templates ───
const STARTER_TEMPLATES: Record<string, any> = {
  revelatory: {
    role_profile: { primary_role: "minister", secondary_roles: ["teacher"], confidence: 0.4 },
    preaching_mind_profile: { entry_pattern: "revelation_first", revelation_style: "governing_truth", concept_expansion_style: "depth_before_breadth", intensity_curve: "building", closing_style: "altar_call", confidence: 0.3 },
    message_build_profile: { preferred_output_type: "full_sermon", preferred_length: "long", structure_freedom: 0.3, confidence: 0.3 },
    study_profile: { depth: "deep", preferred_modes: ["verse", "doctrinal"], confidence: 0.3 },
  },
  pastoral: {
    role_profile: { primary_role: "minister", secondary_roles: ["pastor"], confidence: 0.4 },
    preaching_mind_profile: { entry_pattern: "context_first", revelation_style: "application_centered", concept_expansion_style: "relatable", intensity_curve: "steady", closing_style: "encouragement", confidence: 0.3 },
    message_build_profile: { preferred_output_type: "full_sermon", preferred_length: "medium", structure_freedom: 0.5, confidence: 0.3 },
    study_profile: { depth: "devotional", preferred_modes: ["topical", "verse"], confidence: 0.3 },
  },
  teaching: {
    role_profile: { primary_role: "teacher", secondary_roles: [], confidence: 0.4 },
    preaching_mind_profile: { entry_pattern: "text_world_first", revelation_style: "expository", concept_expansion_style: "systematic", intensity_curve: "steady", closing_style: "summary", confidence: 0.3 },
    message_build_profile: { preferred_output_type: "outline", preferred_length: "medium", structure_freedom: 0.4, confidence: 0.3 },
    study_profile: { depth: "teaching", preferred_modes: ["word_study", "context", "cross_reference"], confidence: 0.3 },
  },
  evangelistic: {
    role_profile: { primary_role: "minister", secondary_roles: ["evangelist"], confidence: 0.4 },
    preaching_mind_profile: { entry_pattern: "burden_first", revelation_style: "conviction", concept_expansion_style: "direct", intensity_curve: "peaks", closing_style: "altar_call", confidence: 0.3 },
    message_build_profile: { preferred_output_type: "full_sermon", preferred_length: "short", structure_freedom: 0.6, confidence: 0.3 },
    study_profile: { depth: "simple", preferred_modes: ["topical"], confidence: 0.3 },
  },
  prophetic: {
    role_profile: { primary_role: "minister", secondary_roles: ["prophet"], confidence: 0.4 },
    preaching_mind_profile: { entry_pattern: "revelation_first", revelation_style: "prophetic_weight", concept_expansion_style: "intensity", intensity_curve: "escalating", closing_style: "declaration", confidence: 0.3 },
    message_build_profile: { preferred_output_type: "full_sermon", preferred_length: "medium", structure_freedom: 0.7, confidence: 0.3 },
    study_profile: { depth: "deep", preferred_modes: ["doctrinal", "verse"], confidence: 0.3 },
  },
  narrative: {
    role_profile: { primary_role: "minister", secondary_roles: ["storyteller"], confidence: 0.4 },
    preaching_mind_profile: { entry_pattern: "story_entry", revelation_style: "narrative_arc", concept_expansion_style: "illustrative", intensity_curve: "building", closing_style: "resolution", confidence: 0.3 },
    message_build_profile: { preferred_output_type: "full_sermon", preferred_length: "long", structure_freedom: 0.6, confidence: 0.3 },
    study_profile: { depth: "devotional", preferred_modes: ["context", "topical"], confidence: 0.3 },
  },
};

// ─── Signal types and their weights ───
const SIGNAL_WEIGHTS: Record<string, number> = {
  correction_rejection: 0.15,
  correction_approval: 0.12,
  user_rewrite: 0.18,
  output_selection: 0.08,
  study_action: 0.06,
  sermon_generation: 0.06,
  session_behavior: 0.04,
  explicit_preference: 0.25,
};

// ─── AI helper ───
async function callAI(apiKey: string, system: string, user: string, model = MODEL_DEEP, maxTokens = 8192): Promise<string> {
  const response = await fetch(ANTHROPIC_API_URL, {
    method: "POST",
    headers: {
      "x-api-key": apiKey,
      "anthropic-version": ANTHROPIC_VERSION,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      max_tokens: Math.min(maxTokens, 8192),
      system,
      messages: [{ role: "user", content: user }],
    }),
  });
  if (!response.ok) {
    const t = await response.text();
    console.error("Claude error:", response.status, t);
    if (response.status === 429 || response.status === 529) throw new Error("Rate limited — please try again");
    if (response.status === 402) throw new Error("Usage limit reached — please add credits");
    throw new Error(`Claude call failed: ${response.status}`);
  }
  const result = await response.json();
  let text = (result.content?.map((b: { type: string; text?: string }) => b.type === "text" ? (b.text ?? "") : "").join("") || "").trim();
  if (text.startsWith("```")) text = text.replace(/^```(?:json)?\s*/, "").replace(/\s*```$/, "");
  return text;
}



function safeJSON<T>(text: string, fallback: T): T {
  try {
    const clean = text.trim();
    const s = Math.min(...[clean.indexOf("{"), clean.indexOf("[")].filter(i => i >= 0));
    const e = Math.max(clean.lastIndexOf("}"), clean.lastIndexOf("]"));
    if (s >= 0 && e > s) return JSON.parse(clean.slice(s, e + 1));
    return JSON.parse(clean);
  } catch { return fallback; }
}

// ─── Confidence update logic ───
function updateConfidence(current: number, signalWeight: number, isPositive: boolean): number {
  const direction = isPositive ? 1 : -0.3;
  const delta = signalWeight * direction * (1 - current * 0.5); // diminishing returns at high confidence
  return Math.max(0, Math.min(1, current + delta));
}

function mergeProfileDomain(existing: any, updates: any, weight: number): any {
  const result = { ...existing };
  for (const [key, value] of Object.entries(updates)) {
    if (key === "confidence") continue;
    if (value === null || value === undefined) continue;
    // For arrays, merge unique
    if (Array.isArray(value) && Array.isArray(result[key])) {
      const merged = [...new Set([...result[key], ...(value as any[])])];
      result[key] = merged.slice(-20); // cap at 20 items
    } else if (typeof value === "string" && value.length > 0) {
      // Only override string values if weight is strong enough or current is empty
      if (!result[key] || weight >= 0.1) {
        result[key] = value;
      }
    } else if (typeof value === "number") {
      // Weighted average
      const currentVal = typeof result[key] === "number" ? result[key] : 0;
      result[key] = currentVal * (1 - weight) + (value as number) * weight;
    } else if (typeof value === "object" && value !== null) {
      result[key] = mergeProfileDomain(result[key] || {}, value, weight);
    }
  }
  return result;
}

// ═══════════════════════════════════════════════════════════════
// MAIN HANDLER
// ═══════════════════════════════════════════════════════════════

serve(metered(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const apiKey = Deno.env.get("ANTHROPIC_API_KEY");
    if (!apiKey) throw new Error("ANTHROPIC_API_KEY not configured");

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Auth
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) throw new Error("Not authenticated");
    const { data: { user }, error: authErr } = await supabase.auth.getUser(
      authHeader.replace("Bearer ", "")
    );
    if (authErr || !user) throw new Error("Not authenticated");
    const userId = user.id;

    const body = await req.json().catch(() => ({}));
    const { action = "get_profile" } = body;

    // ─── GET OR INIT PROFILE ───
    async function getOrCreateProfile() {
      const { data } = await supabase
        .from("adaptive_profiles")
        .select("*")
        .eq("user_id", userId)
        .maybeSingle();

      if (data) return data;

      // Create new profile
      const { data: newProfile, error } = await supabase
        .from("adaptive_profiles")
        .insert({ user_id: userId })
        .select("*")
        .single();

      if (error) throw error;
      return newProfile;
    }

    // ═══════════════════════════════════════════════════════════
    // ACTION: get_profile
    // ═══════════════════════════════════════════════════════════
    if (action === "get_profile") {
      const profile = await getOrCreateProfile();
      return new Response(JSON.stringify({ ok: true, profile }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ═══════════════════════════════════════════════════════════
    // ACTION: set_template
    // ═══════════════════════════════════════════════════════════
    if (action === "set_template") {
      const { template_id } = body;
      const template = STARTER_TEMPLATES[template_id];
      if (!template) throw new Error(`Unknown template: ${template_id}`);

      const profile = await getOrCreateProfile();
      const updates: any = { starter_template: template_id };

      for (const [domain, values] of Object.entries(template)) {
        updates[domain] = mergeProfileDomain(profile[domain] || {}, values, 0.8);
      }

      // Update confidence scores
      const confScores = { ...(profile.confidence_scores || {}) };
      if (template.preaching_mind_profile) confScores.preaching_mind = 0.3;
      if (template.study_profile) confScores.study = 0.3;
      if (template.role_profile) confScores.role = 0.4;
      if (template.message_build_profile) confScores.message_build = 0.3;
      updates.confidence_scores = confScores;

      const { error } = await supabase
        .from("adaptive_profiles")
        .update(updates)
        .eq("user_id", userId);

      if (error) throw error;

      const updated = await getOrCreateProfile();
      return new Response(JSON.stringify({ ok: true, profile: updated }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ═══════════════════════════════════════════════════════════
    // ACTION: update_signal — ingest behavioral signal
    // ═══════════════════════════════════════════════════════════
    if (action === "update_signal") {
      const { signal_type, signal_data = {} } = body;
      const weight = SIGNAL_WEIGHTS[signal_type] || 0.05;
      const profile = await getOrCreateProfile();

      const updates: any = {
        total_interactions: (profile.total_interactions || 0) + 1,
        profile_version: (profile.profile_version || 1) + 1,
      };

      const confScores = { ...(profile.confidence_scores || {}) };

      // Process by signal type
      switch (signal_type) {
        case "sermon_generation": {
          // Learn input preferences
          const inputPref = { ...(profile.input_preference_profile || {}) };
          const freq = { ...(inputPref.frequency || {}) };
          const startType = signal_data.start_type || "topic";
          freq[startType] = (freq[startType] || 0) + 1;
          inputPref.frequency = freq;
          // Determine preferred start from frequency
          const sorted = Object.entries(freq).sort((a: any, b: any) => b[1] - a[1]);
          if (sorted.length > 0) inputPref.preferred_start = sorted[0][0];
          inputPref.confidence = updateConfidence(inputPref.confidence || 0.3, weight, true);
          updates.input_preference_profile = inputPref;
          confScores.input_preference = inputPref.confidence;

          // Message build preferences
          if (signal_data.output_type || signal_data.length) {
            const mbp = { ...(profile.message_build_profile || {}) };
            if (signal_data.output_type) mbp.preferred_output_type = signal_data.output_type;
            if (signal_data.length) mbp.preferred_length = signal_data.length;
            mbp.confidence = updateConfidence(mbp.confidence || 0.3, weight, true);
            updates.message_build_profile = mbp;
            confScores.message_build = mbp.confidence;
          }
          break;
        }

        case "study_action": {
          const sp = { ...(profile.study_profile || {}) };
          if (signal_data.study_mode) {
            const modes = sp.preferred_modes || [];
            if (!modes.includes(signal_data.study_mode)) modes.push(signal_data.study_mode);
            sp.preferred_modes = modes.slice(-8);
          }
          if (signal_data.depth) sp.depth = signal_data.depth;
          const freq = { ...(sp.frequency || {}) };
          const mode = signal_data.study_mode || "verse";
          freq[mode] = (freq[mode] || 0) + 1;
          sp.frequency = freq;
          sp.confidence = updateConfidence(sp.confidence || 0.3, weight, true);
          updates.study_profile = sp;
          confScores.study = sp.confidence;
          break;
        }

        case "correction_rejection": {
          const cpp = { ...(profile.correction_preference_profile || {}) };
          const rejections = cpp.repeated_rejections || [];
          if (signal_data.error_type) {
            const existing = rejections.find((r: any) => r.type === signal_data.error_type);
            if (existing) {
              existing.count = (existing.count || 1) + 1;
            } else {
              rejections.push({ type: signal_data.error_type, count: 1, first_seen: new Date().toISOString() });
            }
          }
          if (signal_data.avoided_pattern) {
            const avoided = cpp.avoided_patterns || [];
            if (!avoided.includes(signal_data.avoided_pattern)) avoided.push(signal_data.avoided_pattern);
            cpp.avoided_patterns = avoided.slice(-20);
          }
          cpp.repeated_rejections = rejections.slice(-30);
          cpp.confidence = updateConfidence(cpp.confidence || 0, weight, true);
          updates.correction_preference_profile = cpp;
          confScores.correction = cpp.confidence;
          break;
        }

        case "correction_approval": {
          const cpp = { ...(profile.correction_preference_profile || {}) };
          const approvals = cpp.repeated_approvals || [];
          if (signal_data.approved_pattern) {
            const existing = approvals.find((a: any) => a.pattern === signal_data.approved_pattern);
            if (existing) {
              existing.count = (existing.count || 1) + 1;
            } else {
              approvals.push({ pattern: signal_data.approved_pattern, count: 1 });
            }
          }
          if (signal_data.preferred_pattern) {
            const prefs = cpp.preferred_patterns || [];
            if (!prefs.includes(signal_data.preferred_pattern)) prefs.push(signal_data.preferred_pattern);
            cpp.preferred_patterns = prefs.slice(-20);
          }
          cpp.repeated_approvals = approvals.slice(-30);
          cpp.confidence = updateConfidence(cpp.confidence || 0, weight, true);
          updates.correction_preference_profile = cpp;
          confScores.correction = cpp.confidence;
          break;
        }

        case "explicit_preference": {
          // Direct user-stated preference — highest weight
          const { domain, key, value } = signal_data;
          if (domain && key && value !== undefined) {
            const domainKey = `${domain}_profile`;
            const domainProfile = { ...(profile[domainKey] || {}) };
            domainProfile[key] = value;
            domainProfile.confidence = updateConfidence(domainProfile.confidence || 0, weight, true);
            updates[domainKey] = domainProfile;
            if (confScores[domain] !== undefined) confScores[domain] = domainProfile.confidence;
          }
          break;
        }

        case "session_behavior": {
          // Formation tracking
          const fp = { ...(profile.formation_profile || {}) };
          fp.engagement = updateConfidence(fp.engagement || 0, weight, true);
          if (signal_data.used_study) fp.scripture_interaction = updateConfidence(fp.scripture_interaction || 0, 0.08, true);
          if (signal_data.consecutive_days) {
            fp.consistency = Math.min(1, (signal_data.consecutive_days || 0) / 30);
          }
          fp.confidence = updateConfidence(fp.confidence || 0, weight, true);
          updates.formation_profile = fp;
          confScores.formation = fp.confidence;
          break;
        }
      }

      // Recalculate overall confidence
      const domainKeys = ["role", "input_preference", "preaching_mind", "study", "message_build", "doctrinal_sensitivity", "formation", "correction"];
      const vals = domainKeys.map(k => confScores[k] || 0);
      confScores.overall = +(vals.reduce((a: number, b: number) => a + b, 0) / vals.length).toFixed(3);
      updates.confidence_scores = confScores;

      const { error } = await supabase
        .from("adaptive_profiles")
        .update(updates)
        .eq("user_id", userId);

      if (error) throw error;

      return new Response(JSON.stringify({ ok: true, signal_type, weight, updated_domains: Object.keys(updates) }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ═══════════════════════════════════════════════════════════
    // ACTION: learn_from_corrections — bulk learn from correction_memory
    // ═══════════════════════════════════════════════════════════
    if (action === "learn_from_corrections") {
      const profile = await getOrCreateProfile();

      const { data: corrections } = await supabase
        .from("correction_memory")
        .select("*")
        .eq("user_id", userId)
        .eq("active", true)
        .order("created_at", { ascending: false })
        .limit(50);

      if (!corrections || corrections.length === 0) {
        return new Response(JSON.stringify({ ok: true, learned: 0 }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Analyze corrections with AI
      const correctionSummary = corrections.map(c => ({
        type: c.correction_type,
        text: c.correction_text?.slice(0, 200),
        pattern: c.preferred_pattern,
        engines: c.applicable_engines,
        is_approval: c.is_approval,
      }));

      const analysis = await callAI(apiKey,
        `You are the Adaptive Profile Analyzer for Ministry OS. Analyze these user corrections and extract profile updates.
Return JSON with these fields:
{
  "preaching_mind_updates": { "entry_pattern": null, "revelation_style": null, "concept_expansion_style": null, "governing_frameworks": [], "intensity_curve": null },
  "message_build_updates": { "preferred_output_type": null, "preferred_length": null, "structure_freedom": null },
  "avoided_patterns": [],
  "preferred_patterns": [],
  "doctrinal_strictness": null
}
Only set fields where you have clear evidence. Use null for uncertain fields.`,
        JSON.stringify(correctionSummary)
      );

      const updates_from_ai = safeJSON<any>(analysis, {});
      const profileUpdates: any = { profile_version: (profile.profile_version || 1) + 1 };
      const confScores = { ...(profile.confidence_scores || {}) };

      // Apply preaching mind updates
      if (updates_from_ai.preaching_mind_updates) {
        const pmp = mergeProfileDomain(
          profile.preaching_mind_profile || {},
          updates_from_ai.preaching_mind_updates,
          0.15
        );
        pmp.confidence = updateConfidence(pmp.confidence || 0, 0.12, true);
        profileUpdates.preaching_mind_profile = pmp;
        confScores.preaching_mind = pmp.confidence;
      }

      // Apply correction preferences
      const cpp = { ...(profile.correction_preference_profile || {}) };
      if (updates_from_ai.avoided_patterns?.length) {
        cpp.avoided_patterns = [...new Set([...(cpp.avoided_patterns || []), ...updates_from_ai.avoided_patterns])].slice(-20);
      }
      if (updates_from_ai.preferred_patterns?.length) {
        cpp.preferred_patterns = [...new Set([...(cpp.preferred_patterns || []), ...updates_from_ai.preferred_patterns])].slice(-20);
      }
      cpp.confidence = updateConfidence(cpp.confidence || 0, 0.15, true);
      profileUpdates.correction_preference_profile = cpp;
      confScores.correction = cpp.confidence;

      // Doctrinal sensitivity
      if (updates_from_ai.doctrinal_strictness) {
        const dsp = { ...(profile.doctrinal_sensitivity_profile || {}) };
        dsp.strictness = updates_from_ai.doctrinal_strictness;
        dsp.confidence = updateConfidence(dsp.confidence || 0.5, 0.1, true);
        profileUpdates.doctrinal_sensitivity_profile = dsp;
        confScores.doctrinal_sensitivity = dsp.confidence;
      }

      // Recalculate overall
      const domainKeys = ["role", "input_preference", "preaching_mind", "study", "message_build", "doctrinal_sensitivity", "formation", "correction"];
      confScores.overall = +(domainKeys.map(k => confScores[k] || 0).reduce((a: number, b: number) => a + b, 0) / domainKeys.length).toFixed(3);
      profileUpdates.confidence_scores = confScores;

      await supabase.from("adaptive_profiles").update(profileUpdates).eq("user_id", userId);

      return new Response(JSON.stringify({ ok: true, learned: corrections.length, updates: Object.keys(profileUpdates) }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ═══════════════════════════════════════════════════════════
    // ACTION: learn_from_history — analyze sermons/studies/notes
    // ═══════════════════════════════════════════════════════════
    if (action === "learn_from_history") {
      const profile = await getOrCreateProfile();

      // Gather history
      const [sermons, studies, notes] = await Promise.all([
        supabase.from("sermons").select("topic, scripture, tone, audience, content, created_at").eq("user_id", userId).order("created_at", { ascending: false }).limit(20),
        supabase.from("study_entries").select("study_mode, output_style, scripture_refs, tags, created_at").eq("user_id", userId).order("created_at", { ascending: false }).limit(20),
        supabase.from("notes").select("title, content, scripture_ref, created_at").eq("user_id", userId).order("created_at", { ascending: false }).limit(20),
      ]);

      const historyData = {
        sermons: (sermons.data || []).map(s => ({ topic: s.topic, scripture: s.scripture, tone: s.tone, audience: s.audience })),
        studies: (studies.data || []).map(s => ({ mode: s.study_mode, style: s.output_style, refs: s.scripture_refs })),
        notes_count: (notes.data || []).length,
      };

      if (historyData.sermons.length === 0 && historyData.studies.length === 0) {
        return new Response(JSON.stringify({ ok: true, learned: 0, message: "No history to learn from" }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const analysis = await callAI(apiKey,
        `Analyze this user's ministry history and extract adaptive profile patterns.
Return JSON:
{
  "role": "minister|teacher|student|believer",
  "input_preference": "topic|scripture|burden|notes",
  "study_depth": "simple|deep|teaching|preaching|devotional",
  "preferred_study_modes": [],
  "message_length": "short|medium|long",
  "structure_freedom": 0.5,
  "formation_engagement": 0.5
}`,
        JSON.stringify(historyData)
      );

      const learned = safeJSON<any>(analysis, {});
      const profileUpdates: any = { profile_version: (profile.profile_version || 1) + 1 };
      const confScores = { ...(profile.confidence_scores || {}) };

      if (learned.role) {
        const rp = { ...(profile.role_profile || {}) };
        rp.primary_role = learned.role;
        rp.confidence = updateConfidence(rp.confidence || 0.5, 0.1, true);
        profileUpdates.role_profile = rp;
        confScores.role = rp.confidence;
      }

      if (learned.input_preference) {
        const ip = { ...(profile.input_preference_profile || {}) };
        ip.preferred_start = learned.input_preference;
        ip.confidence = updateConfidence(ip.confidence || 0.3, 0.1, true);
        profileUpdates.input_preference_profile = ip;
        confScores.input_preference = ip.confidence;
      }

      if (learned.study_depth || learned.preferred_study_modes) {
        const sp = { ...(profile.study_profile || {}) };
        if (learned.study_depth) sp.depth = learned.study_depth;
        if (learned.preferred_study_modes) sp.preferred_modes = learned.preferred_study_modes;
        sp.confidence = updateConfidence(sp.confidence || 0.3, 0.1, true);
        profileUpdates.study_profile = sp;
        confScores.study = sp.confidence;
      }

      if (learned.message_length || learned.structure_freedom !== undefined) {
        const mbp = { ...(profile.message_build_profile || {}) };
        if (learned.message_length) mbp.preferred_length = learned.message_length;
        if (learned.structure_freedom !== undefined) mbp.structure_freedom = learned.structure_freedom;
        mbp.confidence = updateConfidence(mbp.confidence || 0.3, 0.1, true);
        profileUpdates.message_build_profile = mbp;
        confScores.message_build = mbp.confidence;
      }

      const domainKeys = ["role", "input_preference", "preaching_mind", "study", "message_build", "doctrinal_sensitivity", "formation", "correction"];
      confScores.overall = +(domainKeys.map(k => confScores[k] || 0).reduce((a: number, b: number) => a + b, 0) / domainKeys.length).toFixed(3);
      profileUpdates.confidence_scores = confScores;

      await supabase.from("adaptive_profiles").update(profileUpdates).eq("user_id", userId);

      return new Response(JSON.stringify({ ok: true, learned: historyData.sermons.length + historyData.studies.length, updates: Object.keys(profileUpdates) }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ═══════════════════════════════════════════════════════════
    // ACTION: get_voice_leaning — compute Voice Leaning Decision Object
    // ═══════════════════════════════════════════════════════════
    if (action === "get_voice_leaning") {
      const profile = await getOrCreateProfile();
      const conf = profile.confidence_scores || {};
      const pmp = profile.preaching_mind_profile || {};
      const cpp = profile.correction_preference_profile || {};
      const vp_res = await supabase.from("voice_profiles").select("overall_confidence, confidence_stage, total_uploads_analyzed").eq("user_id", userId).maybeSingle();
      const vp = vp_res.data;
      const gap_res = await supabase.from("voice_gap_profiles").select("development_mode, gap_confidence_scores").eq("user_id", userId).maybeSingle();
      const gap = gap_res.data;

      // Compute composite evidence score (0-1)
      const voiceConf = (vp?.overall_confidence || 0) / 100;
      const adaptiveConf = conf.overall || 0;
      const preachingMindConf = conf.preaching_mind || 0;
      const correctionConf = conf.correction || 0;
      const interactions = profile.total_interactions || 0;
      const uploads = vp?.total_uploads_analyzed || 0;

      const evidenceScore = Math.min(1, (
        voiceConf * 0.35 +
        preachingMindConf * 0.25 +
        adaptiveConf * 0.15 +
        correctionConf * 0.15 +
        Math.min(1, interactions / 50) * 0.05 +
        Math.min(1, uploads / 5) * 0.05
      ));

      // Determine leaning level
      let leaningLevel: string;
      let leaningStrength: number;
      if (evidenceScore >= 0.75) {
        leaningLevel = "locked";
        leaningStrength = 0.95;
      } else if (evidenceScore >= 0.55) {
        leaningLevel = "high";
        leaningStrength = 0.80;
      } else if (evidenceScore >= 0.35) {
        leaningLevel = "moderate";
        leaningStrength = 0.55;
      } else {
        leaningLevel = "low";
        leaningStrength = 0.25;
      }

      // Compute per-dimension enforcement levels (0-1)
      const enforce = (base: number, domainConf: number) => Math.min(1, base * (0.5 + domainConf * 0.5));

      const voiceLeaning = {
        evidence_score: +evidenceScore.toFixed(3),
        leaning_level: leaningLevel,
        leaning_strength: leaningStrength,
        enforcement: {
          entry_pattern: enforce(leaningStrength, preachingMindConf),
          reasoning_style: enforce(leaningStrength, preachingMindConf),
          cadence: enforce(leaningStrength, voiceConf),
          confrontation_pressure: enforce(leaningStrength, voiceConf),
          spoken_feel: enforce(leaningStrength, voiceConf),
          concept_dwelling: enforce(leaningStrength, preachingMindConf),
          application_timing: enforce(leaningStrength, preachingMindConf),
          revelation_style: enforce(leaningStrength, preachingMindConf),
          generic_fallback_suppression: leaningLevel === "locked" ? 0.95 : leaningLevel === "high" ? 0.75 : leaningLevel === "moderate" ? 0.45 : 0.15,
        },
        suppress_defaults: leaningLevel === "high" || leaningLevel === "locked",
        suppress_list: leaningStrength >= 0.55 ? [
          "overly_polished_prose",
          "soft_devotional_phrasing",
          "broad_preacher_language",
          "generic_sermon_transitions",
          "excessive_smoothing",
          "safe_generalized_encouragement",
        ] : [],
        sources: {
          voice_profile_confidence: voiceConf,
          adaptive_confidence: adaptiveConf,
          preaching_mind_confidence: preachingMindConf,
          correction_confidence: correctionConf,
          total_interactions: interactions,
          total_uploads: uploads,
          development_mode: gap?.development_mode || "unknown",
        },
      };

      return new Response(JSON.stringify({ ok: true, voice_leaning: voiceLeaning }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ═══════════════════════════════════════════════════════════
    // ACTION: get_summary — simplified profile for UI
    // ═══════════════════════════════════════════════════════════
    if (action === "get_summary") {
      const profile = await getOrCreateProfile();
      const conf = profile.confidence_scores || {};
      const pmp = profile.preaching_mind_profile || {};
      const sp = profile.study_profile || {};
      const rp = profile.role_profile || {};
      const mbp = profile.message_build_profile || {};
      const fp = profile.formation_profile || {};

      const summary = {
        role: rp.primary_role || "general",
        preaching_style: pmp.entry_pattern || "not yet learned",
        study_depth: sp.depth || "simple",
        preferred_output: mbp.preferred_output_type || "full_sermon",
        growth_trajectory: fp.growth_trajectory || "unknown",
        overall_confidence: conf.overall || 0,
        total_interactions: profile.total_interactions || 0,
        domains: {
          role: { value: rp.primary_role, confidence: conf.role || 0 },
          preaching_mind: { value: pmp.entry_pattern || "learning", confidence: conf.preaching_mind || 0 },
          study: { value: sp.depth, confidence: conf.study || 0 },
          message_build: { value: mbp.preferred_output_type, confidence: conf.message_build || 0 },
          formation: { value: fp.growth_trajectory, confidence: conf.formation || 0 },
          correction: { value: `${(profile.correction_preference_profile?.avoided_patterns || []).length} avoided`, confidence: conf.correction || 0 },
        },
      };

      return new Response(JSON.stringify({ ok: true, summary }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    throw new Error(`Unknown action: ${action}`);
  } catch (err) {
    console.error("[ADAPTIVE-PROFILE]", (err as Error).message);
    return new Response(JSON.stringify({ ok: false, error: (err as Error).message }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
}));
