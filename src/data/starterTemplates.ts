/**
 * Starter Style Templates for users without an established voice profile.
 * These provide baseline preaching behavior until enough sermon data exists.
 */

export interface StarterTemplate {
  key: string;
  label: string;
  description: string;
  profile: {
    opening_style: string;
    burden_tendency: string[];
    scripture_handling: string;
    revelation_style: string;
    application_posture: string;
    intensity_curve: string;
    transition_style: string;
    closing_style: string;
    tone_family: string;
  };
}

export const STARTER_TEMPLATES: StarterTemplate[] = [
  {
    key: "doctrinal_revelatory",
    label: "Doctrinal / Revelatory",
    description: "Truth-driven messages that uncover what scripture is really saying. Builds through doctrine toward spiritual insight.",
    profile: {
      opening_style: "doctrinal-first",
      burden_tendency: ["doctrine", "identity", "transformation"],
      scripture_handling: "doctrinal synthesis",
      revelation_style: "doctrinal unpacking",
      application_posture: "identity-centered",
      intensity_curve: "slow progressive",
      transition_style: "doctrinal pivots",
      closing_style: "faith activation",
      tone_family: "revelatory",
    },
  },
  {
    key: "pastoral_encouraging",
    label: "Pastoral / Encouraging",
    description: "Warm, shepherding messages that comfort and strengthen. Meets people where they are with grace and direction.",
    profile: {
      opening_style: "context-first",
      burden_tendency: ["restoration", "encouragement", "faith"],
      scripture_handling: "one anchor text + support",
      revelation_style: "practical truth exposure",
      application_posture: "pastoral",
      intensity_curve: "wave-based",
      transition_style: "smooth narrative",
      closing_style: "reflective invitation",
      tone_family: "pastoral",
    },
  },
  {
    key: "teaching_expository",
    label: "Teaching / Expository",
    description: "Methodical, scripture-centered teaching that walks through the text and draws out principles for living.",
    profile: {
      opening_style: "scripture-first",
      burden_tendency: ["doctrine", "faith", "holiness"],
      scripture_handling: "expository",
      revelation_style: "concept unfolding",
      application_posture: "instructional",
      intensity_curve: "steady teaching",
      transition_style: "question-led",
      closing_style: "reflective invitation",
      tone_family: "teaching-heavy",
    },
  },
  {
    key: "evangelistic_direct",
    label: "Evangelistic / Direct",
    description: "Bold, salvation-focused messages that confront sin and call for response. Clear on the gospel, urgent in delivery.",
    profile: {
      opening_style: "tension-first",
      burden_tendency: ["conviction", "faith", "transformation"],
      scripture_handling: "one anchor text + support",
      revelation_style: "contrast-based revelation",
      application_posture: "confrontational",
      intensity_curve: "early intensity",
      transition_style: "contrast turns",
      closing_style: "direct altar call",
      tone_family: "exhortational",
    },
  },
  {
    key: "prophetic_high_intensity",
    label: "Prophetic / High-Intensity",
    description: "Spiritually charged messages with strong urgency. Builds toward confrontation and breakthrough.",
    profile: {
      opening_style: "tension-first",
      burden_tendency: ["warfare", "holiness", "conviction", "identity"],
      scripture_handling: "multiple woven texts",
      revelation_style: "hidden-meaning discovery",
      application_posture: "confrontational",
      intensity_curve: "wave-based",
      transition_style: "declarative turns",
      closing_style: "confrontational to invitation",
      tone_family: "prophetic",
    },
  },
  {
    key: "narrative_story_driven",
    label: "Narrative / Story-Driven",
    description: "Messages built around stories — biblical narratives, real-life illustrations — that draw the listener into truth.",
    profile: {
      opening_style: "story-first",
      burden_tendency: ["faith", "encouragement", "transformation"],
      scripture_handling: "narrative development",
      revelation_style: "concept unfolding",
      application_posture: "invitational",
      intensity_curve: "late climax",
      transition_style: "smooth narrative",
      closing_style: "worship release",
      tone_family: "pastoral",
    },
  },
];
