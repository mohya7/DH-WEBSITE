# ISO-5 plan approval (gate 1)

- Tech lead, gate 1. 2 December 2026.
- Plan: `docs/changes/ISO-5/plan.md`, round 2 (893 lines, not committed).
- Review: `docs/changes/ISO-5/plan-review.md`, Round 2, `Verdict: APPROVED`, with Minors R2-1 to
  R2-3.
- Branch `change/ISO-5`, worktree `D:\work\DigitalHub\dh-platform-claude-iso-5`, still at `266b124`
  with only the untracked records folder.
- Base checked: `git fetch origin`; `origin/rebuild/dotnet-platform` is `77d1654` (GAP-11d, #87).

## Decision

Approved, with the conditions below. The plan as approved still holds against `77d1654`. None of
the base's changes to the files the plan touches alters its design, scope, tests or merge
conditions. Only line numbers and baselines move, and plan section 5.0 already makes the developer
re-take both. No plan revision is needed.

## What I checked myself

### DEP-1 is met

- `gh pr view 83` gives `MERGED 2026-12-02T11:33:01Z 4cb1acc666953136123251715962be971920e247`.
- `4cb1acc` is the "log-forging-f4: Escape control characters in the console log (F4, CWE-117)
  (#83)" squash commit, and it is on `origin/rebuild/dotnet-platform`.
- The orchestrator reports the owner's words for this merge as "merge #83". The owner squash-merged
  the pull request; no agent merged it.

### What changed on the base since `266b124`

`git log --oneline 266b124..origin/rebuild/dotnet-platform` lists eight commits: aca11b0, 3b31f96,
6e2857b, 17a9625, 8d55cb8, 74d2713, 4cb1acc and 77d1654.

`git diff --name-only 266b124 origin/rebuild/dotnet-platform`, leaving out `docs/changes/**`, lists
28 files. Five of them touch files or areas named in plan 4.1:

| Base file | Commit | Plan file or area | Effect on the plan |
|---|---|---|---|
| `.github/workflows/ci.yml` | 6e2857b GAP-05 | `ci.yml`: the `studio`, `website` and `website-browser` jobs | GAP-05 changed only the `section-compare` comments and dropped its `continue-on-error`, and changed one `screenshot-parity` comment. The three jobs ISO-5 edits are unchanged. `section-compare` and `screenshot-parity` download the `website` artifact and do not build, so they need no `PUBLIC_FORMS_API_URL`. The only builds are at lines 205 (`website`), 273 (`studio`, Studio only) and 480 and 498 (`website-browser`). Line numbers after line 317 move by -2: `website-browser` is now 443-522, not 445-524. The `studio` job is still 222-315 |
| `website/scripts/check-output.ts` | 77d1654 GAP-11d | Reads the setting for the comparison render | GAP-11d changed the SRI walk only (lines 34-40 and 333-400). The `renderWebConfig` call is now at **line 492**, not 461, still inside `main()` (lines 473-556). `website/test/output.test.ts` calls only `checkOutput` and the SRI helpers, never `main()`, so the new required setting does not reach that suite |
| `api/src/DigitalHub.PublicApi/Program.cs` | 4cb1acc F4 | Lines 48-53 become the `DeploymentSettings` call | F4 added one line at 25 and changed line 137 to `LogFormat.RequestTemplate`. The `knownProxies` block is now **lines 49-54**, and the forwarded-headers block is now 56-72. The text ISO-5 replaces is byte-for-byte unchanged |
| `api/tests/DigitalHub.PublicApi.Tests/InfrastructureParityTests.cs` | 4cb1acc F4 | Not in 4.1 | F4 added `LogFormat.cs` rows. `DeploymentSettings.cs` has no admin copy, so it still needs no row |
| `website/test/output.test.ts`, `website/test/parity-gates.test.ts` | 77d1654, 6e2857b | Not in 4.1; ISO-5 changes `web-config.test.ts` and adds files | No shared file. The Vitest total changes, and 5.0 step 4 re-takes it |

The other base changes touch no file in 4.1:

- the studio package files (17a9625);
- the website lockfile (8d55cb8);
- the admin API and its tests (F4, ADM-12e, ADM-04-flake);
- the section-compare tool files (GAP-05);
- `docs/deferred-items.md` and `docs/content-bundle.md`.

`studio/e2e/**`, `website/src/iis/**`, `website/tools/serve-built.mjs`, `website/test/web-config.test.ts`,
`api/src/DigitalHub.PublicApi/appsettings.json`, `PublicApiFactory.cs`, `PublicContactTests.cs` and
`docs/security-deployment.md` are all unchanged since `266b124`. So the plan's references to the
e2e harness (2.4, 3.4), the old test at `web-config.test.ts:149-154`, and R2-3's
`PublicContactTests.cs:188` comment still hold. I read `web-config.test.ts:149-154` at `77d1654`,
and it is the test the P-6 note names.

### The section-compare job now blocks (GAP-05)

- Merge condition M-f was written while `section-compare` was non-blocking. It now fails the
  workflow on any difference not in `accepted-differences.json`.
- At `77d1654` that file already accepts the apply form as entry `apply-form`, with
  `"action": "/api/v1/public/apply"` and the owner's O-11 words. ISO-5 changes no page HTML, so the
  job must simply stay green. Condition C-7 restates M-f that way. This tightens the condition, and
  the plan's design is unchanged.

### Conflicts with open work

- `gh pr list --state open` gives only #60 (`diag/redirects-e2e`, `studio/e2e/redirects.spec.ts`).
  That file is not in ISO-5's scope.
- I checked the local `change/*` branches against the plan's files. The only branches that touch
  them (GAP-05, GAP-09, GAP-11 to GAP-11d, ISO-2) have already been squash-merged. The others touch
  `studio/e2e/users.spec.ts`, `error-pages.spec.ts` or `redirects.spec.ts`, which ISO-5 does not
  change.
- There is no ISO-4 branch or pull request, so ISO-4 cannot merge before ISO-5.

### Order, owner decisions and risk

- **Order.** This is Track G2, ISO-5, which must come before ISO-4 (`docs/changes/README.md`;
  refinement plan lines 215 and 270). ISO-1 to ISO-3 and F4 have merged. No Blocker is open on
  these files.
- **Owner decisions.**
  - The owner's request and "Start iso 5" (22 November 2026) are quoted.
  - O-1 ("Set them in ISO-5") and O-2 ("Run F4 fix now"), both 22 November 2026, are quoted
    exactly in plan section 9.
  - ADR 0001 was accepted on 19 November 2026; the owner's word was "accepted".
  - No other owner decision is needed. F-ISO5-1 is a follow-up for the owner to schedule, not
    something this change depends on.
- **Risk.** Acceptable. The design is fail-closed: a required build setting, required API settings,
  a narrow capture and a loopback-only test proxy. The residuals (how IIS and ARR actually behave,
  and 404.13 above 10 MiB) are named and assigned to ISO-6 and Phase D.
- **Stale status line.** The plan's closing line ("DEP-1 is **not met**") is out of date. The
  developer records in `implementation.md` that it is superseded by this approval. The plan itself
  is not edited.

### Baseline run

- On `77d1654`, Workflow lint run 46872395834 and Security run 46872395819 have passed (`push`).
- **CI run 46872395887 was still `in_progress` when I checked.** Condition C-3 covers this.

## Conditions the developer must meet

**C-1. Rebase first, before any edit.**

- Run `git fetch origin`, then `git rebase origin/rebuild/dotnet-platform`.
- Quote the new base SHA. It is expected to be `77d1654`; if the base has moved again, quote the
  new SHA and repeat C-2.
- Local only, as plan 5.0 step 2 says. Nothing is pushed before gate 2 and the owner's
  confirmation.

**C-2. The real post-rebase overlap and line numbers, in `implementation.md`, before editing the
shared files.**

- Quote `git diff --name-only 266b124 origin/rebuild/dotnet-platform` and
  `gh pr list --state open --json number,files`.
- Take F4's file list from `git show --stat 4cb1acc`, not from its plan.
- Confirm or correct the numbers I found:
  - `PublicApi/Program.cs`: `knownProxies` at 49-54, forwarded headers at 56-72, the `Auth`
    refusal one line lower than plan 2.4 says;
  - `check-output.ts`: `renderWebConfig` at 492, inside `main()`;
  - `ci.yml`: `website-browser` at 443-522, the `studio` job at 222-315, the website build at
    line 205.
- Any shared file other than these three, or any line where the text ISO-5 replaces is no longer
  byte-for-byte the plan's, means stop and report to gate 1 before editing.

**C-3. Baselines from `77d1654`'s own CI run.**

- Use CI run **46872395887** (`push`, `77d1654`) once it completes with `success`.
- Record what plan 5.0 step 4 lists:
  - both `.trx` totals, with the sha256 of their sorted test names;
  - the website Vitest total;
  - the website-browser stats;
  - the `e2e-junit.xml` `tests` count.
- These replace every number in plan 2.6. M-a to M-d compare against this run.
- If the run ends in anything other than `success`, stop and report. Do not baseline against a red
  or older run.

**C-4. No database writes by any agent.**

- The developer and the tester never reset, migrate, grant or write any local database. That
  includes `DigitalHubContent_Test` (the full API suites) and `DigitalHubContent_E2e` (the harness,
  `start-api.ts`, the `dh_public_forms` login and user).
- Anything that needs such a write is marked NOT RUN. It goes to the orchestrator, who runs it only
  on the owner's own words, quoted with the date. This covers step 16 of plan 5.2, the optional
  local end-to-end run, and R2-2's red run of the D tests.
- Before the filtered `DeploymentSettingsTests` run (step 15), confirm from the test project's
  fixtures that it opens no database connection. Any assembly-level or collection fixture that
  resets or migrates the database counts. If one does, mark that run NOT RUN and follow R2-2.
- Never `DigitalHubContent`.

**C-5. The L0 rule, before every local run.**

Before every local test, build-and-test or browser run, check and quote both of these:

- No other `testhost`, `vstest` or `dotnet-vstest` process is running:
  `tasklist | findstr /i "testhost vstest"` is empty. Record any `dotnet` process that is running
  tests, and do not stop processes you did not start.
- No other SQL session is on `DigitalHubContent_Test` or `DigitalHubContent_E2e`. Use a read-only
  `sys.dm_exec_sessions` query by `database_id`, with no write.

If either check is not clean, wait and re-check; do not run. If the SQL check cannot be done
read-only, write that down and do not run anything that touches those databases. Ports stay 42xx.

**C-6. Settle the reviewer's Minors in the code and record each one in `implementation.md`.**

- **R2-1.** E-4 sends to `http://127.0.0.1:<port>/x` with an explicit `Host: localhost` header,
  through Node `http` if Playwright will not override `Host`. It then asserts the 400, and the 404
  for `Host: 127.0.0.1`.
- **R2-2.** Show the D tests red on c1, then green on c3, locally if Application Control allows
  it. If it does not, the red run comes from the orchestrator's control run on the owner's words
  (C-4), as in ISO-3. Otherwise `implementation.md` states plainly that the red run is missing,
  for gate 2 to weigh.
- **R2-3.**
  - Either name the startup call so that it covers both settings, or state in one line that the
    single call checks both `AllowedHosts` and `ForwardedHeaders:KnownProxies`.
  - Change the `PublicContactTests.cs` comment from "The production default ..." to the Testing
    and Development behaviour, and change only the comment.

**C-7. Merge conditions carried to gate 2.**

- M-a to M-g stand as written, except M-f, which now reads: "`section-compare` (blocking since
  GAP-05) is green, and `accepted-differences.json` is unchanged".
- The contact, apply and routing coverage rows stay "Pending CI" until the PR-head run ids are
  quoted.

**C-8. The rest of the plan stands.**

- Commits c1 to c4 come in the order of 5.0 step 5, with the red tests and stubs first (B-6).
- Scope stays exactly as in 4.1 and 4.2.
- Commit subjects and trailers follow B-4.

## Reviewer's Minors I accept

I accept R2-1, R2-2 and R2-3 for the developer to settle within the approved plan, on the terms in
C-6. None of them changes the design. I also accept the plan's stated residuals: IIS and ARR
behaviour for ISO-6, 404.13 above 10 MiB as F-ISO5-1, and the Phase D header and cookie checks.

This approval is a role in the pipeline. It is not the owner's confirmation, and it is not an owner
decision.

Verdict: APPROVED
