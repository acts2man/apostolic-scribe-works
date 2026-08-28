/**
 * Ministry OS — Unified Internal Schema Layer
 * 
 * Every AI engine in the orchestration pipeline reads and writes
 * structured objects defined here. No engine relies on raw text
 * after the Input Normalizer.
 */

// ─── Enums / Literal Unions ────────────────────────────────────

export type InputType =
  | 'topic'
  | 'scripture'
  | 'burden'
  | 'voice_note'
  | 'notes'
  | 'previous_message'
  | 'study_output'
  | 'victory_entry'
  | 'refinement_request';

export type UserGoal =
  | 'sermon'
  | 'outline'
  | 'study'
  | 'insight'
  | 'victory'
  | 'rewrite'
  | 'refine'
  | 'teaching'
  | 'altar_call';

export type EntryPattern =
  | 'context_first'
  | 'revelation_first'
  | 'doctrine_first'
  | 'story_first'
  | 'tension_first';

export type RevelationStyle =
  | 'parallel_systems'
  | 'law_principle'
  | 'contrast'
  | 'progressive_unveiling'
  | 'doctrinal_synthesis'
  | 'analogy_chain';

export type ConceptExpansionStyle =
  | 'deepen_single_concept'
  | 'multi_point_progression'
  | 'repeated_reinforcement'
  | 'structure_based_expansion'
  | 'law_based_expansion';

export type InterpretiveHabit =
  | 'define_terms'
  | 'cross_connect_scriptures'
  | 'context_to_doctrine'
  | 'doctrine_to_formation'
  | 'governing_law_detection'
  | 'identity_centered_reading';

export type ApplicationLogic =
  | 'confrontation'
  | 'diagnosis'
  | 'identity_shift'
  | 'exhortation'
  | 'invitation'
  | 'practical_structure';

export type GoverningFramework =
  | 'seed_harvest'
  | 'root_fruit'
  | 'source_flow'
  | 'architecture_structure'
  | 'cause_effect'
  | 'corruption_formation'
  | 'hidden_manifested'
  | 'connection_production';

export type IntensityCurve =
  | 'slow_progressive'
  | 'wave_build'
  | 'steady_teaching'
  | 'late_climax'
  | 'early_surge';

export type OutputType =
  | 'opening_only'
  | 'outline'
  | 'message_skeleton'
  | 'full_sermon'
  | 'teaching_lesson'
  | 'altar_call';

export type SectionType =
  | 'opening'
  | 'context'
  | 'tension'
  | 'revelation'
  | 'application'
  | 'prophetic_build'
  | 'altar_call'
  | 'closing_exhortation';

export type DoctrinalIssueType =
  | 'trinitarian_drift'
  | 'generic_christian_language'
  | 'context_violation'
  | 'lexical_overreach'
  | 'shallow_interpretation'
  | 'doctrinal_ambiguity'
  | 'formation_missing';

export type DoctrinalSeverity = 'critical' | 'major' | 'minor' | 'note';

export type BenchmarkCategory =
  | 'verse_insight'
  | 'doctrinal_explanation'
  | 'opening'
  | 'burden_interpretation'
  | 'message_skeleton'
  | 'study_output';

export type ArtifactType =
  | 'opening'
  | 'insight'
  | 'study'
  | 'message_section'
  | 'doctrinal_output'
  | 'full_sermon';

export type CorrectionErrorType =
  | 'generic_entry'
  | 'wrong_thinking_pattern'
  | 'theological_drift'
  | 'too_shallow'
  | 'missed_framework'
  | 'wrong_intensity'
  | 'wrong_transition'
  | 'not_my_voice';

// ─── Schema 1 — CanonicalInput ─────────────────────────────────

export interface CanonicalInputMetadata {
  title?: string;
  audience?: string;
  requested_output_type?: OutputType;
  source_feature?: string;
  language?: string;
}

export interface CanonicalInput {
  schema_name: 'CanonicalInput';
  version: string;
  input_id: string;
  user_id: string;
  session_id: string;
  timestamp: string;
  input_type: InputType;
  raw_text: string;
  cleaned_text: string;
  scripture_refs: string[];
  user_goal: UserGoal;
  source_context: string;
  metadata: CanonicalInputMetadata;
}

// ─── Schema 2 — MeaningExtraction ──────────────────────────────

