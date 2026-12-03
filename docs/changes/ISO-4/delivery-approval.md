# ISO-4 delivery approval (gate 2)

- Tech lead, gate 2. 3 December 2026.
- Branch `change/ISO-4`, worktree `D:\work\DigitalHub\dh-platform-claude-iso-4`, not pushed.
- Head `d679abc` ("ISO-4: Record round 2: c3b, the c2b red run and c4"), on base
  `f3af2dc5d9831f04f9ad3448cb099c7c20f471d6` (ISO-5, #91). After `git fetch origin`,
  `git rev-parse origin/rebuild/dotnet-platform` and `git merge-base HEAD origin/rebuild/dotnet-platform`
  both print `f3af2dc5...`. The base has not moved.
- Track G2, isolation (ADR 0001, accepted 19 November 2026; the owner's word: "accepted").
- Owner's request, exact: "i want to run iso 4 and 6" (3 December 2026, in a Claude Code session,
  replying to "Should I start ISO-4 through /change now, or hold it?").
- Records read:
  - in full: `docs/changes/README.md`, `AGENTS.md`, `ENGINEERING_STANDARDS.md`,
    `.github/pull_request_template.md`, `plan.md` (round 2), `plan-review.md` (both rounds),
    `plan-approval.md` (both rounds, C-1 to C-14), `implementation.md` (both rounds),
    `test-report.md` (Round 1, `Verdict: APPROVED`; the file is untracked in the worktree);
  - in part: the refinement
    plan (execution order, lines 19-30; GAP-36 to GAP-38, lines 112-114; the G2 items, lines
    213-218; the slot risk row); `docs/PROJECT_PROFILE.md` line 21; `docs/changes/ISO-5/delivery-approval.md`
    (decision, the R2-F1 follow-up ruling, push and merge conditions, open items, Definition of
    Done) as precedent; the ISO-6
    worktree's `plan-approval.md` C-1 and `plan.md` W-E and S-E rows (lines 472, 478),
    and the tail of its `implementation.md`.

## Decision

Approved. The diff is the approved plan as amended by gate 1 (C-1 to C-14), and nothing outside
it. The red tests came first and are evidenced red twice (developer and tester). The tester's
evidence is real, and I reproduced the fastest suite that covers the change. No Blocker or Major
is open.

- **m-1 (tester, Minor): accepted as recorded follow-up F-ISO4-3, not fixed in ISO-4.** Ruling
  below.
- **c3b against C-4: within the lift.** Ruling below.
- What only CI can prove is in the merge conditions M-a to M-e.
- This approval is a role in the pipeline. It is not the owner's confirmation to push, and it is
  not an owner decision.

### Ruling on m-1: accepted, as follow-up F-ISO4-3, routed to ISO-6's c6

- **The finding is correct.** The new deploy-doc section names the residual as "a request with no
  `Host` header at all (HTTP/1.0)". The tester showed an HTTP/1.1 request with an empty `Host:`
  value also passes host filtering (`GET /health` -> `200`, test report 4.3), because
  `AllowEmptyHosts` covers both.
- **There is a second, related overstatement.** The same line ends "ISO-6's exposure test checks
  it". ISO-6's W-E and S-E (`ISO-6/plan.md` lines 472 and 478) send HTTP/1.0 with no `Host` only.
  In the ISO-6 worktree,
  `git grep -n -i -E "HTTP/1\.1|empty host|empty .Host|..." 02f6fe8 -- deploy docs/changes/ISO-6/plan.md studio/test/exposure.test.ts`
  and `git grep -n -E "HTTP/1\.0" 02f6fe8 -- deploy` find one raw probe,
  `deploy/exposure/exposure-test.mjs:210-221`, "A raw HTTP/1.0 request with no Host header (m-4)",
  which writes `GET ${rawPath} HTTP/1.0\r\n\r\n`. The only HTTP/1.1 raw request
  (`studio/test/exposure.test.ts:445`) is a test stand-in that sets `Host`. Nothing in ISO-6 at
  `02f6fe8` sends an empty `Host:` value. So the tester's one-line rewording, made in ISO-4
  alone, would still overclaim ISO-6's coverage. The correct sentence depends on ISO-6's probes,
  which ISO-4 cannot set.
- **Why not CHANGES NEEDED.**
  - The behaviour is the residual gate 1 already accepted (C-7, m-4). Nothing about the code is
    wrong, and nothing deploys before Phase D.
  - The text matches C-7 as gate 1 worded it ("requests with no `Host` header").
  - ISO-6's c6 is the next edit of exactly this file, in the runbook section that carries this
    residual (ISO-6 `plan.md` line 105), and is gated on this approval (ISO-6 C-1.5). It can fix
    both halves of the sentence together.
  - A new ISO-4 commit to `docs/security-deployment.md` now would also force ISO-6 to rebase again
    and re-run its checks (ISO-6 C-1.4).
- **F-ISO4-3, the follow-up.** In `docs/security-deployment.md`, "Studio API: the required host",
  "What is refused", the residual reads "no `Host` header, or an empty one". And the claim "ISO-6's
  exposure test checks it" is made true or narrowed: either W-E and S-E (or a sibling probe) also
  send an HTTP/1.1 request with an empty `Host:` value, or the text says that only the
  no-`Host` HTTP/1.0 case is probed.
  - **Destination:** ISO-6's c6. I cannot bind ISO-6's scope from here, so the orchestrator takes
    this to ISO-6's gate (gate 1 re-ruling or gate 2), which decides whether it is in ISO-6's scope.
  - **Fallback:** if ISO-6 does not take it, a standalone docs change before Phase D's go-live
    checklist is written. It must not be left on the integration branch past ISO-6's gate 2.
  - It is listed under "Review findings accepted" and "Open items" in the pull request description.
    As with ISO-5's R2-F1, it needs no D-NNN entry: it is not an exception to any rule or gate.
### Ruling on c3b (`5a965d0`) against C-4 (round 2): within the lift

I read the commit's diff myself (`git show 5a965d0`).

- It touches one file, `api/tests/DigitalHub.Api.Tests/AdminHostTests.cs`: 56 insertions, 4
  deletions.
- All four deleted lines are inside `The_form_routes_are_gone_on_the_studio_host`:
  - the sign-in `Assert.Equal`, now a collected check. C-4 requires this: "No check may throw
    before the line is printed";
  - the two `Expect(... HttpStatusCode.NotFound)` lines, now the round 2 checks;
  - the final assertion's message text.
- `Expect` and every other existing member are unchanged. H-1, H-2, H-4 and H-5 are untouched.
- `ControlPath` (a private constant) and `ReadAsync` (a private helper) are **additions** used only
  by H-3. C-4's "No other method or helper in `AdminHostTests.cs` changes" forbids changing what
  exists. It does not forbid a helper that the lifted test needs. The developer flagged both
  (R2.2), and the tester confirmed both are used by H-3 only (N-1). I confirm that reading.
- The checks are the plan 5.1 H-3 round 2 set: 404 or 405 signed in; equal to the control
  `/api/v1/zz-control/x`; an empty 405 body; `Allow` without `POST`, read from content headers
  then response headers; anonymous 401 or 404; no `contact_requests` row with the marker. Every
  check is collected, then the `H-3:` line is printed, then one assertion.
- The amended test is red without the removal, twice: the developer's c2b run (R2.4) and the
  tester's c2b run (test report section 1), both with `signed-in contact -> 201`,
  `signed-in apply -> 201`, `control ... -> 405 (Allow: DELETE, GET, PUT)`. That is the base
  evidence for plan 2.8 and the P-7 note, as C-4 required.
- The commit body cites plan round 2 and gate 1 C-4, and carries the trailer.

## What I verified myself

### Scope

- `git diff --stat origin/rebuild/dotnet-platform...HEAD`: 35 files, 3820 insertions, 1162
  deletions. Every non-record file is in plan 4.1 as amended by C-3 and C-7:
  - API product: the three deleted files (`PublicContactController.cs`, `PublicApplyController.cs`,
    `ContentFormsData.cs`), `Program.cs`, `RequestBodyLimit.cs`, `ExceptionShieldMiddleware.cs`,
    both `AllowedHostsSetting.cs`, `DigitalHub.Api.csproj`, `appsettings.json`,
    `appsettings.Development.json`, `DeploymentSettings.cs`;
  - API tests: the 4.1 list, including the deleted `PublicContactTests.cs` and
    `InfrastructureParityTests.cs`;
  - `website/test/no-hiring-system.test.ts`; `studio/e2e/` `admin-host.spec.ts`, `env.ts`,
    `paging.spec.ts`, `studio.spec.ts`; `docs/security-deployment.md`; `api/README.md`;
  - the four records in `docs/changes/ISO-4/`.
- No `.github/**`, no lockfile, no migration or model snapshot, no `studio/src/**`, no other
  `website/**` file.
- Files per commit (`git diff-tree` on each): c1 `cb70193` tests and the stub only; c2a `d271e53`
  only the two `AllowedHostsSetting.cs` and `DeploymentSettings.cs` (the pure move); c2b `b64b68f`
  `Program.cs`, the two settings files and `ApiFactory.cs`; c3 `4a77f13` the removal; c3b
  `5a965d0` `AdminHostTests.cs` only; c4 `fbe7c8d` the Studio e2e and the two docs; the rest are
  records.
- `diff` of the two `AllowedHostsSetting.cs` copies prints only line 3, the namespace.
- `git diff f3af2dc HEAD -- api/src`, read in full:
  - the admin `Program.cs` adds the `AllowedHostsSetting.Check` call after the Auth start-up
    checks; it removes the Forms `using`, `AddDigitalHubForms`, `IFormsData`, the contact limiter
    settings, title and policy, and the `ApplyPage` branch;
  - `appsettings.json` loses `Contact`, `Apply`, `Email` and `"AllowedHosts": "*"`;
    `appsettings.Development.json` is exactly `{ "AllowedHosts": "*" }`;
  - the public `DeploymentSettings.cs` calls the shared file; its messages are unchanged.
- The e2e diff: 10.19 and ADM-06 post to `e2ePublicApiOrigin`; `apiEnv` gains
  `AllowedHosts: "127.0.0.1"` and drops `Contact__PermitLimit`; E-1 follows plan 5.1 round 2
  (404 or 405, equal to the control, empty 405 body, `allow` without `POST`, logged).
- The deploy doc's "what is refused" matches C-7 round 2: 400 before routing; 401 without a
  session; with one, 404 or 405 with an empty body, or 403 `password_change_required`; no status
  per verb; no hostname. m-1 is the one gap, ruled above.

### Commits (B-4, B-6)

- `git log --format='%h %s | %(trailers:key=Co-Authored-By,valueonly,separator=;)' f3af2dc..HEAD`:
  all ten commits start `ISO-4:` and carry `Claude Opus 5.5 <noreply@anthropic.com>`. The eight
  code and implementation-record subjects are imperative; "ISO-4: Plan" and "ISO-4: Plan, round 2"
  are noun phrases.
- Bodies (`%b`): the six code commits and the two implementation-record commits have bodies that
  say why (8 to 19 non-empty lines, the trailer included). The two plan-records commits, `fa0ecfb` "ISO-4: Plan" and `2307e99`
  "ISO-4: Plan, round 2", have only the trailer, and `2307e99`'s subject is not the one C-14
  named ("ISO-4: Record the plan's round 2 and its approval"). Records only; accepted below.
- B-6: the red tests are `cb70193` (c1), before the removal in `4a77f13` (c3) and before the host
  check in `b64b68f` (c2b). c2a `d271e53` is the pure move. History is not rewritten.

### Tests I re-ran (Release, in `api/`, on `d679abc`)

- `dotnet build DigitalHub.slnx -c Release`: `13 Warning(s)`, `0 Error(s)` (the base's 13, all in
  `tools/DigitalHub.ContentImport`).
- **First run, reported as it happened.** I meant it to be database-free, and it was not quite.
  - Before it, only `tasklist | grep -i -E "testhost|vstest|dotnet"`, which printed nothing. The
    full L0 script did not run first.
  - Command: `dotnet test tests/DigitalHub.Api.Tests/DigitalHub.Api.Tests.csproj -c Release --no-build --filter "FullyQualifiedName~AllowedHostsSettingTests|FullyQualifiedName~AdminHostTests.The_admin_api_does_not_reference_the_forms_library|FullyQualifiedName~AdminHostTests.The_admin_api_has_no_public_route"`.
    Output: `Passed!  - Failed: 0, Passed: 31, Skipped: 0, Total: 31`.
  - H-2 (`The_admin_api_has_no_public_route`) builds a `StudioHostFactory`, an `ApiFactory`, so it
    started a host against `DigitalHubContent_Test` (its start-up seeding). S-5 uses
    `ISO4_NeverOpened` on an unreachable server.
  - The L0 script right after printed `L0: CLEAR` (no test process, 0 other sessions on `_Test`
    and `_E2e`). No other agent was on the database.
- Public focused run (no database): `dotnet test tests/DigitalHub.PublicApi.Tests/DigitalHub.PublicApi.Tests.csproj -c Release --no-build --filter "FullyQualifiedName~InfrastructureParityTests|FullyQualifiedName~DeploymentSettingsTests"`:
  `Passed!  - Failed: 0, Passed: 54, Skipped: 0, Total: 54`.
- **The plan's check 2 run, 44 cases**, after `iso5-l0.sh` printed `L0: CLEAR`:
  `dotnet test tests/DigitalHub.Api.Tests/DigitalHub.Api.Tests.csproj -c Release --no-build --filter "FullyQualifiedName~AdminHostTests|FullyQualifiedName~AllowedHostsSettingTests|FullyQualifiedName~AdminForwardedHeadersTests|FullyQualifiedName~ContactInboxTests|FullyQualifiedName~RateLimitLogTests" --logger "trx;LogFileName=gate2-focus.trx"`.
  Exit 0, `Passed!  - Failed: 0, Passed: 44, Skipped: 0, Total: 44`. From the trx:

  ```
  H-1: E = 61 (route endpoint, method) pairs; N = 2 x (E + 6) = 134 requests sent with a website host.
  H-3: signed-in contact -> 405 (Allow: DELETE, GET, PUT); signed-in apply -> 405 (Allow: DELETE, GET, PUT); signed-in control /api/v1/zz-control/x -> 405 (Allow: DELETE, GET, PUT); anonymous contact -> 401; anonymous apply -> 401; contact rows stored with the marker -> 0
  ```

  Both lines match the developer's and the tester's. L0 after the run: `L0: CLEAR`.
- The trx is in `api/tests/DigitalHub.Api.Tests/TestResults/` (gitignored; `git status --short`
  shows only `?? docs/changes/ISO-4/test-report.md`).
- Not re-run by me: the full admin (636) and public (195) suites, the website and Studio suites,
  and the Studio Playwright run. The tester ran all of them on `d679abc` (below), and CI runs them
  on the head (M-a to M-c).

### The tester's evidence

- Every check is quoted with its command, exit code and output lines. Nothing is a bare claim:
  - red at c1 (`Failed: 26, Passed: 19, Total: 45`; public parity row `FileNotFoundException`),
    each test against the C-4 c1 column;
  - red at c2b with c3b's test (`Failed: 1`, the `H-3:` line, control 405);
  - on the head: admin focused 44/44; public focused 54/54; admin full `Passed: 636, Failed: 0`
    (after a first run with 2 failures from a missing `npm ci` in `website/`, disclosed with its
    cause and re-run); public full 195/195; website 503 passed, 1 skipped; design check;
    section comparison `104/119 ... 0 failures`; Studio 124/124; Studio build; **Studio Playwright
    `39 passed (3.2m)`**, with E-1's logged line;
  - black-box start-up refusals (4.2), live host filtering (4.3), the removed routes by role (4.4),
    npm, dotnet and Semgrep audits (0 new). gitleaks is NOT RUN, with the reason and the CI job.
- The tester's live role probe (4.4) confirms the deploy doc's wording, including the 403 for a
  temporary password and that a 21 MB body is never read.
- The tester's "Yes, clear it" (section 2) is relayed, undated and about a local tool cache. It is
  not used here, and it is not an owner decision for this change.

### Coverage table

Every row of `implementation.md` R2.7 has evidence. Most are in the test report's section 8; the
G2 checklist row is in its section 3, and the A-7 and F-ISO4-2 row is the record in
`implementation.md` R2.6. The CI rows stay Pending CI. The table is in the pull request description below.

## Push conditions

- **P-1.** Push only on the owner's own confirmation, quoted with the date. This approval is not
  that confirmation.
- **P-2. Records commit.** `test-report.md` is untracked, and the README requires the records on the
  branch. Before pushing, commit exactly two paths, staged by exact path:
  - `docs/changes/ISO-4/test-report.md` (Round 1);
  - `docs/changes/ISO-4/delivery-approval.md`.

  Subject `ISO-4: Add the test report and the delivery approval`; the body says why and ends with
  the attribution trailer (B-4). Afterwards `git status --short` is empty, and
  `git diff --name-only d679abc HEAD` lists only those two files. **This approval covers the tree
  at `d679abc`**; any other file in that diff voids it.
- **P-3.** Run `git fetch origin` before pushing. If `origin/rebuild/dotnet-platform` is no longer
  `f3af2dc`, do not rebase: a rebase changes every SHA the records cite (`cb70193`, `4a77f13`,
  `5a965d0`) and the base ISO-6 is stacked on. Stop and return to gate 2, which decides between a
  merge of the base into the branch (B-3) and pushing as is.
- **P-4.** Do not rewrite history. `cb70193` (red tests), `4a77f13` (H-3 red at c3) and `5a965d0`
  (c3b) are cited as evidence. Push `change/ISO-4` only, by name, without force (B-2, B-5), and
  open the pull request against `rebuild/dotnet-platform` with the description below.
- **P-5.** No entry in any baseline, allow-list or `known-findings.json` for this change.

## Merge conditions, on the pull request's CI for its final head

M-a to M-e of plan 5.3 stand, with gate 1's totals (C-6, C-13):

| Id | Job | Condition |
|---|---|---|
| M-a | CI `studio` | `39 passed`, 0 failed. It includes "ISO-4 admin host" (E-1), with its `ISO-4 E-1:` line quoted from the job log; 10.19; the ADM-06 paging test; the four ISO-5 tests |
| M-b | CI `api` | Admin `total="636" failed="0"`; public `total="195" failed="0"`; the name diffs as stated (28 removed, 40 added; public +1 parity row); build `13 Warning(s)`, `0 Error(s)` |
| M-c | CI `website`, `website-browser`, `section-compare` | As in base run `46891256631`: Vitest 472 passed and 32 skipped; browser default 4 passed and 25 skipped, consent 28 passed and 1 skipped; section comparison green |
| M-d | Security, Workflow lint | Green: gitleaks (pull-request commits and history), Semgrep `0 new`, npm and dotnet audit `0 new`, actionlint |
| M-e | After the owner's squash-merge | CI, Security and Workflow lint green on `rebuild/dotnet-platform`, with run ids. Only after that may ISO-6 merge (C-12) |

## Open items

- **F-ISO4-1** (proposed, owner, Phase D): whether the admin API's `ForwardedHeaders:KnownProxies`
  becomes required, depending on the Studio's server layout.
- **F-ISO4-2** (proposed, owner decision under P-7, not blocking): A-7 lists no 405, and
  `ENGINEERING_STANDARDS.md` marks A-7 "Met". On the base, a signed-in POST to any
  `api/v1/<a>/<b>` that is not a route gets an empty 405 (proven at c2b by the control). Either turn
  that into 404, which changes other routes' answers, or add 405 to A-7.
- **F-ISO4-3** (m-1): the empty-`Host:` wording and ISO-6's coverage claim, routed to ISO-6's c6,
  with a standalone docs change as fallback (ruling above).
- **CI on the final head.** M-a to M-d are pending until the push; M-e until the merge.
- **State left in local databases** (test report N-7): three deactivated probe users in
  `DigitalHubContent_Test`, one increment of the null-vacancy `application_counts` row per c2b
  replay, and `DigitalHubContent_E2e` populated by the 39/39 run. All are test databases;
  `DigitalHubContent` was never opened.

## For ISO-6 (`dh-platform-claude-iso-6`, paused before c3)

- **C-1.5 reads this verdict on `change/ISO-4`.** It is visible there only after the P-2 records
  commit. ISO-6 should rebase (C-1.3) **after** that commit, or C-1.4 forces a second rebase and a
  re-run. The P-2 commit adds no file in ISO-6's 4.1.
- **After the P-2 commit**, `git diff --name-only <ISO6_BASE> change/ISO-4` will not list
  `docs/security-deployment.md` once ISO-6 is rebased onto it, so c6 may start under C-1.5.
- **F-ISO4-3 is for ISO-6's gate.** Its runbook text for the empty-`Host` residual should say
  "no `Host` header, or an empty one", and either add an HTTP/1.1 empty-`Host:` variant to W-E and
  S-E or say only the HTTP/1.0 case is probed. The tester measured: the admin API answers an empty
  `Host:` with `200` on `/health`.
- **X-1's route list:** H-1 reports `E = 61` (route endpoint, method) pairs on ISO-4's head,
  against 63 on the base.
- **ISO-4 plan section 12's ISO-6 row** predates ISO-6's S-5. The tester verified S-5 passes on
  ISO-4's head (anonymous 401 problem JSON with `code` `unauthorized`); the row is stale in wording
  only (N-2).
- **Databases:** `DigitalHubContent_E2e` is populated by the tester's run, and `_Test` has three
  deactivated `iso4t-*@digitalhub.test` users. ISO-6's `_E2e` runs reset it first.
- Merge order, rebase after the squash and rollback order: ISO-4 C-10 and C-12, unchanged.

## Draft pull request description

```markdown
## What and why

ISO-4, refinement plan Track G2 (ADR 0001 point 5; point 2). The admin (Studio) API stops serving
`POST /api/v1/public/contact` and `POST /api/v1/public/apply`, drops its reference to the
`DigitalHub.Forms` library, and answers only on its configured host: outside Development and
Testing it refuses to start without an exact `AllowedHosts`. The forms now run only in the public
forms API on the `dh_public_forms` login (ISO-2, ISO-3, ISO-5). This closes GAP-38 and the
admin-side part of GAP-36; GAP-36 stays open until the Wave 3 route list (GAP-23).

## Scope and boundaries

In scope:
- Admin API: the two form controllers and `ContentFormsData.cs` deleted; the Forms project
  reference removed; the `ApplyPage` branches removed from `Program.cs`, `RequestBodyLimit.cs`
  and `ExceptionShieldMiddleware.cs`; the `Contact`, `Apply`, `Email` and `"AllowedHosts": "*"`
  settings removed; a new `appsettings.Development.json` with `{ "AllowedHosts": "*" }` only.
- One host check for both APIs: `Infrastructure/AllowedHostsSetting.cs`, moved verbatim from the
  public `DeploymentSettings` (c2a, a pure move) and copied to the admin API; the two copies differ
  only by namespace and are under `InfrastructureParityTests`.
- Tests: new `AdminHostTests` (H-1 to H-5), `AllowedHostsSettingTests` (S-1 to S-6),
  `AdminForwardedHeadersTests` (F-1 to F-3), `ContactInboxTests` (C-1, C-2) and R-1 in
  `RateLimitLogTests`; the admin copies of the form tests deleted (each has a same-name twin in
  the public suite); `no-hiring-system.test.ts` reads the apply route from the public API.
- Studio e2e: the contact seeds go to the public API; the e2e admin API runs with
  `AllowedHosts=127.0.0.1`; new `admin-host.spec.ts` (E-1).
- Docs: `docs/security-deployment.md` ("Studio API: the required host"; the forms bullet; SMTP on
  the public forms API site only) and `api/README.md`.

Out of scope: the route-list golden file (GAP-23, Wave 3); requiring `KnownProxies` on the admin
API (F-ISO4-1); the real Studio host value, the allow-list and the exposure test (ISO-6, Phase D);
consolidating the duplicated infrastructure files (F-1 `iso-shared-hosting`); `DigitalHub.Forms`,
the public `Program.cs`, migrations, `studio/src`, `.github`. One pull request because removing
the routes without moving their callers breaks the build (B-8).

## Security impact

- Routes: two anonymous write routes leave the admin API; it now has no anonymous route that
  writes data. On the Studio host the removed paths answer as any unknown path does: 401 without
  a session; with one, 404 or 405 with an empty body, or 403 `password_change_required` until a
  temporary password is changed. Nothing is stored. The routing 405 is base behaviour (F-ISO4-2).
- Hosts: outside Development and Testing the admin API refuses to start without exact
  `AllowedHosts` (no `*`, blank, padded or unspecified-address entry; messages never echo the
  value). Any other `Host` gets 400 before routing, authentication or rate limiting.
  `X-Forwarded-Host` is not trusted. Residual: a request with no `Host`, or an empty one, passes
  host filtering (F-ISO4-3; ISO-6).
- Data and logins: no table, grant or migration change. `dh_content_app` takes no form writes
  from the internet.
- Secrets and dependencies: none added; no lockfile change. `appsettings.Development.json` is
  force-added past `.gitignore:37` and holds only `{ "AllowedHosts": "*" }`; once tracked,
  `.gitignore` no longer keeps local secrets in it out of a commit, and gitleaks is the backstop.
- Forwarded headers: unchanged on the admin API and tested again (F-1 to F-3).

## Tests and evidence

Local, Release, on `d679abc` (base `f3af2dc`), from `docs/changes/ISO-4/test-report.md` unless
marked:
- Red first: c1 `cb70193` admin focused `Failed: 26, Passed: 19, Total: 45` (H-2, H-3, H-4,
  S-1 to S-6 red); public parity row red (`FileNotFoundException`). c2b `b64b68f` with c3b's H-3:
  `Failed: 1`, `signed-in contact -> 201; signed-in apply -> 201; control /api/v1/zz-control/x -> 405`.
- Build: `13 Warning(s)`, `0 Error(s)` (base 13). C-5 `git grep` on `api/src/DigitalHub.Api`
  prints nothing.
- Admin focused (44): `Passed: 44, Failed: 0`, re-run at gate 2 with the same result.
  `H-1: E = 61 ...; N = 2 x (E + 6) = 134` (c1: E = 63, N = 138).
  `H-3: signed-in contact -> 405 (Allow: DELETE, GET, PUT); signed-in apply -> 405 (...); signed-in control /api/v1/zz-control/x -> 405 (...); anonymous contact -> 401; anonymous apply -> 401; contact rows stored with the marker -> 0`.
- Admin full `Passed: 636, Failed: 0` (624 − 28 + 40); public full `Passed: 195` (194 + 1).
- Website: typecheck clean; `503 passed | 1 skipped (504)` locally (CI: 472 and 32, the
  Chromium-only tests skip there); design check `All 25 files match`; section comparison
  `104/119 sections match; 15 accepted; 0 failures`.
- Studio: `124 passed (124)`; build passes with CI's `VITE_PUBLIC_SITE_URL`.
- Studio Playwright: `39 passed (3.2m)`, including
  `ISO-4 E-1: signed-in POST /api/v1/public/contact -> 405 (allow: DELETE, GET, PUT); control POST /api/v1/zz-control/x -> 405 (allow: DELETE, GET, PUT)`.
- Black box: the built API refuses to start in `Production`, `Prod` and an unset environment with
  no, `*`, `0.0.0.0` or padded `AllowedHosts`, and never echoes the value; live, every foreign
  `Host` gets 400.
- Audits: npm (website, studio) and dotnet `0 new`; Semgrep `1 known, 0 new`.
- NOT RUN locally: gitleaks (not installed; `security.yml` `gitleaks-pr` and `gitleaks-history`),
  actionlint (Workflow lint).
- CI on this head: Pending (run ids to be quoted: CI, Security, Workflow lint).

| Item | Source | Status | Evidence |
|---|---|---|---|
| No `/api/v1/public/*` route on the admin API; on the Studio host the form paths answer like a never-routed path and store nothing | Refinement plan line 215; ADR 0001 point 5 | Done locally; E-1 Pending CI (M-a) | H-2 red at c1, green at head; H-3 red at c2b, green at head; E-1 in the local 39 |
| A test sends every admin route with the website's host and gets 400 | Refinement plan line 215, Done when | Done | H-1: E = 63, N = 138 at c1; E = 61, N = 134 at head |
| `AllowedHosts` required and exact outside Development and Testing; no hostname committed; form settings gone | Refinement plan line 215; ADR 0001 point 5 | Done | S-1 to S-6 red at c1, green at head; black-box start-up refusals |
| The host check is shared and cannot drift | ISO-2 3.4.2; plan 3.2 | Done | Parity row red at c1, green from c2a; the copies differ only by namespace |
| `X-Forwarded-Host` cannot change the checked host | Plan 3.2 | Done | H-5; live 400 |
| No Forms reference; `ApplyPage` branches gone | ADR 0001 point 2 | Done | H-4 red at c1, green at head; C-5 grep empty |
| Admin form tests deleted, each with a public twin or rewritten | ISO-2 hand-off item 3; plan 2.5 | Done | 28 removed, 40 added; twins found by name in the public suite |
| A forwarded-headers test stays on the admin API; the limiter log keeps a test | ISO-2 hand-off item 3; gate 1 C-3 | Done | F-1 to F-3, R-1 green |
| `PROJECT_PROFILE.md` line 21 stays true | ISO-2 hand-off item 7 | Done | `Authorization_matches_for_every_endpoint` unchanged (hash) and green |
| GAP-38 closes | Gate 1 C-8 | Done | H-2, H-3 (round 2), H-4, C-5 grep; ISO-2 and ISO-3 records |
| e2e seeds use the public API | ISO-5 plan 4.2 | Done locally; Pending CI | 10.19 and ADM-06 in the local 39 |
| `no-hiring-system.test.ts` reads the public controller, assertion unchanged | ISO-1 plan line 479 | Done | Diff; website suite green |
| The Studio e2e suite passes with the admin filtering hosts | Refinement plan line 215, Done when | Done locally (39); Pending CI (M-a) | Test report section 2 |
| Development and Testing keep working | Plan 2.3 | Done | e2e admin ran as Development with `AllowedHosts=127.0.0.1`; `ApiFactory` 636 green |
| Deploy doc and `api/README.md`; F-ISO4-1 recorded | Plan 4.1; gate 1 C-7 | Done, with F-ISO4-3 open | Diff; observed answers match the doc |
| A-7 and the routing 405 recorded; F-ISO4-2 proposed | Gate 1 Round 2 | Recorded; the decision is the owner's | Below |
| CI, Security and Workflow lint on the head; after the merge | Plan 5.3 | Pending CI | — |

## Owner decisions

- "i want to run iso 4 and 6" (3 December 2026, in a Claude Code session, replying to "Should I
  start ISO-4 through /change now, or hold it?"). This started the change.
- ADR 0001, accepted 19 November 2026, the owner's word "accepted"; O-12 decided "b"
  (28 October 2026). The item, its order and its Done-when come from the refinement plan.
- No other owner decision was needed. Open for the owner, none blocking: F-ISO4-1 and F-ISO4-2.

## Definition of Done

- [ ] Requirement and acceptance criteria are stated and met (criteria that only a deploy can prove are named as such) — met locally, including the 39-test e2e run; open until M-a on the PR head. The real Studio host value is a Phase D deploy value (ISO-6)
- [x] Code follows the engineering standards (layout, naming, size, error handling, no prohibited patterns)
- [x] No new prohibited constructs in touched code
- [x] Every new or changed route has a guard and, when it carries a record id, a record scope — no route added; two anonymous routes removed
- [ ] Tests exist for the behaviour changed; changed-line coverage meets the gate; every security fix has a regression test — the tests and the red-first regression tests exist (`cb70193` before the fix); changed-line coverage is not measured, because the coverage gate G-8 is a Gap (step 4d)
- [ ] PR checks are green on the final head (run IDs quoted)
- [x] Independent code review was run and its findings are fixed or explicitly accepted below
- [x] Reviewed by someone other than the author, or the approver's review is recorded and the AI governance rules were followed — plan review, two tech-lead gates and an independent tester on a detached checkout
- [x] Rollback is understood (normally: revert this PR; no schema or data change). If ISO-6 has merged, revert ISO-6 first or in the same step
- [ ] Deployment note: nothing deploys before Phase D. The owner squash-merges into rebuild/dotnet-platform; CI, Security and Workflow lint re-run after the merge (M-e), and ISO-6 merges only after that

## Review findings accepted

- **m-1 (tester), as F-ISO4-3.** The deploy doc names the host-filtering residual as "no `Host`
  header at all (HTTP/1.0)"; an HTTP/1.1 request with an empty `Host:` also passes, and ISO-6's
  probes cover only the HTTP/1.0 case. Documentation only; the behaviour is the accepted residual
  and nothing deploys before Phase D. Fixed in ISO-6's c6, which edits that section next, or a
  standalone docs change before Phase D.
- **F-ISO4-2 (from plan review m2-4).** The routing 405 for a content-shaped POST is not in A-7.
  It predates ISO-4 and is unchanged by it; the choice is the owner's.
- **Tester notes N-1 to N-7.** N-1: c3b adds two private members used only by H-3, within gate 1's
  lift. N-3: Semgrep partial-parse warnings on two test files, 0 new findings. N-4 and N-6: the
  anonymous `/health` and the framework's HTML 400 for a foreign host are base behaviour and leak
  nothing. N-5: local runs need `npm ci` in `website/` and `VITE_PUBLIC_SITE_URL`, both set in CI.
- **Records commits.** `fa0ecfb` and `2307e99` (plan records only) have no body beyond the
  trailer, and `2307e99`'s subject differs from the one gate 1 suggested. Records only; history is
  not rewritten, and this description says why.
- **Group C divergence.** The admin `InvalidModelStateResponseFactory` no longer has the apply
  HTML branch; the public copy keeps it, on purpose. F-1 must not merge them back with it.

## Governance

- [ ] `AGENTS.md` coverage table or phase document updated — the coverage table is in `docs/changes/ISO-4/implementation.md` and above; the refinement plan's GAP-38 and GAP-36 rows are not updated in this pull request
- [x] `docs/deferred-items.md` updated for any exception — no exception is taken
- [x] Documentation updated — `docs/security-deployment.md`, `api/README.md`

🤖 Generated with [Claude Code](https://claude.com/claude-code)
```

### Boxes that cannot be ticked yet

- Requirement met: open until M-a on the PR head.
- Changed-line coverage: not measurable while G-8 is a Gap.
- PR checks green on the final head: nothing is pushed.
- Deployment note: the merge and M-e are the owner's and CI's.
- Governance, coverage table or phase document: the refinement plan rows are not updated here.

This approval is a role in the pipeline. It is not the owner's confirmation, and it is not an owner
decision.

Verdict: APPROVED
