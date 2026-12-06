# website-dev-hydration delivery approval (gate 2)

## Round 1 (head `e715884`)

- Change: `website-dev-hydration`. Branch `change/website-dev-hydration`, head `e715884`, with the
  code last changed at `3a0bc63`. Worktree `D:\work\DigitalHub\dh-platform-claude-website-dev-hydration`.
  `git merge-base HEAD origin/rebuild/dotnet-platform` = `c061465`, which is still the tip of
  `origin/rebuild/dotnet-platform` after `git fetch`, so no rebase is needed today.
- Tech lead, gate 2, 6 December 2026.
- Approved plan: `plan.md` revision 2 (`315ba7a`), `plan-review.md` Round 3 APPROVED, and
  `plan-approval.md` Round 2 APPROVED with conditions C-1 to C-14.
- Delivery records: `implementation.md` Round 3, `Status: READY FOR TEST`. `test-report.md`:
  Round 1 `CHANGES NEEDED` is kept as a note, and Round 2 is `Verdict: APPROVED` with no findings,
  tested on a fresh detached checkout of `e715884`. `test-report.md` is untracked; the orchestrator
  commits it with this file. Delivery returns used: 1 of 2.

### Decision

Approved for the owner. The delivery matches the approved plan and meets C-1 to C-14. Every
coverage row has evidence. The open items below are the ones that only CI on the pushed head, the
owner, or the merge can close. This approval is a pipeline role. It is not the owner's confirmation
that `AGENTS.md` requires, and it is not an owner decision under P-7.

### What I verified myself

- **Scope.** `git diff --stat c061465...HEAD` lists 12 files: the six records and these six
  product files:
  - `docs/phase-c-website.md` (1 line);
  - `website/README.md`;
  - `website/package.json` (`dev` now ends in `tsx scripts/dev-server.ts`; `test:dev` added;
    `build` is byte-for-byte unchanged);
  - `website/dev-tests/hydration.spec.ts` and `website/playwright.dev.config.ts` (new, local only);
  - `website/scripts/dev-server.ts`, `website/src/dev/preview-html.ts` and
    `website/test/dev-preview.test.ts` (new).

  These are all in plan section 4. Nothing changed in `src/build/*`, `src/app/*`, `next.config.ts`,
  `src/design/*`, `website/design/*`, `packages/*`, a workflow, `expected.json`, `design.test.ts`,
  `strip-runtime.test.ts` or a lockfile (C-4).
- **The departures from the plan's letter, and I accept them.** `implementation.md` reports three
  (D-1 to D-3). None changes the file set or the server design:
  - D-1: T2's dev command adds `-H 127.0.0.1`. It is needed for `next dev`'s own origin checks, and
    the preview's default host is already `127.0.0.1`.
  - D-2: `previewResponse` also returns `traces`, so that a refused page can be logged as the plan
    asks.
  - D-3: two extra tests.
- **Red before fix (P-4, B-6, C-5).** `git log c061465..HEAD` shows each red commit before its fix:
  - `7c04511` (T1 and T2) before `a71b3d8`;
  - `c56a796` before `141df8d` (m-2);
  - `6ef4ae7` (T1.10) before `00972e6` (the retry).

  The tester re-ran the reds: at `6ef4ae7`, 6 failed and 15 passed, including
  `T1.10 (a) ... expected 500 to be 404`. The tester also showed that `website/test` is unchanged
  between `6ef4ae7` and `e715884`.
- **Commits (B-4, C-10).** All 16 subjects since `c061465` start with `website-dev-hydration:` and
  are imperative. Each body says why and ends with `Co-Authored-By: Claude Opus 5.5
  <noreply@anthropic.com>`.
- **I re-ran the fastest suite that covers the change**, in `website/` at `e715884`:

  ```
  $ npx vitest run test/dev-preview.test.ts
   Test Files  1 passed (1)
        Tests  21 passed (21)
  EXIT 0
  $ npm run typecheck
  typecheck EXIT 0
  ```

  I did not re-run `npm test` in full, the builds, `test:browser`, `compare:sections` or
  `test:dev`. The coordinator asked me to start nothing, and those runs open servers on 42xx ports.
  For those I relied on the tester's Round 2, whose output I read (below).
