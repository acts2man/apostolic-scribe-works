// Payload shapes returned by the Verse Reference edge functions.
// Moved verbatim out of pages/StudyTools.tsx (P2) — unchanged.

export interface DoctrinalPayload {
  doctrinal_insight: string;
  theological_meaning: string;
  preaching_points: string[];
  commentary: string;
}

export interface TopicalChainsPayload {
  topical_chains: { theme: string; summary: string; scriptures: string[]; progression_note?: string }[];
}

export interface WordChainPayload {
  word: {
    english: string;
    original?: string;
    transliteration?: string;
    strongs_number?: string;
    total_occurrences?: number;
  };
  occurrences: {
    era: string;
    reference: string;
    verse_text_kjv: string;
    usage_here: string;
    adds_to_meaning: string;
  }[];
  full_picture: {
    across_usages: string;
    theological_significance: string;
    changes_how_you_read_origin: string;
  };
}

export interface DoctrineTimelineEntry {
  reference: string;
  verse_text_kjv: string;
  establishes?: string;
  develops?: string;
  fulfills?: string;
}

export interface DoctrineTimelinePayload {
  doctrine_identified: string;
  ot_foundation: DoctrineTimelineEntry[];
  progressive_development: DoctrineTimelineEntry[];
  nt_fulfillment: DoctrineTimelineEntry[];
  formation_implication: string;
  apostolic_significance: string;
}

export interface TranslationComparePayload {
  primary: { label: string; text: string };
  comparisons: { label: string; abbreviation: string; text: string }[];
  word_differences: {
    kjv_word: string;
    other_renderings: { translation: string; rendering: string }[];
    original_word?: string;
    original_transliteration?: string;
    more_accurate?: string;
    explanation: string;
    doctrinal_impact?: string;
  }[];
  verdict: {
    best_preserves_meaning: string;
    weakens_doctrine?: string;
    why_kjv_preferred: string;
  };
}

export interface PerspectivesPayload {
  historical_church?: {
    summary?: string;
    fathers?: { name: string; century?: string; view: string }[];
  };
  reformation?: {
    summary?: string;
    points?: string[];
  };
  evangelical_protestant?: {
    summary?: string;
    agreements?: string[];
    differences_from_apostolic?: string[];
  };
  apostolic_analysis?: {
    interpretation?: string;
    consistency?: {
      original_language?: string;
      historical_context?: string;
      progressive_revelation?: string;
      full_counsel?: string;
    };
    what_others_miss?: string;
  };
  formation_question?: string;
}

