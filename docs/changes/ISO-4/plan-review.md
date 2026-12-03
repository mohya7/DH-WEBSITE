# ISO-4 plan review

## Round 1

- Reviewer: plan-reviewer, 3 December 2026.
- Plan reviewed: `docs/changes/ISO-4/plan.md`, round 1 (untracked in worktree
  `D:\work\DigitalHub\dh-platform-claude-iso-4`, branch `change/ISO-4` at `f3af2dc`).
- Read first: `docs/changes/README.md`, `AGENTS.md`, `ENGINEERING_STANDARDS.md`,
  `docs/PROJECT_PROFILE.md`, `docs/quality/refinement-plan-2026-10-28.md` (Track G2, lines
  11-32, 108-114, 185, 204-217, 268-270), `docs/adr/0001-split-public-forms-api.md`. No earlier
  round exists.
- Owner's request, as given to this review: "i want to run iso 4 and 6" (3 December 2026,
  reply to "Should I start ISO-4 through /change now, or hold it?"). The plan quotes it the
  same way.
- Nothing was built or run. Each "fails today" or "passes today" judgement below comes from
  reading the code. It is NOT RUN here; the CI `api` and `studio` jobs cover it.

### Findings

No Blocker and no Major. Eleven Minors, most severe first.

**m-1 (Minor). Section 5.1, S-3: the unset environment is claimed strict but not tested.**
- What is wrong: section 3.2 says the rule is strict for "an unset environment". S-3 tests
  only `Staging`, `Prod` and `Production`.
- Evidence: the public rule it copies tests that row.
  `DeploymentSettingsTests.cs:134-138` is
  `[InlineData("Staging")] [InlineData("Prod")] [InlineData("")]`.
- What would satisfy me: add an `""` row to S-3, so the admin copy proves the same rule.

**m-2 (Minor). Section 5.1 H-4 and section 5.2 check 1: the proof that the Forms reference is gone is weaker than 3.1 claims.**
- What is wrong, part 1: `GetReferencedAssemblies()` lists only the references the compiler
  kept. If the `<ProjectReference Include="..\DigitalHub.Forms\...">` line were left in
  `DigitalHub.Api.csproj` with no type used, H-4 would still be green. Section 3.1 says the
  removed reference is what stops a form type from coming back ("test H-4"). H-4 does not hold
  that.
- What is wrong, part 2: the c3 grep is
  `grep -rn "DigitalHub.Forms\|..." src/DigitalHub.Api`. It recurses into `bin/` and `obj/`.
  A stale `DigitalHub.Forms.dll` or `project.assets.json` can match there, so "must print
  nothing" is not exact.
- What would satisfy me, both of these:
  - H-4 also reads `api/src/DigitalHub.Api/DigitalHub.Api.csproj` as text and asserts that no
    `DigitalHub.Forms` reference remains;
  - the grep runs on tracked files only, for example
    `git grep -n "DigitalHub.Forms\|ApplyPage\|ApplicationIntake\|ContactRateLimit\|IFormsData\|CvFile" -- api/src/DigitalHub.Api`.

**m-3 (Minor). Sections 2.5 and 5.1 (P-6 note): the admin limiter's log wiring loses its only test.**
- What is wrong: the admin `Program.cs:121-124` `OnRejected` handler calls
  `RateLimitLog.Refused(context.HttpContext, policy ?? "unknown")` for every policy rejection.
  After ISO-4 it still serves `media-upload` and `build-content`. The only test of that log
  line through the middleware limiter is
  `RateLimitLogTests.A_refused_contact_submission_logs_a_warning_without_the_message`, which
  ISO-4 deletes. Its public twin tests the public API's own `Program.cs`, not the admin's.
- Evidence:
  - the kept `RateLimitLogTests.A_refused_login_...` covers the login path, which logs from
    `AuthController`, not from `OnRejected`;
  - `MediaLibraryTests.cs:628-630` asserts the 429 and its body, not a log line;
  - `grep -rn "build-content\|Build:PermitLimit" api/tests/DigitalHub.Api.Tests/*.cs` finds
    only `ApiFactory.cs:58`.
- This is the same kind of gap as ISO-2 hand-off item 3, which the plan handled for forwarded
  headers.
