# Error-Handling Remediation Plan

**Prepared:** 10 December 2026
**Scope:** the findings left open by the end-to-end audit.

---

## The framing was wrong — and that matters

I originally reported this as "22 components or 76 invokes." Having traced it
properly, neither is the actual problem. They are symptoms of **two root
causes**, and fixing the roots collapses most of the symptom list.

I also need to correct one thing I told you: I said "22 components show loading
but never surface errors." That overstated it. **None of those 22 fetch data
directly** — they receive it from hooks. They are not where the bug lives.

### Root cause A — data hooks throw the error away

**19 of 21 query hooks destructure the query result and drop `error`.**

```ts
// src/hooks/useSermons.ts — representative of all 19
return { sermons: query.data ?? [], isLoading: query.isLoading, ... }
//                          ^^^^^^^^ a failed fetch becomes an empty array
```

The consequence is the one that worries me most in the whole audit:

> **A failed read is indistinguishable from an empty result.**

If loading your sermons fails, the UI does not say "couldn't load." It says
**"No sermons yet."** A preacher with 35 saved messages sees an empty library
and reasonably concludes the work is gone. Nothing is actually lost — but there
is no way for them to know that, and no retry offered.

The 22 components cannot fix this. They have no error to render.

### Root cause B — every edge-function call bypasses the timeout wrapper

`src/lib/invokeEdgeFunction.ts` is a well-built wrapper: 
AbortController timeout, retry-free bounded failure, readable messages. It is
used by **zero** call sites. All **76** use the raw client, which has no
timeout, so a hung function spins forever.

Of those 76, classified by what the user actually experiences:

| Behaviour | Count | Meaning |
|---|---:|---|
| Surfaces a message | 35 | Working correctly |
| Propagates to caller | 27 | Caller decides — usually fine |
| **Silent** | **12** | **Fails with no sign to the user** |

(2 further hits are the wrapper's own definition and a non-call reference.)

---

## Phases

Ordered by user-visible impact per unit of risk. Each phase ships and is
verified on its own; none depends on a later one.

### Phase 1 — The 12 silent failures
**Risk: low · Touches 6 files**

These fail today with no toast, no error state, nothing.

| File | Sites | What silently fails |
|---|---:|---|
| `src/pages/StudyTools.tsx` | 6 | Six study tools |
| `src/hooks/useSermonGeneration.ts` | 2 | Generation sub-steps |
| `src/components/sermon-builder/SermonOutput.tsx` | 2 | Output actions |
| `src/hooks/useVoiceProfile.ts` | 1 | Voice profile refresh |
| `src/components/sermon-builder/LiveVoiceCoach.tsx` | 1 | Live coaching |

Half sit in one page, so this is less scattered than the count suggests.

**Done when:** every one either shows a message or deliberately propagates,
with a one-line comment saying which and why.

### Phase 2 — Hooks expose their errors
**Risk: low (additive) · Touches 19 files**

Add `error` to each hook's return. Purely additive — no existing caller
changes behaviour, because nothing reads a field that does not yet exist.

```ts
return { sermons: query.data ?? [], isLoading: query.isLoading,
         error: query.error,              // <- added
         ... }
```

**Done when:** all 21 query hooks expose `error`; build clean; no call site
altered. This phase alone fixes nothing visible — it is what makes Phase 3
possible, and it is the cheapest, safest step in the plan.

### Phase 3 — Distinguish "failed" from "empty"
**Risk: medium · Touches ~12 screens**

The phase that users actually feel. Add one shared `<LoadFailed onRetry/>`
component and render it where an empty state is currently ambiguous.

Priority order, by how alarming a false empty state is:

1. `MySermonsView` — "No sermons yet" when sermons exist. **Worst case.**
2. `Dashboard` — consumes 7 hooks; any can fail invisibly
3. `VictoryDashboard`, `MyWalkAreas` — personal spiritual records
4. `VoiceProfileTab`, `VoiceProfilePage` — confidence silently reads 0
5. `MyResources`, `VictoryCheckin`, remaining screens

**Done when:** a forced network failure shows "couldn't load" with a working
Retry — verified per screen in a browser, not assumed.

### Phase 4 — Route all 76 invokes through the wrapper
**Risk: medium · Touches 39 files**

Mechanical but broad. Migrate in batches by feature area (study, sermon,
victory, voice, admin), shipping each batch separately so a regression is easy
to localise. Long-running generation calls need a longer timeout than the 
wrapper's default — the ~150s edge ceiling is the reference point, not the 12s
used for third-party reads.

**Do not do this in one commit.** 39 files at once is the kind of change where
a subtle regression hides for a week.

**Done when:** no raw `supabase.functions.invoke` remains outside the wrapper,
and a deliberately hung function surfaces a timeout message instead of spinning.

### Phase 5 — Backend and security hygiene
**Risk: low–medium · Independent of 1–4**

- 7 functions return raw error objects to the client — bound and sanitise.
- 6 `SECURITY DEFINER` functions callable by `anon`, incl. `has_role` —
  `REVOKE EXECUTE FROM anon`. **Test first:** signup triggers may depend on
  two of them. This one can break account creation if rushed.
- 191 RLS policies re-evaluate `auth.uid()` per row. Wrapping as
  `(select auth.uid())` is the standard fix. Performance only, no failure —
  worth doing before the user base grows, not urgently.
- Delete orphaned `voice-gap-engine`.

---

## Sequencing

Phases 1 and 2 are independent and both low-risk — they can ship together.
Phase 3 depends on Phase 2. Phase 4 is independent of everything. Phase 5 is
independent, and its `anon` item deserves its own careful change.

**If only one phase ships: Phase 1**, because those failures are completely
invisible today.
**If two: add Phase 2**, because it is nearly free and unblocks the fix that
users will actually notice.

## Verification standard

The project's `tsconfig` sets `strict: false`, so `tsc --noEmit` does **not**
catch calling a non-callable — that is exactly how the `updateProfile` bug
reached production earlier. Every phase therefore gets:

1. `tsc --noEmit` **and** `tsc --noEmit --strict` on touched files
2. `npm run build`
3. The failure actually forced in a browser and the message read on screen

Point 3 is the one that matters. A fix for error handling that has never been
seen failing is not verified.

## Not included

Nothing here raises test coverage, and the repo has no test suite. Every check
above is a one-off manual verification, which means these fixes can silently
regress later. Standing up even a thin test harness around the data hooks would
protect Phases 2 and 3 permanently. Worth deciding on separately.
