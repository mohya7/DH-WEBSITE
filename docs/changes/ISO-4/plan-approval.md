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

Note: Round 1 ended with the verdict APPROVED, for the round 1 plan and commits c1 to c4. Round 2
below supersedes that verdict, after the developer stopped at c3 (`implementation.md`,
`Status: BACK TO ARCHITECT`).

## Round 2 (after back-to-architect at c3)

- Tech lead, gate 1, again. 3 December 2026.
- Branch `change/ISO-4`, worktree `D:\work\DigitalHub\dh-platform-claude-iso-4`, head `2028bb2`.
  The developer's commits stay: c1 `cb70193`, c2a `d271e53`, c2b `b64b68f`, c3 `4a77f13`, and the
  records commit `2028bb2`.
- Plan: `plan.md` round 2. Review: `plan-review.md` Round 2, `Verdict: APPROVED`, no Blocker, no
  Major, six Minors m2-1 to m2-6. **Both are uncommitted working-tree changes** to the versions in
  `fa0ecfb` and `2028bb2`. `git diff --stat` prints, verbatim:

  ```
   docs/changes/ISO-4/plan-review.md | 237 +++++++++++++++++++++++++++++++++
   docs/changes/ISO-4/plan.md        | 270 ++++++++++++++++++++++++++++++--------
   2 files changed, 453 insertions(+), 54 deletions(-)
  ```

  C-14 below says how they are committed.
- I read in full: `plan-review.md` Round 2, the `plan.md` round 2 diff, `implementation.md`
  (all 387 lines), and Round 1 of this file. This round I read by targeted lookup only, not in
  full: `ENGINEERING_STANDARDS.md` (A-7, P-4, P-6, P-7, B-6), the refinement plan (GAP-36 and
  GAP-38 rows), and the unchanged sections of `plan.md`, which Round 1 read in full. Owner's request, exact, unchanged: "i want to run iso
  4 and 6" (3 December 2026, in a Claude Code session, replying to "Should I start ISO-4 through
  /change now, or hold it?"). It authorises starting ISO-4. I do not rely on it for the H-3
  ruling; nothing in that ruling needs an owner decision (below).

### Decision

Approved. Option (a), strengthened, is the right ruling, and the reviewer's Round 2 agrees. The
removal is real and proven independently of H-3's status (H-2, H-4, the C-5 grep, H-1's E down by
exactly 2). The signed-in 404 was the plan's own unverified prediction (round 1 3.1, "This is not
verified here"). No owner decision, ADR text or standard asks for it. Option (b) would change the
answer for other routes or put an `api/v1/public` answer back on the admin API. C-4, C-7, C-8 and
C-13 are re-ruled below, and C-14 is added. C-1 to C-3, C-5, C-6 and C-9 to C-12 stand unchanged.

### What I checked myself, this round

- **Base.** `git fetch origin`; `git rev-parse origin/rebuild/dotnet-platform` gives
  `f3af2dc5d9831f04f9ad3448cb099c7c20f471d6`. It has not moved, so C-1 needs no rebase.
- **Open pull requests.** `gh pr list --state open --json number,headRefName,files`: #90
  (`change/GAP-11b`), #89 (`change/GAP-LOCAL-PORTS`), #88 (`change/D-001-triage`) and #60
  (`diag/redirects-e2e`), with the same files as in Round 1. None touches a file in 4.1, or
  `AdminHostTests.cs`.
