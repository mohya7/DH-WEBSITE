# ISO-4 implementation

- Developer, round 1, 3 December 2026. Branch `change/ISO-4`, worktree
  `D:\work\DigitalHub\dh-platform-claude-iso-4`. Nothing pushed.
- Plan `plan.md` (round 1, committed `fa0ecfb`), review `plan-review.md` (Round 1, APPROVED),
  approval `plan-approval.md` (`Verdict: APPROVED`, conditions C-1 to C-13, Minors m-1 to m-11).
- Owner's request, exact: "i want to run iso 4 and 6" (3 December 2026, in a Claude Code session,
  replying to "Should I start ISO-4 through /change now, or hold it?").
- **Result: stopped at c3 under C-4.** One test, H-3, is red at c3 where the table says green.
  The cause is routing behaviour the plan did not foresee, not a defect in the removal (section 3).
  Under C-4 I did not change the test, and I did not start c4. The ruling goes to the architect
  and the tech lead.

## 1. Base and pre-run checks (C-1, C-2)

- `git fetch origin`; `git rev-parse origin/rebuild/dotnet-platform HEAD~1` gives
  `f3af2dc5d9831f04f9ad3448cb099c7c20f471d6` for both. The base has not moved, so there was no
  rebase. The baselines are CI run `46891256631`.
- `gh pr list --state open`: #90, #89, #88 and #60, the same set gate 1 checked. None touches a
  file in 4.1.
- Before every local `dotnet test` run (focused, full and diagnostic), the orchestrator's L0
  script ran: `bash .../scratchpad/iso5-l0.sh`. Every time it printed:
  - `L0: tasklist | findstr /i "testhost vstest" -> empty`;
  - `L0: sys.dm_exec_sessions on DigitalHubContent_Test and DigitalHubContent_E2e -> 0 other sessions`;
  - `L0: CLEAR`.
- Databases: integration tests used `DigitalHubContent_Test` only, through `ApiFactory`. No test,
  fixture or connection string added here names `DigitalHubContent`. S-5 uses
  `Database=ISO4_NeverOpened` on the unreachable `127.0.0.1,1` (C-9). `DigitalHubContent_E2e`
  was not touched: c4 was not reached.
- No migration. No model or snapshot change. No lockfile change: the admin API has no
  `packages.lock.json` (`git ls-files api | grep -i lock` prints nothing).
- Pre-checks suggested by review, all clean:
  - `git grep -n "ContentFormsData\|PublicContactController\|PublicApplyController\|IEmailSender\|ApplyDedupe\|ApplicationIntake\|IFormsData" -- api/tests api/tools`:
    hits only in `CareersTests.cs` (deleted parts and the kept `ApplyDedupeTests`) and
    `FormsLibraryTests.cs`. Both reference the Forms library directly, and the test project
    keeps its own Forms reference.
  - The public suite reads no admin file as text except `InfrastructureParityTests` and
    `PublicApiReferenceTests`, neither of which names a deleted file.
  - Before this change the only `WebApplicationFactory<Program>` hosts in the admin tests are
    `ApiFactory` (Testing) and `MissingPasswordFactory` (Testing). Neither is affected by the
    strict check.

## 2. Commits

| Commit | SHA | What | Status |
|---|---|---|---|
| c1 | `cb70193` | Red and guard tests; the admin `AllowedHostsSetting.cs` stub (C-4) | Done |
| c2a | `d271e53` | Pure move: the public `AllowedHostsSetting.cs`; `DeploymentSettings` calls it; the admin copy filled in, identical but for the namespace | Done |
| c2b | `b64b68f` | The admin `Program.cs` call; `"AllowedHosts": "*"` removed from `appsettings.json`; new `appsettings.Development.json` (force-added, see 4.3); `ApiFactory` sets `*` | Done |
| c3 | `4a77f13` | Route removal (3.1), group F deletions and rewrites, the `no-hiring-system.test.ts` path | Committed; **H-3 red, a C-4 stop** |
| c4 | — | Studio e2e (`studio.spec.ts`, `paging.spec.ts`, `env.ts`, `admin-host.spec.ts`) and docs (`security-deployment.md`, `api/README.md`) | **NOT DONE**: E-1 asserts the same signed-in 404 as H-3, and the C-7 "what is refused" wording depends on the ruling |

Each subject starts `ISO-4:`, each body says why, and each carries the attribution trailer. Exact
paths were staged in each commit. `TestResults/` was never staged.

## 3. The stop: H-3 gets 405, not 404, for a signed-in POST

### 3.1 What was observed

On c3, `AdminHostTests.The_form_routes_are_gone_on_the_studio_host` fails. Its output, from
`admin.trx` and the c3 focused trx:

```
H-3: signed-in contact -> 405; signed-in apply -> 405; anonymous contact -> 401; anonymous apply -> 401
The form routes still answer on the admin API: signed-in contact -> 405; signed-in apply -> 405
```

The anonymous half passes (401 is allowed). The signed-in half expects 404 (plan 5.1 H-3; plan 3.1
"a signed-in one 404"; plan section 6 "Policies"). It gets 405 Method Not Allowed, with an empty
body.

The routes are gone:

- H-2 is green: no `RouteEndpoint` template contains `api/v1/public`;
- H-4 is green;
- H-1 is green with E down by exactly 2;
- the C-5 grep prints nothing (5.2 below).

### 3.2 Why (diagnosed, then confirmed with a control)

- A throwaway diagnostic, never committed and deleted before the full runs, listed every
  `RouteEndpoint` whose template shape matches the removed paths. It used `TemplateMatcher`,
  which ignores constraints:

  ```
  /api/v1/public/contact matches 'api/v1/{collection}/{id:guid}' methods=GET    ... ContentController.Get
  /api/v1/public/contact matches 'api/v1/{collection}/{id:guid}' methods=PUT    ... ContentController.Update
  /api/v1/public/contact matches 'api/v1/{collection}/{id:guid}' methods=DELETE ... ContentController.Delete
  (the same three for /api/v1/public/apply)
  ```

