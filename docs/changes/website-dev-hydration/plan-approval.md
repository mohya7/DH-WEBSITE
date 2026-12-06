# website-dev-hydration plan approval (gate 1)

## Round 1 (plan revision 1)

- Change: `website-dev-hydration`. Branch `change/website-dev-hydration` at `c061465`
  (= `origin/rebuild/dotnet-platform`, checked with `git rev-parse` after `git fetch`), worktree
  `D:\work\DigitalHub\dh-platform-claude-website-dev-hydration`. The records are untracked.
- Tech lead, gate 1, 6 December 2026.
- Plan: `plan.md` revision 1. This change has used 1 of its 2 plan returns.
- Review: `plan-review.md`. Round 1 was `CHANGES NEEDED` (M1, m1 to m6). Round 2 is
  `Verdict: APPROVED`, with no Blocker, no Major, and two Minors, R2-m1 and R2-m2. The
  precondition for gate 1 is met.
- Read in full: `docs/changes/README.md`, `AGENTS.md`, `ENGINEERING_STANDARDS.md`,
  `docs/PROJECT_PROFILE.md`, `plan.md`, `plan-review.md` (both rounds).
- Read in part: `docs/quality/refinement-plan-2026-10-28.md` lines 1-40 (goals, execution order)
  and line 269 (queue rule); `docs/changes/ISO-6/plan-approval.md` (shape of gate-1 conditions).

### Decision

Approved, under conditions C-1 to C-10 below. Where this file and `plan.md` differ, **this file
wins**. The developer does not edit `plan.md`. A state that neither file foresees is a stop,
reported to the tech lead.

Reasons:

- **It is the right change.** The owner reported the defect and delegated the approach, in the
  words relayed in this change's brief (owner-reported 2026-12-03): "The fix approach is the
  architect's to choose (e.g. a dev-only path that does not hydrate, or a dev preview served
  from out/), and must be shown not to reach the static build." A dev-only proxy that runs the
  build's own `stripRuntime()` over `next dev`'s HTML is inside that delegation. The owner's own
  example (a preview served from `out/`) also gives up live reload, so the loss of live reload,
  the refusal of unknown `next dev` flags and the loopback default host are consequences of the
  delegated choice, not a behaviour change of the shipped product that needs a separate P-7
  decision. The shipped `out/` is unchanged by construction and proven by byte identity
  (5.2 step 5).
- **The evidence it rests on is real.** I checked the points the design depends on:
  - `website/src/build/strip-runtime.ts` exports `Removal` (line 11), `removals` (17),
    `runtimeTraces` (52), `stripRuntime` (60) and `runtimeTracesIn` (80). The new
    `src/dev/preview-html.ts` can import them without touching the build file.
  - `website/package.json:13-14`: `dev` ends in `next dev`; `build` is the chain that
    `website/test/design.test.ts:260-263` pins. The plan changes only `dev` and adds `test:dev`.
- **It is at a sound point in the order.** It is in no track (G1, G2, G3), it is website-only
  developer tooling, it is not a Wave item, and it closes or holds back no Blocker or Major.
  ISO-4 is already merged after ISO-5 (`f3af2dc` #91, then `df11307` #92). None of the ordering
  rules (Wave 0 before Wave 1, ISO-4 after ISO-5, Blockers before Majors) applies to it.
- **It conflicts with no open branch.** `gh pr list --state open` shows #90 GAP-11b, #89
  GAP-LOCAL-PORTS, #88 D-001a and the draft #60. Their file sets (`git diff --stat` against
  their merge bases) do not include any file this plan creates or changes. Every remote branch
  that touches `website/package.json`, `website/README.md` or `docs/phase-c-website.md`
  (ADM-02, GAP-01, GAP-04, GAP-11c, GAP-34, GAP-NEXT-UPGRADE, ISO-5, `ci/github-actions`,
  `phase-c/*`) is already merged into `origin/rebuild/dotnet-platform` (evidence below). One
  indirect interaction exists and is handled by C-3: GAP-11b adds `integrity` and `crossOrigin`
  to the Tabler Icons `<link>` in `src/design/DesignHeadItems.tsx` and `sets.ts`, so it changes
  every page of `out/`, and it edits `website/test/design.test.ts`.
