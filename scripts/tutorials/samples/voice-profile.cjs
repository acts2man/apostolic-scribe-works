// A sample voice profile for the tutorials (2026-12-14). Same shape as analyze-voice saves (the field
// list was read from production on 2026-12-14 — names and types only, no one's values). The content
// is written for the sample preacher, in the style CLAUDE.md records under "Voice DNA" and
// "Preaching Mind Engine": context-first entry, one governing law dwelt in, diagnostic before
// encouraging, drumbeat repetition, ellipses for breath, declarative power statements.
const S = 84;
module.exports = {
  ok: true, exists: true,
  overall_confidence: 78, confidence_stage: 'strong', total_uploads_analyzed: 10, total_words_analyzed: 42000,
  category_confidence: { opening_style: 'strong', burden_pattern: 'strong', revelation_style: 'strong', scripture_handling: 'strong', transition_style: 'moderate', application_style: 'strong', intensity_curve: 'strong', altar_call: 'strong', signature_language: 'strong', structural: 'strong', theological: 'strong' },
  core_identity: {
    dominant_opening: 'the setting of the text — where the people are, and what the moment costs them',
    primary_burdens: ['people working for God without staying connected to Him', 'a church that measures itself by activity instead of fruit'],
    revelation_method: 'one governing law, unveiled a layer at a time',
    scripture_approach: 'context first, then the principle the text establishes',
    application_approach: 'diagnosis before encouragement',
    intensity_pattern: 'a slow build that peaks in the revelation and again at the altar',
    altar_style: 'invitation that returns to the opening burden',
    audience_position: 'pastor speaking to his own house',
    vocabulary_level: 'plain and direct, King James in the scripture',
  },
  structural_profile: {
    opening_style: { dominant_pattern: 'context_first', observed_patterns: ['sets the scene in the text', 'names what the moment costs', 'turns to the room with "say it with me"'], audience_connection_method: 'direct address after the setting', typical_warmup_length: 'two to three short paragraphs', confidence_score: S },
    transition_style: { dominant_pattern: 'question_hinge', observed_patterns: ['turns on a question', '"Now here is where it presses on us"', 'restates the law before moving'], section_linking_method: 'each section answers the question the last one raised', transition_smoothness: 'deliberate, with a pause', confidence_score: 76 },
    intensity_curve: { dominant_pattern: 'wave', observed_patterns: ['quiet open', 'pressure in the tension', 'peak at the revelation', 'second peak at the altar'], opening_energy: 'calm, observational', peak_placement: 'revelation and altar', deceleration_style: 'slows before the call', wave_description: 'builds, releases, builds again', confidence_score: 82 },
  },
  tone_profile: { warmth: 7, urgency: 8, directness: 9, tenderness: 6, confrontation: 7, tone_family: 'pastoral prophetic', posture: 'shepherd who confronts', delivery: 'measured, then pressing', audience_position: 'inside the room, not above it', confidence_score: 80 },
  theme_map: { revelation_style: { observed_methods: ['law and principle', 'root and fruit', 'progressive unveiling'] } },
  application_style: { dominant_approach: 'internal diagnosis', observed_approaches: ['asks the room a question it cannot dodge', 'identity before behaviour', 'names the counterfeit', 'gives the next step'], listener_experience: 'searched, then lifted', pressure_method: 'questions in sequence', pronoun_tendency: 'you, then we', confidence_score: S },
  altar_call_profile: { has_altar_content: true, dominant_style: 'return to the burden', draw_method: 'invitation with a picture', burden_revisited: 'yes — the opening image comes back', deceleration_before_call: 'yes', categories_addressed: 'the disconnected, the weary, the busy', observed_patterns: ['slows the pace', 'repeats the key line', 'names who should come'], confidence_score: 80 },
  phrasebook: { vocabulary_level: 'plain', audience_address_patterns: ['Say it with me', 'Somebody in this room', 'Hear me'], emerging_phrases: ['connection comes before production', 'the life is in the vine', 'this is what it is'], phrases_to_avoid: ['we tend to', 'it is possible that', 'in today’s world'], verified_phrases: [], confidence_score: 81 },
  preaching_mind: {
    entry_pattern: { dominant_pattern: 'context_first', how_burden_enters: 'You enter through the setting of the text — where the people are and what the moment costs them — and the burden surfaces from inside that scene, never from a general statement.', observed_patterns: ['scene before statement', 'names the cost', 'question to the room'], confidence_score: 86 },
    revelation_development: { dominant_method: 'law_and_principle', how_truth_unfolds: 'Truth unfolds one layer at a time. You state the law the text establishes, then return to it from a new angle until the room sees it whole.', observed_methods: ['law and principle', 'parallel systems', 'progressive unveiling'], confidence_score: 84 },
    concept_expansion: { dominant_style: 'dwell_deep', expansion_method: 'You stay inside one idea and expand it before moving on — rarely more than one governing truth in a message.', dwell_time: 'long', observed_styles: ['stays with one image', 'restates from new angles'], confidence_score: 83 },
    interpretive_habit: { dominant_approach: 'context_to_doctrine', scripture_reasoning: 'You read a verse in its setting first, connect it to the verses around it, then name the principle it governs.', observed_approaches: ['connects verses', 'identifies governing laws', 'context before doctrine'], confidence_score: 82 },
    burden_framing: { dominant_frame: 'diagnosis', how_burden_crystallizes: 'The burden is framed as a diagnosis: what is actually wrong underneath what looks fine.', observed_frames: ['busy but disconnected', 'leaves without life'], confidence_score: 80 },
    application_logic: { dominant_method: 'identity_shift', how_truth_becomes_personal: 'Application asks who you are before what you do — a shift of identity, then a confrontation, then a step.', observed_methods: ['identity shift', 'internal diagnosis', 'confrontation'], confidence_score: 81 },
    governing_metaphors: { dominant_framework: 'root_and_fruit', how_systems_are_used: 'You reason with laws of nature that govern the spirit — seed and harvest, root and fruit, source and flow.', recurring_frameworks: [{ framework: 'seed_and_harvest' }, { framework: 'root_and_fruit' }, { framework: 'source_and_flow' }, { framework: 'cause_and_effect' }], confidence_score: 85 },
  },
  cadence_profile: {
    sentence_rhythm: { dominant_rhythm: 'wave', avg_sentence_length: 'short to medium', short_long_ratio: 'more short than long', impact_shortening: true, flowing_layered: true, variation_frequency: 'often', micro_patterns: ['three short lines, then one long', 'ellipsis before the turn'], confidence_score: 84 },
    repetition_mechanics: { repetition_frequency: 'frequent', repetition_purpose: 'conviction', repetition_type: 'drumbeat', escalation_pattern: 'each return a little stronger', spacing: 'close together at the peak', observed_patterns: ['repeats the governing line', '"Stay."'], confidence_score: 86 },
    clause_stacking: { uses_multi_clause: true, stacking_style: 'builds three, releases one', typical_stack_depth: 'three', long_to_short_shift: true, observed_patterns: ['not in the nation… not in the building… in Him'], confidence_score: 78 },
    emphasis_placement: { emphasis_position: 'end of the sentence', emphasis_style: 'declarative', declarative_frequency: 'high at section peaks', emphasis_interaction_with_repetition: 'the repeated line carries the emphasis', observed_patterns: ['power statement at the peak', '"This is what it is."'], confidence_score: 83 },
    pressure_curve: { build_method: 'questions in sequence', paragraph_build: 'short lines tighten', section_pattern: 'pressure peaks late in each section', release_style: 'a plain declarative line', observed_patterns: ['tightens, then releases'], confidence_score: 82 },
    transition_cadence: { dominant_shift_type: 'pause and question', pacing_at_transitions: 'slows', transition_feel: 'deliberate', observed_patterns: ['"Now here is where…"'], confidence_score: 76 },
    delivery_mode_shifts: { dominant_mode: 'teaching to exhortation', detected_modes: ['teaching', 'diagnosis', 'exhortation', 'invitation'], observed_sequences: ['teach → diagnose → exhort'], shift_frequency: 'two to three per message', shift_triggers: 'the revelation line', confidence_score: 79 },
    pacing_control: { dwell_tendency: 'long on the key image', payoff_delay: 'holds the answer back', slowdown_triggers: 'before the altar', speedup_triggers: 'in the tension', observed_patterns: ['breath before the payoff'], confidence_score: 80 },
  },
  delivery_variation: {}, upload_guidance: [], analysis_log: [],
};
