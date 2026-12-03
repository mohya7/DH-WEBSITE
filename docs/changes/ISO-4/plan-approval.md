# ISO-4 plan approval (gate 1)

- Tech lead, gate 1. 3 December 2026.
- Plan: `docs/changes/ISO-4/plan.md`, round 1 (not committed).
- Review: `docs/changes/ISO-4/plan-review.md`, Round 1, approved, with no Blocker, no Major and
  eleven Minors, m-1 to m-11.
- Branch `change/ISO-4`, worktree `D:\work\DigitalHub\dh-platform-claude-iso-4`. It is at
  `f3af2dc` and holds only the untracked records folder.
- Owner's request, exact: "i want to run iso 4 and 6" (3 December 2026, in a Claude Code session,
  replying to "Should I start ISO-4 through /change now, or hold it?"). The plan quotes it the same
  way.

## Decision

Approved, with the conditions below. This is the right change at the right point. The design is
fail-closed, and the scope is one topic: the admin API stops answering for the website. Every
reviewer Minor is folded in during implementation. None of them changes the design. Because the
developer may not edit `plan.md`, the amendments live in this file. Where they differ from the
plan, this file wins, and `implementation.md` records each one.

## What I checked myself

### Base and order

- `git fetch origin`, then `git rev-parse origin/rebuild/dotnet-platform HEAD` gives
  `f3af2dc5d9831f04f9ad3448cb099c7c20f471d6` for both. The base has not moved since the plan was
  written.