- **ISO-6.** `git worktree list` shows `dh-platform-claude-iso-6` on `change/ISO-6` at `fa0ecfb`
  (ISO-4's plan commit). `git -C ... status --short` shows only `?? docs/changes/ISO-6/`. ISO-6
  has made no code or doc edit outside its own records, so C-11 still holds.
- **The 405 predates ISO-4 (m2-1).** This is the point that decides between APPROVED and BLOCKED
  ON OWNER, so I checked it in the code, not only in the records.
  - `ContentController.cs:14` is `[Route("api/v1/{collection}")]`. Lines 21, 29 and 45 are
    `[HttpGet("{id:guid}")]`, `[HttpPut("{id:guid}")]` and `[HttpDelete("{id:guid}")]`. Its only
    two-segment POST is the literal `[HttpPost("order")]` (line 37).
  - No other controller in `api/src/DigitalHub.Api/Controllers` has a parameter as its first
    segment after `api/v1/`. I grepped every `[Route]` and `[Http*("...")]` in that folder,
    excluding only `Controllers/ContentController.cs`. Every parameterised template sits under a
    literal class route: `navigation`, `redirects`, `settings`, `users`, `audit`,
    `contact-requests`, `error-pages`, `applications`, `auth`, `media`, `rich-text`, `schemas`
    and `build` (`BuildContentController.cs:21`, `[HttpGet("content")]` only).
  - `git diff --stat f3af2dc b64b68f -- api/src/DigitalHub.Api` lists four files:
    `Infrastructure/AllowedHostsSetting.cs` (new, 84 lines), `Program.cs` (+5),
    `appsettings.Development.json` (new, 3 lines) and `appsettings.json` (3 lines,
    `AllowedHosts` removed). `git diff f3af2dc b64b68f -- api/src/DigitalHub.Api/Program.cs` is
    the `AllowedHostsSetting.Check` call and its three-line comment, nothing else. None of the
    four touches routing, and the test factory sets `AllowedHosts` to `*`. So the routing at c2b
    is the base's routing, and a run of the control path at c2b is evidence for the base (C-4
    below).
- **The 403 case (m2-3).** `api/src/DigitalHub.Api/Auth/PasswordChangeGate.cs` refuses any request
  with the password-change item and an endpoint that is neither `AllowedBeforePasswordChange` nor
  anonymous. The 405 answer is an endpoint with no such metadata, so the reviewer's "403 until a
  temporary password is changed" holds.
- **Fallback policy line.** `Program.cs` at HEAD: `options.FallbackPolicy = ...` is lines 229-232,
  as m2-3 says. The plan's `242-245` is the pre-c3 numbering.
- **H-3 as committed** (`AdminHostTests.cs:97-134`): it collects every status and writes the
  `H-3:` line before its one final assertion. The c1 to c2b statuses (201 for all four requests)
  and the c3 statuses (405, 405, 401, 401) in `implementation.md` 5.3 come from that line.
- **A-7.** `ENGINEERING_STANDARDS.md:98`: "Status codes: 400, 401, 403, 404 (also outside scope),
  409, 413, 422, 429, 500 as the standard defines." 405 is not listed. See m2-4.
- **Trailers.** `git log --format='%h %s | %(trailers:key=Co-Authored-By,valueonly,separator=;)' f3af2dc..HEAD`
  prints one trailer per commit for all six (`fa0ecfb`, `cb70193`, `d271e53`, `b64b68f`,
  `4a77f13`, `2028bb2`), each `Claude Opus 5.5 <noreply@anthropic.com>`. Each subject starts
  `ISO-4:`.

### The four deviations the plan marks as ratified

I confirm all four, with this evidence:

- **`appsettings.Development.json` force-added.** `git ls-files api/src | grep appsettings` lists
  it beside the public API's copy from ISO-5. `git show HEAD:api/src/DigitalHub.Api/appsettings.Development.json`
  is exactly `{ "AllowedHosts": "*" }`. `git check-ignore -v --no-index` gives
  `.gitignore:37:appsettings.*.json`. **Condition:** `implementation.md` records the reviewer's
  residual: once tracked, `.gitignore` no longer keeps local secrets in that file out of a commit;
  the backstop is gitleaks in CI Security (M-d), and the repository is public.
- **Wording edits in 4.1 files.** `git diff f3af2dc 4a77f13 -- api/src/DigitalHub.Api/Program.cs`
  shows the new ISO-4 comment and "contact rate limit" changed to "per-address limits".
  `git diff --stat cb70193 4a77f13 -- .../RequestBodyLimitTests.cs .../RateLimitLogTests.cs`
  gives `10 insertions(+), 76 deletions(-)`. All ten added lines are comment lines: the two class
  summaries and the R-1 summary. The deletions are the planned contact cases. No kept assertion
  changed.