- What would satisfy me, one of these:
  - a rewritten admin case (for example, a refused media upload logs one warning naming
    `media-upload`, with no file name), listed in 4.1 and the 5.0 table;
  - the gap recorded in the P-6 note and in `implementation.md` as a named residual with a
    follow-up.

**m-4 (Minor). Sections 6 and 4.1 (docs): "answers 400 to any other host" overstates it.**
- What is wrong: ASP.NET Core host filtering has `AllowEmptyHosts` on by default, so a request
  with no `Host` header (HTTP/1.0) passes. That is not "another host", but the sentence and
  the deploy notes read as if every request without the Studio host is refused.
- What would satisfy me: the new "Studio API: the required host" section names this as a
  residual and hands it to ISO-6's exposure test. Turning `AllowEmptyHosts` off is not
  required here.

**m-5 (Minor). Section 4.1, docs: the SMTP settings stay unscoped.**
- What is wrong: `docs/security-deployment.md:176-182` ("Careers applications") tells the
  deployer to set `Email__Host`, `Email__User` and `Email__Password` for "the API". After ISO-4
  only the public forms API reads them. A deployer following the text could put the SMTP
  password on the admin site, where nothing uses it.
- What would satisfy me: the 4.1 docs row also changes that bullet to name the public forms API
  site only. The plan already changes only one bullet in that file (line 91).

**m-6 (Minor). Section 4.1, docs: the planned wording assumes a layout the deploy doc does not describe.**
- What is wrong: the new section says `AllowedHosts` is "the Studio host if ARR keeps `Host`".
  But `docs/security-deployment.md:142-143` and 160-163 describe the Studio API as an
  application on the Studio's own origin, with `/api/...` left to it, not behind ARR.
- Why it matters: ISO-6 edits this file next, on a branch cut from `change/ISO-4`.
- What would satisfy me: the section words the value for the documented layout first (the
  Studio API receives the Studio host directly), and for ARR second (set `preserveHostHeader`
  explicitly, as the public API section does at lines 232-234).

**m-7 (Minor). Sections 1, 6 and 11: GAP-38's status is left implicit.**
- What is wrong: section 6 says ISO-4 "closes the rest of GAP-38's admin side". But section 1
  names only ISO-4 and part of GAP-36, and the coverage table has no GAP-38 row. ISO-3
  `implementation.md:243` says GAP-38 "is closed only in part until they are removed", and
  ISO-4 removes them.
- What would satisfy me: section 1 and the coverage table state either that GAP-38 closes with
  ISO-4, with its evidence (H-2, H-3, H-4 and the c3 grep), or that it stays open and why.

**m-8 (Minor). Section 5.0, commit c2: the public extraction is bundled with the admin fix.**
- What is wrong: c2 moves `CheckAllowedHosts` and `IsAnyHost` out of the public
  `DeploymentSettings`, which changes no behaviour. In the same commit it switches on the admin
  check. B-6 asks for a pure move to be its own commit, so a reviewer can see that D1 to D7 stay
  green on the move alone.
- What would satisfy me:
  - split c2 into two commits: c2a for the public extraction plus the filled-in admin file,
    with D1 to D7 and the parity row green; c2b for the admin `Program.cs` call, the settings
    files and `ApiFactory`;
  - update the expected-state table to match.

**m-9 (Minor). Section 5.1 S-5 and H-3: test data hygiene.**
- What is wrong, S-5: it copies `MissingPasswordFactory`, whose connection string names
  `Database=DigitalHubContent` (`AuthTests.cs:302`). The server `127.0.0.1,1` is unreachable,
  so nothing is written. Even so, a new test should not name the production catalog. ISO-5's
  `D5` uses `Database=ISO5_NeverOpened` (`DeploymentSettingsTests.cs:188`).
- What is wrong, H-3: on c1, H-3's red run posts a valid contact that is stored (201) in
  `DigitalHubContent_Test`, and nothing removes it.
- What would satisfy me:
  - S-5 uses a never-opened catalog name;
  - H-3 uses a marker email and deletes any row it caused in `finally`, as C-1 and C-2 do.

**m-10 (Minor). Sections 4.1 and 5.2: counts and names are loose.**
- What is wrong:
  - the 4.1 row for `AllowedHostsSettingTests.cs` says "S-1 to S-5", but S-6 is in the same
    file and in the 5.2 count;
  - 5.2 counts S-3 as "one per row as written", which gives no number;
  - the H-1 rule "the c1 figure minus the two removed routes, times the two hosts" is ambiguous.
    The six added paths still include the two form routes, so c3 = c1 − 4.