export interface MeaningExtraction {
  schema_name: 'MeaningExtraction';
  version: string;
  input_id: string;
  explicit_burden: string;
  implicit_burden: string;
  governing_concept: string;
  main_tension: string;
  doctrinal_center: string;
  formation_goal: string;
  audience_need: string;
  suggested_direction: string;
  burden_confidence: number;
  tension_confidence: number;
  doctrinal_center_confidence: number;
  formation_goal_confidence: number;
}

// ─── Schema 3 — PreachingMindProfile ───────────────────────────

export interface PreachingMindConfidenceScores {
  entry_pattern: number;
  revelation_style: number;
  concept_expansion_style: number;
  interpretive_habits: number;
  application_logic: number;
  governing_frameworks: number;
  intensity_curve: number;
  transition_style: number;
  closing_style: number;
}

export interface PreachingMindProfile {
  schema_name: 'PreachingMindProfile';
  version: string;
  user_id: string;
  entry_pattern: EntryPattern;
  revelation_style: RevelationStyle;
  concept_expansion_style: ConceptExpansionStyle;
  interpretive_habits: InterpretiveHabit[];
  application_logic: ApplicationLogic[];
  governing_frameworks: GoverningFramework[];
  intensity_curve: IntensityCurve;
  transition_style: string;
  closing_style: string;
  confidence_scores: PreachingMindConfidenceScores;
}

// ─── Schema 4 — ScriptureContext ───────────────────────────────

export interface KeyTermEntry {
  term: string;
  language: string;
  transliteration: string;
  lexical_range: string;
  contextual_meaning: string;
  notes: string;
}

export interface ScriptureContext {
  schema_name: 'ScriptureContext';
  version: string;
  input_id: string;
  primary_passage: string;
  immediate_context: string;
  chapter_flow: string;
  book_purpose_relevance: string;
  key_terms: KeyTermEntry[];
  contextual_meaning_notes: string;
  supporting_scriptures: string[];
  historical_context: string;
  narrative_or_argument_flow: string;
}

// ─── Schema 5 — RevelationProfile ──────────────────────────────

export interface RevelationProfile {
  schema_name: 'RevelationProfile';
  version: string;
  input_id: string;
  governing_truth: string;
  deepest_tension: string;
  what_god_is_revealing: string;
  what_this_produces: string;
  what_shallow_readings_miss: string;
  broader_scriptural_witness: string;
  formation_emphasis: string;
  challenged_assumptions: string[];
}

// ─── Schema 6 — MessageArchitecture ────────────────────────────

export interface MovementEntry {
  movement_id: string;
  title: string;
  purpose: string;
  revelation_goal: string;
  application_goal: string;
  supporting_scriptures: string[];
  transition_intent: string;
}

export interface MessageArchitecture {
  schema_name: 'MessageArchitecture';
  version: string;
  input_id: string;
  title_options: string[];
  thesis: string;
  opening_strategy: string;
  movements: MovementEntry[];
  response_direction: string;
  altar_direction: string;
  output_type: OutputType;
}

// ─── Schema 7 — StudyOutput ────────────────────────────────────

export interface KeyWordInsight {
  word: string;
  language: string;
  transliteration: string;
  pronunciation: string;
  lexical_meaning: string;
  contextual_meaning: string;
  why_it_matters: string;
  deeper_implication: string;
}

export interface CrossReference {
  reference: string;
  category: string;
  relevance_summary: string;
  verse_text: string;
}

export interface TopicalChain {
  chain_title: string;
  linked_verses: string[];
  progression_explanation: string;
  final_takeaway: string;
}

export interface StudyOutput {
  schema_name: 'StudyOutput';
  version: string;
  input_id: string;
  passage_reference: string;
  big_picture_summary: string;
  governing_truth: string;
  deepest_tension: string;
  what_god_is_revealing: string;
  what_this_text_is_producing_in_the_believer: string;
  formation_goal: string;
  key_word_insights: KeyWordInsight[];
  cross_references: CrossReference[];
  doctrinal_focus: string;
  topical_chains: TopicalChain[];
}

// ─── Schema 8 — DraftOutput ────────────────────────────────────

export interface DraftSection {
  section_type: SectionType;
  heading: string;
  content: string;
}

export interface DraftOutput {
  schema_name: 'DraftOutput';
  version: string;
  input_id: string;
  draft_type: OutputType;
  title: string;
  thesis: string;
  sections: DraftSection[];
  raw_draft_text: string;
}

// ─── Schema 9 — DoctrinalReview ────────────────────────────────

export interface DoctrinalIssue {
  issue_type: DoctrinalIssueType;
  severity: DoctrinalSeverity;
  description: string;
  recommended_fix: string;
}