- A second throwaway probe on `StudioHostFactory`, signed in as the admin, also deleted before
  the full runs, settles it:

  ```
  DIAG signed-in POST /api/v1/zz-control/x   -> 405
  DIAG signed-in POST /api/v1/zz-control/x/y -> 404
  DIAG signed-in POST /api/v1/public/contact -> 405
  DIAG signed-in GET  /api/v1/public/contact -> 404
  DIAG signed-in POST /api/v1/zz-nothing     -> 404 {"...","title":"That collection does not exist.","status":404,"code":"unknown_collection"}
  ```

- So any signed-in POST to a two-segment `/api/v1/<a>/<b>` path gets 405, whether or not a form
  route ever lived there. ASP.NET Core's endpoint routing applies the HTTP-method policy for the
  `{collection}/{id}` shape before the `guid` constraint rules the path out. This behaviour was
  there before ISO-4. It is not left over from the removal, and nothing serves the path.
- Anonymous requests get 401 first, from the fallback policy.

### 3.3 What the plan touches, and the question to rule on

These plan parts state or rely on the signed-in 404:

- 3.1 "Unmatched paths" ("a signed-in one 404");
- 5.1 H-3 (the assertion);
- 5.1 E-1 ("Signed in as the e2e admin, `POST ${e2eApiOrigin}/api/v1/public/contact` gets 404");
- M-a (E-1 in the 39);
- section 6 "Policies";
- the C-7 deploy-doc wording "what is refused".

**The question.** Either:

- (a) accept 405 as well as 404 for the signed-in case in H-3 and E-1, since both mean "no handler
  here" and the route list (H-2) and the reference (H-4) already prove the removal; or
- (b) require a literal 404. That needs product scope the plan does not have, for example a
  route-matching change, so it is a plan change.

Under C-4 the developer may not choose; the test is left exactly as planned.

## 4. What changed, file by file (plan 4.1, as amended)

### 4.1 API, product

| File | Change | Commit |
|---|---|---|
| `api/src/DigitalHub.Api/Controllers/PublicContactController.cs` | Deleted | c3 |
| `api/src/DigitalHub.Api/Controllers/PublicApplyController.cs` | Deleted | c3 |
| `api/src/DigitalHub.Api/Content/ContentFormsData.cs` | Deleted | c3 |
| `api/src/DigitalHub.Api/Program.cs` | c2b: `AllowedHostsSetting.Check(builder.Configuration, builder.Environment)` after the Auth start-up checks. c3: `using DigitalHub.Forms`, `AddDigitalHubForms`, `IFormsData`, `Contact:*` reads, the contact 429 title, the `public-contact` policy and the `ApplyPage` branch removed. One comment reworded (4.4) | c2b, c3 |
| `api/src/DigitalHub.Api/Infrastructure/RequestBodyLimit.cs` | `ApplyPage` branch and `using DigitalHub.Forms` removed | c3 |
| `api/src/DigitalHub.Api/Infrastructure/ExceptionShieldMiddleware.cs` | Same | c3 |
| `api/src/DigitalHub.Api/Infrastructure/AllowedHostsSetting.cs` (new) | c1 stub (`IsStrict` real, `Check` empty); c2a the full check, identical to the public copy but for the namespace line | c1, c2a |
| `api/src/DigitalHub.Api/DigitalHub.Api.csproj` | Forms project reference removed | c3 |
| `api/src/DigitalHub.Api/appsettings.json` | c2b `AllowedHosts` removed; c3 `Contact`, `Apply`, `Email` removed | c2b, c3 |
| `api/src/DigitalHub.Api/appsettings.Development.json` (new) | `{ "AllowedHosts": "*" }` only, force-added (4.3) | c2b |
| `api/src/DigitalHub.PublicApi/Infrastructure/AllowedHostsSetting.cs` (new) | `CheckAllowedHosts` and `IsAnyHost` moved verbatim from `DeploymentSettings`; only `AllowedHostsKey` became `Key`, which has the same value | c2a |
| `api/src/DigitalHub.PublicApi/Infrastructure/DeploymentSettings.cs` | Line 35 is `AllowedHostsSetting.IsStrict(environment)`, line 37 is `AllowedHostsSetting.Check(...)`, and the two private methods are removed. Signature, constants and messages are unchanged. One summary sentence points at the new file | c2a |

### 4.2 API, tests

| File | Change | Commit |
|---|---|---|
| `AdminHostTests.cs` (new) | H-1 to H-5, with `StudioHostFactory` and `StudioHostProxyFactory` | c1 |
| `AllowedHostsSettingTests.cs` (new) | S-1 (1), S-2 (15), S-3 (10, the `""` row included: C-6, m-1), S-4, S-5 (`NoAllowedHostsFactory`, standalone, `ISO4_NeverOpened`), S-6 | c1 |
| `AdminForwardedHeadersTests.cs` (new) | F-1 to F-3 with `ForwardedLoginFactory` and `NoProxyLoginFactory` (each `: ApiFactory`) and their own `LoginFromAsync`. `LoginLimitTests.cs` is unchanged | c1 |
| `ContactInboxTests.cs` (new) | C-1, C-2; rows inserted through `ContentDbContext` and removed in `finally` | c1 |
| `RateLimitLogTests.cs` | c1: R-1 (C-3), with `LoggingFactory(int? buildPermitLimit)`. c3: the contact case removed, the class summary updated, `Contact:PermitLimit` removed from `LoggingFactory` | c1, c3 |
| `ApiFactory.cs` | c2b: `UseSetting("AllowedHosts", "*")`. c3: the two `Apply:*` lines removed | c2b, c3 |
| `PublicContactTests.cs` | Deleted (9 tests; C-1 and C-2 replace the two Studio tests) | c3 |
| `CareersTests.cs` | The 13 apply tests removed, plus the helpers only they used (`CountAsync`, `DraftVacancyAsync`, `EndedVacancyAsync`, `PostFieldsAsync`, `PostApplyAsync`, `Pdf`, `ZipBomb`), the six factories, `RecordingEmailSender`, `ShortLengthContent`, `OpenEndedContent`, and the `RecordingApplyFactory` fixture. Kept: `Ended_vacancies...`, `Hr_sees_counts...`, `Authorization_matches_for_every_endpoint`, their helpers, and `ApplyDedupeTests` | c3 |
| `RequestBodyLimitTests.cs` | The 3 contact cases and `BrowserJson` (used only by them) removed; the class summary updated (4.4) | c3 |
| `AbortedRequestTests.cs` | The two `/api/v1/public/contact` rows removed | c3 |
| `BuildContentTests.cs` | The contact seed is a `ContentDbContext` insert of a `ContactRequest` named by the marker; the build assertions are unchanged | c3 |
| `DigitalHub.PublicApi.Tests/InfrastructureParityTests.cs` | `"AllowedHostsSetting.cs"` added to `MustNotDrift` | c1 |

