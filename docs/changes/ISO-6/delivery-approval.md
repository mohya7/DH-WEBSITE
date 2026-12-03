# ISO-6 delivery approval (gate 2)

- Tech lead, gate 2. 3 December 2026.
- Branch `change/ISO-6`, worktree `D:\work\DigitalHub\dh-platform-claude-iso-6`, not pushed
  (`git ls-remote origin refs/heads/change/ISO-6` prints nothing).
- Head `23a1f3b8d602a40bb0f5e44a1557022f5f3c8825` ("ISO-6: Record test round 1's answers").
- Base `df113074bffa190edea0c52ecbfa5b0ebefcce81`, ISO-4's squash merge (#92). After
  `git fetch origin`, `git rev-parse origin/rebuild/dotnet-platform` prints the same SHA. Its
  commit date is `2026-12-03 15:14:36 +0200`.
- Track G2, isolation (ADR 0001). This is ISO-6 **part 1**. It closes nothing.
- The owner's words, exactly as the orchestrator relayed them, all given 3 December 2026 in the
  owner's Claude Code session:
  - "i want to run iso 4 and 6";
  - on O-13: "can we host the two application now on local on my machine simulating two
    seaprated servers then i will prepare the server";
  - on ISO-6 now: "Build the parts now (Recommended)".
- Records read:
  - **In full:**
    - `docs/changes/README.md`, `AGENTS.md`, `ENGINEERING_STANDARDS.md` and
      `.github/pull_request_template.md`;
    - `plan.md` (round 2) and `plan-approval.md` (C-1 to C-12);
    - `plan-review.md` Round 2 (lines 257-493);
    - `implementation.md`: run 1, run 2, and "Test round 1: CHANGES NEEDED, and the answers";
    - `test-report.md`: Round 1, `CHANGES NEEDED`, and Round 2, `Verdict: APPROVED`. The file is
      untracked.
  - **In part:**
    - `plan-review.md` Round 1: the headings and the verdict;
    - the refinement plan: lines 14-32, 113 and 217;
    - `docs/PROJECT_PROFILE.md`, the table;
    - ISO-4's `delivery-approval.md`: the decision, the F-ISO4-3 ruling (lines 32-75), push and
      merge conditions, open items, "For ISO-6", and the Definition of Done, read as precedent.

## Decision

**Approved.**

- The diff is the approved plan as gate 1 amended it (C-1 to C-12), plus round 2's two fixes for
  the tester's M-1 and m-4. Nothing outside it changed.
- The red tests came before every planned fix, and before both round 2 fixes. The tester showed
  them red, then green.
- The tester's evidence is real, and I re-ran the fastest suite that covers the change.
- No Blocker or Major is open.

The rulings the orchestrator asked for:

| Item | Ruling |
|---|---|
| m-1, the timeout fix | Accepted as a recorded departure, not an exception. The missing test goes to ISO-6b. See below |
| R2-m1, the broken fragment | Accepted as left. The correct reading is recorded below |
| N-1, c6's edit of ISO-4's residual bullet | Accepted in ISO-6's scope. F-ISO4-3 is closed by this pull request when it merges |
| R2-N1, R2-N2 | Inputs for ISO-6b's plan, with a third from my own reading (I-3) |
| C-12, the merge day | A merge condition: not before **4 December 2026**. It does not hold the push or the pull request |
| N-2, the records commit with no body | Accepted as left |

None of these sets a rule aside, so no owner decision is needed for part 1. O-13 stays open.

This approval is a role in the pipeline. It is not the owner's confirmation to push, and it is not
an owner decision.

### Ruling on m-1: accepted as a recorded departure; the missing test goes to ISO-6b

`f9824d5` ("ISO-6: Make --timeout-ms cover connecting, not only an idle socket") was `7f673b0`
before the rebase, and `af556f3` before that. It went in:

- after c2, outside the approved c1 to c6 order;
- with no failing test before it;
- without a stop for the tech lead.

The developer reported it in `implementation.md` before the fix, and I read the diff myself.
`request.setTimeout` becomes a wall-clock `setTimeout` set before the request, with a single
`settle()`. It changes one file, `deploy/exposure/exposure-test.mjs`.

**The missed stop.** Gate 1 says "A state that neither file foresees is a stop, reported to the
tech lead". The developer should have stopped.

- The departure is recorded here, and it is not a precedent.
- I do not send the change back for it. The fix sits inside plan 3.1's own definition
  (`--timeout-ms <n>`: "Per probe"; "No answer: ... or the timeout"). It adds no option, export,
  file or count, and the plan already foresaw the behaviour.
- The tester re-ran every case on the fixed code in both rounds.

**The missing test.** This is a review finding accepted under P-4, not an exception under section 6
or P-7:

- **P-4 is enforced "by review"** (`ENGINEERING_STANDARDS.md` section 1). This review accepts the
  finding explicitly, as the template's "Review findings accepted" provides.
- **B-6 (red test before a security fix) does not apply.** No verdict changed. A dropped SYN or a
  stalled lookup was "no answer" before the fix and is "no answer" after it. Only the time the
  runner waits changed.