- **Code for the conditions, read in `website/scripts/dev-server.ts`:**
  - **C-1:** lines 282-292 poll the internal port for 10 s. If it is still accepting, the server
    prints `dev-server: next dev is still listening on 127.0.0.1:<port> 10 s after the stop (child
    PID <pid>)` and calls `process.exit(1)`.
  - **C-11:**
    - only GET and HEAD are retried (line 98);
    - each stage has a bounded `retryTimeoutMs`, 120 000 ms by default (line 85), which is at least
      60 s and under 180 s;
    - a timeout answers 504, and a connection error answers 502, each with a one-line body naming
      the stage (lines 147, 155, 158);
    - the bounded attempt "sends no body" (line 135).
  - **C-12:** `dev-tests/hydration.spec.ts` now passes a failed request only if it is
    `startsWith("404 ")` and on an allowed path.
- **README and docs (C-2, C-14).** I read the README diff. It has:
  - the `__next` refusal sentence (C-2);
  - the retry sentence with the exact log-line form (C-14), plus 502 and 504;
  - the accepted arguments and default host;
  - the corrected `noindex` difference;
  - the `test:dev` section.

  The one-sentence change to `docs/phase-c-website.md:193` matches.
- **The tester's evidence is real.** Each check in `test-report.md` Round 2 is quoted as a command,
  exit code and output lines, with logs in the session scratchpad:
  - **C-8, step 8:** 8 fresh `npm run test:dev` runs (the plan asks for 5), all `EXIT 0` with
    `14 passed`. Each run's internal port is listed. The retry line
    `dev-server: next dev answered 500 for /favicon.ico; rendered / (200) and retried: 404`
    appeared in runs 2, 4 and 6: the Round 1 race happened and was absorbed. Afterwards,
    `netstat ... ':(423[4-9]) '` printed nothing.
  - **C-8, step 9:** `curl` gave `404` for `/favicon.ico`, `/nope` and `/x/y.png` before any page.
    After an edit it gave `404` again, with the matching retry log lines. Headed Chrome after an
    edit, three times, showed only the two 404s in the console.
  - **C-8, step 10:**
    - edit and reload showed the change;
    - a `throw` gave `500`, Next's overlay and the HMR WebSocket, logged as
      `... rendered / (200) and retried: 500`;
    - after the revert, the page answered 200;
    - after the child-exit stop, both ports were closed and none of the four PIDs was left.
  - **C-3 and C-13:** base `c061465` and head were both built, and the sha256 of every file was
    compared:
    - default build: 168 files, `diff` empty;
    - consent build: 170 files, `diff` empty.

    `git status --short` was empty before the head build and after each revert.
  - **Other checks:**
    - `npm test`: 524 passed, 1 skipped.
    - Design check (git-ref form) exit 0, and `git diff --quiet` on `website/design`.
    - `test:browser`: 29 of 29 across the default and consent builds.
    - `compare:sections`: 104/119 match, 15 accepted, 0 failures.
    - `npm audit`: 0 in `website/` and `studio/`. The Semgrep gate: 0 new findings.
  - **C-11, probed for abuse with the real `createPreviewServer`:**
    - no loop;
    - no body replayed;
    - POST, PUT, PATCH, DELETE and OPTIONS are never retried;
    - 502 and 504 bodies name the stage and percent-encode the path;
    - the retry is not an open proxy.
- **Coverage.** Every row of `implementation.md`'s Round 3 coverage table has evidence, and the
  tester's Round 2 table verifies each one.

### Open items

- **CI on the final head.** The branch is not pushed, so there are no run ids yet. The pull request
  must show CI, Security and Workflow lint green on the pushed head before the owner merges
  (Definition of Done box 6).
- **Ctrl+C stop of `npm run dev`: NOT RUN.** A background shell cannot deliver Ctrl+C, and no CI job
  covers it. The child-exit stop path was shown (both ports closed, no PID left), and the C-1
  timeout path ran live in test Round 1. The owner may want to press Ctrl+C once on a local
  `npm run dev` and check `netstat`.