### 4.3 The settings file is gitignored, so it was force-added (orchestrator's note)

- `.gitignore:37` (`appsettings.*.json`) ignores `api/src/DigitalHub.Api/appsettings.Development.json`.
  `git check-ignore -v` gives `.gitignore:37:appsettings.*.json`.
- `.gitignore` is not in 4.1, so it was not edited. The file was staged with
  `git add -f api/src/DigitalHub.Api/appsettings.Development.json`, as ISO-5 did for
  `api/src/DigitalHub.PublicApi/appsettings.Development.json`.
- `git ls-files api/src/DigitalHub.Api | grep appsettings` lists both
  `appsettings.Development.json` and `appsettings.json`. So S-4 reads a tracked file in CI and on
  the tester's checkout.
- The orchestrator's later note, found by ISO-6's architect, asks for exactly this. It was
  already done in c2b (`b64b68f`).

### 4.4 Wording edits not listed in 4.1 (in files that are in 4.1)

- `Program.cs` forwarded-headers comment: "would dodge the contact rate limit" became "would dodge
  the per-address limits", because the contact limit is gone.
- `RequestBodyLimitTests` class summary: it no longer claims the contact form's 16 KB limit, and
  it points to `PublicBodyLimitTests`.
- `RateLimitLogTests` summary: C-3 asks for this one.

### 4.5 Website, Studio, docs

| File | Change | Commit |
|---|---|---|
| `website/test/no-hiring-system.test.ts` | Line 158 reads `api/src/DigitalHub.PublicApi/Controllers/PublicApplyController.cs`; the assertion is unchanged | c3 |
| `studio/e2e/studio.spec.ts`, `paging.spec.ts`, `env.ts`, `admin-host.spec.ts` | NOT DONE (c4, held by the stop) | — |
| `docs/security-deployment.md`, `api/README.md` | NOT DONE (c4, held by the stop) | — |

## 5. Commands and evidence