- **The code had never left the branch.** It corrected c2's own unmerged code before any tester saw
  it. It does not fix behaviour that anyone relied on.
- **History cannot be rewritten (B-5),** so a red commit cannot be put before `f9824d5` now.
- **A deterministic test needs something outside the plan:** a lookup hook (a new option or export)
  or a network that drops packets. A stand-in that accepts and never answers exercises only the
  idle path, which worked before the fix. The tester agreed (R2-5).
- **The behaviour is measured.**
  - The developer's stubbed-lookup reproduction gave "no timeout within 2000 ms" before the fix.
  - The tester measured 255 ms (round 1) and 290 ms (round 2) for a hanging `--closed` probe at
    `--timeout-ms 200`.

**Where the test goes.** ISO-6b's plan covers the pre-connect timeout with a deterministic test,
for example through a lookup hook that its plan names. The Definition of Done box for tests stays
open on this row (see the draft below).

### Ruling on R2-m1: accepted as left, correct reading recorded

`implementation.md` lines 1334-1336, under "Hand-offs: changes since run 2", state the new merge
line, then repeat its tail as a fragment.

The correct reading, which this file records (section 7: "A correction is appended with its date;
the original stays"):

> **Changed:** the draft pull request description's merge line now reads: "Rebased on ISO-4's
> merge `df11307`; ISO-4 merged on 3 December 2026, so ISO-6 merges on a later day (ISO-4 C-12)",
> and it names F-ISO6-3.

Lines 1335-1336 are a leftover duplicate of that line and carry nothing else. The draft
description in `implementation.md` (lines 970-995) is superseded by the one below, which follows
the template.

### Ruling on N-1: c6's edit of ISO-4's residual bullet is in ISO-6's scope

- **What changed.** `git diff origin/rebuild/dotnet-platform...HEAD -- docs/security-deployment.md`
  shows two things:
  - ISO-4's residual bullet under "Studio API: the required host": 3 lines out, 5 in;
  - ISO-6's new section, "Studio host: allow-list and exposure test (ISO-6)".
- **The routing.** ISO-4's `delivery-approval.md` (lines 65-73) routes F-ISO4-3 to "ISO-6's c6".
  It names this bullet as the target, and leaves the scope to "ISO-6's gate (gate 1 re-ruling or
  gate 2)". Its fallback, a standalone docs change, applies only if ISO-6 does not take it, and it
  "must not be left on the integration branch past ISO-6's gate 2".
- **Why I accept it:**
  - the file is in ISO-6's 4.1;
  - the edit is wording on the same topic, the empty-`Host` residual that ISO-6's W-E and S-E
    probe, so B-8 holds;
  - it makes ISO-4's line "ISO-6's exposure test checks it" true by narrowing it to the HTTP/1.0
    form ISO-6 actually probes;
  - it changes no test or count;
  - the tester measured the facts in the new wording on the simulation (`test-report.md` Round 1,
    section 6): an empty HTTP/1.1 `Host:` gets 200 on `/health` from the admin API.
- **The option taken is the second of the two ISO-4 offered:** the text says only the HTTP/1.0
  form is probed. The first option, an HTTP/1.1 empty-`Host:` probe, would change T-1's R + 25 and
  the 58-case count that gate 1 fixed. It goes to ISO-6b as input I-4.
- **F-ISO4-3 is closed** when this pull request merges. No standalone docs change is needed.

### R2-N1, R2-N2 and my own reading: inputs for ISO-6b's plan

None of these is a defect in part 1. Each follows plan 3.1's definition of "no answer", and each
fails closed or is stated.

- **I-1 (R2-N1).** A server that completes the TLS handshake and then never answers is judged "no
  answer" when the timeout runs out. A Studio that is really open would answer, so this is unlikely
  to hide one. ISO-6b's plan should decide whether B and C tell "silent at TCP" from "silent after
  TLS".
- **I-2 (R2-N2).** Errors outside the silent list, such as `ENOTFOUND` or `EHOSTUNREACH`, now fail
  B, C, W-H and W-E. That is correct under P-5. In Phase D, a DNS or routing fault on an outside
  runner stops the run, and ISO-6b's runbook must say how the runner diagnoses it.
- **I-3 (mine, from `f9824d5` and `caddac8`).** The wall-clock timer also covers name lookup.
  - A lookup that **fails** (`ENOTFOUND`) fails the probe.
  - A lookup that **stalls** past `--timeout-ms` is recorded as `timeout`, which is silent, so it
    passes B and C.
  - So, from an outside runner, a stalled DNS lookup is indistinguishable from a dropped SYN.
  - ISO-6b's plan should give `--*-connect` an address resolved separately, or record the
    resolution, for the blocked-mode and `--closed` runs.
- **I-4 (F-ISO4-3).** Whether W-E and S-E gain an HTTP/1.1 empty-`Host:` variant. Follow-up
  F-ISO6-1 (`AllowEmptyHosts` off) would cover both forms.
- **I-5.** The pre-connect timeout test (m-1, above).
- **I-6.** The C-7 list and the other R-3 notes:
  - no admin 404 and no 405 on today's 61 routes;
  - an anonymous `POST /api/v1/auth/logout` gets 204;
  - Vite's `/api` prefix is case-sensitive.