- `gh run list --branch rebuild/dotnet-platform --limit 4` shows these on `f3af2dc` (ISO-5, #91),
  all `push` and `success`:
  - Workflow lint `46891256696`;
  - Security `46891256685`;
  - CI `46891256631`.

  ISO-5's M-g condition is met, so the G2 rule "ISO-4 merges only after ISO-5" holds
  (`docs/changes/README.md`; refinement plan lines 215 and 270).
- **Track and slot.** This is G2, which runs in merge slot 2, at most one pull request a day
  (refinement plan line 21).
  - The wave and severity ordering applies to G1 (Wave 0 before Wave 1) and G3 (Blockers before
    Majors). Neither orders ISO-4.
  - The open pull requests are #88, #89 and #90, plus the draft #60. None of them is a G2 or G3
    change, so slot 2 has no queue.
  - Wave 3's route list (GAP-23, GAP-36) is ordered after ISO-4 (refinement plan line 28). That
    is consistent with this change going now.

### Conflicts with open work

- I listed the files of every open pull request with
  `gh pr view <n> --json files --jq '.files[].path'`:
  - #88 changes `website/test/screenshot-parity.test.ts`, `website/tools/screenshot-parity/diff.mjs`
    and its own records;
  - #89 changes `.github/security/*`, `website/scripts/check-csp.ts`, `website/test/free-ports*`,
    `website/test/screenshot-parity-browser.test.ts` and its own records;
  - #90 changes `website/scripts/check-output.ts`, `website/src/design/*`,
    `website/test/design.test.ts`, `website/test/output.test.ts` and its own records;
  - #60 changes `studio/e2e/redirects.spec.ts`.

  None of these is a file in plan 4.1.
- I also checked every local branch myself.
  - Over `git for-each-ref refs/heads`, I ran
    `git diff --name-only origin/rebuild/dotnet-platform...<branch>` and filtered it on every
    path in plan 4.1 and the new test files. A failed diff is reported separately, not counted as
    "no overlap".
  - These have no shared history with the base: `main`, `release/v1`,
    `feature/interviewer-portal`, `Code-Revamp-DH` and the `claude/*` session branches. They are
    the old site and are not sources for this change.
  - These overlap with 4.1, and each has a merged pull request
    (`gh pr list --state all --head <branch>`):
    - `change/ADM-04` (#58), `ADM-05` (#59), `ADM-12` (#70) and `ADM-12c` (#73);
    - `ISO-1` (#71), `ISO-2` (#76), `ISO-3` (#79) and `ISO-5` (#91);
    - `log-forging-f4` (#83);
    - `ci/github-actions` (#13) and `cleanup/pr-25-notes` (#27);
    - `fix/forwarded-headers-empty` (#29);
    - `phase-c/api-security-fixes` (#31), `careers-intake` (#33), `case-study-theme` (#25),
      `section-5` (#15), `section-7` (#17), `section-9` (#16),
      `session-password-hardening-v2` (#35), `standalone` (#22) and `studio-flaky-10-15` (#18);
    - `phase-d/content-bundle` (#30) and `fix-pkcs-advisory` (#26).
  - Three more overlap but are stale, with no live work. Their last commits are from 12 to
    19 October 2026:
    - `phase-c/section-7-fixes` and `section-9-fixes`, which have no pull request;
    - `phase-c/session-password-hardening`, #34, closed and replaced by #35.
  - Every live branch shows no overlap: `phase-e/studio-partner-editor`, `phase-e/design-refresh`,
    `change/GAP-RR-UPGRADE`, `change/ADM-04-stall`, `change/ADM-07c` and the other `change/*`
    branches.
- ISO-6 has no branch yet. Conditions C-10 to C-12 below govern it.

### The plan against the code (spot checks)

- `api/src/DigitalHub.Api/appsettings.json` has `Contact` (line 20), `Apply` (24), `Email` (29) and
  `"AllowedHosts": "*"` (43). There is no `appsettings.Development.json`.
- `DigitalHub.Api.csproj:11` is the `DigitalHub.Forms` project reference.
- In the public `DeploymentSettings.cs`, line 35 is the strictness rule and line 37 is the
  `CheckAllowedHosts` call. `DeploymentSettingsTests.D2` has 15 `InlineData` rows.
- `InfrastructureParityTests.MustNotDrift` is a plain file list, so the new row works as planned.
- `AuthTests.cs:302` names `Database=DigitalHubContent`, which confirms m-9.
- `docs/security-deployment.md:91` is the "until ISO-4 removes them" bullet. Lines 142-163
  describe the Studio API on the Studio's own origin (m-6). Lines 176-182 give the SMTP settings to
  "the API" (m-5).
- In `api/src/DigitalHub.Api/Program.cs`, `OnRejected` (from line 121) logs every policy
  rejection.
  - The `build-content` policy (from line 155) is keyed per address. `Build:PermitLimit` is
    read at line 116.
  - `BuildContentController.cs:27` carries `[EnableRateLimiting("build-content")]`.
  - `RateLimitLogTests.LoggingFactory` (line 85) applies its settings after
    `base.ConfigureWebHost`, so a variant can override `ApiFactory`'s `Build:PermitLimit` of 1000.

  That makes the m-3 test in C-3 cheap and free of writes.
- Each form controller has exactly one `[HttpPost]`: `PublicContactController.cs:20` and
  `PublicApplyController.cs:14`. The H-1 equation in C-6 rests on that.
- Outside the test factories, the admin API runs only in `Development`:
  `parity-snapshot.mjs:185` and `studio/e2e/env.ts:159`. The one CI reference, `ci.yml:103`, is a
  `dotnet ef` call, which does not run `Program.cs`. So the new start-up check cannot break CI
  except where the plan already covers it.

### Owner decisions and risk

- **Owner decisions.** None is needed for ISO-4.
  - The item, its order and its Done-when come from the refinement plan, which the owner accepted
    together with ADR 0001 ("accepted", 19 November 2026).
  - The request to start is quoted above.
  - Item line 215 says "in Production". The plan makes the check strict in every environment
    except `Development` and `Testing`. That is stricter, not looser, and it is the rule ISO-5
    set for the public API. ISO-5 passed both gates with it and is merged, so ISO-4 reuses that
    rule; I am not deciding it again here.
  - No hostname is committed while D1 is open.
  - F-ISO4-1 is a proposed follow-up, not a dependency.
- **Risk.** Acceptable.
  - Two anonymous write routes leave the admin API.
  - The host check is shared under the parity test.
  - The Done-when test has controls against passing vacuously.
  - The named residuals go to ISO-6 and Phase D: a wrong deploy value, and empty-`Host` requests
    (m-4).

## Conditions the developer must meet

**C-1. Base and pre-run checks: plan 5.0 steps 1 and 2, as written.**

- If `origin/rebuild/dotnet-platform` has moved from `f3af2dc`:
  - rebase locally;
  - quote the new SHA, `git diff --name-only f3af2dc origin/rebuild/dotnet-platform` and
    `gh pr list --state open --json number,files`;
  - take the baselines from that base's own `push` CI run.
- If any file in plan 4.1 has changed on the base, or an open pull request touches one, stop and
  report to gate 1 before editing it.
- Before every local .NET run:
  - `tasklist | findstr /i "testhost vstest"` is empty;
  - no other session is on `DigitalHubContent_Test`.

  Never stop a process you did not start. Ports stay 42xx.

**C-2. Databases.**

- Integration tests use `DigitalHubContent_Test` only.
  - `AGENTS.md` and `CLAUDE.md` allow integration tests there, but only one agent at a time may
    write a local database. So the developer runs the focused and full suites only after the
    orchestrator confirms that no other agent is writing `DigitalHubContent_Test`. If that
    confirmation is missing, the run is NOT RUN, and M-b covers it.
  - ISO-5's gate 1 barred all local database writes. That was its own stricter condition, not a
    standing rule. `AGENTS.md`, ISO-5's `plan.md` and its `plan-review.md` do not contain it.
    ISO-4 has no migration and no grant, so the plan's local runs stand under the one-writer
    rule.
- The local end-to-end run (5.2 check 8) resets `DigitalHubContent_E2e`. It runs only when the
  orchestrator confirms that no other session uses that database. Otherwise it is NOT RUN, and M-a
  covers it.
- No test, fixture or connection string in this change names `DigitalHubContent`. See C-9 for S-5.

**C-3. m-3: a rewritten admin rate-limit log test.**

- Add **R-1**, `A_refused_build_content_request_logs_a_warning_naming_the_policy_without_the_token`,
  to `RateLimitLogTests.cs`. That file is already in 4.1.
- Use a `LoggingFactory` variant with `Build:PermitLimit` set to `1`. Send two
  `GET /api/v1/build/content` requests with the build token from `203.0.113.20`.
- Assert:
  - the second request gets 429;
  - exactly one warning names `build-content`;
  - that warning contains `/api/v1/build/content` and `203.0.113.0/24`;
  - it does not contain `203.0.113.20`;
  - nothing logged contains the build token.
- R-1 is green on c1 and on every later commit. It is a guard for the `OnRejected` wiring that the
  deleted contact case was the only test of.
- At c3, update the class summary so it no longer names the contact form. Also remove
  `LoggingFactory`'s `Contact:PermitLimit` line, which is dead by then.
- Record R-1 in the P-6 note and the coverage table of `implementation.md`. Do not record it as a
  residual.

**C-4. m-8: split c2. The commit order becomes c1, c2a, c2b, c3, c4.**

- **c2a** is a pure move:
  - the public `AllowedHostsSetting.cs`, and `DeploymentSettings.cs` calling it;
  - the admin `AllowedHostsSetting.cs` filled in, the same text but for the namespace.

  Nothing in the admin `Program.cs`, the settings files or `ApiFactory` changes.
- **c2b** switches the check on:
  - the admin `Program.cs` call;
  - `"AllowedHosts": "*"` removed from `appsettings.json`;
  - the new `appsettings.Development.json`;
  - `ApiFactory` `UseSetting("AllowedHosts", "*")`.
- The expected-state table becomes the one below. Any other state is a stop: report it to the
  tech lead, and do not adjust the test.

  | Test | c1 | c2a | c2b | c3 | c4 |
  |---|---|---|---|---|---|
  | H-1, H-5 | green | green | green | green | green |
  | H-2, H-3, H-4 (H-4 with C-5) | **red** | **red** | **red** | green | green |
  | S-1, S-2, S-3 strict rows (direct `Check` calls) | **red** | green | green | green | green |
  | S-3 lenient and accepted rows | green | green | green | green | green |
  | S-4 settings files | **red** | **red** | green | green | green |
  | S-5 Production start without `AllowedHosts` | **red** | **red** | green | green | green |
  | S-6 no form sections | **red** | **red** | **red** | green | green |
  | Parity row `AllowedHostsSetting.cs` | **red** | green | green | green | green |
  | `DeploymentSettingsTests` (unchanged) | green | green | green | green | green |
  | F-1 to F-3, C-1, C-2, R-1 | green | green | green | green | green |
  | Deleted group F tests | green | green | green | gone | gone |
  | `no-hiring-system.test.ts` | green | green | green | green (new path) | green |
  | E-1 | — | — | — | — | green, Pending CI |

- Why S-4 and S-5 stay red at c2a:
  - S-4 reads the settings files, which change only at c2b;
  - S-5 needs the `Program.cs` call, which arrives at c2b.

  The developer confirms both from the trx at c2a.
- 5.2 checks 2 and 3 run on c1, c2a, c2b and c3. Each run is quoted per test from the trx.

**C-5. m-2: a stronger proof that the Forms reference is gone.**

- H-4 also reads `api/src/DigitalHub.Api/DigitalHub.Api.csproj` as text, and asserts that no
  `DigitalHub.Forms` reference remains.
- The c3 check in 5.2 check 1 becomes this command, run on tracked files only. It must print
  nothing.

  ```
  git grep -n "DigitalHub.Forms\|ApplyPage\|ApplicationIntake\|ContactRateLimit\|IFormsData\|CvFile" -- api/src/DigitalHub.Api
  ```

**C-6. m-1 and m-10: S-3's rows, the totals and H-1's count, as numbers.**

- **S-3 has exactly 10 cases:**
  - throws with no value: `Staging`, `Prod`, `Production` and `""` (4 cases; the `""` row is
    m-1);
  - does not throw: `Development` and `Testing`, each with no value and with `*` (4 cases);
  - accepted in `Production`: `studio.test.invalid` and
    `studio.test.invalid;admin.test.invalid` (2 cases).
- The 4.1 row for `AllowedHostsSettingTests.cs` reads S-1 to S-6.
- **Admin total on c3**, from the base's 624:

  624 − 28 + 2 (C-1, C-2) + 5 (H-1 to H-5) + 1 (S-1) + 15 (S-2) + 10 (S-3) + 1 (S-4) + 1 (S-5)
  + 1 (S-6) + 3 (F-1 to F-3) + 1 (R-1) = **636**, 0 failed.

  If the base moved under C-1, the total is the new base + 12. The sorted-name diff against the
  base run shows exactly the 28 planned removals and these 40 additions.
- **Public total:** 194 + 1 (the parity row) = **195**, 0 failed, and the names are otherwise
  unchanged.
- **H-1's request count.** Let E be the number of (route endpoint, method) pairs H-1 finds. H-1
  sends N = 2 × (E + 6) requests: two website hosts, and six added paths.
  - At c1, the two form routes are in E and also among the six added paths. They are sent twice,
    on purpose.
  - At c3, E(c3) = E(c1) − 2, so **N(c3) = N(c1) − 4**.
  - `implementation.md` quotes E and N at c1 and c3. Any other difference is a stop.

**C-7. m-5, m-6 and m-4: the deploy doc.**

The 4.1 row for `docs/security-deployment.md` now covers three changes:

- **The line 91 bullet.** The admin API no longer serves the forms.
- **The SMTP bullet in "Careers applications" (lines 176-182).** It names the public forms API
  site as the only place `Email__*` is set. That bullet is now in scope.
- **The new "Studio API: the required host" section.** It is worded in this order:
  1. for the documented layout first: the Studio API receives the Studio host directly, on the
     Studio's own origin (lines 142-163), and `AllowedHosts` is that host;
  2. for an ARR layout second: set `preserveHostHeader` explicitly, as the public API section does.

  It also covers:
  - the build machine's `/api/v1/build/content` call with that host (O-13);
  - what is refused;
  - `KnownProxies` unchanged, and F-ISO4-1;
  - a named residual: requests with no `Host` header pass host filtering (`AllowEmptyHosts` is on
    by default). ISO-6's exposure test checks it. Turning it off is not part of ISO-4.

No hostname is committed.

**C-8. m-7: GAP-38 closes with ISO-4.**

- Refinement plan line 114 says GAP-38 is done when "The public forms run in their own API with
  their own login `dh_public_forms`". After c3, the forms run nowhere else.
- `implementation.md` adds GAP-38 to the items closed and gives it a coverage row. The evidence
  is H-2, H-3, H-4, the C-5 grep, and the ISO-2 and ISO-3 records.
- GAP-36 stays open for Wave 3, as the plan says.

**C-9. m-9: test data hygiene.**

- S-5's connection string uses `Database=ISO4_NeverOpened`, on the same unreachable server.
- H-3 posts with a marker email. A `finally` block deletes any `contact_requests` row the marker
  caused, as C-1 and C-2 do. This matters for the red run on c1, where the contact is stored.

**C-10. m-11: ISO-6, rollback and rebase. Recorded in the `implementation.md` hand-off.**

- **Rebase.** ISO-6 is cut from `change/ISO-4`, and the owner squash-merges. After ISO-4's squash
  commit `<S>` lands, ISO-6 rebases with:

  ```
  git rebase --onto <S> <last ISO-4 commit on ISO-6's base> change/ISO-6
  ```

  This keeps ISO-6 from replaying ISO-4's commits. ISO-6 quotes both SHAs.
- **Rollback.** Once ISO-6 has merged, ISO-6 is reverted first, or in the same step as ISO-4.
  This is the order ISO-5 set for ISO-5 and ISO-4.

**C-11. ISO-6 and the shared deploy doc.**

- ISO-6's planning can run now. It writes only `docs/changes/ISO-6/`.
- ISO-6's developer must not edit `docs/security-deployment.md`, or any other file in ISO-4's 4.1,
  until both of these hold:
  - ISO-4's c4 exists on `change/ISO-4`;
  - ISO-6 has been rebased onto it.

  Before that point the two changes would edit the same file in parallel. `AGENTS.md:41` says
  "Parallel changes must change different files".
- ISO-6's gate 1 checks this, and checks its own overlap with ISO-4. That includes
  `studio/e2e/env.ts`, if its local two-host simulation touches the e2e harness.

**C-12. Merge order and slot.**

- ISO-4 merges before ISO-6. Both are slot 2, so they merge on different days.
- After ISO-4's squash-merge, M-e (CI, Security and Workflow lint green on
  `rebuild/dotnet-platform`, with run ids) must hold before ISO-6 merges.

**C-13. The rest of the plan stands.**

- Scope is exactly 4.1, as amended by C-3 and C-7, and 4.2.
- The red tests and the stub come first (B-6). c2a is the pure move (B-6). Every other
  expected-state row stays as in C-4.
- Commit subjects start `ISO-4:` and are imperative. The body says why, and each commit carries
  the attribution trailer (B-4).
- Merge conditions M-a to M-e stand. M-b uses the totals in C-6, and M-a's
  "39 passed" is unchanged.
- The coverage rows that depend on CI stay "Pending CI" until the PR-head run ids are quoted.

## ISO-6: not ruled on here

The owner asked for ISO-6 to run too, and to include a local two-host simulation for the exposure
test. ISO-6's own scope is for ISO-6's gate 1, not this one. That covers:

- the refinement plan placing it in Phase D, Wave 4;
- O-13 being an owner decision;
- what a local simulation can and cannot prove against GAP-37's Done-when.

The plan review confirms ISO-4 leaves a usable base for it. `AllowedHosts` comes from
configuration and can be overridden by an environment variable. Any exact name, including a
loopback name, is accepted. `KnownProxies` is not made mandatory.

## Reviewer's Minors

All eleven must be folded in during implementation. I accept none of them as left undone:

| Minor | Where it is settled |
|---|---|
| m-1 | C-6, the `""` row in S-3 |
| m-2 | C-5 |
| m-3 | C-3, R-1 (rewritten test, not a residual) |
| m-4 | C-7, a named residual for ISO-6 |
| m-5 | C-7 |
| m-6 | C-7 |
| m-7 | C-8 |
| m-8 | C-4 |
| m-9 | C-9 |
| m-10 | C-6 |
| m-11 | C-10, C-12 |

I accept the plan's own residuals as stated:

- a wrong `AllowedHosts` value at deploy, for ISO-6 and Phase D;
- F-ISO4-1, the admin `KnownProxies` for Phase D;
- the deliberate divergence of the group C `InvalidModelStateResponseFactory` blocks, recorded
  for F-1.

This approval is a role in the pipeline. It is not the owner's confirmation, and it is not an owner
decision.

Verdict: APPROVED