All .NET commands ran in `api/`, in Release. Every trx was copied per commit to
`C:\Users\alimo\AppData\Local\Temp\claude\5edc2c132a17319a\843d8246-50fc-43f1-840c-04c1bf9c3785\scratchpad\iso4\`
(`c1-focus.trx` and so on).

### 5.1 Build (5.2 check 1)

`dotnet build DigitalHub.slnx -c Release --no-incremental`, on the base and at each commit:

| Tree | Exit | Errors | Warnings |
|---|---|---|---|
| base `f3af2dc` | 0 | 0 | 13 (all CS8601/CS8604 in `tools/DigitalHub.ContentImport/ContentWriter.cs`) |
| c1 | 0 | 0 | 13, the same |
| c2a | 0 | 0 | 13 |
| c2b | 0 | 0 | 13 |
| c3 | 0 | 0 | 13 |

### 5.2 C-5 grep on c3

`git grep -n "DigitalHub.Forms\|ApplyPage\|ApplicationIntake\|ContactRateLimit\|IFormsData\|CvFile" -- api/src/DigitalHub.Api`
printed nothing (exit 1).

### 5.3 Focused runs (5.2 checks 2 and 3, on c1, c2a, c2b, c3)

The commands are as in plan 5.2. The admin filter also includes
`FullyQualifiedName~RateLimitLogTests`, for R-1.

```
dotnet test tests/DigitalHub.Api.Tests/DigitalHub.Api.Tests.csproj -c Release --no-build --filter "FullyQualifiedName~AdminHostTests|FullyQualifiedName~AllowedHostsSettingTests|FullyQualifiedName~AdminForwardedHeadersTests|FullyQualifiedName~ContactInboxTests|FullyQualifiedName~RateLimitLogTests" --logger "trx;LogFileName=iso4-focus.trx"
dotnet test tests/DigitalHub.PublicApi.Tests/DigitalHub.PublicApi.Tests.csproj -c Release --no-build --filter "FullyQualifiedName~InfrastructureParityTests|FullyQualifiedName~DeploymentSettingsTests" --logger "trx;LogFileName=iso4-public-focus.trx"
```

| Commit | Admin focused | Public focused |
|---|---|---|
| c1 | exit 1: `Failed: 26, Passed: 19, Total: 45` | exit 1: `Failed: 1, Passed: 53, Total: 54` (the parity row) |
| c2a | exit 1: `Failed: 6, Passed: 39, Total: 45` | exit 0: `Passed: 54, Total: 54` |
| c2b | exit 1: `Failed: 4, Passed: 41, Total: 45` | exit 0: `Passed: 54, Total: 54` |
| c3 | exit 1: `Failed: 1, Passed: 43, Total: 44` (the contact log case is gone) | exit 0: `Passed: 54, Total: 54` |

Per test, from the trx, against the C-4 table:

| Test | c1 | c2a | c2b | c3 | C-4 says |
|---|---|---|---|---|---|
| H-1 | green, E = 63, N = 138 | green, E = 63, N = 138 | green, E = 63, N = 138 | green, E = 61, N = 134 | green throughout. N(c3) = N(c1) − 4 holds (C-6) |
| H-2 | red: `Public routes on the admin API: api/v1/public/apply, api/v1/public/contact` | red, same | red, same | green | red, red, red, green |
| H-3 | red: signed-in contact 201, signed-in apply 201, anonymous contact 201, anonymous apply 201 | red, same | red, same | **red: signed-in contact 405, signed-in apply 405, anonymous 401 and 401** | red, red, red, **green**. This is the stop (section 3) |
| H-4 | red: `Assert.DoesNotContain() Failure: Item found in collection` | red | red | green | red, red, red, green |
| H-5 | green | green | green | green | green |
| S-1 | red: `No exception was thrown` | green | green | green | red, then green |
| S-2 (15) | red, 15 of 15, `No exception was thrown` | green, 15 of 15 | green | green | red, then green |
| S-3 strict rows (`Staging`, `Prod`, `Production`, `""`) | red, 4 of 4 | green | green | green | red, then green |
| S-3 lenient and accepted rows (6) | green | green | green | green | green |
| S-4 | red: `Filter matched in collection` | red | green | green | red, red, green |
| S-5 | red: `Assert.ThrowsAny() Failure: No exception was thrown` | red, same | green | green | red, red, green |
| S-6 | red | red | red | green | red, red, red, green |
| Parity `AllowedHostsSetting.cs` | red: `FileNotFoundException ... DigitalHub.PublicApi\Infrastructure\AllowedHostsSetting.cs` | green | green | green | red, then green |
| `DeploymentSettingsTests` (all) | green | green | green | green | green |
| F-1, F-2, F-3, C-1, C-2, R-1 | green | green | green | green | green |
| Deleted group F tests | green (the contact log case is in the run) | green | green | gone | green, then gone |

Predictions that differed but stayed within the table:

- **S-5 on c1 and c2a.** The plan allowed either outcome. The host **started**, and `CreateClient()`
  threw nothing: `IdentitySeeder` does not block start-up, so the unreachable database did not
  stop it. Red on its own assertion, as required.
- **H-3 on c1 to c2b.**
  - The plan predicted "apply gets an HTML 400 or 503". It got 201: the test database has a
    careers mailbox from earlier suites, and an empty `Email:Host` logs the message locally
    instead of sending it (`Forms/EmailSender.cs:13-24`).
  - So each red run (c1, c2a, c2b) also incremented the general (null-vacancy) row of
    `application_counts` in `DigitalHubContent_Test`, by at most 2 per run, as the deleted
    `CareersTests` did on every run.
  - The contact rows H-3 created were deleted in its `finally` by marker email (C-9).
  - No mail was sent.

### 5.4 Full suites on c3 (5.2 check 4)

| Suite | Command | Exit | Result |
|---|---|---|---|
| Admin | `dotnet test tests/DigitalHub.Api.Tests/DigitalHub.Api.Tests.csproj -c Release --no-build --logger "trx;LogFileName=admin.trx"` | 1 | `Failed: 1, Passed: 635, Skipped: 0, Total: 636`. The one failure is H-3 (section 3). The total equals C-6's 636 |
| Public | `dotnet test tests/DigitalHub.PublicApi.Tests/DigitalHub.PublicApi.Tests.csproj -c Release --no-build --logger "trx;LogFileName=public.trx"` | 0 | `Passed: 195, Total: 195` (C-6: 194 + 1) |

**Admin name diff against the base.**

- The base list comes from `git archive f3af2dc api` built in the scratchpad, then
  `dotnet test ... --list-tests`. The c3 list comes from the same command on c3.
- Base 624 names, c3 636 names. `comm` shows exactly the 28 planned removals and the 40 planned
  additions:
  - **Removed (28):**
    - `AbortedRequestTests`, 2 contact rows;
    - `CareersTests`, the 13 apply tests named in plan 2.5;
    - `PublicContactEmptyProxyTests`, 1;
    - `PublicContactTests`, 8;
    - `RateLimitLogTests.A_refused_contact_submission_logs_a_warning_without_the_message`;
    - `RequestBodyLimitTests`, 3.
  - **Added (40), by `uniq -c` of the added names:**
    - `AdminForwardedHeadersTests`, 3;
    - `AdminHostTests`, 5;
    - `AllowedHostsSettingTests`, 1 + 15 + 1 + 10 + 1 + 1 = 29;
    - `ContactInboxTests`, 2;
    - `RateLimitLogTests.A_refused_build_content_request_logs_a_warning_naming_the_policy_without_the_token`
      (R-1), 1.

    Total 3 + 5 + 29 + 2 + 1 = **40**.
- Public names: unchanged but for the one new parity row (195).

### 5.5 Website, on c3 (5.2 check 5)

| Command | Exit | Result |
|---|---|---|
| `npm ci` | 0 | — |
| `npm run typecheck` | 0 | `tsc --noEmit` clean |
| `npx vitest run test/no-hiring-system.test.ts` | 0 | `Tests 2 passed (2)` |
| `npx vitest run` | 0 | `Test Files 27 passed (27)`, `Tests 503 passed \| 1 skipped (504)`. Base CI showed 472 passed and 32 skipped of the same 504; the difference is the Chromium-only tests, which run on this machine and skip in the CI `website` job (`screenshot-parity-browser.test.ts`). M-c checks the CI figure |

### 5.6 Studio (5.2 checks 6 and 7)

Run on c3. The Studio has no change yet.

| Command | Exit | Result |
|---|---|---|
| `npm ci` | 0 | `found 0 vulnerabilities` |
| `npx tsc -b` | 0 | — |
| `npm test` | 0 | `Test Files 17 passed (17)`, `Tests 124 passed (124)` (base 124) |
| `npm audit --audit-level=high` (studio) | 0 | `found 0 vulnerabilities` |
| `npm audit --audit-level=high` (website) | 0 | `found 0 vulnerabilities` |

### 5.7 Not run

| Check | Why | Covered by |
|---|---|---|
| 5.2 check 8: website e2e build and the Studio Playwright suite (39 expected) | NOT RUN: c4 is not written, and E-1 would fail on the same 405 | CI `studio` job (M-a), after the ruling |
| actionlint, gitleaks, Semgrep | NOT RUN locally, by plan | CI Security and Workflow lint (M-d) |
| CI on the pull-request head | NOT RUN: nothing pushed (no push before gate 2) | M-a to M-e |

## 6. Records carried forward

- **Group C divergence, for F-1 (`iso-shared-hosting`).** The admin `InvalidModelStateResponseFactory`
  no longer has the `ApplyPage` HTML branch, and the public `Program.cs` keeps it. They differ on
  purpose: only the public API serves the apply form. F-1 must not merge them back with the branch.
  `RequestBodyLimit.cs` and `ExceptionShieldMiddleware.cs` differ the same way (group B, by design
  since ISO-2).
- **GAP-38 (C-8).** After c3 the forms run only in the public forms API on `dh_public_forms`.
  Evidence: H-2 green, H-4 green, the C-5 grep empty, the ISO-2 and ISO-3 records. GAP-38's
  coverage row (section 7) stays open until the H-3 ruling is in and c4 is done. GAP-36 stays
  open for Wave 3.
- **`PROJECT_PROFILE.md` line 21** ("every `api/v1` route is in the role matrix") stays true.
  `CareersTests.Authorization_matches_for_every_endpoint` passed in the c3 full run, now without
  the two anonymous form routes.
- **Message text.** The moved check's "not configured" message says "Set the exact host this API
  receives behind the proxy." It is moved verbatim (plan 3.2), so the admin API shows the same
  words. Changing them would break the "no behaviour change" claim for the public API. I record
  it and do not change it.
- **C-10, for ISO-6.**
  - Rebase: ISO-6 is cut from `change/ISO-4`. After ISO-4's squash commit `<S>` lands, ISO-6 runs
    `git rebase --onto <S> <last ISO-4 commit on ISO-6's base> change/ISO-6` and quotes both SHAs.
  - Rollback: once ISO-6 has merged, ISO-6 is reverted first, or in the same step as ISO-4.