- What would satisfy me: the row says S-1 to S-6, the expected admin total is one number, and
  the H-1 formula is written as an equation.

**m-11 (Minor). Sections 8 and 10: rollback and risk ignore ISO-6, which is stacked on this branch.**
- What is wrong: ISO-6 will be cut from `change/ISO-4`. The owner squash-merges, so ISO-6 must
  then be rebased with `--onto` the squashed commit, or it replays ISO-4's commits. Reverting
  ISO-4 after ISO-6 merges would also undo the deploy-doc section ISO-6 builds on.
- What would satisfy me:
  - one line in section 10, and in the `implementation.md` hand-off, telling ISO-6 how to
    rebase after the squash;
  - one line in section 8 saying that, once ISO-6 has merged, ISO-6 is reverted first or in the
    same step (the order ISO-5 `plan.md:811-812` set for ISO-5 and ISO-4).

### Checked and found sound

**Fit**
- Item text and Done when are quoted word for word from refinement plan line 215: "A test sends
  every admin route with the website's host and gets 400 or 404; the Studio end-to-end suite
  still passes".
  - H-1 proves the first half, and is stricter: 400 only, and every `RouteEndpoint` plus six
    extra paths, on two website hosts.
  - M-a proves the second half, with a Studio-host control in H-1.
- The quotes of ADR 0001 point 5 and point 2 are exact.
- The plan does not claim GAP-36 closed, which matches line 112 ("test in Wave 3").

