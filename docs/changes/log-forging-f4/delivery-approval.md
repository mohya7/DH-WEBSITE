# log-forging-f4: delivery approval

Technical lead, gate 2. Branch `change/log-forging-f4`, worktree
`D:\work\DigitalHub\dh-platform-claude-log-forging`. Head
`33453bcc921ccfce44827cbaa6900f9e6633cb9c`. Merge base `3b31f96bfca89ddbc3cdcecec5be94e56a8bf9db`,
which is the current `origin/rebuild/dotnet-platform` (fetched and checked at this gate).
Security fix: A-13, CWE-117, finding F4 of ISO-2's test report. ISO-2 gate 2 made it a
precondition on ISO-5 ("F4 weighed").

I read `docs/changes/README.md`, `AGENTS.md`, `ENGINEERING_STANDARDS.md`, the PR template, and
every file in this folder: `plan.md` (round 4), `plan-review.md` (Round 3), `plan-approval.md`
(Round 2, conditions R2-1a to R2-13), `implementation.md` (sections 1 to 10) and
`test-report.md` (Round 1, and Round 2, which is uncommitted in the worktree and ends
`Verdict: APPROVED`).

This approval is a pipeline role. It is not the owner's confirmation to push, and it is not an
owner decision.

## Decision

Approved, under the push and merge conditions below. R2-F1 is accepted as a recorded residual,
R20, with a deploy note for Phase D. It does not go back to the developer.

The fix meets the ISO-2 precondition in its letter and its intent, on both APIs:
- Request values are escaped by `LogValueEscaper` (T1 red at `fe46ac8`, fix at `115c7a0`).
- The console log is written as UTF-8 bytes by `ConsoleLogSink`, so no kept symbol becomes a
  control byte on any code page (T6 red at `ebcd5da`, row 437 in both suites; fix at
  `b67f0c7`).
- "One line" now holds at the byte level, shown live under `chcp 437` on both APIs with 0
  forged lines and 0 ESC bytes (test-report Round 2, section 4).

## Owner answers

- The request for this change. Asked "Should I run the F4 log-forging fix now as its own
  change, or will you accept F4 for now so ISO-5 doesn't wait?", the owner answered "Run F4 fix
  now" (22 November 2026, Claude Code session).
- No other owner decision is needed. No response, header, status or log text changes, so P-7
  does not arise. R15 needs no decision (plan-approval Round 2, question 2), but it goes in the
  Open items so the owner sees it before the squash-merge.
- Still open, and only the owner's: the confirmation to push (R2-13), and the squash-merge.

## What I verified myself

### Scope, commits, red first

- `git rev-parse origin/rebuild/dotnet-platform` and `git merge-base HEAD origin/rebuild/dotnet-platform`
  both print `3b31f96bfca89ddbc3cdcecec5be94e56a8bf9db`. No rebase is needed today.
- `git diff --stat 3b31f96...HEAD`: 19 files, `5311 insertions(+), 5 deletions(-)`. Each file
  is in plan 4.1 or 4.1.1, or is a record in this folder.
  `git diff --name-only 3b31f96...HEAD | grep -vE "^api/(src|tests)/|^docs/changes/log-forging-f4/"`
  prints nothing, exit 1. No workflow, lockfile, `website/` or `studio/` file changes.
- Both `Program.cs` diffs are the same three lines: `.Enrich.With<LogValueEscaper>()` added,
  `.WriteTo.Console(...)` replaced by `.WriteTo.Sink(ConsoleLogSink.ForConsole(Console.OpenStandardOutput(), Console.OutputEncoding))`,
  and the request template moved to `LogFormat.RequestTemplate`. `KnownProxies` is untouched,
  so ISO-5's footprint has no new overlap.
- `git log 3b31f96..HEAD`: 12 commits. Every subject starts `log-forging-f4: `
  (`grep -vc` gives `0`). Every commit has one trailer, `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`
  (12 of 12). Plan `46e757e` comes before any code. The red commits come before their fixes:
  `fe46ac8` (red) before `115c7a0` (fix), and `ebcd5da` (red) before `b67f0c7` (fix). B-6 is
  met twice.
