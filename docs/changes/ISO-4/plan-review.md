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

## Round 2

- Reviewer: plan-reviewer, 3 December 2026.
- Plan reviewed: `docs/changes/ISO-4/plan.md`, round 2. It is an uncommitted change to the
  version committed in `fa0ecfb`, in worktree `D:\work\DigitalHub\dh-platform-claude-iso-4`,
  branch `change/ISO-4` at `2028bb2`. I read the whole diff (`git diff docs/changes/ISO-4/plan.md`).
- Also read:
  - `implementation.md` in full (`Status: BACK TO ARCHITECT`);
  - `plan-approval.md` in full (C-1 to C-13);
  - Round 1 above and `docs/changes/README.md`;
  - ADR 0001 point 5 (lines 58-62);
  - refinement plan lines 108-114 and 215;
  - `ENGINEERING_STANDARDS.md`, by grep for P-4, P-6, P-7, P-8, B-6, S-3 and every `404` and
    `405`.

  I grepped `AGENTS.md` and `docs/PROJECT_PROFILE.md` for `404|405` and found nothing. I did not
  re-read either file in full this round.
- Code checked at HEAD `2028bb2`:
  - `ContentController.cs`, and every `[Route]` and `[Http*("...")]` in
    `api/src/DigitalHub.Api/Controllers`;
  - `AdminHostTests.cs:97-134` (H-3 as committed);
  - `PasswordChangeGate.cs`, `RequestBodyLimit.cs`, and the fallback policy in `Program.cs`;
  - `.gitignore:30-38`;
  - the c3 diffs of `Program.cs`, `RequestBodyLimitTests.cs` and `RateLimitLogTests.cs`
    (`git diff f3af2dc 4a77f13`).

  I also read the ISO-6 plan's probe table (`dh-platform-claude-iso-6/docs/changes/ISO-6/plan.md:274-278, 933`).
- Nothing was built or run. The 405 is the developer's recorded evidence, which the plan quotes
  as theirs. My view of its cause comes from the code and from how the framework works.

### The ruling under review: (a), strengthened

**I accept it.** Nothing binding asks for a 404 on the Studio host:

- **ADR 0001 point 5:** the admin API "stops serving `/api/v1/public/*`".
- **GAP-36 target** (refinement plan line 112): the admin API "has no `/public/` route".
- **Done when** (line 215, quoted exactly): "A test sends every admin route with the website's
  host and gets 400 or 404; the Studio end-to-end suite still passes".
- `AGENTS.md` and `PROJECT_PROFILE.md` say nothing about it.
- The signed-in 404 was the plan's own unverified prediction. Round 1 3.1 says "This is not
  verified here".

**The cause is real.**
- `ContentController` is `[Route("api/v1/{collection}")]`. Its `{id:guid}` routes take GET, PUT
  and DELETE only.
- Its only POST with four segments is the literal `order`.
- No other controller has a parameter as its third segment.
- So the framework's method rejection answers 405 for any POST of the shape `api/v1/<a>/<b>`,
  before the `guid` constraint is checked.

**The amended H-3 is not weaker under P-6.** Each signed-in form POST must now:

- answer as the never-routed control path does;
- give an empty 405 body with no `POST` in `Allow`;
- leave no contact row behind.

A live form route answers 201, 400, 429 or 503, and each of those fails the test. H-2, H-4 and
the C-5 grep still prove the removal independently.

**The rejected option (b) alternatives are real.**
- `{collection}` matches every word, so a general routing or constraint change alters the answer
  for every signed-in POST to `api/v1/<a>/<b>`. That is a behaviour change to other routes, which
  under P-7 is the owner's to approve.
- A prefix-specific endpoint conflicts with H-2 and ADR point 5.
- A prefix-specific middleware is the filter that round 1 already rejected.

### Findings

No Blocker and no Major. Six Minors, most severe first.

**m2-1 (Minor). Section 2.8 ("This predates ISO-4"), section 6 and the P-7 note: the claim is stated, not shown on the base.**
- What is wrong: section 2.8 says the 405 on `api/v1/<a>/<b>` already exists on the base, so it
  is not a behaviour change. That rests on the developer's probe, which ran at c3, not on
  `f3af2dc` or c2b. The routing argument is sound, but P-8 asks for evidence.
- Evidence: `implementation.md` 3.2. The probe ran on `StudioHostFactory` at c3 and was deleted
  afterwards.
- What would satisfy me:
  - the planned c2b red run of the amended H-3 already sends the control
    `POST /api/v1/zz-control/x`;
  - the plan says that `implementation.md` quotes the control's status from that run as the base
    evidence for 2.8 and P-7 (expected 405);
  - if that run is NOT RUN, 2.8 reads "inferred from the routing, not run on the base".