- **C-11.** ISO-6's developer must not edit `docs/security-deployment.md`, or any other 4.1 file,
  until ISO-4's c4 exists and ISO-6 is rebased onto it. c4 does not exist yet.
- **C-12.** ISO-4 merges before ISO-6, on different days, and M-e holds before ISO-6 merges.

## 7. Coverage table

| Item | Source | Status | Evidence |
|---|---|---|---|
| The admin API has no `/api/v1/public/*` route (H-2, H-3) | Refinement plan line 215; ADR 0001 point 5 | **Partial: H-2 green; H-3 red on the signed-in status (405, not 404)** | 5.3 c3 row; section 3; `4a77f13` |
| A test sends every admin route with the website's host and gets 400 or 404 (H-1) | Refinement plan line 215, Done when | Done locally | H-1 green on c1 to c3; E = 63, N = 138 at c1; E = 61, N = 134 at c3 |
| `AllowedHosts` required and exact outside Development and Testing; no hostname committed (S-1 to S-5); form settings gone (S-6) | Refinement plan line 215; ADR 0001 point 5 | Done locally | 5.3: S-1 to S-3 green from c2a; S-4 and S-5 from c2b; S-6 at c3. `git grep -n "test.invalid\|digitalhub.com.eg" -- api/src/DigitalHub.Api/appsettings*.json` prints nothing |
| The host check is shared and cannot drift (parity row) | ISO-2 3.4.2; plan 3.2 | Done locally | Parity row red at c1, green from c2a; public `DeploymentSettingsTests` green on every commit |
| `X-Forwarded-Host` cannot change the checked host (H-5) | Plan 3.2 | Done locally | H-5 green on c1 to c3 |
| No `DigitalHub.Forms` reference; `ApplyPage` branches gone (H-4, C-5) | ADR 0001 point 2; ISO-2 group B | Done locally | H-4 green at c3; C-5 grep empty (5.2) |
| Group D and F deleted, each test with a public twin or rewritten | ISO-2 hand-off item 3; plan 2.5 | Done locally | Name diff 5.4: exactly 28 removed and 40 added; public 195 green |
| Forwarded-headers test stays on the admin API (F-1 to F-3) | ISO-2 hand-off item 3 | Done locally | F-1 to F-3 green on c1 to c3 |
| `OnRejected` log wiring keeps a test (R-1) | Approval C-3 (m-3) | Done locally | R-1 green on c1 to c3 |
| `PROJECT_PROFILE.md` line 21 stays true | ISO-2 hand-off item 7 | Done locally | `Authorization_matches_for_every_endpoint` passed in the c3 full run |
| GAP-38 closes with ISO-4 | Approval C-8 (m-7) | Pending the ruling and c4 | Section 6 |
| e2e seeds repointed to the public API (`studio.spec.ts:140`, `paging.spec.ts:52`) | ISO-5 plan 4.2 | NOT DONE (c4) | — |
| `no-hiring-system.test.ts` reads the apply route from the public API, assertion unchanged | ISO-1 plan line 479 | Done locally | 5.5 |
| The Studio e2e suite passes with the admin filtering hosts (E-1, M-a) | Refinement plan line 215 | NOT DONE (c4; E-1 depends on the ruling) | — |
| Development and Testing keep working | Plan 2.3 | Done locally | `ApiFactory` `*` (c2b) and 636 tests run at c3; `appsettings.Development.json` tracked (4.3). The e2e harness is not run (c4) |
| Deploy doc and `api/README.md` describe the new state; F-ISO4-1 recorded (C-7) | Plan 4.1; C-7 | NOT DONE (c4; the C-7 wording depends on the ruling) | — |
| G2 checklist; ISO-4 after ISO-5 | `docs/changes/README.md`; ISO-5 `delivery-approval.md:148` | Base check done | Section 1 |
| Existing suites equal the base apart from the stated changes | Run `46891256631` | Done locally for the API, website and Studio Vitest | 5.4, 5.5, 5.6 |

## 8. For the architect and tech lead

1. Rule on section 3.3, (a) or (b). The rest of c1 to c3 matches the C-4 table on every row.
2. On the ruling, the developer resumes:
   - only the H-3 assertion, if the plan is amended to allow it;
   - then c4 as planned, with E-1 following the same ruling;
   - then the e2e run if `_E2e` is confirmed free.

Round 1 ended here with the status BACK TO ARCHITECT. Round 2 follows.

## Round 2 (after gate 1 Round 2)

- Developer, round 2, 3 December 2026. Gate 1 Round 2 is `Verdict: APPROVED`
  (`plan-approval.md` Round 2). It re-rules C-4, C-7, C-8 and C-13, adds C-14, and settles
  m2-1 to m2-6.