- **T2 is local only.** `npm run test:dev` is not in CI (plan section 4). After a future Next
  upgrade, only the fixture-based T1 guards the dev path in CI, and someone must run `test:dev` by
  hand.
- **Rebase.** If `rebuild/dotnet-platform` moves before the merge (for example when GAP-11b #90,
  which changes `out/`, merges), the branch is rebased, C-3 applies, and steps 2 to 9 run again on
  the new head (B-3).
- **Merge queue.** #88, #89 and #90 are still open. This would be the fourth open pull request.
  This change is in no slot, so the owner places it in the merge order.
- **Push and merge.** The orchestrator pushes and opens the pull request only after the owner
  confirms. The owner squash-merges, and the suites are re-run on `rebuild/dotnet-platform` after
  the merge.

### Draft pull request description

Title: `website-dev-hydration: Serve npm run dev pages without Next's client runtime`

```markdown
## What and why

Owner-reported 2026-12-03: under `next dev` the website logs "Encountered a script tag while
rendering React component" (`website/src/design/Design.tsx:29`) and "Hydration failed because the
server rendered HTML didn't match the client". The ported design scripts change the DOM before React
hydrates, so React regenerates the tree and wipes their work, and the home hero renders mostly blank
in dev. The shipped site never hydrates: the build strips Next's client runtime from `out/`
(`src/build/strip-runtime.ts`). Served statically, the built `out/` has neither error, and the T2
`built` project confirms it.

`npm run dev` now ends in `scripts/dev-server.ts`, a dev preview. `next dev` runs on a private
loopback port. In front of it, each page's HTML goes through the build's own `stripRuntime()` plus
one dev-only removal (`src/dev/preview-html.ts`), so the browser gets no React or Next client code,
nothing hydrates, and the design scripts run in place, synchronously, as in `out/`.
- A page that still holds any runtime trace, including any `__next` identifier, is refused with a
  500 that names the trace (fail closed).
- Next's own 500 error page and its HMR socket pass through, so the error overlay still works.
- `next dev` answers any path it has no page for with 500 until a page has rendered, and again after
  every edit. A GET or HEAD answered with 500 or above is therefore retried once after rendering
  `/`. An unknown path then gets `next dev`'s own 404, as in `out/`, and a real render error stays
  500.

### The 404s on the home page

Both 404s remain on `/`, under `npm run dev` and in the shipped `out/`, and both are on the old site
(`feature/interviewer-portal`) too:
- `GET /undefined` comes from the locked `website/design/js/webgl-fluid-lib.js:1495`. Removing it
  needs an owner exception to the design lock.
- `GET /favicon.ico` is the browser's own request; the old site has no favicon. Adding one needs a
  design decision that changes `out/`.

The dev-only `500 /favicon.ico` found in test round 1 is fixed by the preview's warm-up and one
retry: under `npm run dev` the favicon is now a 404, as in `out/`.

## Scope and boundaries

In scope:
- `website/scripts/dev-server.ts`, `website/src/dev/preview-html.ts`;
- `website/test/dev-preview.test.ts` (T1, Vitest, in CI);
- `website/dev-tests/hydration.spec.ts` and `website/playwright.dev.config.ts` (T2, local only,
  `npm run test:dev`);
- the `dev` and `test:dev` scripts in `website/package.json`;
- `website/README.md`, one sentence of `docs/phase-c-website.md`;
- the records in `docs/changes/website-dev-hydration/`.

Not touched:
- the `build` script, `src/build/*`, `src/app/*`, `next.config.ts`, `src/design/*`;
- `website/design/*` (hash-locked), `packages/*`;
- workflows, `tools/browser-suite/expected.json`, `design.test.ts`, `strip-runtime.test.ts`,
  lockfiles.

The shipped `out/` is byte-identical to the base.

Out of scope: the two 404s above; dev-only rendering differences that are not runtime (no Google
Fonts `preconnect` links, no `<!-- -->` separators, an extra `noindex` meta on the dev 404); live
reload; a CI job for T2.

## Security impact

- No route, policy, API, `web.config`, CSP, secret or dependency change. `out/` is byte-identical.
- The preview listens on `127.0.0.1` by default, narrower than `next dev`'s `0.0.0.0`.
- It forwards only to its own loopback child, with the host fixed at start, so it is not an open
  proxy. That was tested with spoofed `Host` and absolute-form targets, through the retry too.
- `npm audit --audit-level=high`: 0 in `website/` and `studio/`. The Semgrep gate: 0 new findings.

## Tests and evidence

Base `c061465` and head `e715884`, both on fresh detached checkouts (`test-report.md` Round 2).
- **Red first:**
  - `7c04511` (T1 and T2), then fix `a71b3d8`;
  - `c56a796`, then `141df8d`;
  - `6ef4ae7` (T1.10, 6 failed: `expected 500 to be 404`), then `00972e6`.
- **Tests:**
  - `npx vitest run test/dev-preview.test.ts`: EXIT 0, 21 passed. Re-run by the tech lead at
    `e715884`.
  - `npm run typecheck`: EXIT 0.
  - `npm test`: EXIT 0, 524 passed, 1 skipped.
- **`out/` byte identity:** base and head built with the same environment, sha256 of every file,
  `diff` empty: 168 files (default build), 170 files (consent build).
- **Website checks:**
  - `npm run design:check` (git ref): EXIT 0, "All 25 files match". `git diff --quiet c061465 HEAD
    -- website/design`: EXIT 0.
  - `PLAYWRIGHT_CHANNEL=chrome npm run test:browser`: 29 of 29 across the default and consent builds.
  - `npm run compare:sections`: EXIT 0, 104/119 match, 15 accepted, 0 failures.
- **`npm run test:dev`:** 8 fresh runs, all EXIT 0, 14 passed. The `dev` and `built` projects cover
  `/`, `/about`, `/services/ai-automation`, `/cases/national-portal`, `/careers/apply` and
  `/contact`. Ports 4234 and 4237 and the internal port were closed after each run.
- **Manual:**
  - `curl /favicon.ico` gives 404 cold and after an edit, with the retry logged;
  - edit and reload shows the change;
  - a render error shows 500 with Next's overlay;
  - no orphan process is left.
- **CI:** run ids on the final head: _to be added after push_.
- **NOT RUN:**
  - Ctrl+C stop of `npm run dev`: a background shell cannot send it, and no CI job covers it. The
    child-exit stop was shown.
  - `dotnet test`, Studio tests: no change there. Covered by the CI `api` and `studio` jobs.
  - gitleaks: not installed locally. Covered by `security.yml` `gitleaks-pr`.

## Owner decisions

The approach was left to the architect. Owner, 2026-12-03, as relayed in the change brief: "The fix
approach is the architect's to choose (e.g. a dev-only path that does not hydrate, or a dev preview
served from out/), and must be shown not to reach the static build." On the 404: "identify it and
fix it if it belongs to this change". No exception is claimed.

For the owner's attention (no decision is required to merge):
- `npm run dev` now:
  - serves pages without Next's client runtime;
  - does not live-reload (reload after an edit);
  - refuses arguments other than `-p`/`--port` and `-H`/`--hostname`;
  - binds `127.0.0.1` by default.
- A one-off `next dev` render error that passes on the retry shows only in the terminal. A repeating
  one still shows Next's overlay.
- The two 404s stay as design parity (above).
- `npm run test:dev` is local only, not in CI.

## Definition of Done

- [x] Requirement and acceptance criteria are stated and met. Owner items (1) to (3), the "first
  confirm" step and the hard constraints each have evidence; none needs a deploy.
- [x] Code follows the engineering standards
- [x] No new prohibited constructs in touched code. `dev-server.ts` reads `PORT` and makes loopback
  HTTP requests to its own child; that is its job as a local dev script, like the other scripts in
  `website/scripts` and `tools/`, and none of it is on the build or runtime path.
- [x] Every new or changed route has a guard and, when it carries a record id, a record scope. No
  route is added or changed.
- [x] Tests exist for the behaviour changed (T1, 21 tests in CI; T2 local). The changed-line coverage
  gate is not enforced yet (G-8, Gap). This is not a security fix.
- [ ] PR checks are green on the final head (run IDs quoted). Open until push.
- [x] Independent code review was run. The plan was reviewed in three rounds. The tester, who did not
  build the change, reviewed and probed it in two rounds, and Round 1's findings are fixed. The tech
  lead reviewed it at gate 2.
- [x] Reviewed by someone other than the author, or the approver's review is recorded and the AI
  governance rules were followed: `delivery-approval.md`.
- [x] Rollback is understood: revert this PR, and `npm run dev` goes back to plain `next dev`.
  Nothing persistent is created.
- [ ] Deployment note: the owner squash-merges into `rebuild/dotnet-platform`, and CI, Security and
  Workflow lint re-run after the merge. Open until merge.

## Review findings accepted

- Test round 1, m-3 (pre-existing): `npm run design:check -- --source-dir <DH-WEBSITE-main>` exits 1
  on base and head alike, because of CRLF in that read-only checkout. The git-ref form that CI runs
  passes, and is used instead.
- Implementation departures D-1 to D-3 (T2's `-H 127.0.0.1`, a `traces` field, two extra tests) are
  accepted at gate 2.
- The retry costs one extra render of `/` per failing request, local only.

## Governance

- [x] `AGENTS.md` coverage table or phase document updated (`docs/phase-c-website.md`, and the
  coverage table in `implementation.md`)
- [x] `docs/deferred-items.md` updated for any exception. No exception, so no entry.
- [x] Documentation updated (`website/README.md`)

🤖 Generated with [Claude Code](https://claude.com/claude-code)
```

Round 1 verdict (head `e715884`), kept as a note: APPROVED. Round 2 below covers the delta since the push.

## Round 2 (head `3719f85`, PR #94)

- Tech lead, gate 2 again, 6 December 2026. After Round 1 and the owner-confirmed push, PR #94 is
  open at `f1ce78c` (`git ls-remote origin change/website-dev-hydration`). Head under review is
  `3719f85`, local and not yet pushed. `origin/rebuild/dotnet-platform` is still `c061465`, so no
  rebase is needed.
- Records: `implementation.md` "Round 4" (`Status: READY FOR TEST`), and `test-report.md` "Round 3",
  `Verdict: APPROVED` with no findings (uncommitted). Delivery returns used: 1 of 2.

### Decision

Approved. The delta answers the one CI failure that belongs to this change, without loosening a
test, and changes nothing on the build or runtime path. The two other red checks are not this
change's, but they block the merge (open items).

### What I verified myself

- **CI on `f1ce78c`**, from `gh pr view 94` and `gh run list`:
  - Runs: CI `47645627867` (failure), CodeQL `47645627845`, Security `47645627912` and Workflow
    lint `47645627905` (all success).
  - Green: Website (typecheck, tests, design check, snapshot build), Website browser tests (default
    and consent), Section comparison, Semgrep, both gitleaks jobs, both npm audits, NuGet, actionlint,
    the Security gate self-test, CodeQL javascript-typescript and CodeQL csharp.
  - Red, and this change's: the `CodeQL` code-scanning check, from alert 23.
  - Red, and not this change's: API and Studio. `gh run view 47645627867 --log-failed` shows the
    failure at "Initialize containers": `manifest for mcr.microsoft.com/mssql/server@sha256:4525e3ef...
    not found: manifest unknown`. `git diff --stat c061465 HEAD -- .github` is empty, so this branch
    does not touch the pinned digest.
- **The delta.** `git diff --stat f1ce78c HEAD` lists `implementation.md` and
  `website/test/dev-preview.test.ts` only, with 3 lines added and 2 removed in the test:
  - `scriptTags` now matches `/<script[^>]*>/gi`;
  - `isRuntimeScript`'s bare-tag check is now `/^<script>$/i`.

  It widens T1.2, because an upper-case tag in the preview's output is now compared and would fail
  `toEqual`. No expected value changed: the count is still 12. Nothing is weakened (P-6). The test
  file is not on the build path (T1.7), so Round 1's `out/` identity, the browser checks and the 8
  `test:dev` runs still hold. CI's Website, browser and section-comparison jobs are also green on
  `f1ce78c`, whose code differs only in this test helper.
- **Non-test code needs no change for the alert.** The alert is on the test's tag counter, not on a
  filter that protects anything. Upper-case runtime shapes in served HTML are refused by the
  case-insensitive and path-based traces with a named 500. The developer showed four shapes, and the
  tester showed thirteen against the real `previewResponse`. The tester observed that an invented
  lower-case `turbopack` global passes, but it is not a shape Next emits and it loads no runtime
  code. I accept it as an observation.
- **Commits (B-4).** `20f5057` and `3719f85` are prefixed `website-dev-hydration:`, imperative, and
  each body says why and ends with the `Co-Authored-By` trailer. A red-first commit does not apply:
  this is a test-helper fix, not a behaviour or security fix.
- **Re-run by me at `3719f85`** in `website/`: `npx vitest run test/dev-preview.test.ts` gave
  `Tests 21 passed (21)`, EXIT 0. The tester's Round 3 quotes `npm test` (524 passed, 1 skipped),
  `typecheck` (EXIT 0) and Semgrep on the two files (0 results).
- CodeQL was NOT RUN locally (not installed). The `CodeQL` check on the next push of PR #94 must show
  alert 23 closed.

### Open items (replace Round 1's list)

- **Blocks the merge, not this change's:** the API and Studio CI jobs fail because the pinned mssql
  image digest in `.github/workflows/ci.yml` no longer exists on MCR. The fix is the separate change
  proposed to the owner. After it merges, this branch is rebased (B-3, C-3), and on the new head:
  - steps 2 to 9 run again;
  - CI must be fully green.
- **On the next push of `3719f85` (or later):** the `CodeQL` check must pass with alert 23 closed,
  and the run ids for every check must be quoted in the pull request (Definition of Done box 6).
- **Carried from Round 1:**
  - Ctrl+C stop of `npm run dev` NOT RUN;
  - T2 local only, not in CI;
  - the merge-queue position is the owner's;
  - the owner squash-merges, and the suites re-run after the merge (box 10).

### Does the PR #94 description need a change?

Yes, in two places in "Tests and evidence". Nothing else changes: the What and why, the C-6
paragraph on the 404s, Scope, Security impact, Owner decisions, the owner-attention items and the
Definition of Done ticks stay as they are. Box 6 stays unticked.

1. Replace the line `- **CI:** run ids on the final head: _to be added after push_.` with:

   ```markdown
   - **CI:**
     - On `f1ce78c`: CI run 47645627867, CodeQL 47645627845, Security 47645627912, Workflow lint
       47645627905.
     - Green on `f1ce78c`: Website (typecheck, tests, design check, snapshot build), Website browser
       tests (default and consent), Section comparison, Semgrep, gitleaks (PR and full history), npm
       audit (website, studio), NuGet, actionlint, Security gate self-test, CodeQL
       javascript-typescript and csharp.
     - Failed on `f1ce78c`:
       - `CodeQL`: alert 23, `js/bad-tag-filter` at `website/test/dev-preview.test.ts:96`, in a T1
         test helper. Fixed in `20f5057`: the helper now matches `<script>` tags case-insensitively.
         That widens T1.2, and no assertion is loosened. No non-test code changed: upper-case
         runtime shapes in served HTML are already refused by the case-insensitive traces with a
         named 500 (`test-report.md` Round 3).
       - `API` and `Studio`: container initialisation failed, because the pinned mssql image digest
         in `.github/workflows/ci.yml` is gone from MCR ("manifest unknown"). This branch does not
         touch `.github/`. That is fixed by a separate change, and this branch is rebased onto it
         before merge.
     - Final head: run ids to be added after the next push.
   ```

2. Under **Red first**, add one line after the `6ef4ae7` item:

   ```markdown
     - `20f5057` (CodeQL alert 23, a test-helper fix; no behaviour change, so no red commit).
   ```

Verdict: APPROVED