export interface DoctrinalReview {
  schema_name: 'DoctrinalReview';
  version: string;
  input_id: string;
  high_sensitivity_triggered: boolean;
  issues_found: DoctrinalIssue[];
  revised_doctrinal_notes: string;
  approved_for_voice_realization: boolean;
}

// ─── Schema 10 — VoiceRealization ──────────────────────────────

export interface VoiceControls {
  declarative_strength: number;
  repetition_density: number;
  transition_style: string;
  intensity_curve: IntensityCurve;
  opening_posture: string;
  closing_posture: string;
}

export interface VoiceRealization {
  schema_name: 'VoiceRealization';
  version: string;
  input_id: string;
  user_id: string;
  voice_controls: VoiceControls;
  final_text: string;
  voice_alignment_notes: string;
}

// ─── Schema 11 — BenchmarkRecord ───────────────────────────────

export interface BenchmarkReasoningNotes {
  governing_truth: string;
  doctrinal_center: string;
  why_it_is_correct: string;
  common_wrong_readings: string[];
}

export interface BenchmarkRecord {
  schema_name: 'BenchmarkRecord';
  version: string;
  benchmark_id: string;
  title: string;
  category: BenchmarkCategory;
  scripture_refs: string[];
  topic_tags: string[];
  gold_standard_text: string;
  reasoning_notes: BenchmarkReasoningNotes;
  applies_to_engines: string[];
}

// ─── Schema 12 — CorrectionRecord ──────────────────────────────

export interface CorrectionRecord {
  schema_name: 'CorrectionRecord';
  version: string;
  correction_id: string;
  user_id: string;
  input_id: string;
  artifact_type: ArtifactType;
  error_type: CorrectionErrorType;
  feedback: string;
  preferred_pattern: string;
  applies_to_engines: string[];
  confidence: number;
  created_at: string;
}

// ─── Schema 13 — OutputEvaluation ──────────────────────────────

export interface EvaluationScores {
  text_fidelity: number;
  doctrinal_integrity: number;
  revelation_depth: number;
  thinking_pattern_accuracy: number;
  opening_accuracy: number;
  voice_alignment: number;
  usefulness: number;
}

export interface OutputEvaluation {
  schema_name: 'OutputEvaluation';
  version: string;
  input_id: string;
  artifact_type: ArtifactType;
  scores: EvaluationScores;
  summary_notes: string;
  recommended_revisions: string[];
}

// ─── Schema 14 — Recursive Reasoning Types ────────────────────

export type SelfChallengeOutcome = 'APPROVE' | 'DEEPEN' | 'RECHECK' | 'RED_FLAG';

export interface SelfChallengeResult {
  outcome: SelfChallengeOutcome;
  reason: string;
  target_engine: string | null;
  details: string;
}

export interface StressTestResult {
  test_type: 'structural' | 'revelation' | 'doctrinal' | 'thinking_pattern';
  passed: boolean;
  score: number;
  issues: string[];
  rerun_engine: string | null;
}

export interface RecursionHistoryEntry {
  cycle: number;
  trigger_engine: string;
  target_engine: string;
  reason: string;
  outcome: SelfChallengeOutcome;
  timestamp: number;
}

// ─── Schema 15a — GovernanceDecision ──────────────────────────

export type RequestClass =
  | 'simple_generation'
  | 'deep_reasoning'
  | 'doctrinally_sensitive'
  | 'voice_sensitive'
  | 'session_continuation'
  | 'correction_heavy'
  | 'low_confidence_input';

export type ReasoningDepthMode = 'fast' | 'standard' | 'deep' | 'high_integrity';

export type SelfChallengeIntensity = 'light' | 'standard' | 'aggressive';

export interface GovernanceRiskScores {
  doctrinal_drift_risk: number;
  shallow_reading_risk: number;
  genericity_risk: number;
  opening_mismatch_risk: number;
  thinking_pattern_mismatch: number;
  session_drift_risk: number;
}

export interface GovernanceDecision {
  schema_name: 'GovernanceDecision';
  version: string;
  request_classes: RequestClass[];
  reasoning_depth_mode: ReasoningDepthMode;
  selected_engines: string[];
  skipped_engines: string[];
  benchmark_required: boolean;
  high_sensitivity_required: boolean;
  recursion_allowed: boolean;
  recursion_intensity: number;
  self_challenge_intensity: SelfChallengeIntensity;
  clarification_needed: boolean;
  clarification_reason: string | null;
  session_priority: 'session' | 'profile' | 'balanced';
  risk_scores: GovernanceRiskScores;
  execution_path: string[];
  model_override: string | null;
}