- **Nothing else calls the website's `dev` script.** `git grep -n -E "next dev|npm run dev|run dev"
  -- . ':!docs/changes'` finds, for the website, only `website/package.json:13` (the script),
  `website/README.md:50` and `docs/phase-c-website.md:193` (both changed by the plan),
  `website/scripts/prepare-content.ts:2` and `prepare-design.ts:2` (comments that stay true),
  `website/next.config.ts:10` and `website/.gitignore:13` (comments about `next dev` writing
  agent files, still true because `next dev` still runs as the child). The two `studio/README.md`
  hits are the Studio's own Vite `npm run dev`. No script, workflow or launch config passes a flag
  to the website's `dev`, or relies on its HMR or its `0.0.0.0` binding.
- **The risk is acceptable.** No build-path file, `website/design/`, workflow, lockfile, route,
  CSP, migration or database is touched. The dev preview binds loopback (narrower than plain
  `next dev`'s `0.0.0.0`), forwards only to its own fixed loopback child, and fails closed with
  a named 500 on any unknown runtime trace (P-5). Rollback is a revert.
- **The 404s do not need the owner's word to stay out of scope.** The owner made the scope
  conditional: "identify it and fix it if it belongs to this change". The plan identifies both
  404s on `/` (2.4): `GET /undefined` from the locked `website/design/js/webgl-fluid-lib.js:1495`
  (`Be = e()`, then `new Image().src = undefined`), and `GET /favicon.ico` (the old site has no
  favicon). Both occur on `feature/interviewer-portal` and in the shipped `out/`, so they are
  design parity, not dev-server defects. Fixing either would itself need an owner exception
  ("do not edit website/design/", and `out/` must stay byte-identical). Leaving them is the path
  that needs no exception; fixing them is the path that would. They are listed below for the
  owner's attention at confirmation, and C-6 makes the records say so.
- **The reviewer's two Minors are carried as conditions** (C-1, C-2), as the reviewer suggested,
  rather than spending the second plan return on them.

### Evidence I ran

```
$ git fetch -q origin; git rev-parse origin/rebuild/dotnet-platform
c061465fdd75b5d93c9581f90f886f5697c584c5

$ gh pr list --state open --limit 20
90  GAP-11b: Give the Tabler Icons stylesheet an integrity hash  change/GAP-11b  OPEN
89  GAP-LOCAL-PORTS: Let local test runs find free ports and a temp folder  change/GAP-LOCAL-PORTS  OPEN
88  D-001a: Name the side and src of one-sided images; record the screenshot triage  change/D-001-triage  OPEN
60  diag: find where the ADM-07 redirects end-to-end test stops (do not merge)  diag/redirects-e2e  DRAFT