### C-12: the merge day

- ISO-4 was squash-merged as `df11307` on 3 December 2026 (`2026-12-03 15:14:36 +0200`).
- ISO-4's M-e holds. `gh run list --commit df113074bffa190edea0c52ecbfa5b0ebefcce81` shows all
  three `completed` / `success`:
  - CI `47113664015`;
  - Security `47113664023`;
  - Workflow lint `47113664034`.
- ISO-6 already sits on `df11307`, with the C-10 rebase done: `git rebase --onto df11307 b521398
  change/ISO-6`, quoted in `implementation.md`.
- **ISO-6 merges no earlier than 4 December 2026.** That is a merge condition (M-e below). The push
  and the pull request may go ahead earlier, on the owner's confirmation.

### N-2: the records commit has no body

`aef0aca` ("ISO-6: Plan") has the trailer and no body. That is a B-4 gap. Gate 1's C-1.1 named only
its subject, and ISO-4's `fa0ecfb` is the same. I accept it as left, because a rewrite would change
every SHA the records cite (B-5). The records commit in P-2 below has a body.

## What I verified myself (3 December 2026)

### Scope

```
$ git fetch origin
$ git rev-parse origin/rebuild/dotnet-platform
df113074bffa190edea0c52ecbfa5b0ebefcce81
$ git diff --name-only origin/rebuild/dotnet-platform...HEAD
api/tests/DigitalHub.Api.Tests/ExposureRouteListTests.cs
deploy/README.md
deploy/allow-list/studio-ipsecurity.config.template
deploy/allow-list/studio-security-group.template.json
deploy/exposure/admin-routes.json
deploy/exposure/exposure-test.d.mts
deploy/exposure/exposure-test.mjs
deploy/local-two-hosts/allow-list-gate.d.mts
deploy/local-two-hosts/allow-list-gate.mjs
deploy/local-two-hosts/sim-env.ts
deploy/local-two-hosts/start.ts
docs/changes/ISO-6/implementation.md
docs/changes/ISO-6/plan-approval.md
docs/changes/ISO-6/plan-review.md
docs/changes/ISO-6/plan.md
docs/security-deployment.md
studio/test/exposure.test.ts
studio/tsconfig.node.json
```

- This is exactly plan 4.1 plus the records.
- Nothing changed under `api/src`, `website/`, `studio/src`, `studio/e2e` or `.github`, and no
  lockfile, migration, baseline or `known-findings.json` changed.
- `ENGINEERING_STANDARDS.md`, `AGENTS.md` and `docs/quality/` are untouched.
- The `studio/tsconfig.node.json` diff is the one `include` line:
  `"../deploy/**/*.ts", "../deploy/**/*.d.mts"` appended.
- `docs/security-deployment.md`: ISO-4's residual bullet (N-1) and the new section.
- `git status --short` shows only `?? docs/changes/ISO-6/test-report.md`.

**Parallel work.**

- `gh pr list --state open` lists #90, #89, #88 and #60.
- A check of their files for `deploy/`, `security-deployment`, `tsconfig.node`,
  `studio/test/exposure` and `ExposureRoute` prints nothing (exit 1).
- `git branch -r | grep -iE "gap-23|route"` prints only `origin/change/GAP-REACT-ROUTER`. There is
  no GAP-23 branch, so C-11 holds.

### Commits (B-4, B-5, B-6)

`git log --format=... origin/rebuild/dotnet-platform..HEAD` lists 15 commits:

- every subject starts `ISO-6:` and is imperative;
- every commit carries `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`;
- 14 have a body that says why. `aef0aca` has none (N-2).

Red before green:

| Red commit | What it touches | Fix after it |
|---|---|---|
| `43582ab` (c1) | Only the test file, the `tsconfig.node.json` line, the two `.d.mts` files and stubs | `9aeed94` (c2) |
| `92de17f` (c3) | Only `ExposureRouteListTests.cs` and the test file | `68521cc` (c4) |
| `cfd887f` | Only `studio/test/exposure.test.ts` | `caddac8` (the M-1 and m-4 fixes) |

`f9824d5` is the exception (m-1).

**P-6, nothing weakened.** `cfd887f` deletes two test lines. They are T-11's leading-slash case and
its type, and both are re-added unchanged with an added `also` check. No assertion was removed.

**The M-1 fix**, read in `git show caddac8`:

- `isSilent()` accepts only `ECONNREFUSED`, `ECONNRESET`, `ECONNABORTED`, `EPIPE`, `ETIMEDOUT`,
  the script's timeout, and a close with no status line.
- `judgeSilent` and `refusedByWebsiteServer` fail any other unanswered probe.
- TLS checks the certificate against the entry's host name, and sends no SNI for an IP address.
- That matches plan 3.1's "No answer".

### Tests I re-ran (in `studio/`, at `23a1f3b`)

```
$ npx tsc -b                                   exit 0
$ npx vitest run test/exposure.test.ts         exit 0
 Test Files  1 passed (1)
      Tests  58 passed (58)
$ npm test                                     exit 0
 Test Files  18 passed (18)
      Tests  182 passed (182)
```

