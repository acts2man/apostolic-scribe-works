// The Message Builder's credit prices, shared with the server so the cost shown
// before Generate is the one that will be charged. Edit the table in
// supabase/functions/_shared/writing-complexity.ts, not here.
export {
  SERMON_CREDITS,
  sermonCredits,
  resolveComplexity,
  DEFAULT_COMPLEXITY,
  type WritingComplexity,
} from "../../supabase/functions/_shared/writing-complexity.ts";