- `git show --stat ebcd5da` touches tests only (5 test files, `445 insertions(+)`).
  `b67f0c7` changes the two `ConsoleLogSink.cs` copies, the two `LogValueEscaper.cs` copies and
  `LogValueEscaperTests.cs`. `df1e0cc` is test-only: the expected T7 name becomes escape text,
  which is stricter. The tester showed that T7's red at `ebcd5da` was on its first assertion,
  so the red result does not depend on that line.
- Raw characters (R2-2), on `git diff 3b31f96...HEAD` saved to a scratch file: the bidi,
  separator and C1 class (`LC_ALL=C.UTF-8 grep -cP`) gives `0`. The C0/DEL class, with the
  U+25D9, U+266A and U+2190 UTF-8 sequences added (`LC_ALL=C grep -caP`), gives `0`.
- Configuration sinks: `grep -l WriteTo` on `api/src/*/appsettings*.json` matches no file.
  `ReadFrom.Configuration` stays in both `Program.cs` files (admin line 32, public line 21).
  This is R2-F1's precondition, and no file in the repository meets it today.
- Open branches: `gh pr list --state open` shows #82 (`change/GAP-05`: `ci.yml`, `website/`,
  `docs/deferred-items.md`) and #60 (`diag/redirects-e2e`, do not merge). Neither touches a
  file in this diff.

### Re-run here

In `api/`, Release only, on this worktree at the head:

| Command | Exit | Result |
|---|---|---|
| `dotnet build DigitalHub.slnx -c Release --no-incremental` | 0 | `13 Warning(s)`, `0 Error(s)`. No `warning ` line outside `ContentImport`, so no warning is in a file this change touches |
| `dotnet test tests/DigitalHub.PublicApi.Tests/DigitalHub.PublicApi.Tests.csproj -c Release --no-build --filter "FullyQualifiedName~ConsoleLogSinkTests\|FullyQualifiedName~PublicLogForgingTests\|FullyQualifiedName~InfrastructureParityTests\|FullyQualifiedName~LogValueEscaperTests"` | 0 | `Passed!  - Failed:     0, Passed:    58, Skipped:     0, Total:    58` |

58 is the tester's 22 (C21 public) plus 36 (parity and T4). These tests open no database, and
no `testhost` was running before the run. I did not run the full suites, which use
`DigitalHubContent_Test`: the tester ran them under L0 (below), and the PR-head CI is the
merge evidence.

### The tester's evidence

`test-report.md` Round 2 quotes each command with its exit code and output lines:
- C19 and C20 red at `ebcd5da`: exit 1, `Failed: 7, Passed: 15, Total: 22` per suite, with
  row 437 failing in both. So T6 reproduces F1 with the managed encoder on Windows (R18, local
  half).
- C21 green: 22 of 22 per suite. C22: public `total="153" ... failed="0"`, admin
  `total="624" ... failed="0"`. Both match `implementation.md` 10.2's totals, stated before
  any run.
- Name hashes: admin 602 names `6853f89b...0505236`, public 102 names `6eb8f674...1738740`.
  Both equal base CI run `45009404663`.
- One failed admin run, reported: it was the tester's set-up (`npm ci` not run in `website/`),
  and it was re-run clean. I accept it, because the failure text names the cause
  (`Run npm ci in website/ first.`).