**m2-2 (Minor). Section 5.1 H-3 "Nothing stored" and the c2b red run: the apply side's write is not covered or stated.**
- What is wrong:
  - "Nothing stored" checks `contact_requests` only.
  - The live apply route wrote the general `application_counts` row (`implementation.md` 5.3,
    "H-3 on c1 to c2b"), and nothing checks that table.
  - The planned c2b red run will write that row again in `DigitalHubContent_Test`, with no
    cleanup, and the plan does not say so. C-9 covers only the contact row.
  - Apply's "stores nothing" is still proven, through the status equality and the {404, 405}
    range. But section 11 claims "store nothing" for both paths.
- What would satisfy me:
  - 5.1 H-3 says that apply's non-storage is proven by its status, not by a row check;
  - the c2b run step records that it increments the general `application_counts` row by at most
    1, as the deleted `CareersTests` did;
  - `implementation.md` quotes it.

  An `application_counts` before-and-after check is welcome. I do not require it, because the row
  is shared with other tests.

**m2-3 (Minor). The 4.1 deploy-doc row ("what is refused"), section 6 "Policies" and 3.1: the signed-in answers are over-specified, and one Round 1 premise has shifted.**
- What is wrong:
  - **The 405 endpoint is a real endpoint.** The framework creates it with no metadata. So
    `PasswordChangeGate.cs:26-28` sees an endpoint that is neither `AllowedBeforePasswordChange`
    nor anonymous. A signed-in user with a temporary password gets **403
    `password_change_required`**, not 405.
    - This corrects my Round 1 "sound" line, "do nothing when there is no endpoint". That line
      holds for the 404 path, but not for the 405 one.
    - `RequestBodyLimitMiddleware` still passes the request, because there is no limit
      metadata. The body is never read.
  - **Not every verb is listed.** The doc names only POST (405) and GET (404). By the same
    routing, PUT and DELETE get 404, and PATCH gets 405.
  - **A stale line reference.** The plan still cites `Program.cs:242-245` for the fallback
    policy. At HEAD it is `Program.cs:229-232`, because c3 removed lines above it.
- What would satisfy me:
  - the deploy doc says, in substance: "without a session, 401; with one, an empty 404 or 405,
    or 403 until a temporary password is changed". It does not promise a status per verb;
  - H-3 and E-1 stay as planned. Their admins have changed their passwords, and H-3 got 405 at
    c3;
  - the line reference is corrected.

**m2-4 (Minor). Sections 3.1 and 6: A-7 is not addressed.**
- What is wrong: `ENGINEERING_STANDARDS.md:98` A-7 lists "400, 401, 403, 404 (also outside
  scope), 409, 413, 422, 429, 500". 405 is not in that list. The plan argues P-6 and P-7 but never
  names A-7.
- This is not ISO-4's defect. The 405 exists on the base for every path of this shape, and
  option (b) rightly declines to change it here. But it is an unrecorded gap.
- What would satisfy me: 3.1 or section 6 does three things:
  - names A-7;
  - states that the content-shaped 405 predates ISO-4 and is out of scope;
  - proposes a follow-up, as it does for F-ISO4-1.

  A general change would be a behaviour change for the owner under P-7, not one to assume.

**m2-5 (Minor). Header, "Gate 1 must re-rule four conditions": C-4's wording is not named.**
- What is wrong: c3b overrides two sentences in C-4:
  - "Any other state is a stop: report it to the tech lead, and do not adjust the test";
  - "5.2 checks 2 and 3 run on c1, c2a, c2b and c3".

  The header names only C-4's table. "Do not adjust the test" is the P-6 point that gate 1 must
  expressly lift, for H-3 only.
- What would satisfy me: the header says that gate 1's re-ruling of C-4 does two things:
  - it authorises the single H-3 assertion change in c3b;
  - it adds c3b to the list of commits for checks 2 and 3.

**m2-6 (Minor). Section 5.2 checks 2 and 3: stale commit text.**
- What is wrong:
  - line 776 still reads "Red on c1, green on c2 and c3";
  - lines 787-788 still read "green on c2" and "on c1, c2 and c3".

  Both contradict the 5.0 table: S-4 and S-5 are red at c2a, and H-3 is red at c3. The header
  says check 3 is unchanged, but it still names "c2".
- What would satisfy me: both lines refer to the 5.0 table, by c2a, c2b, c3 and c3b.

### The developer's deviations marked as ratified (plan section 12, round 2)