58 is the count gate 1 fixed (C-5), and 182 = 124 + 58. `git status --short` was unchanged
afterwards.

**NOT RUN by me:**

| Check | Why | Covered by |
|---|---|---|
| X-1, the admin and public suites | I have no one-writer clearance for `DigitalHubContent_Test` (C-6) | The tester's round 2, R2-2: 637/637 and 195/195 at `23a1f3b`, `L0: CLEAR` first. CI `api` (M-b) |
| The two-host simulation (R-1 to R-8) | It drops `DigitalHubContent_E2e`, and I have no clearance | The tester's R2-4 |
| The Studio end-to-end suite | Same reason; no `studio/e2e` change | The tester's round 1: 39 passed at `7ac61c4`. That was before round 2, which changed only `deploy/README.md`, `exposure-test.mjs`, `docs/security-deployment.md`, the test file and the record: no `studio/e2e` or product file. `git diff b521398 df11307` is empty, so the base tree is the same. CI `studio` (M-a) |
| gitleaks, Semgrep, actionlint | Not installed or not run here | Security and Workflow lint (M-d). Semgrep does not scan `deploy/` (F-ISO6-3) |

### Other things I read

- **The allow-list stays OFF.**
  - `grep -n ipSecurity studio/public/web.config` exits 1.
  - The templates hold no address literal. They have `allowUnlisted="false"`,
    `denyAction="AbortRequest"`, and port 443 only.
- **C-10, honesty.** I grepped the diff, the records, `deploy/` and the runbook for claims that
  GAP-37 or ISO-6 is met, closed or done.
  - Every hit says the item moves to ISO-6b, cites GAP-37 as a source, or states a condition for
    closing it later.
  - The runbook section says "Nothing here has been run against a real server" and puts the live
    runs and the closing of GAP-37 and ISO-6 in "ISO-6b, Phase D".
  - The coverage table's three "Moved" rows are kept.
  - The runbook section opens: "The exposure test ... proves from outside that the website's
    domain reaches only the two forms, and that the Studio host answers only where it should."
    That describes what the tool is for, not a result. The same paragraph says "Nothing here has
    been run against a real server", so I rule it is not a claim and needs no change.
  - **Nothing claims GAP-37, ISO-6, the allow-list, or "the build machine on the list" is met or
    partly met.**
- **Gate 1's text conditions, checked in the diff myself.** I read runbook rows 1 to 7 and
  `deploy/README.md` lines 60-140.
  - **C-4.**
    - The basis of `--website-405 accept` is the anonymous 401 before routing, with ISO-4's H-3
      quote, in both files. The empty-body check is named "a stand-in check only".
    - Any W-R or W-X 400 reads as a "possible forward" that stops go-live: runbook row 4 and the
      README.
    - Closing GAP-37 on an `accept` run needs "the owner's words and a D-NNN entry".
    - `--foreign-host-400 accept` needs ISO-6b's gate 1, with the site and binding list quoted.
  - **C-5.4.** Runbook step 3 names all three options.
  - **C-5.5.** Row 5 and the README's cost list both carry the `shared` case and the pre-ISO-4
    case.
  - **C-8.** The README's "Read first" box carries all four points: an end-to-end-class run that
    drops and owns `_E2e`; not during any end-to-end run; not the manual-review environment, which
    stays on `DigitalHubContent_Studio`; and everything entered is disposable. The tester confirmed
    the same four in `launcherUsage`.
  - **Row 4** also says that a TLS failure on B or C means the address accepted the connection
    (M-1).

### The tester's evidence

It is real, not claimed:

- commands with exit codes and output, on detached worktrees at `7ac61c4` and `23a1f3b`;
- red runs at `4ced032`, `c1a1f00` and `cfd887f`;
- X-1's printed text diffed against the committed `admin-routes.json`: identical;
- `_E2e` row counts unchanged across R-2;
- recording stand-ins that saw no credential header;
- PIDs, and process-tree checks before each kill;
- log greps for secrets;
- `e2eResetSql` refusing eleven hostile catalog names.

The tester's c1 and c3 reds ran at `4ced032` and `c1a1f00`, which became `43582ab` and `92de17f`
after the rebase onto `df11307`. The trees are the same, because `git diff b521398 df11307` is
empty. The `cfd887f` red ran on the current branch.

Round 2 re-ran R-1 to R-8 because the script changed. M-1 was reproduced against the fixed script
with a trusted certificate, an untrusted certificate and a raw-address `--closed https://`.

### Coverage table

Every row in `implementation.md`'s run 2 table and in its round 2 table has evidence, or is
"Moved" with a destination:

- ISO-6b, Phase D: the live runs, GAP-37 and ISO-6;
- the owner: O-13;
- follow-up F-ISO6-3: Semgrep's roots.

`test-report.md` verifies each row, in Round 1 and in Round 2. CI-dependent rows are "Pending CI"
(M-a, M-b).

## Push conditions

- **P-1.** Push only on the owner's own confirmation, quoted with the date. This approval is not
  that confirmation.