// ─── Schema 15 — EnginePayload (Master Pipeline State) ─────────

export interface EnginePayload {
  schema_name: 'EnginePayload';
  version: string;
  canonical_input: CanonicalInput | null;
  meaning_extraction: MeaningExtraction | null;
  preaching_mind_profile: PreachingMindProfile | null;
  scripture_context: ScriptureContext | null;
  revelation_profile: RevelationProfile | null;
  message_architecture: MessageArchitecture | null;
  study_output: StudyOutput | null;
  draft_output: DraftOutput | null;
  doctrinal_review: DoctrinalReview | null;
  voice_realization: VoiceRealization | null;
  output_evaluation: OutputEvaluation | null;
  // Governance decision
  governance: GovernanceDecision | null;
  // Recursive reasoning metadata
  recursion_count: number;
  recursion_history: RecursionHistoryEntry[];
  self_challenge_results: SelfChallengeResult[];
  stress_test_results: StressTestResult[];
  rerun_flags: string[];
  blocked_output_reasons: string[];
  max_recursion_threshold: number;
  // Live Session Awareness
  live_session_state: LiveSessionState | null;
  session_drift_flags: string[];
  session_correction_priority: any[];
}

// ─── Schema 16 — LiveSessionState ─────────────────────────────

export type SessionType =
  | 'sermon_build'
  | 'study_session'
  | 'notes_to_message'
  | 'doctrinal_refinement'
  | 'smart_insight_refinement'
  | 'victory_guidance';

export interface LiveSessionState {
  session_id: string;
  session_type: SessionType;
  active_burden: string | null;
  active_scripture_refs: string[];
  current_goal: string | null;
  established_governing_truth: string | null;
  established_main_tension: string | null;
  established_doctrinal_center: string | null;
  established_formation_goal: string | null;
  accepted_patterns: any[];
  rejected_patterns: any[];
  current_message_direction: Record<string, any>;
  current_study_direction: Record<string, any>;
  correction_history: any[];
  session_confidence: Record<string, number>;
  drift_flags: any[];
  turn_count: number;
}

// ─── Schema 17 — ContrastivePair ──────────────────────────────

export type ContrastiveCategory =
  | 'opening'
  | 'reasoning'
  | 'revelation_depth'
  | 'doctrine'
  | 'user_fit'
  | 'study_output'
  | 'structure'
  | 'application'
  | 'voice_alignment';

export type ContrastiveSourceType =
  | 'user_corrected'
  | 'benchmark_derived'
  | 'evaluator_derived'
  | 'admin_curated'
  | 'correction_memory_derived';

export interface ContrastivePair {
  schema_name: 'ContrastivePair';
  version: string;
  contrast_id: string;
  category: ContrastiveCategory;
  title: string;
  scripture_refs: string[];
  positive_example: string;
  negative_example: string;
  why_positive_is_better: string;
  why_negative_fails: string;
  key_difference_tags: string[];
  applies_to_engines: string[];
  confidence: number;
  source_type: ContrastiveSourceType;
}

// ─── Factory Helpers ───────────────────────────────────────────

export const SCHEMA_VERSION = '1.0.0';

export function createEnginePayload(): EnginePayload {
  return {
    schema_name: 'EnginePayload',
    version: SCHEMA_VERSION,
    canonical_input: null,
    meaning_extraction: null,
    preaching_mind_profile: null,
    scripture_context: null,
    revelation_profile: null,
    message_architecture: null,
    study_output: null,
    draft_output: null,
    doctrinal_review: null,
    voice_realization: null,
    output_evaluation: null,
    governance: null,
    recursion_count: 0,
    recursion_history: [],
    self_challenge_results: [],
    stress_test_results: [],
    rerun_flags: [],
    blocked_output_reasons: [],
    max_recursion_threshold: 3,
    live_session_state: null,
    session_drift_flags: [],
    session_correction_priority: [],
  };
}

export function createCanonicalInput(partial: Partial<CanonicalInput> & Pick<CanonicalInput, 'input_id' | 'user_id' | 'raw_text'>): CanonicalInput {
  return {
    schema_name: 'CanonicalInput',
    version: SCHEMA_VERSION,
    session_id: '',
    timestamp: new Date().toISOString(),
    input_type: 'topic',
    cleaned_text: partial.raw_text,
    scripture_refs: [],
    user_goal: 'sermon',
    source_context: '',
    metadata: {},
    ...partial,
  };
}