- The positive controls on `scan.py` (Round 1's console file: 3 forged lines, 4 ESC) show that
  the live checks can find F1.
- The R2-4 guard fails on a scratch root with one sink line reverted, and passes at the head.

## Gate 1 conditions

| Condition | Status | Evidence |
|---|---|---|
| R2-1, R2-1a: plan followed, records commit first | Met | `510ea25` before `5c8f471`; departures are only R2-3 to R2-5 |
| R2-2: raw characters on every commit | Met | implementation 10.7; test-report Round 2 section 3; my scan above |
| R2-3: lone CR escaped | Met | red fact at `ebcd5da` (`A CR not followed by LF at offset 84`), T4 rows at `b67f0c7` |
| R2-4: registration guard, shown able to fail | Met for `Program.cs` | test-report Round 2 section 5. Configuration sinks: R20 |
| R2-5: stdout never closed; `new UTF8Encoding(false)` | Met | `ConsoleLogSink.cs` line 41 in both copies; `grep -c IDisposable` `0` |
| R2-6: notes D and E | Met | implementation 10.8; E's corrections are used in the PR body |
| R2-7: counts stated first | Met | implementation 10.2; 153 and 624 reconcile |
| R2-8: red first for round 4 | Met | C19 and C20 quoted in full |
| R2-9: rebase and base figures | Met | merge base `3b31f96`; run `45009404663` |
| R2-10, R2-11: ports, databases | Met | 4291 and 4292 only; `DigitalHubContent_Studio` sessions 0 before and after; no database write |
| R2-12: commits | Met | subjects and trailers above |
| R2-13: no push before the owner confirms | Met so far | `origin` has no `change/log-forging-f4` |

## The tester's findings

### R2-F1 (Minor): a Console sink added through configuration brings F1 back

Decision under P-8: **a recorded residual, R20, with a deploy note for Phase D.** Not a guard
now, so the change does not go back to the developer.

The evidence I weighed:
- The tester reproduced it, with exact steps and output. So this is a residual shown by
  evidence, not a claim that the path is safe.
- It needs an operator to add Serilog's Console sink at deploy time, through
  `Serilog:WriteTo` on the command line, in environment variables or in an `appsettings` file.
  A request cannot do it. My grep shows that no `appsettings*.json` in the repository has a
  `WriteTo` entry today.
- A guard written now would read `appsettings*.json` only. The deploy-time vectors, the command
  line and environment variables, live on the server, and no repository test can see them. So
  the guard would close the smaller part of the gap and cost a return loop while ISO-5 waits.
- The configured File sink was shown to be safe: UTF-8, no control byte, one line. So the
  operator has a safe option through configuration.
- Gate 1 accepted R17, a future non-constant template, in the same way: a future change, not
  today's code, as a residual with a gate handed to rollout step 4b. R20 is the same kind of
  risk.
- Nothing deploys until Phase D, which owns the log's host (R16).

R20, recorded:
- **Risk.** If Serilog's own Console sink is configured through `Serilog:WriteTo` (appsettings,
  environment variables or the command line), it writes beside `ConsoleLogSink` in the console
  code page, and F1 returns for that output.
- **Phase D deploy note.** The deploy plan must:
  - configure no `Serilog:WriteTo` entry named `Console` in any environment;
  - check this on the server's effective configuration, not only in the repository;
  - use `ConsoleLogSink` (already registered) or a File sink if more sinks are wanted.

  This joins R16 (how Phase D stores and reads the log).
- **Follow-up.** A repository guard on `appsettings*.json` (no `Serilog:WriteTo` entry named
  `Console`) is proposed for rollout step 4b, with CA2254 (R17). That is its own pull request
  (B-8).

### Flaky `UserRoleConcurrencyTests` (base issue)

Not caused by this change, and it does not block it:
- The diff touches no users, roles or lock code (scope grep above).
- The two failures the developer reported (implementation 10.3, 10.6) were the same test with
  `503 users_busy` from `sp_getapplock`.
- The developer found another worktree, `dh-platform-claude-adm-04-flake-test`, running that
  test in a loop against the same `DigitalHubContent_Test`. `sp_getapplock` locks the whole
  database, so a run in another worktree explains the 503.
- The test passed in the tester's admin runs and in the developer's clean runs.

It is a shared-database collision, and the work in that other worktree owns it. Merge
condition M2 sets out how a CI failure of this test is handled.

### Stdout not read (observation)

Accepted, not a finding. When the stdout pipe is closed, the process lives and requests are
unaffected (50 of 50 answered 404). When the pipe is never read, `Emit` blocks under its lock
once the buffer fills, and requests stall (2 of 200 timed out at 3 s). Serilog's Console sink
also writes synchronously under a lock. So I take the blocking to be the same in kind as the
base. The tester did not run the base, and I record that the comparison is by design, not
measured. A host must drain stdout. That is added to the R16 hand-off: the Phase D deploy plan
confirms the host reads stdout, or uses a File sink.

### R15 (colour)

No colour on an interactive developer console, because the sink no longer writes ESC
sequences. Redirected output (IIS, CI) never had colour. Gate 1 said no owner decision is
needed, and I agree. It is listed in the PR's Open items so the owner sees it before the
squash-merge.