- **P-2. Records commit.** `test-report.md` is untracked. Before pushing, commit exactly these two
  paths, staged by exact path:
  - `docs/changes/ISO-6/test-report.md`;
  - `docs/changes/ISO-6/delivery-approval.md`.

  Use the subject `ISO-6: Add the test report and the delivery approval`, with a body that says why
  and ends with the attribution trailer (B-4).

  Afterwards:
  - `git status --short` is empty;
  - `git diff --name-only 23a1f3b HEAD` lists only those two files.

  **This approval covers the tree at `23a1f3b`.** Any other file in that diff voids it.
- **P-3. If the base moves.** Run `git fetch origin` before pushing and before merging. #88, #89
  and #90 are open, and the forced wait to 4 December gives them time to merge.

  If `origin/rebuild/dotnet-platform` is no longer `df11307`:
  - do not rebase, because every SHA the records cite would change;
  - stop, and return to gate 2. Gate 2 decides between merging the base into the branch (B-3) and
    pushing as is, and checks whether the new base adds an admin route (X-1).
- **P-4. No rewrite.** Do not rewrite history. `43582ab`, `92de17f` and `cfd887f` are cited as the
  red evidence.
  - Push `change/ISO-6` only, by name, without force (B-2, B-5).
  - Open the pull request against `rebuild/dotnet-platform`, with the description below.
- **P-5. No baseline entry.** Add no entry to any baseline, allow-list or `known-findings.json` for
  this change.

## Merge conditions, on the pull request's CI for its final head

| Id | Job | Condition |
|---|---|---|
| M-a | CI `studio` | `npx tsc -b` passes; Vitest `182 passed`; e2e `39 passed`, 0 failed |
| M-b | CI `api` | Admin `total="637" failed="0"`, ISO-4's 636 + X-1. Public `total="195" failed="0"`, unchanged. Build `13 Warning(s)`, `0 Error(s)` |
| M-c | CI `website`, `website-browser`, `section-compare` | Unchanged from base run `47113664015` (no `website/` change) |
| M-d | Security, Workflow lint | Green: gitleaks on the pull request's commits and on history, 0 new; Semgrep `0 new`; npm and dotnet audit `0 new`; actionlint. **Semgrep's roots do not include `deploy/`**, so M-d says nothing about `deploy/`. The tester's local scan of `deploy/` gave 0 results. That gap is F-ISO6-3 |
| M-e | Order (C-12) | ISO-4's M-e holds (base runs above). **The owner squash-merges ISO-6 no earlier than 4 December 2026.** After the merge, CI, Security and Workflow lint run green on `rebuild/dotnet-platform`, with their run ids recorded |

## Open items

- **CI on the final head** (M-a to M-d) and **the merge** (M-e). Both are pending, because nothing
  is pushed.
- **ISO-6b, Phase D.** Folder `docs/changes/ISO-6b/`. It covers:
  - the live runs: from inside the list, from the build machine, and from outside;
  - applying the allow-list, or recording the O-13 "no" text;
  - closing GAP-37 and ISO-6;
  - ISO-5's seven Phase D checks;
  - inputs I-1 to I-6 above.

  It waits on the servers, D1, O-13 and O-10.
- **O-13** (owner): open, not asked again. The allow-list is OFF.
- **Proposed follow-ups**, not asked:
  - **F-ISO6-1:** turn `AllowEmptyHosts` off. It covers both empty-`Host` forms.
  - **F-ISO6-2:** share the `_E2e` reset between `start-api.ts` and the launcher.
  - **F-ISO6-3:** add `deploy` to `run-semgrep.sh`'s roots and to its golden copy. That is a
    security-workflow change.
- **F-ISO4-1**, the admin API's `KnownProxies`, stays open. It is runbook row 1.
- **F-ISO4-3** closes when this pull request merges (N-1).
- **The TL-2 hand-off.** After ISO-6 merges, any change that adds, removes or re-templates an admin
  route regenerates `deploy/exposure/admin-routes.json` from X-1's failure message, in its own
  pull request. GAP-23 extends or replaces the file.
- **Local state.** `DigitalHubContent_E2e` holds R-7's contact and the seeded users, and the next
  end-to-end run resets it. After the simulation, `website/out` forwards to 4263, and the next
  local e2e run needs a website rebuild (`deploy/README.md`).

## Draft pull request description

Title: **ISO-6 (part 1): Add the exposure test, a local two-host run, and the Studio allow-list
kept OFF until O-13**

