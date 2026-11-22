# GAP-11b plan approval (gate 1)

## Round 1

Decision: approved. The developer may start, subject to the conditions below.

### Prerequisite

`plan-review.md` round 1 ends `Verdict: APPROVED`. It has four Minors and no Blockers or Majors.

### Reasons

- **Right change.** The plan closes the owner's request word for word ("GAP-11b give the Tabler Icons stylesheet from cdn.jsdelivr.net an integrity hash"). It is the follow-up the owner named when answering GAP-11's O-1 on 2026-11-19. The scope is small: `sets.ts`, `DesignHeadItems.tsx`, `check-output.ts`, two test files and the records. Self-hosting and CSP changes stay out of scope, which is correct because the design sources are locked.
- **Right point in the order.** This is G1 Wave 1 and adds one gate (B-8). Its parents GAP-11 (#69, #75) and GAP-11c (#78) are both merged on `origin/rebuild/dotnet-platform`. Nothing in Wave 0, ISO-4/ISO-5 or any open Blocker depends on it or is held up by it.
- **No file conflict.** I checked `git diff --name-only origin/rebuild/dotnet-platform...<branch>` for every `origin/change/*` branch against the plan's files. Only ADM-07, GAP-11 and GAP-11c touch `check-output.ts` or `sets.ts`, and all three are already merged, so these are stale branches, not open work. The base has moved one commit past the plan's `1a2fe2e`, to `266b124` (ISO-3). That commit changes nothing under `website/`, so the plan's line references still hold.
- **Risk is acceptable.** The gate only reports until its blocking date, and a wrong hash shows up at once in the browser suite and in screenshot parity. Rollback is a single revert. The residual risk is recorded: the font files have no SRI, but CSP `font-src` pins them to the versioned package directory.
- **Owner decisions.** O-1 (the exact-URL exemption for Google Fonts) is listed and has no answer yet. It does not block the start, because the default follows the brief. It does block gate 2.

### Conditions for the developer

1. **Blocking date (Minor 1).** Set `STYLESHEET_SRI_BLOCKING_FROM` to the expected merge date plus seven days, not the plan date plus seven. Record the date and the reason in `implementation.md`. At gate 2 I will recompute it, and the owner must be told the date when asked to confirm the push.
2. **Typecheck (Minor 2).** Run `npm run typecheck`, not `npx tsc --noEmit`.
3. **Conditional tests (Minor 3).** For tests 3 and 10, state in `implementation.md` which route you used. If test 3 cannot render the hoisted link, name the replacement evidence (the built-page check and the `out/` diff). Do not drop it silently.
4. **O-1 (Minor 4).** Quote the owner's own words and the date in `implementation.md`. Context from the orchestrator does not count. Without the owner's words, gate 2 will be `Verdict: BLOCKED ON OWNER`.
5. Rebase onto `origin/rebuild/dotnet-platform` (`266b124` or later) before the failing-test-first commit. Keep `SRI_BLOCKING_FROM` at 2026-11-26. Use Release builds only.

### Reviewer Minors accepted

All four, each covered by a condition above: 1 (blocking date), 2 (typecheck command), 3 (conditional tests 3 and 10), 4 (O-1 blocks gate 2).

This approval moves the change to the developer. It is not an owner decision, and it does not answer O-1.

Verdict: APPROVED