- **`RateLimitLogTests` in the check 2 filter.** Required by C-3; now in the plan.
- **S-5 "host started" and H-3 "201 on c1 to c2b".** Both were red on their own assertions, within
  the C-4 table.

### P-6 and P-7, my own finding

- **P-6, not weaker.** The accepted signed-in statuses grow from {404} to {404, 405}, and three
  assertions are added: equal to a never-routed control path, an empty 405 body with no `POST` in
  `Allow`, and no stored contact row. A live form route answers 201, 400, 429 or 503, each outside
  {404, 405} and each unequal to the control's 405. On c1 to c2b the recorded answers were 201 for
  all four requests, so the amended test fails there. The C-4 run at c2b below makes that
  evidence. This round's plan, review and approval are the recorded decision P-6 asks for.
- **P-7, no behaviour change beyond the approved removal.** The removal is ADR 0001 point 5,
  accepted by the owner. What a signed-in POST to `api/v1/<a>/<b>` answers is base behaviour,
  unchanged by ISO-4 (checked above). Section 9 of the plan stays "None". If the c2b run shows
  the control path does **not** get 405 there, that is a stop, and it comes back to gate 1.

### Re-ruled and added conditions

These replace C-4, C-7, C-8 and C-13 of Round 1. Where they differ from `plan.md` round 2, this
file wins.

**C-4 (round 2). Commit order, expected states, and the one test change allowed.**

- The commit order is c1, c2a, c2b, c3 (all done), then the records commit (C-14), then **c3b**,
  then c4. History is not rewritten, and c3 stays as committed, with H-3 red on it.
- **The lift of "do not adjust the test", for H-3 only.** The developer may change
  `AdminHostTests.The_form_routes_are_gone_on_the_studio_host`, and only it, in commit c3b only,
  and only to the round 2 assertions of plan 5.1 H-3. The method name stays. As now, every check
  is collected first: the ranges, the control equality, the 405 shape and nothing-stored. Then
  the `H-3:` line is printed, with every status, the control's status and the `Allow` values.
  Then comes one final assertion. No check may throw before the line is printed, so the c2b run
  below always shows the control's status. No other method or helper in `AdminHostTests.cs` changes, and no other file
  changes in c3b. Every other test is still bound by "Any other state is a stop: report it to
  the tech lead, and do not adjust the test". That includes any surprise at c3b and in the c2b
  run below.
- **The expected-state table.** This table governs. Where `plan.md` 5.2 still says "c2" or "green
  on c2 and c3" (m2-6), this table wins.

  | Test | c1 | c2a | c2b | c3 | c3b | c4 |
  |---|---|---|---|---|---|---|
  | H-1, H-5 | green | green | green | green | green | green |
  | H-2, H-4 (H-4 with C-5) | **red** | **red** | **red** | green | green | green |
  | H-3 | **red** (201) | **red** (201) | **red** (201) | **red** (round 1 assertion, 405; recorded) | green (round 2 assertions) | green |
  | S-1, S-2, S-3 strict rows | **red** | green | green | green | green | green |
  | S-3 lenient and accepted rows | green | green | green | green | green | green |
  | S-4, S-5 | **red** | **red** | green | green | green | green |
  | S-6 | **red** | **red** | **red** | green | green | green |
  | Parity row `AllowedHostsSetting.cs` | **red** | green | green | green | green | green |
  | `DeploymentSettingsTests` (unchanged) | green | green | green | green | green | green |
  | F-1 to F-3, C-1, C-2, R-1 | green | green | green | green | green | green |
  | Deleted group F tests | green | green | green | gone | gone | gone |
  | `no-hiring-system.test.ts` | green | green | green | green (new path) | green | green |
  | E-1 | — | — | — | — | — | green, Pending CI |

  The c1 to c3 columns are as recorded in `implementation.md` 5.3. They are not re-run.