- Section 3 above stays as history. Where round 1's sections 2, 4, 5 and 7 differ from this
  section, this section is current.

### R2.1 Base and commits

- `git fetch origin`: `origin/rebuild/dotnet-platform` is still
  `f3af2dc5d9831f04f9ad3448cb099c7c20f471d6`.
- `gh pr list --state open`: #90, #89, #88 and #60. None touches `api/README.md`,
  `docs/security-deployment.md`, `studio/e2e/env.ts`, `studio.spec.ts`, `paging.spec.ts` or
  `admin-host.spec.ts`. Checked before c4.
- `git -C ../dh-platform-claude-iso-6 status --short` shows only `?? docs/changes/ISO-6/`, so
  C-11 held until c4.

| Commit | SHA | What |
|---|---|---|
| Records (C-14) | `2307e99` | `plan.md` round 2, `plan-review.md` Round 2, `plan-approval.md` Round 2. Committed by the orchestrator as "ISO-4: Plan, round 2" |
| c3b | `5a965d0` | Test only: H-3's assertions as plan round 2 5.1. No product file, no other test |
| c4 | `fbe7c8d` | Studio e2e (`studio.spec.ts`, `paging.spec.ts`, `env.ts`, new `admin-host.spec.ts`) and docs (`security-deployment.md`, `api/README.md`) |
| This record | the commit that adds this section | `implementation.md` round 2 |

Each commit:

- has a subject starting `ISO-4:`;
- has a body that says why;
- carries the `Co-Authored-By` trailer;
- was staged by exact path.

History is not rewritten: c3 `4a77f13` stays, with H-3 red on it.

### R2.2 c3b: what changed in H-3 (C-4 round 2)

`AdminHostTests.The_form_routes_are_gone_on_the_studio_host` keeps its name and now checks:

- **Signed in, on the Studio host:**
  - `POST /api/v1/public/contact` (JSON contact body) gets 404 or 405;
  - `POST /api/v1/public/apply` (multipart, PDF-signature CV) gets 404 or 405;
  - the control `POST /api/v1/zz-control/x` (the same JSON body) gets a status, and each form
    path's status equals it.
- **The shape of a 405.** For each of the three, a 405 has an empty body, and its `Allow` does
  not list `POST`. `Allow` is read from `response.Content.Headers.Allow`, then from
  `response.Headers`.
- **Anonymous:** each form path gets 401 or 404 (unchanged).
- **Nothing stored:** no `contact_requests` row has the marker email, checked before the
  `finally` cleanup.
- **Order of checks.** Every check is collected first. The sign-in status is collected too, so
  nothing throws before the line is printed. Then the one `H-3:` line is printed, with every
  status, the control's status and the `Allow` values. Then comes one final assertion.
- **Two additions, used by H-3 only:**
  - a private constant `ControlPath`;
  - a private helper `ReadAsync` (status, body and `Allow`).

  No existing method or helper in the file changed. I read gate 1's "no other method or helper
  changes" that way, and I flag the two additions for the tester.

### R2.3 c3b checks (C-4 round 2, numbered as plan 5.2)

Each run came after `iso5-l0.sh` printed `L0: CLEAR`. All in Release.

| Check | Command | Exit | Result |
|---|---|---|---|
| 1 | `dotnet build DigitalHub.slnx -c Release --no-incremental` | 0 | `0 Error(s)`, `13 Warning(s)` (unchanged) |
| 2 | Admin focused run, the five-class filter including `RateLimitLogTests` (as in 5.3) | 0 | `Passed: 44, Failed: 0, Total: 44` |
| 3 | Public focused run (`InfrastructureParityTests`, `DeploymentSettingsTests`) | 0 | `Passed: 54, Total: 54` |
| 4a | `dotnet test tests/DigitalHub.Api.Tests/DigitalHub.Api.Tests.csproj -c Release --no-build --logger "trx;LogFileName=admin.trx"` | 0 | `Passed: 636, Failed: 0, Skipped: 0, Total: 636` |
| 4b | `dotnet test tests/DigitalHub.PublicApi.Tests/DigitalHub.PublicApi.Tests.csproj -c Release --no-build --logger "trx;LogFileName=public.trx"` | 0 | `Passed: 195, Total: 195` |
| 4c | Sorted admin test names at c3b (`--list-tests`), compared with c3 | — | `diff` prints nothing: identical to c3. Still exactly 28 removed and 40 added against the base (5.4) |

**H-3's line at c3b,** from the trx (`scratchpad/iso4/c3b-focus.trx`):

```
H-3: signed-in contact -> 405 (Allow: DELETE, GET, PUT); signed-in apply -> 405 (Allow: DELETE, GET, PUT); signed-in control /api/v1/zz-control/x -> 405 (Allow: DELETE, GET, PUT); anonymous contact -> 401; anonymous apply -> 401; contact rows stored with the marker -> 0
```

- The `Allow` header is present, and its value is `DELETE, GET, PUT`, as plan 5.1 expected.
- H-1 at c3b: `E = 61`, `N = 134`, unchanged from c3.

### R2.4 The red run of the amended H-3 at c2b (m2-1, m2-2)

**Setup:**

- a throwaway detached worktree, created with
  `git worktree add --detach <scratchpad>/iso4-c2b-wt b64b68f` (`HEAD is now at b64b68f`);
- c3b's `AdminHostTests.cs` copied in with
  `git show 5a965d0:api/tests/DigitalHub.Api.Tests/AdminHostTests.cs`;
- `git status --short` showed only that file modified;
- Release build: `0 Error(s)`;
- L0 CLEAR;
- filter: `FullyQualifiedName~AdminHostTests.The_form_routes_are_gone_on_the_studio_host`.

**Result:** exit 1, `Failed: 1, Passed: 0, Total: 1`.

```
H-3: signed-in contact -> 201 (Allow: no Allow header); signed-in apply -> 201 (Allow: no Allow header); signed-in control /api/v1/zz-control/x -> 405 (Allow: DELETE, GET, PUT); anonymous contact -> 201; anonymous apply -> 201; contact rows stored with the marker -> 2
```