**Order rule (G2 checklist, "ISO-4 merges only after ISO-5")**
- ISO-5 is merged as `f3af2dc` (#91).
- `gh run list --branch rebuild/dotnet-platform --limit 6` (exit 0) shows these on `f3af2dc`:
  `46891256696 Workflow lint ... success`, `46891256685 Security ... success`,
  `46891256631 CI ... success`. ISO-5's M-g condition
  (`docs/changes/ISO-5/delivery-approval.md:148`) is met.

**Baselines**
- `gh run view 46891256631 --log | grep -E "Total tests:|passed"` (exit 0) prints:
  `Total tests: 624`, `Total tests: 194`, `38 passed (2.8m)`, `4 passed`, `28 passed`.
  These match section 2.7.

**Current state**
- Every file and line the plan cites exists as described:
  - the admin `Program.cs:10, 80-81, 114-115, 128, 151-152, 182-190`;
  - `appsettings.json:20-36, 43` (`"AllowedHosts": "*"`);
  - no `appsettings.Development.json` in `api/src/DigitalHub.Api`;
  - `DigitalHub.Api.csproj:11`;
  - `RequestBodyLimit.cs:1, 61-62`, `ExceptionShieldMiddleware.cs:1, 45-59`;
  - `ContentFormsData.cs`;
  - the public `DeploymentSettings.cs:35, 55-104`.
- `grep -rn "IsDevelopment\|IsEnvironment\|IsProduction" src/DigitalHub.Api` finds nothing.
  The `Production` test factories in H-1, H-5 and S-5 therefore change no other admin
  behaviour.

**Deleted tests (P-6)**
- The 28 cases are 13 apply `[Fact]`s (`CareersTests.cs:40-397`), the 9 tests in
  `PublicContactTests.cs`, 3 body-limit cases (lines 83-126), 1 rate-limit-log case and
  2 aborted rows (lines 25, 52).
- Each has a same-name public twin, checked by grep in `api/tests/DigitalHub.PublicApi.Tests`.
  The 2 Studio tests are rewritten as C-1 and C-2, with their assertions kept.
- The factories and content classes the plan removes are used only in `CareersTests.cs`.

**Forwarded headers (ISO-2 hand-off item 3)**
- `LoginThrottle` keys attempts on `ip + "\n" + email` (`LoginThrottle.cs:65`), so F-1's "A at
  429, B still 401" holds.
- `ApiFactory`'s login limits are `protected virtual` and `RateLimited.Limit` is 8, so
  `ForwardedLoginFactory` can be built as described.
- `LoginLimitTests.Body` is `internal static`.

**Unmatched paths and H-3**
- `PasswordChangeGate` and `RequestBodyLimitMiddleware` do nothing when there is no endpoint.
  The fallback policy can answer 401 to an anonymous request. H-3 allows 401 or 404, which
  matches `BuildContentTests.cs:60-64`.

**Host filtering and H-5**
- The admin trusts `ForwardedHeaders.XForwardedFor` only (`Program.cs:103`). Host filtering is
  the framework's startup filter.
- ISO-5's `D5_Production_starts_with_both_settings_and_answers_only_its_host` already proves
  that a `Production` factory with an `AllowedHosts` value gives 400 for another host. H-1 and
  H-5 rest on the same mechanism.

**Shared check and parity**
- `InfrastructureParityTests` compares text with only the namespace line normalised, so a new
  `"AllowedHostsSetting.cs"` row works as planned and is red until both copies exist.
- Rejecting a second unshared copy, a new library (F-1, not scheduled), a reference to
  `DigitalHub.PublicApi` and Production-only strictness are real alternatives, and each is
  rejected for a stated reason.

**Studio end-to-end harness**
- `e2eApiOrigin` is `http://127.0.0.1:<port>` (`env.ts:14`).
- The Playwright health check uses it (`playwright.config.ts:22`).
- Vite's `/api` proxy has no `changeOrigin` (`vite.config.ts:41-44`).
- `git grep localhost studio/e2e` finds only the ISO-5 negative case.
- `start-api.ts` spreads `process.env` and then `apiEnv`, and no workflow sets `AllowedHosts`.
- So `AllowedHosts: "127.0.0.1"` on the e2e admin in `Development` keeps every request working.
- The only Studio Vitest test of the e2e environment (`studio/test/e2eForms.test.ts`) covers
  the public API's environment, not `apiEnv`.

**Callers of the removed routes**
- `git grep -n "api/v1/public"`, outside the public API, the Forms library and docs, finds only
  the callers in 2.4. The website ones are relative paths or browser mocks.

**Scope and parallel work (B-8)**
- One topic, and the bundling is justified in 3.5.
- No open pull request touches a 4.1 file: #90 and #88 touch `website/` design and screenshot
  files, #89 `.github/security` and website test helpers, #60 `studio/e2e/redirects.spec.ts`.
- I diffed every local `change/*` branch against `origin/rebuild/dotnet-platform`. The only
  branches touching 4.1 files are ADM-04, ISO-1, ISO-2, ISO-3, ISO-5 and log-forging-f4, and
  all of them are already squash-merged (`git log origin/rebuild/dotnet-platform`: #58, #71,
  #76, #79, #91, #83).
- `change/ADM-07c` touches only `studio/e2e/redirects.spec.ts` and its records.

**Security**
- No route is added. Two anonymous write routes are removed. No new login, secret, package or
  lockfile change. No migration, and section 7 says so correctly.
- No hostname is committed. Decision D1 is open (`docs/business-analysis.md:462`,
  "| D1 | Staging and production domains | — |"), so treating the Studio host as a deploy
  value, as ISO-5 did, needs no owner decision.

**Owner decisions**
- None is needed for ISO-4's text.
- F-ISO4-1 (admin `KnownProxies` in Phase D) is rightly proposed, not assumed. Nothing
  requires it before the server layout is known.

**Commands**
- Every .NET command is `-c Release`.
- Integration tests use `DigitalHubContent_Test`. End-to-end uses `DigitalHubContent_E2e`,
  with the existing reset and only with the orchestrator's confirmation. Ports are 42xx.
- What cannot run locally is marked NOT RUN, with the CI job that covers it (M-a to M-e).

**ISO-6 base (caller's check)**
- ISO-4 leaves a clean base for a local two-host simulation.
- The admin API reads `AllowedHosts` from configuration only, so an environment variable (for
  example `AllowedHosts=studio.<local name>`) overrides `appsettings.Development.json` without
  a code change.
- The strict check refuses only blanks, spaces, `*` and unspecified addresses. Any exact name,
  including a loopback name, is accepted (`DeploymentSettings.cs:55-104`, moved verbatim).
- `KnownProxies` is not made mandatory on the admin.
- The website build reaches the admin only through `CONTENT_API_URL`, a full URL
  (`website/src/content/config.ts`), so its `Host` header can be the Studio host.
- E-1 already shows that one machine can tell `localhost` apart from `127.0.0.1`.
- What ISO-6 still owns: name resolution for the local host names, and m-6 and m-11 above.

Verdict: APPROVED