- **Checks at c3b, by number of plan 5.2.**
  - Check 1: the Release build, 0 errors, warnings still 13.
  - Check 2: the admin focused run, with the five-class filter including `RateLimitLogTests`.
    Expected: `Passed: 44, Failed: 0, Total: 44`. Quote H-3's output line, including the
    control's status and the `Allow` value or "no `Allow` header".
  - Check 3: the public focused run. Expected: `Passed: 54, Total: 54`.
  - Check 4: both full suites, one at a time. Expected: admin `Passed: 636, Failed: 0`, public
    `Passed: 195`. The sorted-name diff is unchanged from c3 (28 removed, 40 added).
  - Each run is after the L0 check under C-1 and C-2.
- **The red run of the amended H-3 at c2b (m2-1, m2-2).** It is required before gate 2: gate 2
  does not approve on the inference alone. The developer runs it. If the developer cannot, the
  tester runs it and quotes it in `test-report.md`.
  - Run it in a throwaway detached worktree at `b64b68f`, with c3b's `AdminHostTests.cs` copied
    in. Use Release, after L0, and only under the C-2 confirmation that no other agent is
    writing `DigitalHubContent_Test`. The filter is
    `FullyQualifiedName~AdminHostTests.The_form_routes_are_gone_on_the_studio_host`.
  - Expected: it fails, with the signed-in contact and apply outside {404, 405} (201 recorded
    before) and the control `POST /api/v1/zz-control/x` at **405**. Quote the `H-3:` line and the
    failure message.
  - **The control's status at c2b is the base evidence for plan 2.8 and the P-7 note** (routing
    at c2b equals the base, as checked above). `implementation.md` quotes it as such. If the
    control does not get 405, stop and report to gate 1.
  - **Writes.** The run writes a contact row, which the `finally` deletes by marker (C-9). It
    increments the general (null-vacancy) `application_counts` row by **at most 2**: the signed-in
    and the anonymous apply, as the c1 to c2b runs did (`implementation.md` 5.3). The reviewer's
    "at most 1" undercounts. `implementation.md` records the increment.
  - Remove the worktree afterwards. Nothing from it is committed.
  - **If it cannot run** because the database is not confirmed free, `implementation.md` writes
    exactly: "NOT RUN: `DigitalHubContent_Test` not confirmed free (C-2). The amended H-3's
    redness before c3, and the base's 405 for `POST /api/v1/zz-control/x`, are inferred from
    the routing and the recorded c1 to c2b statuses, not run on the base." The tester then runs
    it under the same terms. If neither can, gate 2 is `CHANGES NEEDED` until one does.
- **Apply's non-storage (m2-2).** H-3's "nothing stored" checks `contact_requests` only.
  `implementation.md` states that apply's non-storage at c3b is proven by its status: equal to
  the control, in {404, 405}, with an empty 405 body. It is not proven by a row check. An
  `application_counts` before-and-after check is welcome but not required, because the row is
  shared.

**C-7 (round 2). The deploy doc.** Round 1's C-7 stands, with one change: the "what is refused"
part says, in substance:

- a request whose `Host` is not in `AllowedHosts` gets 400 before routing, authentication or
  rate limiting, with the named residual for requests with no `Host` header;
- on the Studio host, `/api/v1/public/contact` and `/api/v1/public/apply` are not served. They
  answer as any unknown path does: 401 without a session; with one, 404 or 405 (a 405 has an
  empty body), or 403 `password_change_required` until a temporary password is changed.

It promises no status per verb and no 404 for the form paths (m2-3). This overrides the 4.1
deploy-doc row of `plan.md` round 2 where that row lists "405 ... for a POST ... or 404 for a
GET". No hostname is committed. Any record that cites the fallback policy uses `Program.cs:229-232`.

**C-8 (round 2). GAP-38 closes with ISO-4.** As Round 1, but the evidence is H-2, H-3 **as
amended in c3b and green there, with its quoted `H-3:` line**, H-4, the C-5 grep, and the ISO-2
and ISO-3 records. GAP-38's coverage row moves to Done only once c3b's check 2 is green. GAP-36
stays open for Wave 3.