- **`appsettings.Development.json` force-added past `.gitignore:37`: confirmed.**
  - It is in the approved 4.1 as a new file, and S-4 needs it tracked.
  - Its content is exactly `{ "AllowedHosts": "*" }`.
  - ISO-5 set the precedent: `api/src/DigitalHub.PublicApi/appsettings.Development.json` is
    tracked, added in `f3af2dc`.
  - A residual for `implementation.md`: once the file is tracked, `.gitignore` no longer keeps
    local secrets in it out of commits. The backstop is gitleaks in CI Security (M-d), and the
    repository is public.
- **Wording edits in 4.1 files (`implementation.md` 4.4): confirmed.** From
  `git diff f3af2dc 4a77f13`:
  - in `Program.cs`, "contact rate limit" became "per-address limits", and there is the new
    ISO-4 comment;
  - in `RequestBodyLimitTests` and `RateLimitLogTests`, only the class summaries changed, plus
    the R-1 summary.

  No assertion changed. The removed `BrowserJson` helper served only the deleted contact cases,
  and 4.2 lists it.
- **`RateLimitLogTests` in the check 2 filter: confirmed.** C-3's R-1 must be in the focused run,
  and the plan now says so.
- **S-5 "host started" and H-3 "201 on c1": confirmed** as within the C-4 table, red on their own
  assertions.
  - The plan did not predict the apply 201, which meant a database write to
    `application_counts` on each red run. It predicted 400 or 503.
  - `implementation.md` 5.3 records this honestly. m2-2 asks the plan to carry it.

### Checked and found sound

- **The Done-when is untouched.**
  - c3b does not change H-1. The 4.1 row says "no other test in the file changes".
  - Host filtering runs before routing, so a request with a website host never reaches the 405.
  - H-1 is green at c1 to c3, with N(c3) = N(c1) − 4 (138 to 134), as C-6 requires.
- **The expected-state table.**
  - Columns c1 to c3 match `implementation.md` 5.3, row by row.
  - The only departure is H-3 at c3, correctly shown red and recorded.
  - c3b changes only H-3.
- **Totals.**
  - The focused run at c3b expects 44 passed: the same 44 cases as at c3.
  - The admin full suite stays at 636 (C-6), and the public at 195.
  - M-a stays at 39.
- **B-6 and P-4.**
  - H-3 was committed red in c1 (`cb70193`), before the fix in c3 (`4a77f13`).
  - History is not rewritten, and c3b is test-only.
  - The planned c2b run of the amended test turns "still red without the fix" from an inference
    into evidence. It runs in a throwaway worktree, in Release, after L0, and nothing from it is
    committed. If it does not run, it is NOT RUN with the reason.
- **The H-3 control is not vacuous.**
  - At c2b the forms answer 201 and the control 405, so the test fails on both the range and the
    equality.
  - A future POST route of the shape `api/v1/{x}/{y}` is in the risk table, and H-3 would fail
    loudly on it.
- **`Allow`.** It is a content header in `HttpClient`, so reading both `Content.Headers.Allow`
  and `Headers` is right. "Does not list `POST`" is the right invariant. An absent header is
  rightly not a stop.
- **E-1.**
  - The admin uses a bearer token, plus a CSRF cookie checked on refresh only
    (`TokenService.cs:15-18, 90`). No general CSRF check runs on POST, so a signed-in Playwright
    POST of `{}` to both paths reaches routing.
  - The control equality and the 405 shape apply to E-1 as they do to H-3.
  - A `{}` body cannot store anything in `DigitalHubContent_E2e`.
  - E-1 is still Pending CI (M-a).
- **ISO-6 is not affected: confirmed.**
  - All its probes of the form paths go through the website (W-X, F-1 to F-4,
    `ISO-6/plan.md:274-278`).
  - Its risk row at line 933 already notes that an admin routing 405 has no body.
  - None of its probes POSTs to `/api/v1/public/*` on the Studio host.
- **Scope.**
  - The revision itself touches only records.
  - c3b touches `AdminHostTests.cs` alone, and c4's files are unchanged.
  - Nothing outside 4.1 is added.
  - No migration, route, policy, secret or dependency changes.
- **Owner decisions.** None is needed.
  - The 404 was the plan's prediction, not an owner requirement or a standard's text. A-7 is
    noted in m2-4.
  - The ruling changes no behaviour beyond the approved removal.
  - The plan rightly hands C-4, C-7, C-8 and C-13 back to gate 1, and does not assume them.
- **Verdict mechanics.** Each round ends with its own verdict line, appended, as earlier
  changes do (for example `semgrep-error-detail/plan-review.md`).

Verdict: APPROVED