$ git diff --stat <merge-base> origin/change/<b>   (b = GAP-11b, GAP-LOCAL-PORTS, D-001-triage)
GAP-11b:         website/scripts/check-output.ts, src/design/DesignHeadItems.tsx, src/design/sets.ts,
                 test/design.test.ts, test/output.test.ts, docs/changes/GAP-11b/*
GAP-LOCAL-PORTS: .github/security/{gate.test.mjs,run-npm-audit*.sh}, website/scripts/check-csp.ts,
                 website/test/{free-ports.ts,free-ports.test.ts,screenshot-parity-browser.test.ts}, docs/changes/GAP-LOCAL-PORTS/*
D-001-triage:    website/test/screenshot-parity.test.ts, website/tools/screenshot-parity/diff.mjs, docs/changes/D-001-triage/*

$ git log --oneline origin/rebuild/dotnet-platform | grep ...
3d4fb82 GAP-NEXT-UPGRADE: Upgrade next to 16.4.6 (#72)
6262f48 ADM-02: Keep API-accepted content passing the website's checks (#54)
f171f7a GAP-04: Run the website browser suite in CI, default and consent builds (#43)
5c38406 GAP-01: Clear every High and Critical npm advisory in the website and the Studio (#39)
1a2fe2e GAP-11c: Harden the external-script integrity check with an HTML parser (#78)
4fc6a6c GAP-34: Record the /change working model in place of the agent rotation (#64)
fb4b5f5 Screenshot parity tool, with fixes F1-F8 (#21)
25e9bb8 Section 6 (#19), bd71496 Section 7 (#17), d5623d3 Section 5 (#15), df5f330 Section 8 (#14),
cf88090 CI: GitHub Actions ... (#13), 6470fac Careers intake (#33); ISO-5 is f3af2dc (#91)

$ gh pr list --state all --head phase-c/standalone
#22 MERGED

$ grep -n "^export" website/src/build/strip-runtime.ts
11:export interface Removal {        17:export const removals   52:export const runtimeTraces
60:export function stripRuntime      80:export function runtimeTracesIn
```

### Conditions the developer must meet

- **C-1 (R2-m1, lifecycle timeout).** If the internal `next dev` port still accepts connections
  10 s after the tree kill, `scripts/dev-server.ts` prints the internal port and the child PID
  that are still listening, and exits non-zero. It never exits 0 in that state.
  `implementation.md` quotes that code path.
- **C-2 (R2-m2, README).** The `npm run dev` paragraph in `website/README.md` adds one sentence:
  a page whose HTML contains `__next` in any case is refused with a 500 that names the trace, and
  the fix is a reviewed change to `src/dev/preview-html.ts`.
- **C-3 (byte-identity base, rebase).** In 5.2 step 5, "base" is the merge-base of the change
  head with `origin/rebuild/dotnet-platform` at the time of the run (`git merge-base HEAD
  origin/rebuild/dotnet-platform`), not the literal `c061465`, if the branch has been rebased.
  `implementation.md` and the test report name the base SHA they built. After any rebase
  (for example once GAP-11b merges), steps 2, 3, 5, 6, 7 and 8 run again on the new head.
- **C-4 (scope).** Only the files in plan section 4 change. If the work needs any change to
  `src/build/*`, `scripts/strip-runtime.ts`, `scripts/check-output.ts`, `src/design/*`,
  `website/design/*`, `packages/blocks/*`, a workflow, `tools/browser-suite/expected.json`,
  `design.test.ts`, `strip-runtime.test.ts` or a lockfile, the developer stops and the change goes
  back to the architect. Any difference in 5.2 step 5 is also a stop (plan 5.3).
- **C-5 (red first, P-4).** T1 (`website/test/dev-preview.test.ts`) is committed and shown
  failing before `src/dev/preview-html.ts` exists, and the red run is quoted (command, exit code,
  failing lines). T2's red run against plain `next dev` is quoted for both projects: `dev` fails
  on the hydration and script-tag messages and the home state checks, `built` passes.
- **C-6 (owner-facing wording on the 404s).** `implementation.md` and the pull request
  description state that both 404s remain on `/`, name them (`/undefined` from
  `webgl-fluid-lib.js:1495`, `/favicon.ico`), say they are on the old site and in the shipped
  `out/`, and say what fixing each would need (an owner exception to the design lock; a design
  decision that changes `out/`). T2's allow-list holds exactly these two URLs and cites plan 2.4.
- **C-7 (T2 browser context).** T2 runs in installed Chrome (`channel: 'chrome'`), 1440x900,
  `reducedMotion: 'no-preference'`, no touch, as plan 5.1 fixes it. Bundled Chromium is used
  only after its home state is shown equal to Chrome's and quoted.
- **C-8 (T2 is local-only; gate 2 needs its output).** I accept that T2 does not run in CI, so
  after a future Next upgrade only the fixture-based T1 guards the dev path in CI. Because of
  that, gate 2 requires T2's output for both projects on the final head (5.2 step 8), including
  the `netstat` lines showing 4234, 4237 and the recorded internal port closed after teardown,
  and the step 9 manual check, including the 500 with Next's error overlay through the real
  `dev-server.ts`.
- **C-9 (ports and processes).** The developer and tester use 4234 to 4239 only, show with
  `netstat -ano` that the port is free before starting on it, and stop only processes they
  started, by PID. 4210, 4211 and 4212 (the orchestrator's API, website dev server and Studio)
  are not started, stopped or reconfigured.
- **C-10 (commits, B-4).** Commit subjects start with `website-dev-hydration:`, are imperative,
  and carry the attribution trailer. The red-test commit precedes the commit that adds
  `src/dev/preview-html.ts`.

### Reviewer Minors accepted

- R2-m1 and R2-m2 are not left open: they are conditions C-1 and C-2.
- Round 1's M1 and m1 to m6 are closed in revision 1; I accept the reviewer's Round 2 table.
- I accept, as the plan's own out-of-scope list, the three dev-against-production rendering
  differences of plan 2.5 (preconnect hints, `<!-- -->` separators, `noindex` on the dev 404),
  provided the README states them and that `out/` stays the parity reference.
- I accept the dev-only cost of the generic `/__next/i` trace (an editor's post mentioning
  `__next` answers 500 under `npm run dev` only). It never reaches `out/`, and C-2 documents it.

### Owner decisions

None is blocking. This approval is a pipeline role, not the owner's confirmation that `AGENTS.md`
requires, and not an owner decision under P-7.

For the owner's attention at confirmation (not decisions this change waits on):

- The two 404s on `/` stay, as design parity (C-6). Removing `/undefined` would need an owner
  exception to the design lock on `webgl-fluid-lib.js`; a favicon would need a design decision
  that changes `out/`. Either would be its own change.
- `npm run dev` changes for developers: it serves pages without Next's client runtime, does not
  live-reload (reload after an edit), refuses arguments other than `-p`/`--port` and
  `-H`/`--hostname`, and binds `127.0.0.1` by default.
- Merge queue: three non-draft pull requests are open (#88, #89, #90). The refinement plan pauses
  slot 2 for a day when the queue passes three (line 269). This change is in no slot; when its
  pull request opens, the owner decides where it goes in the merge order.

Round 1 verdict, kept as a note: APPROVED. Round 2 below replaces its conditions.

## Round 2 (plan revision 2)

- Tech lead, gate 1 again, 6 December 2026. Branch `change/website-dev-hydration` at `d3b812c`.
  `git fetch` then `git rev-parse origin/rebuild/dotnet-platform` and `git merge-base HEAD
  origin/rebuild/dotnet-platform` both print `c061465fdd75b5d93c9581f90f886f5697c584c5`, so the
  base has not moved. Open pull requests are still #88, #89, #90 (and draft #60).
- Why it is back: `test-report.md` Round 1 is `Verdict: CHANGES NEEDED` (M-1 Major: `500
  /favicon.ico` under `npm run dev` in 2 of 3 fresh T2 runs; m-1, m-2, m-3 Minor). The developer
  fixed m-1 (`dc802ce`) and m-2 (red `c56a796`, fix `141df8d`) and stopped on M-1 with
  `Status: BACK TO ARCHITECT` (`implementation.md` "Round 2"). The architect wrote revision 2
  (uncommitted). `plan-review.md` Round 3 is `Verdict: APPROVED`, no Blocker or Major, Minors
  R3-m1 to R3-m4. The precondition for gate 1 is met. Plan returns used: 1 of 2.
- Read again: `plan.md` revision 2 in full and its diff (`git diff -- plan.md`), `plan-review.md`
  Round 3, `test-report.md` findings M-1, m-1 to m-3, `implementation.md` Round 2, and this file's
  Round 1.

### Decision

Approved, under conditions C-1 to C-14 below. They **replace** Round 1's C-1 to C-10: those that
still hold are restated so that they point at revision 2's step numbers. Where this file and
`plan.md` differ, this file wins. The developer does not edit `plan.md`. A state that neither
file foresees is a stop, reported to the tech lead.

Reasons:

- **The cause is real and the fix is the right one.** I checked the code the cause rests on:
  `website/src/app/[[...path]]/page.tsx` sets `export const dynamicParams = false;` and
  `generateStaticParams()` returns only the site's routes, under `output: "export"`. `next dev`
  answers any other path with 500 until a page has rendered, and again after each edit (plan 2.6,
  measured on plain `next dev`, and reproduced by the developer as `500, 500, 200, 404`). The
  current proxy passes every status of 500 or above straight through (`scripts/dev-server.ts`
  `createPreviewServer`), so the browser saw it. Of the four options, the architect rejects the
  right three: widening T2's allow-list weakens a red-first test (P-6); a hard-coded favicon answer
  invents a response and leaves every other unknown path at 500; touching the catch-all or
  `next.config.ts` is on the build path, which renders every page of `out/`. Warm-up and one retry,
  in the preview only, returns `next dev`'s own 404, which is what `out/` and the old site give.
- **It weakens nothing (P-6).** T2's allow-list is unchanged (two paths, 404 only), the fresh-run
  count rises from one to five, and T1.10 is new and red first. A persistent render error is still
  500 with Next's overlay (T1.10 (c)). The one behaviour that changes is a render error that
  happens once and not on the retry: the browser no longer sees it, the terminal does. That is an
  accepted, dev-only trade-off, and C-14 puts it in the README.
- **It stays inside the owner's delegation and off the build path.** The change is in
  `scripts/dev-server.ts`, its test, the README and the records. `git diff --name-only c061465
  d3b812c` lists only files in plan section 4 and the records. No owner decision is needed: the
  owner left the approach to the architect ("The fix approach is the architect's to choose"), and
  the shipped `out/` does not change. Byte identity (step 5) is re-run on the final head.
- **The four reviewer Minors are real, and I checked two in code.**
  - R3-m2: `website/dev-tests/hydration.spec.ts` checks console errors against "status of 404" and
    `allowedUrl`, but its failed-request check uses only `allowedUrl` (origin and pathname), so a
    `500 /favicon.ico` would pass that check alone. Carried as C-12.
  - R3-m3: Round 1's C-8 named "step 9" for the error-overlay check; in revision 2 that is step 10,
    and step 9 is the new `curl` check. C-8 is restated below. Step 9 edits `src/content/site.ts`,
    a build-path file, so clean-tree proof is C-13.
  - R3-m1 and R3-m4 are carried as C-11 and C-14.
  None needs another plan revision, so the second plan return is not spent on them.
- **Order and conflicts are unchanged from Round 1.** The open pull requests' file sets still do not
  overlap this change's files. GAP-11b would still change `out/` and `design.test.ts` if it merges
  first; C-3 covers that.

### Conditions the developer must meet (replace Round 1's)

- **C-1 (R2-m1, lifecycle timeout).** Unchanged: if the internal `next dev` port still accepts
  connections 10 s after the tree kill, `scripts/dev-server.ts` prints that port and the child PID
  and exits non-zero. `implementation.md` quotes the code path. (The developer may cite Round 1's
  quote if the code is unchanged.)
- **C-2 (R2-m2, README on `__next`).** Unchanged: the README sentence that a page containing
  `__next` in any case answers 500 naming the trace, fixed by a reviewed change to
  `src/dev/preview-html.ts`.
- **C-3 (base and rebase).** The "base" in step 5, and in step 4's
  `git diff --quiet <base> HEAD -- website/design`, is `git merge-base HEAD
  origin/rebuild/dotnet-platform` at the time of the run. Today that is `c061465`. The records name
  the base SHA built. After any rebase, steps 2 to 9 run again on the new head.
- **C-4 (scope).** Revision 2 adds code only to `scripts/dev-server.ts` (inside
  `createPreviewServer`), tests only to `test/dev-preview.test.ts`, one README sentence (C-14),
  and, for C-12 only, the failed-request check in `dev-tests/hydration.spec.ts`. Any change to
  `src/build/*`, `src/app/*`, `next.config.ts`, `scripts/strip-runtime.ts`,
  `scripts/check-output.ts`, `src/design/*`, `website/design/*`, `packages/blocks/*`, a workflow,
  `tools/browser-suite/expected.json`, `design.test.ts`, `strip-runtime.test.ts` or a lockfile is a
  stop, back to the architect. Any difference in step 5 is a stop. T2's allow-list stays at exactly
  `/undefined` and `/favicon.ico`.
- **C-5 (red first, P-4).** T1.10, including the C-11 case, is committed and shown failing on top of
  `d3b812c` before the retry code exists. The red run is quoted (command, exit code, failing lines),
  and at least T1.10 (a) must fail for the reason the plan gives (the 500 passed through).
- **C-6 (owner-facing wording on the 404s).** Unchanged: `implementation.md` and the pull request
  description name both remaining 404s (`/undefined` from `webgl-fluid-lib.js:1495`,
  `/favicon.ico`), say they are on the old site and in `out/`, and say what fixing each would need.
  They also say that the dev-only `500 /favicon.ico` (M-1) is fixed by the retry, so the favicon is
  now a 404 in dev as in `out/`.
- **C-7 (T2 browser context).** Unchanged: installed Chrome, 1440x900, `reducedMotion:
  'no-preference'`, no touch. Bundled Chromium only after shown equal and quoted.
- **C-8 (what gate 2 needs from the local checks; restated for revision 2's numbering).** T2 is
  local-only, so gate 2 requires, on the final head:
  - step 8: all five fresh `npm run test:dev` runs, both projects passing in each, with each run's
    internal-port line, result line and any `dev-server: next dev answered 500 ...` lines, and the
    `netstat` lines showing 4234, 4237 and the internal port closed after teardown;
  - step 9: the `curl` output (`404` before any page; `404` for `/favicon.ico` and `/nope` after an
    edit, with the matching retry log lines), and the headed-Chrome console after an edit holding
    only the two 404s;
  - step 10: the manual check, including the 500 with Next's error overlay through the real
    `dev-server.ts`, the edit-and-reload check, and the ports closed after Ctrl+C.
- **C-9 (ports and processes).** Unchanged: 4234 to 4239 only, shown free with `netstat -ano`
  before use; stop only processes you started, by PID; never start, stop or reconfigure anything on
  4210, 4211 or 4212.
- **C-10 (commits, B-4).** Unchanged: subjects start with `website-dev-hydration:`, imperative, with
  the attribution trailer; each red commit precedes its fix.
- **C-11 (R3-m1, warm-up and retry failure modes).**
  - A connection error on the warm-up `GET /` or on the retry answers 502 with a one-line
    plain-text body naming the stage that failed (`warm-up` or `retry`) and the path. It is logged
    on one line, like the retry line. It never turns into a success.
  - Neither the warm-up nor the retry can hang without limit: each has a timeout, long enough for a
    first compile of `/` (not under 60 s, and under the T2 `webServer` timeout of 180 s). On expiry
    the preview answers 504 with the same one-line body and log. `implementation.md` names the value.
  - The replay sends no request body.
  - T1.10 gains a case where the stub closes the connection on `/`, giving 502 that names
    `warm-up`, and the stub's request log shows no retry.
- **C-12 (R3-m2, 404 only in both checks).** The failed-request check in
  `dev-tests/hydration.spec.ts` also requires status 404 for the two allowed paths, so a `500
  /favicon.ico` fails that check on its own. This tightens a test, which P-6 allows. Step 8's five
  runs use the tightened spec.
- **C-13 (R3-m3, clean tree after temporary edits).** After each temporary edit is reverted in
  steps 9 and 10, `git status --short -- website/src packages/blocks/src` from the repository root
  prints nothing, and that output is quoted. Step 5's head build runs on a tree where
  `git status --short` shows nothing outside `docs/changes/website-dev-hydration/`, also quoted.
- **C-14 (R3-m4, README on the retry).** The README sentence that revision 2 adds says that a 500
  from `next dev` on GET or HEAD is retried once after rendering `/`, and that if the retry
  succeeds, the first 500 appears only in the terminal, as
  `dev-server: next dev answered 500 for <path>; rendered / (<status>) and retried: <status>`.

### Reviewer Minors accepted

- R3-m1 to R3-m4 are not left open: they are C-11, C-12, C-13 and C-14.
- Round 1's acceptances stand: the three dev-against-production rendering differences of plan 2.5
  (with 2.5's `noindex` wording now corrected in the plan and in the README, `dc802ce`), and the
  dev-only cost of the generic `/__next/i` trace (C-2).
- I accept the tester's m-3 handling in revision 2: step 4 uses the git-ref `npm run design:check`
  that CI runs, plus `git diff --quiet` on `website/design`. The `--source-dir` form's exit 1 on
  base and head alike (CRLF in the read-only checkout) is recorded as pre-existing and is not
  counted as a pass. That is not a weakened gate: CI's own form still runs.
- I accept the cost that concurrent unknown-path requests each trigger one extra render of `/`.
  It is bounded at one warm-up and one retry per request, local only.

### Owner decisions

None is blocking. This approval is a pipeline role, not the owner's confirmation that `AGENTS.md`
requires, and not an owner decision under P-7.

For the owner's attention at confirmation (not decisions this change waits on), in addition to
Round 1's three items:

- Under `npm run dev`, a 500 from `next dev` on GET or HEAD is retried once after rendering `/`. A
  render error that does not repeat on the retry shows in the terminal, not in the browser (C-14).
  A render error that repeats still shows Next's error overlay.

Verdict: APPROVED