## Push conditions

Before `git push`, all of these:
1. The owner confirms the push in their own words (R2-13). Quote them in the PR's Owner
   decisions.
2. Commit `test-report.md` (Round 2, as it stands) and this file as one records commit, with
   subject `log-forging-f4: Record test round 2 and delivery approval`, a body, and the
   trailer. Stage those two paths only (B-5). No code changes.
3. Run R2-2's raw-character classes and the code-page sequences on that commit's `git show`,
   and on both files. Each must print `0`.
4. Fetch, and re-check `git merge-base HEAD origin/rebuild/dotnet-platform`. If it is no longer
   `3b31f96`, then:
   - rebase;
   - re-run C1, C21, C22, C11's hashes and R2-2 (R2-9);
   - take new base totals and hashes from the new base's `push` CI run;
   - bring the result back to this gate. A new head needs green CI again (B-3).
5. Push `change/log-forging-f4` only, with no force-push to a shared branch. Open the pull
   request against `rebuild/dotnet-platform`, with the description below.

## Merge conditions (PR-head CI on the final head)

The owner squash-merges only when, on the final head's CI runs (run ids quoted in the PR):
- **M1. `api` job, both suites.** Green. The trx counters are public `total="153"` and admin
  `total="624"`, `failed="0"`, and 0 skipped. Run C11's name pipeline (with `-e 'ConsoleLogSink'`
  in the `grep -v`) on the job's `api-test-report` artifact. It must give 102 public names,
  hash `6eb8f6741f4ca12d88fbe0dbc84408b27b0d05da92357e2ccb5bb37c81738740`, and 602 admin names,
  hash `6853f89bd88542c84cc98b2828be5d4de04b919707411eeab9197d80d2505236`, equal to base run
  `45009404663`. If the base moved (push condition 4), use the new base run's figures plus
  this change's additions.
- **M2. Flake rule.** If the only admin failure is
  `UserRoleConcurrencyTests.Two_admins_demoting_each_other_at_once_leave_one_admin` with
  `503 users_busy`:
  - quote the failure and the run id in the PR;
  - one re-run of the job is allowed;
  - the re-run must meet M1 in full.

  Any other failure, or a second failure of that test, blocks the merge and comes back here.
- **M3. T6 on the Linux runner (R18).** In both trx files, all 12 `ConsoleLogSinkTests` per
  suite executed and passed, including the `codePage: 437`, `850` and `864` rows, with none
  skipped. If row 437's precondition fails on Linux, the managed encoder did not reproduce F1
  there. Under R2-1 and R18 the change then goes back to step 1, and is not merged.
- **M4. No new warnings.** The `api` job's build log shows no `warning ` line outside
  `ContentImport`. The warning count is no higher than the base run's.
- **M5. gitleaks and actionlint.** The `Security` jobs `gitleaks-pr` and `gitleaks-history`,
  and `Workflow lint` / `actionlint`, are green.
- **M6. The rest of CI.** `website`, `studio`, `website-browser`, `section-compare`,
  `screenshot-parity`, the other `Security` jobs (`gate-self-test`, `npm-audit`,
  `dotnet-vulnerable`, `semgrep`) and CodeQL are green, or skipped by their own triggers with
  the reason quoted. No `website/` or `studio/` file changes, so any failure there is reported,
  not waved through.
- **M7. After the merge.** The integrator confirms the `push` CI run on `rebuild/dotnet-platform`
  is green and quotes its id. That run's trx totals (153, 624) become the new base figures.
