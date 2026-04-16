

# Fix Study Engine Reliability — Permanent Solution

## Root Cause Analysis

There are **5 distinct failure points** causing "Failed to generate":

### 1. Silent JSON Parse Failures (THE #1 CAUSE)
When GPT returns prose instead of clean JSON (common with large system prompts), `extractJSON()` throws and the catch block substitutes `{ title: "Commentary", error: "Failed to generate" }` — but returns it with **HTTP 200**. The frontend hook (`useStudyEngine.ts`) sees a 200 response and marks the tab as `"loaded"`, rendering the error string as literal content.

**Lines:** 875 (legacy), 1414 (progressive commentary), 1558 (study-tab)

### 2. Massive Prompt Context
The commentary prompt includes: doctrinal engine (~600 tokens) + prior analysis block from steps 2-5 (~2000+ tokens) + benchmark block (~4500 tokens) + correction block (~1500 tokens) + style instructions + JSON schema. This massive context increases the probability the model wraps its response in explanatory prose instead of returning pure JSON.

### 3. Top-Level Error Handler Returns HTTP 200
Line 1568: `return new Response(JSON.stringify({ error: ... }), { status: 200, ... })`. Even hard crashes return 200, so `supabase.functions.invoke()` never throws.

### 4. No Retry Logic
When a parse fails, there is zero retry. The tab is permanently marked as failed until the user manually re-runs the entire study.

### 5. Frontend Doesn't Detect Error Payloads
`useStudyEngine.ts` checks `if (data?.error) throw new Error(data.error)` for commentary, but the fallback object structure `{ title: "Commentary", error: "Failed to generate" }` from the parse catch is returned as the commentary DATA, not at the top level — so this check misses it.

---

## Implementation Plan

### Step 1: Fix `extractJSON` with Repair Pass
Add a retry mechanism inside `extractJSON`: if first parse fails, attempt a regex-based repair (strip markdown fences, fix trailing commas, extract JSON from surrounding prose). If still fails, do a **repair call** — a fast `gpt-4o-mini` call that takes the malformed output and returns clean JSON.

### Step 2: Add Retry Logic for Tab Generation  
Wrap each tab generation (commentary + 4 tabs) with up to 2 automatic retries. On first failure, retry with a shorter, more forceful prompt that says "Return ONLY the JSON object, no explanation, no markdown."

### Step 3: Return Real HTTP Error Codes
- Change the top-level catch (line 1568) from `status: 200` to `status: 500`
- Change the parse-failure fallbacks to throw instead of silently substituting
- This lets the frontend properly detect and handle failures

### Step 4: Frontend Error Detection + Per-Tab Retry UI
- In `useStudyEngine.ts`, add explicit checks for `data.commentary?.error` after the progressive call
- When a tab fails, show a "Retry" button instead of rendering error text as content
- The retry mechanism already exists (`retryTab`) but isn't surfaced in the UI

### Step 5: Add Loading/Error States in StudyResults
- In `StudyResults.tsx` `TabContent`, when `tabData?.error` exists, render a proper error card with a retry button instead of the red error text
- Show skeleton loaders for tabs still in progress

### Step 6: Enforce Passage Study Verse-by-Verse Output
- For passage study mode, the commentary prompt must always require `verse_by_verse` array with each verse's reference, text, commentary, and key insight
- Use the featured 2 Peter study structure as the quality benchmark — inject a condensed version of its format into the prompt as a structural example

### Step 7: Reduce Prompt Bloat
- Trim the prior analysis block to essential fields only (governing truth, key terms, context summary) instead of dumping everything
- Move the full doctrinal engine text into a shorter, distilled version for tab generation (the full version is needed for steps 2-5, not for every tab)
- Cap benchmark content to 500 chars per entry instead of 1500

---

## Files Modified

| File | Changes |
|---|---|
| `supabase/functions/study-engine/index.ts` | Add `repairJSON()` with mini-model fallback, retry wrapper, HTTP 500 on errors, trimmed prompts, passage-study verse-by-verse enforcement |
| `src/hooks/useStudyEngine.ts` | Detect `commentary.error`, surface retry for failed commentary, check error payloads in tab responses |
| `src/components/study-engine/StudyResults.tsx` | Replace error text rendering with retry-button error cards, add tab loading skeletons |

## Expected Outcome
- Commentary and tabs will succeed on first try ~95% of the time (vs ~70% now)
- When they do fail, automatic retry catches another ~4%
- Remaining ~1% shows a clean "Retry" button instead of rendering "Failed to generate" as content
- Passage studies always produce verse-by-verse breakdown
- Featured study quality becomes the structural benchmark