```markdown
## What and why

ISO-6 part 1, refinement plan Track G2 (ADR 0001 points 5 and 6). It builds what works without
servers: an exposure test that takes the website and Studio host names, the admin route list it
probes, a local simulation of the two hosts, allow-list templates that stay OFF, and the Phase D
runbook steps.

**This pull request closes nothing.** The live run against the real servers (from inside the
list, from the build machine, and from outside it) is ISO-6b, Phase D, and stays open. GAP-37
and ISO-6 stay open, and so does O-13. No allow-list is applied. The local simulation and the
unit-test stand-ins are evidence for the script and the route list only, not for GAP-37.

## Scope and boundaries

In scope:

- `deploy/exposure/exposure-test.mjs` and `.d.mts`: a Node-only command. It takes `--website`
  and `--studio` origins and optional connect addresses, and has three runner options with strict
  defaults (`--layout`, `--website-405`, `--foreign-host-400`). It also takes `--closed` and
  `--studio-expect answer|blocked`. It exits 0, 1, or 2 for a usage error, and sends nothing on a
  usage error.
- `deploy/exposure/admin-routes.json`: 61 admin `(method, template)` pairs, guarded by X-1
  (`ExposureRouteListTests`).
- `deploy/local-two-hosts/`:
  - `start.ts`, `sim-env.ts`: the launcher and its settings. The website is on 4261, the Studio
    on 4262, both APIs are on loopback, and the database is `DigitalHubContent_E2e`, reset at
    every start. It needs `--reset-e2e`.
  - `allow-list-gate.mjs`: a TCP stand-in for the Studio's network edge.
- `deploy/allow-list/`: an IIS `ipSecurity` template and an AWS security-group template. They
  hold placeholders only and are not applied.
- `deploy/README.md`.
- `docs/security-deployment.md`: the new section "Studio host: allow-list and exposure test
  (ISO-6)", and ISO-4's empty-`Host` residual bullet reworded (F-ISO4-3).
- `studio/test/exposure.test.ts` (58 cases), and one `include` line in
  `studio/tsconfig.node.json`.
- `api/tests/DigitalHub.Api.Tests/ExposureRouteListTests.cs` (X-1).

Out of scope, and unchanged: `api/src`, `website/`, `studio/src`, `studio/e2e`, `.github`,
migrations and lockfiles. `studio/e2e/env.ts` is imported, not edited.

Also out of scope: the live runs, IIS and ARR checks, real host names and deploy values (ISO-6b);
GAP-23's route list with policies; `AllowEmptyHosts` (F-ISO6-1).

**For other changes after this merges.** Any change that adds, removes or re-templates an admin
route regenerates `deploy/exposure/admin-routes.json` from X-1's failure message, in its own pull
request. X-1 blocks at once (gate 1, TL-2). GAP-23 extends or replaces the file.

## Security impact

- **Routes, policies and product code:** none changed.
- **Data:**
  - The exposure test is anonymous. It sends invalid form bodies only, follows no redirect and
    writes nothing (T-9, T-10). On the simulation, the `_E2e` row counts were unchanged across a
    run.
  - The launcher drops and recreates only `DigitalHubContent_E2e` (`e2eResetSql`,
    `assertSafeCatalog`, L-1 to L-4). It never touches `DigitalHubContent` or
    `DigitalHubContent_Studio`, and it is not the manual-review environment.
- **Secrets:** none committed or printed. The templates hold placeholders, and no address is
  written.
- **"No answer":** only refused, reset, closed with no status line, or the timeout. A TLS failure
  after the server accepted the connection fails the probe (test round 1, M-1, fixed red-first).
- **Dependencies:** none added.
- **Residuals, stated:**
  - the empty-`Host` form: HTTP/1.1 with an empty `Host:` passes host filtering, and only the
    HTTP/1.0 no-`Host` form is probed;
  - W-H and W-E pass by construction on the simulation;
  - the gate is a stand-in;
  - Semgrep does not scan `deploy/` (F-ISO6-3).

## Tests and evidence

Red first:

| Red commit | Result | Made green by |
|---|---|---|
| `43582ab` (c1) | 54 red, 3 green controls | `9aeed94` |
| `92de17f` (c3) | X-1 and T-13 red | `68521cc` |
| `cfd887f` | 4 red: TLS on T-6, T-8; unsendable template on T-11 | `caddac8` |

Each red was shown by the developer and again by an independent tester on a detached checkout.
The tester's c1 and c3 reds ran at `4ced032` and `c1a1f00`, before the rebase onto ISO-4's
merge. The trees are the same.

At `23a1f3b`, re-run by the tech lead:

- `npx tsc -b`: exit 0;
- `npx vitest run test/exposure.test.ts`: 58 passed;
- `npm test`: 182 passed (124 + 58).

From the tester, round 2, at `23a1f3b`:

- `dotnet build -c Release`: 13 warnings (unchanged), 0 errors;
- `dotnet test DigitalHub.slnx -c Release`: admin 637/637 (636 + X-1), public 195/195.

From the tester, round 1, at `7ac61c4`: Studio e2e 39 passed. Round 2 changed no `studio/e2e` or
product file.

The local two-host simulation (tester, round 2):

| Run | Result |
|---|---|
| R-2, inside | Exit 0, `exposure: 87 probes, 0 failed` |
| R-3, entries swapped | Exit 1, 82 of 86 failed |
| R-5, gate stand-in | Blocked mode exit 0; answer mode through the closed gate exit 1 |
| R-6, a reachable public API as `--closed` | Exit 1, for `http` and for `https` |
| R-7, the full path | Contact 201, sign-in 200, inbox total 1 |

NOT RUN:

- gitleaks locally: covered by Security `gitleaks-pr` and `gitleaks-history`;
- IIS, ARR, HTTP.sys, TLS on real servers, DNS: ISO-6b, Phase D.

Base CI on `df11307`: CI `47113664015`, Security `47113664023` and Workflow lint
`47113664034`, all success. PR head runs: pending.

### Coverage table

"Done locally" means on the simulation and the stand-ins. That is evidence for the script and
the route list only, not for GAP-37.

| Item | Source | Status | Evidence |
|---|---|---|---|
| The exposure test takes the two host names and URLs, and runs against real servers as committed. Three runner options with strict defaults, printed and tested | Owner answer 3; plan review F-2; R2-F5 | Done locally (the live run moves to ISO-6b) | T-1, T-14 to T-16 red at `43582ab`, green from `9aeed94`; R-2 `rules:` line |
| Through the website's domain, W-R and W-X need 404. Any 400 is a possible forward; the 405 option needs the website's shape; W-H and W-E refuse any 400 by default | GAP-37 Done when; ADR 0001 point 6; F-1; R2-F2 | Done on stand-ins and locally | T-2 (5), T-14 (3), T-16 (2); R-2: W-R 61 and W-X 10, 0 failed; R-3: 70 of 71 W probes fail when swapped |
| An empty, missing, malformed or unsendable route list is exit 2, before any request | P-5; F-3; test round 1 m-4 | Done | T-11 (16), T-17; the unsendable template red at `cfd887f`, green at `caddac8`; the CLI exits 2 with 0 requests |
| The Studio host does not serve the two forms (S-5), whichever way ISO-4's ruling goes | ADR 0001 point 5 | Done locally | T-18 (4); R-2 S-5; R-4 row 5 `401` |
| Through the website's domain the two forms answer, and only they do (F-1 to F-4) | Refinement plan line 217 | Done locally | R-2; R-4 row 2; R-7 contact 201 |
| The Studio host and the admin API answer there (S-1, S-2); the admin API refuses the website's host (S-4) | GAP-37 Done when; ISO-4 risk; ISO-5 R2-F1 | Done locally | R-2; R-4 rows 3 and 4; R-7 sign-in 200, total 1 |
| Empty-`Host` requests: W-E judged, S-E recorded. The HTTP/1.1 empty `Host:` form is stated as not probed | ISO-4 C-7 m-4; F-ISO4-3 | Done for HTTP/1.0 (W-E passes by construction locally). The empty form is documented; a probe goes to ISO-6b | T-7, T-16; R-2 `residual m-4: 400`; runbook row 7 |
| The build machine's route is reachable from inside the list (S-3) | Refinement plan line 217 | S-3 done locally; the live part moves to ISO-6b | R-2 S-3; runbook step 3(b) |
| B and C pass only on refused, reset, closed or timeout; never on a TLS failure | Plan 3.1; P-5; test round 1 M-1 | Fixed red-first; the live proof moves to ISO-6b | T-6, T-8 red at `cfd887f`, green at `caddac8`; R-6 `https` on the simulation |
| "From outside the list, the Studio host does not answer": probe B and the gate stand-in | Refinement plan line 217 | Probe and stand-in only; the proof moves to ISO-6b | T-6, G-1 to G-3; R-5 (a stand-in, not GAP-37 evidence) |
| The public API's own address is not reachable (probe C) | ISO-5 plan line 463 | Local negative control done; the live check moves to ISO-6b | R-6 exit 1 |
| `--timeout-ms` covers connecting and name lookup | Developer's run 1 finding; test round 1 m-1 | Fixed in `f9824d5`, no unit test; accepted at gate 2, and the test moves to ISO-6b | Scratch reproduction; tester measured 290 ms at `--timeout-ms 200` |
| The exposure test is not vacuous and writes nothing | Plan 3.1 | Done | T-9, T-10; R-3, R-6; `_E2e` row counts unchanged across R-2 |
| The admin route list is complete and guarded (X-1, T-13) | Plan 3.2 | Done | Red at `92de17f`, green at `68521cc`; 61 entries, X-1's text identical to the file |
| The local two-host simulation, on `_E2e`, with no system change | Owner answer 2; F-5, F-8, F-9 | Done locally | L-1 to L-4; R-1, R-4, R-7, R-8 |
| The allow-list is OFF until O-13, includes the build machine, and invents no address | Owner answer 3; ADR 0001 point 5 | Templates only; nothing applied | A-1, A-2; runbook row 2 |
| Runbook steps, written after ISO-4's gate 2 | Owner answer 3; ISO-4 C-11 | Written | `cfb3c02` |
| ISO-5's seven Phase D checks, O-a and F-ISO4-1 as runbook rows | ISO-5 delivery approval; ISO-4 plan 9 | Rows written; the checks and values move to ISO-6b | Runbook rows 1 and 6 |
| Semgrep covers `deploy/` | Test round 1 m-3 | Moved: F-ISO6-3 | Local scan: 0 results |
| Studio Vitest 182; admin 637; public 195; nothing else changes | Plan 5.2, 5.3 | Done locally; M-a and M-b pending CI | Tech lead and tester at `23a1f3b` |
| The live run against the real servers: inside, build machine, outside | Refinement plan line 217; owner answer 3 | Moved: ISO-6b, Phase D | — |
| O-13: allow-list on, or the "only barrier" text recorded | `ENGINEERING_STANDARDS.md` O-13 | Moved: owner decision, open; applied in ISO-6b | — |
| GAP-37 and ISO-6 closed | Refinement plan lines 113 and 217 | Moved: ISO-6b, Phase D | — |

## Owner decisions

The owner's words, as relayed by the orchestrator, all given 3 December 2026 in the owner's Claude
Code session:

- "i want to run iso 4 and 6"
- On O-13: "can we host the two application now on local on my machine simulating two seaprated
  servers then i will prepare the server"
- On ISO-6 now: "Build the parts now (Recommended)"

O-13 is not decided. The allow-list stays OFF until the owner answers it in ISO-6b.

## Definition of Done

- [ ] Requirement and acceptance criteria are stated and met (criteria that only a deploy can
  prove are named as such). Part 1's criteria are met locally. GAP-37 and ISO-6's Done-when ("From
  outside the list, the Studio host does not answer; through the website's domain only the two
  forms answer") can only be proven by a deploy, ISO-6b. Open until M-a on the PR head
- [x] Code follows the engineering standards (layout, naming, size, error handling, no prohibited
  patterns)
- [x] No new prohibited constructs in touched code. `deploy/` is tooling whose purpose is network
  probing, not application code
- [x] Every new or changed route has a guard and, when it carries a record id, a record scope. No
  route is added or changed
- [ ] Tests exist for the behaviour changed; changed-line coverage meets the gate; every security
  fix has a regression test. All behaviour has tests, and M-1 has its red-first regression test,
  except the pre-connect timeout (`f9824d5`, accepted below; its test goes to ISO-6b).
  Changed-line coverage is not measured while G-8 is a Gap
- [ ] PR checks are green on the final head (run IDs quoted)
- [x] Independent code review was run and its findings are fixed or explicitly accepted below
- [x] Reviewed by someone other than the author, or the approver's review is recorded and the AI
  governance rules were followed. Plan review, two tech-lead gates and an independent tester on
  detached checkouts
- [x] Rollback is understood: revert this PR. No schema, data or deployed state outlives it, and
  `_E2e` is reset on every run. If ISO-4 is ever reverted, revert ISO-6 first
- [ ] Deployment note: nothing deploys before Phase D. The owner squash-merges into
  rebuild/dotnet-platform no earlier than 4 December 2026 (ISO-4 merged on 3 December). CI,
  Security and Workflow lint re-run after the merge

## Review findings accepted

- **Test round 1, m-1.** The `--timeout-ms` fix (`f9824d5`) went in after c2 with no failing test
  first and without a stop for the tech lead. No verdict changed, and the behaviour is measured
  (290 ms at `--timeout-ms 200`). A deterministic test needs a lookup hook outside this plan, so it
  goes to ISO-6b. Recorded as a departure, not a precedent.
- **Test round 1, m-3.** CI's Semgrep does not scan `deploy/`. Follow-up F-ISO6-3. The local scan
  gave 0 results.
- **Test round 2, R2-m1.** A duplicated fragment in `implementation.md` (lines 1334-1336). The
  correct reading is in `delivery-approval.md`.
- **N-2.** The records commit `aef0aca` has no body. It is left as is, rather than rewriting
  history.
- **Inputs for ISO-6b, not defects:**
  - a timeout after a TLS handshake counts as silence (R2-N1);
  - DNS and routing errors now fail closed (R2-N2);
  - a stalled lookup counts as silence (I-3);
  - the HTTP/1.1 empty-`Host:` probe (F-ISO4-3);
  - the C-7 list: on today's 61 routes, no admin 404 and no 405; an anonymous logout gets 204;
    Vite's `/api` prefix is case-sensitive.

Follow-ups:

- ISO-6b, Phase D: the live runs, the allow-list, closing GAP-37 and ISO-6;
- O-13: owner, open;
- F-ISO6-1: `AllowEmptyHosts` off;
- F-ISO6-2: share the `_E2e` reset;
- F-ISO6-3: Semgrep roots;
- F-ISO4-1: the admin API's `KnownProxies`, open.

F-ISO4-3 closes with this merge.

## Governance

- [ ] `AGENTS.md` coverage table or phase document updated. The coverage table is above and in
  `docs/changes/ISO-6/implementation.md`. The refinement plan's ISO-6 and GAP-37 rows are not
  changed, because neither is closed
- [x] `docs/deferred-items.md` updated for any exception. No exception is taken
- [x] Documentation updated: `docs/security-deployment.md`, `deploy/README.md`

🤖 Generated with [Claude Code](https://claude.com/claude-code)
```

### Boxes that cannot be ticked yet

- **Requirement met:** part 1 is open until M-a on the PR head. GAP-37 and ISO-6 can only be proven
  by a deploy (ISO-6b).
- **Tests:** the pre-connect timeout has no test (m-1, to ISO-6b). Changed-line coverage is not
  measurable while G-8 is a Gap.
- **PR checks green on the final head:** nothing is pushed.
- **Deployment note:** the merge (no earlier than 4 December 2026) and the post-merge runs are the
  owner's and CI's.
- **Governance, coverage table or phase document:** the refinement plan rows stay open, by design.

This approval is a role in the pipeline. It is not the owner's confirmation, and it is not an owner
decision.

Verdict: APPROVED