**C-13 (round 2). The rest of the plan stands.**

- Scope is exactly 4.1, as amended by C-3, C-7 (round 2) and C-4's c3b, and 4.2. Round 2 adds no
  file.
- Order: c1, c2a, c2b, c3, the records commit (C-14), c3b, c4. The red tests came first (B-6,
  `cb70193` before `4a77f13`). c2a is the pure move.
- c3b's subject starts `ISO-4:` and is imperative, for example "ISO-4: Accept the routing's 405
  for the removed form paths in H-3". Its body says why: it cites plan round 2 2.8 and 3.1,
  `implementation.md` section 3, and this Round 2. It carries the attribution trailer (B-4).
- E-1 in c4 follows plan 5.1 round 2: 404 or 405, equal to the control, an empty 405 body, and
  `allow` without `POST`, logged.
- Merge conditions M-a to M-e stand. M-a stays at `39 passed`, with E-1's logged statuses quoted
  from the job log. M-b uses the C-6 totals, 636 and 195.
- Coverage rows that depend on CI stay "Pending CI" until the PR-head run ids are quoted.

**C-14 (new). The records and `implementation.md`.**

- Before c3b, commit `plan.md` round 2, `plan-review.md` Round 2 and this file, in a records-only
  commit (`ISO-4: Record the plan's round 2 and its approval`, with the trailer). Stage exact
  paths, and nothing else.
- `implementation.md` keeps section 3 as history. It adds a round 2 section with:
  - the c2b run or the NOT RUN text above;
  - the c3b checks;
  - the m2-1 to m2-4 records below;
  - the ratified deviations, with the `.gitignore` residual;
  - an updated coverage table.

  Its last line becomes the new Status.

### Reviewer's Round 2 Minors

All six are settled here, because the developer may not edit `plan.md`. None is left undone.

| Minor | Where it is settled | What the developer does |
|---|---|---|
| m2-1 | C-4, the c2b red run; my own check that routing at c2b equals the base | Quote the control's 405 at c2b as the base evidence for 2.8 and P-7. If the developer cannot run it, record the exact NOT RUN text; the tester then runs it |
| m2-2 | C-4, "Writes" and "Apply's non-storage" | Record the `application_counts` increment (at most 2) and that apply's non-storage is proven by status |
| m2-3 | C-7 (round 2) | Deploy-doc wording with 403, no status per verb; `Program.cs:229-232` in records |
| m2-4 | Below | In `implementation.md` and the PR description: name A-7, state that the content-shaped 405 predates ISO-4 and is out of scope, and propose follow-up **F-ISO4-2** |
| m2-5 | C-4, the lift for H-3 only and the c3b checks by number | Nothing extra |
| m2-6 | C-4, "this table wins" | Nothing extra; checks follow C-4's commits, not `plan.md` 5.2's stale "c2" |

**F-ISO4-2, proposed, not decided.** A-7 lists no 405, and `ENGINEERING_STANDARDS.md` marks A-7
"Met". On the base, a signed-in POST to any `api/v1/<a>/<b>` that is not a route gets 405. Whether
to turn that into 404, which changes the answer for other routes, or to add 405 to A-7, is an
owner decision under P-7. It is not taken here, and it does not block ISO-4. It is an open item
for the owner, listed in the gate 2 PR description.

### ISO-6

C-10 to C-12 stand unchanged. ISO-6's branch exists at `fa0ecfb` with only its untracked records.
C-11's gate is ISO-4's c4, which now comes after c3b. The reviewer confirmed that no ISO-6 probe
POSTs to `/api/v1/public/*` on the Studio host, so this ruling needs no change in ISO-6.

### Open items for the owner, none blocking ISO-4

- F-ISO4-1 (admin `KnownProxies`, Phase D) and F-ISO4-2 (A-7 and the routing 405), both proposed.
- After gate 2: the confirmation to push, and the squash-merge.

This approval is a role in the pipeline. It is not the owner's confirmation, and it is not an owner
decision.

Verdict: APPROVED