Failure message:

```
The form routes are not gone like a never-routed path: signed-in contact -> 201, not 404 or 405; signed-in apply -> 201, not 404 or 405; signed-in contact -> 201, unlike the control's 405; signed-in apply -> 201, unlike the control's 405; anonymous contact -> 201; anonymous apply -> 201; 2 contact row(s) stored with the marker
```

**Base evidence for plan 2.8 and the P-7 note.**

- At c2b, the control `POST /api/v1/zz-control/x` gets **405**, with `Allow: DELETE, GET, PUT`.
- Gate 1 checked that c2b changes no routing file, so this is the base's answer. The
  content-shaped 405 predates ISO-4.
- The amended H-3 is red without the removal, and green with it (c3b, R2.3).

**Writes (m2-2).**

- The run stored two contact rows, and H-3's `finally` deleted them. Afterwards, a read-only
  `SELECT COUNT(*) ... FROM dbo.contact_requests WHERE email LIKE 'iso4-h3-%'` gives `0`.
- The general (null-vacancy, today UTC) `application_counts` total went from **19 to 20**,
  measured with a read-only `SELECT ISNULL(SUM([count]),0) ...` before and after. That is an
  increment of 1, within the ruled "at most 2": the second apply was deduplicated.
- No mail was sent: `Email:Host` is empty, so the message is logged locally.

**Clean-up.** The worktree was removed with `git worktree remove --force`, and
`git worktree list` no longer shows it. Nothing from it is committed.

**Apply's non-storage at c3b (m2-2).** It is proven by status, not by a row check: the apply
path answers 405, equal to the control, in {404, 405}, with an empty 405 body. H-3's "nothing
stored" checks `contact_requests` only.

### R2.5 c4 checks

| Command | Exit | Result |
|---|---|---|
| `npx tsc -b` (studio) | 0 | Clean. `tsconfig.node.json` covers `e2e/env.ts`; Playwright compiles the spec files |
| `npm test` (studio) | 0 | `Test Files 17 passed (17)`, `Tests 124 passed (124)` |
| `git grep -n "e2eApiOrigin}/api/v1/public" -- studio` | — | Only `admin-host.spec.ts:50`, E-1's intended request |
| `git grep -n "Contact__PermitLimit" -- studio` | — | Only the public forms API's environment (`env.ts:106`) and its unit test (`studio/test/e2eForms.test.ts`). Both are unchanged and correct |
| Website build for e2e: `CONTENT_SOURCE=snapshot PUBLIC_SITE_URL=https://digitalhub.com.eg PUBLIC_FORMS_API_URL=http://127.0.0.1:4293 npm run build` | 0 | `Build output checks passed.` |
| Studio Playwright, after L0 CLEAR: `DH_E2E_API_PORT=4291 DH_E2E_STUDIO_PORT=4292 DH_E2E_PUBLIC_API_PORT=4293 DH_E2E_WEBSITE_PORT=4294 npx playwright test` | 1 | **NOT RUN to a result: the harness stopped before any test** (below) |

**Why the local e2e run gave no result.**

- `start-api.ts` reported `E2E Release migrations failed; the API was not started.` It pipes
  the tool's output, so I reproduced the stage with a scratchpad script whose output was
  scrubbed of connection strings:
  1. `dotnet tool restore`: exit 0, `Tool 'dotnet-ef' (version '10.0.12') was restored`;
  2. the admin Release build into `artifacts/e2e`: exit 0;
  3. `dotnet tool run dotnet-ef -- database update ...`: exit 1, with
     `Run "dotnet tool restore" to make the "dotnet-ef" command available.`
- The same happens with a plain environment in `api/`. It also happens in the **base tree
  `f3af2dc`**, extracted in the scratchpad: restore succeeds, then
  `dotnet tool run dotnet-ef --version` prints the same line.
- So the local `dotnet-ef` tool cannot run on this machine, whatever ISO-4 does. I did not change
  the machine's tool or NuGet cache.
- **Side effect:** before failing, the harness had dropped and recreated
  `DigitalHubContent_E2e` (its normal reset). That database is now empty, with no schema. The
  next e2e run resets it again.
- **Coverage:** M-a, the CI `studio` job, Pending CI. It should report `39 passed`, including:
  - "ISO-4 admin host", with its logged statuses and `allow` value;
  - 10.19;
  - the ADM-06 paging test;
  - the four ISO-5 tests.

### R2.6 Records the conditions ask for

**The `.gitignore` note (orchestrator; a gate 1 ratified deviation).**

- `.gitignore:37` (`appsettings.*.json`) ignores `api/src/DigitalHub.Api/appsettings.Development.json`.
- c2b (`b64b68f`) force-added the file with `git add -f`, as ISO-5 did for the public API's
  copy, so S-4 reads a tracked file in CI. `git ls-files api/src/DigitalHub.Api` lists it (4.3).
- **Residual:** once the file is tracked, `.gitignore` no longer keeps local secrets in it out of
  a commit.
  - Its only committed content is `{ "AllowedHosts": "*" }`.
  - Secrets stay in user-secrets (S-6).
  - The backstop is gitleaks in CI Security (M-d).
  - The repository is public.

**m2-3: the deploy-doc wording (C-7 round 2).** The new "Studio API: the required host"
section:

- says that on the Studio host the two form paths "answer as any unknown path does: 401 without a
  session; with one, 404 or 405 (a 405 has an empty body), or 403 `password_change_required`
  until a temporary password is changed";
- promises no status per verb, and no 404;
- covers 400 for another `Host`, before routing, authentication or rate limiting;
- names the empty-`Host` residual, for ISO-6;
- covers the build machine's call with the Studio host (O-13);
- gives the documented layout first, then ARR with `preserveHostHeader`;
- says `KnownProxies` is unchanged, and records F-ISO4-1.

No hostname is committed. Where records cite the fallback policy, it is `Program.cs:229-232`
from c3 on.

**m2-4: A-7 and F-ISO4-2.**