- **M8. ISO-5.** ISO-5 waits for this merge. Then it rebases onto the merged base, re-takes
  its baselines (totals and name hashes from M7's run), and only then goes to its gate 1. The
  `Program.cs` lines it names for F4 move by one line (the enricher line).

## Definition of Done

| Box | Tick now? | Why |
|---|---|---|
| Requirement and acceptance criteria stated and met | Yes | ISO-2's F4 condition, plan 5.7; IIS host behaviour is deploy-only (R16) |
| Engineering standards | Yes | Infrastructure files in both APIs, parity-tested; no prohibited pattern |
| No new prohibited constructs | Yes | No config read outside `Program.cs`, no data access, no network call |
| Every new or changed route has a guard | Yes, N/A | No route changes |
| Tests for the behaviour; security fix has a regression test | Yes | T1 to T7, red first twice. Changed-line coverage: the CI gate on the final head (open) |
| PR checks green on the final head | **Open** | Not pushed. M1 to M6 |
| Independent code review | Yes | plan-review Rounds 1 to 3; tester Rounds 1 and 2; R2-F1 accepted as R20 |
| Reviewed by someone other than the author | Yes | Reviewer, tester and this gate are separate roles; the owner merges |
| Rollback | Yes | Revert the squash commit. No schema or data |
| Deployment note | Partly open | Nothing deploys until Phase D (R16, R20). The owner pushes and squash-merges; the integrator re-runs the suites after the merge (M7) |

## Open items

- CI on the final head (M1 to M6), and the base `push` run after the merge (M7).
- The owner's push confirmation and the squash-merge.
- R15: no colour on an interactive developer console.
- R20 (from R2-F1): a Console sink configured through `Serilog:WriteTo` brings F1 back for
  that output. Phase D deploy note. A repository guard proposed for step 4b.
- R16: how Phase D stores and reads the operator log under IIS. It also covers: the host
  must drain stdout (the stdout-not-read observation), and R20's configuration check.
- R17: CA2254 (constant templates) as an analyzer gate for rollout step 4b.
- R4, as corrected: a raw CR LF or LF inside an exception message is kept.
- R14: a viewer that reads the UTF-8 log as Latin-1 with live C1 controls.
- R5, R11, R12, R13, and A-13's "Enforced by" cell, left for the next change to
  `ENGINEERING_STANDARDS.md`.
- `UserRoleConcurrencyTests` flake: a base issue, owned by the work in the other worktree (M2).
- ISO-5 rebases and re-takes its baselines after this merge (M8).

## Draft pull request description

Title: `log-forging-f4: Escape control characters in the console log (F4, CWE-117)`

```markdown
## What and why

Fixes F4 from ISO-2's test report: request values could forge or split lines in the console
log (A-13, CWE-117). ISO-2 gate 2 made this fix a precondition on ISO-5. The owner asked for it
to run now as its own change.

- `LogValueEscaper`, an enricher in both APIs, escapes control, bidi and separator characters
  in logged values and property names (`\r`, `\n`, `\u001B` and so on).
- `ConsoleLogSink`, in both APIs, writes each event as UTF-8 bytes with no byte-order mark. So
  the console's code page cannot turn a kept symbol (for example U+25D9 on code page 437) into
  a control byte (test round 1, F1). Arabic stays readable.
- The sink escapes every unsafe character in the rendered line except a CR LF or LF line break,
  so exception text keeps its stack-trace lines (F2). A lone CR is escaped.
- The request and console templates live in `LogFormat`.

## Scope and boundaries

In scope: `api/src/DigitalHub.Api` and `api/src/DigitalHub.PublicApi` (`Program.cs`, and the
new `Infrastructure/LogFormat.cs`, `LogValueEscaper.cs` and `ConsoleLogSink.cs`), their tests,
and the records in `docs/changes/log-forging-f4/`.

Out of scope: `KnownProxies` and `AllowedHosts` (ISO-5 and ISO-2 hand-offs), Kestrel's own
rejections, `ENGINEERING_STANDARDS.md`, CI workflows, `website/`, `studio/`. No route, response,
header, status or log text changes. The two `RequestLogTemplatePrefix` test copies stay.

## Security impact

Logging only. No route, policy, data, secret or dependency change. `CodePagesEncodingProvider`
is in-box (`Microsoft.NETCore.App`), and only the tests use it. `ReadFrom.Configuration` stays,
so a Console sink configured at deploy time would bypass the fix for its own output (R20, Open
items).

## Tests and evidence

- Red first (B-6): `fe46ac8` (T1 `%0d%0a`, red) before `115c7a0`; `ebcd5da` (T6 bytes per code
  page, T7 scope key, lone CR; red, 7 of 22 failing per suite, row 437 in both) before
  `b67f0c7`.
- Local, Release: build exit 0, `13 Warning(s)`, none outside `ContentImport`. Public
  `total="153" failed="0"`, admin `total="624" failed="0"`. The name hashes equal base CI run
  `45009404663` (admin 602, public 102).
- Live under `chcp 437`, both APIs: 0 forged lines, 0 raw control or ESC bytes, valid UTF-8, no
  BOM. Kestrel Host-header controls are escaped in `{Exception}`. 1280 concurrent 7.8 KB lines
  were intact.
- Security gates locally: npm audit, dotnet audit and Semgrep at 0 new. gitleaks NOT RUN
  locally (not installed): covered by `gitleaks-pr` and `gitleaks-history`.
- NOT RUN locally: website and studio builds, browser and end-to-end suites (no file there
  changes; CI's `website`, `website-browser` and `studio` jobs cover them), IIS stdout (no IIS;
  R16).
- CI on this head: <run ids>. `api` job: public 153, admin 624, hashes equal to the base,
  `ConsoleLogSinkTests` 12 of 12 per suite on Linux, including row 437.

## Owner decisions

- Asked "Should I run the F4 log-forging fix now as its own change, or will you accept F4 for
  now so ISO-5 doesn't wait?", the owner answered "Run F4 fix now" (22 November 2026, Claude
  Code session).
- Push: <owner's words, date, where>.

## Definition of Done

- [x] Requirement and acceptance criteria are stated and met (criteria that only a deploy can prove are named as such: R16, R20)
- [x] Code follows the engineering standards (layout, naming, size, error handling, no prohibited patterns)
- [x] No new prohibited constructs in touched code (untyped values, data access outside its layer, config reads outside the config module, direct network calls outside the API client)
- [x] Every new or changed route has a guard and, when it carries a record id, a record scope (no route changes)
- [x] Tests exist for the behaviour changed; changed-line coverage meets the gate; every security fix has a regression test
- [ ] PR checks are green on the final head (run IDs quoted)
- [x] Independent code review was run and its findings are fixed or explicitly accepted below
- [x] Reviewed by someone other than the author, or the approver's review is recorded and the AI governance rules were followed
- [x] Rollback is understood (normally: revert this PR; schema or data changes state their own rollback)
- [ ] Deployment note: who pushes, and that the deploy will be watched to the end and recorded

Deployment: nothing deploys until Phase D. The owner squash-merges into
`rebuild/dotnet-platform`, and the integrator confirms the `push` CI run after the merge.

## Review findings accepted

- R2-F1, as residual R20: a Console sink configured through `Serilog:WriteTo` (appsettings,
  environment or command line) writes in the console code page and brings F1 back for that
  output. No configuration in the repository adds one today. Phase D deploy note: configure no
  `Console` entry under `Serilog:WriteTo` in any environment, and check the server's effective
  configuration. A repository guard is proposed for rollout step 4b.
- Stdout not read: if the host never drains stdout, logging blocks once the pipe fills, the
  same in kind as Serilog's Console sink. Part of the R16 hand-off.

## Governance

- [ ] `AGENTS.md` coverage table or phase document updated (not a phase section; the coverage table is in `docs/changes/log-forging-f4/`)
- [ ] `docs/deferred-items.md` updated for any exception (no exception to a standard is taken)
- [x] Documentation updated (change records)

## Open items

- R15: no colour on an interactive developer console. The sink no longer writes ESC
  sequences. Redirected output (IIS, CI) never had colour.
- R16: how Phase D stores and reads the operator log under IIS; the host must drain stdout.
- R20: no `Serilog:WriteTo` Console entry at deploy (above).
- R17: CA2254 (constant templates) as an analyzer gate for rollout step 4b.
- R4: a raw CR LF or LF inside an exception message is kept (a lone CR is escaped).
- R14: a viewer that reads the UTF-8 log as Latin-1 with live C1 controls.
- R5, R11, R12, R13, and A-13's "Enforced by" cell, for the next change to
  `ENGINEERING_STANDARDS.md`.
- `UserRoleConcurrencyTests` can fail with `503 users_busy` when another run shares the test
  database. A base issue, not this change.
- After the merge: ISO-5 rebases and re-takes its baselines.

Generated with Claude Code
```

The PR body must end with the attribution line from the session's instructions, in its exact
form, when it is opened.

Verdict: APPROVED