- `ENGINEERING_STANDARDS.md` A-7 lists 400, 401, 403, 404, 409, 413, 422, 429 and 500, not 405,
  and is marked "Met".
- On the base, a signed-in POST to any `api/v1/<a>/<b>` that is not a route gets 405 (R2.4, the
  control at c2b). ISO-4 neither creates nor changes that answer, so it is out of scope here.
- Proposed follow-up **F-ISO4-2**, for the owner under P-7, not decided: either turn that answer
  into 404, which changes other routes' answers, or add 405 to A-7. It goes in the PR description
  as an open owner item.

**Ratified deviations (gate 1 Round 2):**

- the force-added settings file (above);
- the wording edits in 4.1 files (4.4);
- `RateLimitLogTests` in the check-2 filter;
- S-5 "host started" and H-3 "201" on c1 to c2b.

**Deploy-doc edits in c4 (C-7):**

- the line-91 bullet;
- the SMTP bullet, which now names the public forms API site only;
- the new section above.

**C-8: GAP-38 closes.** Evidence:

- H-2 green;
- H-3 as amended, green at c3b (its line in R2.3);
- H-4 green;
- the C-5 grep empty;
- the ISO-2 and ISO-3 records.

GAP-36 stays open for Wave 3.

**C-10 to C-12, for ISO-6.**

- C-11's gate is now met: c4 (`fbe7c8d`) exists on `change/ISO-4`.
- ISO-6 must rebase onto it before editing `docs/security-deployment.md` or any other 4.1 file.
- The rebase after the squash (C-10) and the merge order (C-12) are as in section 6.

### R2.7 Coverage table (current)

| Item | Source | Status | Evidence |
|---|---|---|---|
| The admin API has no `/api/v1/public/*` route (H-2); on the Studio host the form paths answer as a never-routed path and store nothing (H-3 round 2; E-1) | Refinement plan line 215; ADR 0001 point 5; plan 2.8, 3.1 | Done locally; E-1 Pending CI (M-a) | H-2 green at c3 and c3b; the H-3 line in R2.3; red at c2b in R2.4 |
| A test sends every admin route with the website's host and gets 400 or 404 (H-1) | Refinement plan line 215, Done when | Done locally | H-1 green c1 to c3b; E = 63 and N = 138 at c1; E = 61 and N = 134 at c3 and c3b |
| `AllowedHosts` required and exact outside Development and Testing; no hostname committed (S-1 to S-5); form settings gone (S-6) | Refinement plan line 215; ADR 0001 point 5 | Done locally | 5.3; R2.3, full run 636 of 636 |
| The host check is shared and cannot drift (parity row) | ISO-2 3.4.2; plan 3.2 | Done locally | Parity row green from c2a; public 195 of 195 at c3b |
| `X-Forwarded-Host` cannot change the checked host (H-5) | Plan 3.2 | Done locally | H-5 green c1 to c3b |
| No `DigitalHub.Forms` reference; `ApplyPage` branches gone (H-4, C-5) | ADR 0001 point 2; ISO-2 group B | Done locally | H-4 green; C-5 grep empty (5.2) |
| Group D and F deleted, each test with a public twin or rewritten | ISO-2 hand-off item 3; plan 2.5 | Done locally | Name diff: 28 removed and 40 added, unchanged at c3b (R2.3) |
| Forwarded-headers test stays on the admin API (F-1 to F-3) | ISO-2 hand-off item 3 | Done locally | Green c1 to c3b |
| `OnRejected` log wiring keeps a test (R-1) | C-3 (m-3) | Done locally | Green c1 to c3b |
| `PROJECT_PROFILE.md` line 21 stays true | ISO-2 hand-off item 7 | Done locally | `Authorization_matches_for_every_endpoint` green in the c3b full run |
| GAP-38 closes with ISO-4 | C-8 (round 2) | Done locally | R2.6, C-8 |
| e2e seeds repointed to the public API (`studio.spec.ts`, `paging.spec.ts`) | ISO-5 plan 4.2 | Done; run Pending CI (M-a) | `fbe7c8d`; the R2.5 grep |
| `no-hiring-system.test.ts` reads the apply route from the public API, assertion unchanged | ISO-1 plan line 479 | Done locally | 5.5 |
| The Studio e2e suite passes with the admin filtering hosts (E-1, M-a) | Refinement plan line 215, Done when | Pending CI (M-a); the local run was NOT RUN to a result (R2.5) | `env.ts` `AllowedHosts: "127.0.0.1"`; `admin-host.spec.ts` |
| Development and Testing keep working | Plan 2.3 | Done locally for Testing and for the tracked Development file; the Development e2e start is Pending CI | `ApiFactory` sets `*`; 4.3; R2.5 |
| Deploy doc and `api/README.md` describe the new state; F-ISO4-1 recorded (C-7 round 2) | Plan 4.1; C-7 | Done | `fbe7c8d`; R2.6, m2-3 |
| A-7 and the routing 405 recorded; F-ISO4-2 proposed (m2-4) | Gate 1 Round 2 | Done (the record); the decision is the owner's | R2.6, m2-4 |
| G2 checklist; ISO-4 after ISO-5 | `docs/changes/README.md`; ISO-5 `delivery-approval.md:148` | Done | Section 1; R2.1 |
| Existing suites equal the base, apart from the stated changes | Run `46891256631` | Done locally for the API, website and Studio Vitest; CI Pending | 5.4 to 5.6; R2.3; R2.5 |
| CI, Security and Workflow lint on the PR head (M-a to M-d); after the merge (M-e) | Plan 5.3 | Pending CI (nothing pushed) | — |

### R2.8 For the tester

- Test on a detached checkout of this branch's head. The `H-3:` line is in the trx StdOut.
- The c2b red run (R2.4) can be repeated the same way. It adds at most 2 to the general
  `application_counts` row, and its contact rows are deleted.
- `DigitalHubContent_E2e` is empty after the failed local harness start (R2.5). A local e2e run
  needs a working `dotnet tool run dotnet-ef` on the machine. Otherwise the CI `studio` job
  covers it.
- New in c3b, for review: the private `ControlPath` and `ReadAsync` in `AdminHostTests.cs`.

Status: READY FOR TEST
