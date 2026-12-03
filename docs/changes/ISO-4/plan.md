# ISO-4 plan: the admin API drops `/api/v1/public/*` and answers only its configured host

- Change id: ISO-4. Branch `change/ISO-4`, cut from `origin/rebuild/dotnet-platform` at
  `f3af2dc5d9831f04f9ad3448cb099c7c20f471d6` (ISO-5, #91). Worktree
  `D:\work\DigitalHub\dh-platform-claude-iso-4`.
- Author: architect, round 1, 3 December 2026. **Round 2**, 3 December 2026, after the
  developer's `BACK TO ARCHITECT` at c3 (`implementation.md` section 3). Round 2 changes only
  what the H-3 finding touches: 2.8 (new), 3.1, the 4.1 `AdminHostTests.cs` and deploy-doc
  rows, 5.0, 5.1 H-3 and E-1, 5.2 checks 2 and 4, 5.3 M-a, 6, 10, 11 and 12.
  - **Gate 1 must re-rule four conditions**, because `plan-approval.md` wins where it differs
    and round 2 now differs from it:
    - **C-4**, its expected-state table: H-3 is red at c3 (recorded) and green from the new
      test-only commit c3b, and the table gains a c3b column;
    - **C-13**, "every other expected-state row stays as in C-4", which points at that table;
    - **C-7**, the "what is refused" wording (4.1 deploy-doc row);
    - **C-8**, whose GAP-38 evidence cites H-3, now with the round 2 assertions.
  - Every other condition (C-1, C-2, C-3, C-5, C-6, C-9 to C-12) and every reviewer Minor
    stands as approved, unchanged.
- What was read, all files present:
  - **In full:** `docs/changes/README.md`, `AGENTS.md`, `docs/adr/0001-split-public-forms-api.md`,
    `docs/changes/ISO-5/plan.md`.
  - **In part:**
    - `ENGINEERING_STANDARDS.md`, sections 1, 2, 4, 5 and 8;
    - `docs/PROJECT_PROFILE.md`, lines 15-30;
    - `docs/quality/refinement-plan-2026-10-28.md`, the G2 rows (lines 14-30, 110-114,
      204-217, 245-270);
    - `docs/security-deployment.md`, lines 1-130 and 190-284.
  - **The other ISO records**, read where they name ISO-4: every hit of
    `grep -rn "ISO-4" docs/changes/ISO-1 docs/changes/ISO-2 docs/changes/ISO-3 docs/changes/ISO-5`,
    with its context. In addition:
    - ISO-2 `plan.md` 3.4.1 to 3.4.3 (lines 645-792);
    - ISO-2 `implementation.md` section 10;
    - ISO-5 `delivery-approval.md`, lines 140-220.
- Round 1: no `plan-review.md`, `plan-approval.md` or `implementation.md` existed.
- Round 2: read in full `plan-review.md` (Round 1, APPROVED, m-1 to m-11), `plan-approval.md`
  (gate 1, APPROVED, C-1 to C-13) and `implementation.md` (round 1, stopped at c3,
  `Status: BACK TO ARCHITECT`). Also read: `api/src/DigitalHub.Api/Controllers/ContentController.cs`,
  the committed `api/tests/DigitalHub.Api.Tests/AdminHostTests.cs` (H-3, lines 97-134), and the
  ISO-6 plan under review (`D:\work\DigitalHub\dh-platform-claude-iso-6\docs\changes\ISO-6\plan.md`,
  untracked), for its Studio-host probes. Branch `change/ISO-4` head `2028bb2`; c1 `cb70193`,
  c2a `d271e53`, c2b `b64b68f`, c3 `4a77f13`; c4 not started.

## 1. Item

- **Closes:** refinement plan Track G2, **ISO-4** (line 215). It closes the admin-side part of
  **GAP-36** (line 112). GAP-36 stays open until the Wave 3 route list (GAP-23) lands, and the
  plan does not claim it closed.
- **Track:** G2, isolation (ADR 0001, accepted 19 November 2026, owner's word "accepted").
- **Owner's request**, exact: "i want to run iso 4 and 6" (3 December 2026, in a Claude Code
  session, replying to "Should I start ISO-4 through /change now, or hold it?"). ISO-6 is a
  separate change and is not planned here.
- **Item text** (line 215): "ISO-4: the admin API drops `/api/v1/public/*`; `AllowedHosts` is
  the Studio host in Production. Merged after ISO-5".
- **Done when** (line 215), quoted: "A test sends every admin route with the website's host and
  gets 400 or 404; the Studio end-to-end suite still passes".
- **ADR 0001 point 5**, quoted: "The admin API keeps every other route and stops serving
  `/api/v1/public/*`. It answers only on the Studio host: `AllowedHosts` is set to the Studio
  host in Production". Point 2: "the admin API does not need it" (the `DigitalHub.Forms`
  library).
- **Order rule met.** ISO-5 merged as `f3af2dc` (#91). Its gate 2 condition M-g ("CI, Security
  and Workflow lint are green on `rebuild/dotnet-platform` ... Only after that may ISO-4 merge",
  ISO-5 `delivery-approval.md:148`) is met: on `f3af2dc`, CI run `46891256631`, Security run
  `46891256685` and Workflow lint run `46891256696` are all `success`
  (`gh run list --branch rebuild/dotnet-platform`).
- **Hand-offs carried in:**
  - ISO-2 `implementation.md` section 10, item 3: delete groups D and F on the admin side, and
    "ISO-4 must keep a forwarded-headers test on the admin API if the admin keeps its
    forwarded-headers block".
  - ISO-2 item 7: "ISO-4 must keep `docs/PROJECT_PROFILE.md` line 21 true" ("every `api/v1`
    route is in the role matrix").
  - ISO-2 plan 3.4.1, group B: `ExceptionShieldMiddleware` and `RequestBodyLimit` "diverge by
    design" from ISO-4, which removes the `ApplyPage` branches from the admin copies.
  - ISO-3 `implementation.md` section 10: "the admin API's copies of the two routes still run
    on `dh_content_app`. GAP-38 is closed only in part until they are removed."
  - ISO-5 plan 4.2: "repointing `studio.spec.ts:140` and `paging.spec.ts:52` to
    `e2ePublicApiOrigin`" is ISO-4's.

## 2. Current state

### 2.1 The admin API still serves both form routes

- `api/src/DigitalHub.Api/Controllers/PublicContactController.cs:11`:
  `[Route("api/v1/public/contact")]`, `[AllowAnonymous]`, rate limit
  `ContactRateLimit.PolicyName`.
- `api/src/DigitalHub.Api/Controllers/PublicApplyController.cs:11`:
  `[Route("api/v1/public/apply")]`, `[AllowAnonymous]`.
- `api/src/DigitalHub.Api/Program.cs`, the form code that remains:

  | Lines | What |
  |---|---|
  | 10 | `using DigitalHub.Forms;` |
  | 80-81 | `AddDigitalHubForms()`; `IFormsData` -> `ContentFormsData` |
  | 114-115 | `Contact:PermitLimit`, `Contact:WindowHours` |
  | 128 | the 429 title `"Too many contact submissions."` |
  | 151-152 | the `public-contact` rate-limit policy |
  | 182-190 | `ApplyPage` branch in `InvalidModelStateResponseFactory` |

- `api/src/DigitalHub.Api/Content/ContentFormsData.cs`: `IFormsData` over `ContentDbContext`,
  used only by the two controllers.
- `api/src/DigitalHub.Api/Infrastructure/RequestBodyLimit.cs:1, 61-62` and
  `ExceptionShieldMiddleware.cs:1, 45-56`: `ApplyPage` branches (group B).
- `api/src/DigitalHub.Api/DigitalHub.Api.csproj:11`:
  `<ProjectReference Include="..\DigitalHub.Forms\DigitalHub.Forms.csproj" />`.
  `grep -rn "DigitalHub.Forms\|ApplyPage\|ApplicationIntake\|ContactRateLimit\|IFormsData\|CvFile"
  api/src/DigitalHub.Api` finds only the files above.
- `api/src/DigitalHub.Api/appsettings.json`: `Contact` (line 20), `Apply` (24), `Email` (29)
  sections, used only by the form code; `ForwardedHeaders:KnownProxies: []` (38);
  `"AllowedHosts": "*"` (43).

### 2.2 The admin API answers any host

- `appsettings.json:43` is `"AllowedHosts": "*"`. There is no `appsettings.Development.json`.
- `Program.cs` has no host check. ASP.NET Core's host filtering reads `AllowedHosts` and, when
  it is missing, falls back to `*`. ISO-5 found the same and set `AllowedHosts` explicitly in
  `PublicApiFactory.cs:30` "so this suite does not depend on how the framework treats a missing
  value".
- The public API already has the check: `api/src/DigitalHub.PublicApi/Infrastructure/DeploymentSettings.cs`
  (115 lines). `CheckAllowedHosts` (55-69) and `IsAnyHost` (78-104) refuse a missing value, a
  blank entry, `*`, spaces, `0.0.0.0`, `[::]` and every unspecified address, outside
  `Development` and `Testing` (line 35). `DeploymentSettingsTests.cs` D1 (1 case) and D2 (15 cases)
  cover it.

### 2.3 Where the admin API is started, and in which environment

| Starter | Environment | `AllowedHosts` today |
|---|---|---|
| `ApiFactory.cs:45` (every admin integration test) | `Testing` | `*` from `appsettings.json` |
| `AuthTests.cs:297`, `MissingPasswordFactory` | `Testing` | same; fails earlier, by design |
| `studio/e2e/env.ts:159`, `apiEnv` | `Development` | same |
| `api/tools/parity-snapshot.mjs:185` | `Development` | same |
| `Properties/launchSettings.json:10` (`dotnet run`) | `Development` | same |
| `api/tools/migration-checks/run.sh`, `DigitalHub.ContentImport` | Do not start the web host (grep finds no `WebApplication` or `ASPNETCORE_` in them) | — |
| `dotnet ef` callers: `studio/e2e/start-api.ts:51`, the CI `api` job (`ci.yml:103`), `migration-checks/run.sh` | Do not run `Program.cs`: `Data/ContentDbContextFactory.cs` is an `IDesignTimeDbContextFactory<ContentDbContext>` | — |

User-secrets load only in `Development`, so the local e2e admin API gets its signing key that
way. It must stay `Development`.

### 2.4 What still calls `/api/v1/public/*` on the admin API

`git grep -n "api/v1/public"`, outside `docs/`, the public API and the Forms library:

| Caller | Line | Use |
|---|---|---|
| `studio/e2e/studio.spec.ts` | 140 | test 10.19 seeds a contact through `${e2eApiOrigin}/api/v1/public/contact` |
| `studio/e2e/paging.spec.ts` | 52 | ADM-06 seeds 51 contacts the same way |
| `api/tests/DigitalHub.Api.Tests/CareersTests.cs` | 40-397, 651-708, 710-779, 805-835 | 13 apply tests, helpers, factories, test contents (group F) |
| `PublicContactTests.cs` | whole file, 291 lines | 9 tests; 7 form tests (group F) and 2 Studio tests |
| `RequestBodyLimitTests.cs` | 83-126 | 3 contact cases |
| `RateLimitLogTests.cs` | 42-65 | 1 contact case |
| `AbortedRequestTests.cs` | 25, 52 | 2 `InlineData` rows on the contact path |
| `BuildContentTests.cs` | 202 | seeds a contact to prove the build omits it |
| `BuildContentTests.cs` | 60 | asserts `/api/v1/public/build/content` is 404 or 401 (kept) |
| `website/test/no-hiring-system.test.ts` | 158 | reads `api/src/DigitalHub.Api/Controllers/PublicApplyController.cs` and expects `api/v1/public/apply` in it. Deleting the file breaks this website test. ISO-1 plan line 479 kept the controllers for this reason, "ISO-4 deletes these" |

Not callers of the admin API:

- The website (`behaviors/contact.js:30`, `ApplyForm.tsx:14`) posts relative paths, which
  ISO-5's `web.config` rule sends to the public API.
- The website browser tests mock the routes in the browser (`pages.spec.ts:44`,
  `consent.spec.ts:230, 246`).
- `studio/e2e/website-forms.spec.ts` goes through the website's origin to the public API.
- `.github/workflows/ci.yml:205, 484` are comments about the website rule.

No workflow sets `Contact__*` or `AllowedHosts` for the admin API. `studio/e2e/env.ts:167`
sets `Contact__PermitLimit` in `apiEnv`, which is dead once the admin has no contact route.

### 2.5 Twins already in the public suite (group F)

ISO-2 ported every form test. Each admin test that ISO-4 deletes has a public twin of the same
name:

| Admin test (deleted) | Public twin |
|---|---|
| `CareersTests`: `An_application_emails_the_cv_and_counts_once`, `The_recipient_is_the_careers_address_or_the_main_email`, `A_failed_send_is_not_counted`, `Attack_cases_are_refused`, `Unreadable_requests_get_the_html_page`, `Consent_and_closed_vacancies_are_refused`, `A_failed_count_still_answers_with_the_page_and_does_not_resend`, `A_silent_mail_server_is_refused_within_the_timeout`, `The_same_application_can_be_sent_again_after_two_minutes`, `The_rate_limit_answers_429`, `Plus_tags_share_one_email_bucket_and_the_reply_address_is_unchanged`, `A_malformed_mailbox_is_refused_without_a_send`, `Concurrent_applications_each_count` | `PublicApplyTests`, the same 13 names (lines 35-406) |
| `PublicContactTests`: `Anonymous_contact_is_stored_as_new_without_an_ip`, `Honeypot_returns_success_and_stores_nothing`, `Validation_rejects_missing_and_oversized_fields`, `Rate_limit_is_ten_per_hour_per_visitor_address`, `Known_proxy_rate_limits_each_forwarded_visitor_separately`, `Forged_forwarded_for_from_a_non_proxy_is_ignored` | `DigitalHub.PublicApi.Tests/PublicContactTests`, same names |
| `PublicContactEmptyProxyTests.Empty_proxy_list_still_rate_limits_one_sender_when_the_forged_address_changes` | same class and name in the public suite |
| `RequestBodyLimitTests.The_reviews_20_MB_contact_body_is_refused_and_nothing_is_stored` (2 rows), `A_full_contact_form_under_16_KB_is_accepted` | `PublicBodyLimitTests`, same names |
| `RateLimitLogTests.A_refused_contact_submission_logs_a_warning_without_the_message` | `PublicRateLimitLogTests`, same name |
| `AbortedRequestTests`, the two `/api/v1/public/contact` rows | `PublicAbortedRequestTests`, contact rows at 0 and 300 ms |

**No full twin; kept or rewritten, never just deleted:**

| Admin test | Why | ISO-4 |
|---|---|---|
| `PublicContactTests.New_count_returns_only_new_enquiries_for_studio` | Tests the Studio's `new-count` route | Moved to `ContactInboxTests`, seeded through `ContentDbContext` |
| `PublicContactTests.Script_in_a_contact_message_is_stored_unchanged` | The public twin checks storage only; the admin one also reads it back through `/api/v1/contact-requests` | Read-back half moved to `ContactInboxTests`, seeded through `ContentDbContext` |
| `BuildContentTests.Nothing_from_users_audit_contact_requests_or_secrets_is_included` | Build-content test | Kept; the seed becomes a `ContentDbContext` insert |
| `ApplyDedupeTests` (`CareersTests.cs:781-803`) | A unit test of the Forms library; the public suite has none | Kept where it is. The admin test project keeps its Forms reference for it and `FormsLibraryTests` |
| `CareersTests.Ended_vacancies...`, `Hr_sees_counts...`, `Authorization_matches_for_every_endpoint` | Studio routes | Kept |

### 2.6 Forwarded headers on the admin API

- `Program.cs:86-109, 261-262` keeps its forwarded-headers block. The login limiter
  (`AuthController.cs:29`), the `build-content` policy (`Program.cs:157`) and `RateLimitLog`
  key on `RemoteIpAddress`.
- Today only the admin `PublicContactTests` (rows 95, 114, 239) test that block, with a known
  proxy, a forged header and an empty list. Deleting them leaves the block untested. That is
  ISO-2 hand-off item 3.

### 2.7 Baselines and parallel work

- **Base CI**, run `46891256631` on `f3af2dc` (`gh run view --log`):

  | Suite | Result |
  |---|---|
  | API, admin | `Total tests: 624` |
  | API, public | `Total tests: 194` |
  | Studio Vitest | `124 passed (124)` |
  | Studio end-to-end | `38 passed` |
  | Website Vitest | `472 passed`, `32 skipped (504)` |
  | Website browser | default 4 passed, 25 skipped; consent 28 passed, 1 skipped |

- **Open pull requests** (`gh pr list --state open`): #90 (`website/` design files), #89
  (`.github/security/`, `website/` test helpers), #88 (`website/` screenshot tools), #60
  (`studio/e2e/redirects.spec.ts`). None changes a file in section 4.
- **ISO-6** was requested together with ISO-4 and has no branch or worktree yet
  (`git worktree list`). Section 10 covers the shared file.

### 2.8 Round 2: what a removed form path answers on the admin API (the developer's finding at c3)

- **Observed at c3** (`implementation.md` 3.1, the developer's trx output, quoted as theirs):

  ```
  H-3: signed-in contact -> 405; signed-in apply -> 405; anonymous contact -> 401; anonymous apply -> 401
  ```

  The 405 has an empty body. H-2 and H-4 are green, H-1 is green with E down by exactly 2, and
  the C-5 `git grep` prints nothing. The routes are gone.
- **The developer's control probe** on `StudioHostFactory`, signed in (`implementation.md` 3.2,
  throwaway, not committed):

  ```
  DIAG signed-in POST /api/v1/zz-control/x   -> 405
  DIAG signed-in POST /api/v1/zz-control/x/y -> 404
  DIAG signed-in POST /api/v1/public/contact -> 405
  DIAG signed-in GET  /api/v1/public/contact -> 404
  DIAG signed-in POST /api/v1/zz-nothing     -> 404 {"...","title":"That collection does not exist.","status":404,"code":"unknown_collection"}
  ```

- **Why, from the code.** `ContentController.cs:14` is `[Route("api/v1/{collection}")]`, and
  lines 21, 29 and 45 are `[HttpGet("{id:guid}")]`, `[HttpPut("{id:guid}")]` and
  `[HttpDelete("{id:guid}")]`. So `/api/v1/public/contact` has the shape of
  `api/v1/{collection}/{id:guid}`, for GET, PUT and DELETE only. Endpoint routing applies the
  HTTP-method policy to the candidates of that shape and answers 405 for a POST before the
  `guid` constraint rules the path out. No POST route in the controller has that four-segment
  shape (the four-segment POST is `{collection}/order`, a literal).
- **This predates ISO-4.** Before c3 the two form controllers were literal matches and won. Any
  signed-in POST to `/api/v1/<a>/<b>` that is not a real route gets 405 today, on the base, for
  example `zz-control/x`. ISO-4 does not create or change this answer; it only makes the two form
  paths fall into it.
- **Round 1 said it was a prediction.** 3.1 "Unmatched paths": "This is not verified here";
  section 6: "The expected answers are 401 for an anonymous request and 404 for a signed-in one;
  H-3 records the actual ones." The 404 was wrong for POST.
- **The Done-when is not involved.** H-1 sends every route, and the two form paths, with the
  **website's** host and gets 400. Host filtering answers before routing, so the 405 never
  arises there. H-1 is green at c1 to c3 (`implementation.md` 5.3).

## 3. Design

### 3.1 Remove the form routes and everything that only served them (ADR 0001 point 5, groups B and D)

- Delete `PublicContactController.cs`, `PublicApplyController.cs` and `ContentFormsData.cs`.
- `Program.cs`:
  - remove line 10, lines 80-81 and 114-115;
  - remove the `public-contact` policy (151-152) and its title (128); `media-upload` and
    `build-content` stay;
  - remove the `ApplyPage` branch in `InvalidModelStateResponseFactory` (182-190). The JSON
    `validation_failed` problem stays.
    - ISO-2 classed this block as **group C**, a permanent duplicate with the public
      `Program.cs:99-112`.
    - From ISO-4 the two diverge on purpose: only the public API serves the apply form, so
      only it needs the HTML branch.
    - `implementation.md` records this for follow-up F-1 (`iso-shared-hosting`), so F-1 does
      not merge the two blocks back into one with the branch.
- `RequestBodyLimit.cs` and `ExceptionShieldMiddleware.cs`: remove the `ApplyPage` branches and
  the `using DigitalHub.Forms;`. The problem-JSON paths stay as they are.
- `DigitalHub.Api.csproj`: remove the `DigitalHub.Forms` project reference (ADR point 2).
- `appsettings.json`: remove the `Contact`, `Apply` and `Email` sections.
- The `ContentDbContext` keeps `ContactRequests` and `ApplicationCounts`; the Studio reads both.

**Unmatched paths after the change (round 2, from the c3 evidence in 2.8).**

- A removed form path answers exactly as a path that never had a route answers:
  - **anonymous:** 401, from the fallback policy (`Program.cs:242-245`);
  - **signed in, POST:** 405 with an empty body, because the path has the shape of
    `api/v1/{collection}/{id:guid}` (GET, PUT, DELETE). A signed-in POST to
    `/api/v1/zz-control/x`, never a form route, gets the same;
  - **signed in, GET:** 404.
- So H-3 and E-1 accept **404 or 405** for the signed-in POST, and add three assertions that
  round 1 did not have (5.1):
  - **the control:** a signed-in POST to `/api/v1/zz-control/x` gets the same status as each
    form path. The removed paths are indistinguishable from a path that never existed;
  - **the shape of a 405:** an empty body, and an `Allow` header, when present, that does not
    list `POST`. Nothing on that path takes a POST;
  - **nothing stored:** no `contact_requests` row carries H-3's marker email after the
    requests, checked before the `finally` cleanup.
- The proof of removal is therefore: the endpoint list (H-2), the assembly and project file
  (H-4), the C-5 grep, and H-3's "answers like a path that never existed, stores nothing".
- **Why this is not a weakened test (P-6).** P-6: "Never weaken a gate, guard or test to make
  something pass. A conflict is resolved by a recorded decision."
  - The 404 was a stated, unverified prediction of framework behaviour (round 1 3.1 and 6), not
    a requirement from the item, the ADR or the owner. ADR point 5 asks that the admin API
    "stops serving" the paths; refinement plan line 215 asks for nothing about the Studio-host
    status.
  - The red evidence still points the right way. At c1, c2a and c2b the signed-in contact and
    apply got 201 (`implementation.md` 5.3), which is outside {404, 405}, so the amended H-3
    would be red there and green from c3. That is an inference from recorded outcomes, not a
    run; 5.1 H-3 has the developer run the amended test once against c2b to make it evidence.
  - The amended test asserts more than the round 1 test: the control and the nothing-stored
    check would catch a route that answered 404 by hand while still writing.
  - This revision, through plan review and gate 1, is the recorded decision P-6 asks for.
- **Not a behaviour change (P-7).** The 405 for a content-shaped POST exists on the base and is
  not changed by ISO-4. Section 9 stays "None".

**Rejected (round 2): a literal 404 for the signed-in POST (option (b)).** Every way to get it
fails one of the two limits set for round 2, "within scope" and "without changing behaviour of
other routes":

- **A general routing change** (a constraint or matcher policy on `{collection}` or `{id}`, or a
  catch-all that turns 405 into 404). It changes the answer for every signed-in POST to
  `/api/v1/<a>/<b>`, including `zz-control/x`, which gets 405 today. That is a behaviour change
  to other routes, and it touches `ContentController` and routing, which are outside 4.1.
- **A prefix-specific answer** for `/api/v1/public/*`:
  - as an endpoint (a catch-all controller that returns 404), it puts an `api/v1/public`
    template back on the admin API, which H-2 forbids and ADR point 5 ("stops serving")
    excludes;
  - as middleware or a filter, it is admin code that knows the removed prefix: the "refuse with
    a filter" option already rejected below.

**Rejected (round 1):**

- Keeping the routes but refusing them with a filter. Dead code with the same rights; ADR
  point 5 says "stops serving".
- Keeping the Forms reference "in case". ADR point 2 says the admin does not need it, and
  without the reference no form type can come back by accident (test H-4).

### 3.2 `AllowedHosts` required outside Development and Testing, through one shared check

**The rule.** It is ISO-5's rule for the public API, unchanged:

- strict in every environment except `Development` and `Testing`, including `Production`,
  `Staging`, a typo such as `Prod`, and an unset environment;
- in strict mode, `AllowedHosts` must be set, and every `;`-separated entry must be non-blank,
  with no surrounding spaces, no `*`, and no unspecified address (`0.0.0.0`, `[::]`, `::`, and
  others);
- messages name the key, never the value.

The value is the Studio host. Decision D1 (`docs/business-analysis.md`) leaves the domains open,
so **no hostname is committed**. The value is set at deploy, as ISO-5 did for the public API.

**How the check is shared.** The check moves out of the public `DeploymentSettings` into a new
file, `Infrastructure/AllowedHostsSetting.cs`, with an identical copy in each API. Only the
namespace line differs, and the file joins the parity list in `InfrastructureParityTests`
(`MustNotDrift`).

```csharp
public static class AllowedHostsSetting
{
    public const string Key = "AllowedHosts";
    public static bool IsStrict(IHostEnvironment environment);              // !Development && !Testing
    public static void Check(IConfiguration configuration, IHostEnvironment environment); // Check(value) when strict
    public static void Check(string? value);                                // moved verbatim: CheckAllowedHosts
    private static bool IsAnyHost(string entry);                            // moved verbatim
}
```

- **Public API.** `DeploymentSettings.KnownProxies` keeps its signature, its constants and its
  messages. Line 35 becomes `var strict = AllowedHostsSetting.IsStrict(environment);`, line 37
  becomes `AllowedHostsSetting.Check(configuration[AllowedHostsKey])`, and the two private
  methods (55-104) are removed. Behaviour is unchanged. `DeploymentSettingsTests` D1 to D7 are
  not edited and must stay green.
- **Admin API.** `Program.cs` calls `AllowedHostsSetting.Check(builder.Configuration,
  builder.Environment)` next to the other start-up checks (after line 60).
- `appsettings.json` loses `"AllowedHosts": "*"`.
- A new `appsettings.Development.json` holds only `{ "AllowedHosts": "*" }`. This keeps `dotnet
  run`, `parity-snapshot.mjs` and a local e2e run working.
- `ApiFactory` gets `builder.UseSetting("AllowedHosts", "*")`, as ISO-5 did in
  `PublicApiFactory`. It also loses the two dead `Apply:*` settings (lines 59-60).

**Host filtering runs first.** It is a startup filter, so it runs before `UseForwardedHeaders`.
The admin trusts only `X-Forwarded-For` (`Program.cs:103`), never `X-Forwarded-Host`, so a
forged header cannot change the host that is checked. Test H-1 sends every route; test H-5
sends a forged `X-Forwarded-Host`.

**Rejected:**

- **A second, unshared copy of the check in the admin.** Two copies of a security control
  drift; ISO-2 added the parity test against exactly that.
- **A new shared library now.** That is the proposed follow-up F-1 `iso-shared-hosting` (ISO-2
  hand-off item 4), which the owner has not scheduled. Adding a project here would widen
  ISO-4.
- **The admin referencing `DigitalHub.PublicApi`.** It would couple the two processes that ADR
  0001 separates.
- **Strict in `Production` only.** A typo such as `Prod` would fall back to `*`. ISO-5 rejected
  this for the same reason.

### 3.3 `ForwardedHeaders:KnownProxies` on the admin API: unchanged, and tested again

- ISO-4's words cover `AllowedHosts` only. The public API's "at least one known proxy" rule
  came from the owner's O-1 for ISO-5.
- The Studio's hosting layout is undecided. Behind ARR the admin needs a known proxy. Hosted
  in IIS in-process it needs none, and a required entry would force an invented value.
- So `Program.cs:86-109` is left as it is.
- ISO-2 hand-off item 3 asks for a test of that block once `PublicContactTests` goes. The new
  `AdminForwardedHeadersTests` (F-1 to F-3, 5.1) covers it through the sign-in limiter, with
  its own factory and sender (5.1).
- The Phase D question is recorded in `docs/security-deployment.md` as follow-up **F-ISO4-1**
  (section 9). If the Studio API sits behind a proxy and the list is empty, every sign-in
  shares one address bucket.

### 3.4 The Studio end-to-end harness

- `studio/e2e/studio.spec.ts:140` and `paging.spec.ts:52` post to
  `${e2ePublicApiOrigin}/api/v1/public/contact` (ISO-5 hand-off). The public e2e API runs with
  `Contact__PermitLimit: "1000"` and `AllowedHosts: "127.0.0.1"` (`env.ts:104-106`), so 51
  posts from `127.0.0.1` are accepted.
- `env.ts` `apiEnv`:
  - **adds `AllowedHosts: "127.0.0.1"`**, so the e2e admin API filters hosts the way it will in
    production. It stays `Development`, for its user-secrets. The environment variable
    overrides `appsettings.Development.json`.
  - **drops `Contact__PermitLimit`**, which is dead.
- Every e2e request reaches the admin API with host `127.0.0.1`:
  - the Studio, through Vite's proxy, which keeps `Host: 127.0.0.1:<studio port>`
    (`vite.config.ts:41-44`, no `changeOrigin`);
  - Playwright's `request`, through `e2eApiOrigin`.

  Host filtering ignores the port, so both match.
- New `studio/e2e/admin-host.spec.ts`, one test, E-1 (5.1).

**Rejected:** running the e2e admin API as `Production`. Locally it would lose its user-secrets
signing key.

### 3.5 Why this is one pull request (B-8)

One topic: the admin API stops answering for the website. That has two halves: it drops the
public prefix, and it refuses other hosts. Removing the routes without moving their callers
(tests, e2e seeds) breaks the build, so they land together. The shared-check extraction is the
smallest way to reuse ISO-5's rule without a drifting copy.

## 4. Scope

### 4.1 Files to create or change

**API, product:**

| File | Change |
|---|---|
| `api/src/DigitalHub.Api/Controllers/PublicContactController.cs` | Deleted |
| `api/src/DigitalHub.Api/Controllers/PublicApplyController.cs` | Deleted |
| `api/src/DigitalHub.Api/Content/ContentFormsData.cs` | Deleted |
| `api/src/DigitalHub.Api/Program.cs` | 3.1 removals; the `AllowedHostsSetting.Check` call |
| `api/src/DigitalHub.Api/Infrastructure/RequestBodyLimit.cs` | `ApplyPage` branch and `using` removed |
| `api/src/DigitalHub.Api/Infrastructure/ExceptionShieldMiddleware.cs` | Same |
| `api/src/DigitalHub.Api/Infrastructure/AllowedHostsSetting.cs` (new) | 3.2 |
| `api/src/DigitalHub.Api/DigitalHub.Api.csproj` | Forms project reference removed |
| `api/src/DigitalHub.Api/appsettings.json` | `Contact`, `Apply`, `Email`, `AllowedHosts` removed |
| `api/src/DigitalHub.Api/appsettings.Development.json` (new) | `{ "AllowedHosts": "*" }` only |
| `api/src/DigitalHub.PublicApi/Infrastructure/AllowedHostsSetting.cs` (new) | Identical to the admin copy but for the namespace |
| `api/src/DigitalHub.PublicApi/Infrastructure/DeploymentSettings.cs` | Calls `AllowedHostsSetting`; private check methods removed; no behaviour change |

**API, tests:**

| File | Change |
|---|---|
| `api/tests/DigitalHub.Api.Tests/AdminHostTests.cs` (new) | H-1 to H-5. Round 2: H-3's assertions amended as in 5.1, in commit c3b (5.0); no other test in the file changes |
| `api/tests/DigitalHub.Api.Tests/AllowedHostsSettingTests.cs` (new) | S-1 to S-5 |
| `api/tests/DigitalHub.Api.Tests/AdminForwardedHeadersTests.cs` (new) | F-1 to F-3 |
| `api/tests/DigitalHub.Api.Tests/ContactInboxTests.cs` (new) | C-1, C-2: the two Studio tests, seeded through `ContentDbContext` |
| `api/tests/DigitalHub.Api.Tests/ApiFactory.cs` | `UseSetting("AllowedHosts", "*")`; `Apply:*` lines removed |
| `api/tests/DigitalHub.Api.Tests/PublicContactTests.cs` | Deleted (2.5) |
| `api/tests/DigitalHub.Api.Tests/CareersTests.cs` | Remove the 13 apply tests (lines 40-397) and every helper that no kept test uses (candidates: `PostFieldsAsync`, `PostApplyAsync`, `CountAsync`, `DraftVacancyAsync`, `EndedVacancyAsync`, `Pdf`, `ZipBomb`; `UniqueEmail`, `Json`, `PublishedVacancyAsync` and `VacancyVersionAsync` stay, since kept tests use them). Remove the factories (`RecordingEmailSender`, `RecordingApplyFactory`, `RecordingLimitedFactory`, `ApplyLimitedFactory`, `SilentSmtpFactory`, `ClockedApplyFactory`) and the content classes (`ShortLengthContent`, `OpenEndedContent`). The class drops its `RecordingApplyFactory` fixture. Kept: `Ended_vacancies...`, `Hr_sees_counts...`, `Authorization_matches_for_every_endpoint`, every helper they use (`SetMailboxAsync` stays, through `EnsureCareersAddressAsync`), and `ApplyDedupeTests`. A helper is removed only when no kept test calls it |
| `api/tests/DigitalHub.Api.Tests/RequestBodyLimitTests.cs` | The 3 contact cases and any helper only they use, removed |
| `api/tests/DigitalHub.Api.Tests/RateLimitLogTests.cs` | The contact case removed; the summary line updated |
| `api/tests/DigitalHub.Api.Tests/AbortedRequestTests.cs` | The two contact `InlineData` rows removed |
| `api/tests/DigitalHub.Api.Tests/BuildContentTests.cs` | Line 202 seed becomes a `ContentDbContext` insert of a `ContactRequest` named `marker`; the assertions are unchanged |
| `api/tests/DigitalHub.PublicApi.Tests/InfrastructureParityTests.cs` | `"AllowedHostsSetting.cs"` added to `MustNotDrift` |

**Website test:**

| File | Change |
|---|---|
| `website/test/no-hiring-system.test.ts` | Line 158 reads `api/src/DigitalHub.PublicApi/Controllers/PublicApplyController.cs` instead, which carries the same route (`[Route("api/v1/public/apply")]`). The assertion, `toContain('api/v1/public/apply')`, is unchanged; only the file it reads moves to where the route now lives |

**Studio end-to-end:**

| File | Change |
|---|---|
| `studio/e2e/studio.spec.ts` | Line 140: `e2ePublicApiOrigin`, plus its import |
| `studio/e2e/paging.spec.ts` | Line 52: the same |
| `studio/e2e/env.ts` | `apiEnv`: add `AllowedHosts: "127.0.0.1"`, drop `Contact__PermitLimit` and its comment reference |
| `studio/e2e/admin-host.spec.ts` (new) | E-1 |

**Docs:**

| File | Change |
|---|---|
| `docs/security-deployment.md` | Line 91 bullet: the admin no longer serves the forms. New section "Studio API: the required host" covering: `AllowedHosts` must-set (the host the admin receives, so the Studio host if ARR keeps `Host`); the build machine calls `/api/v1/build/content` with that host (O-13); what is refused; `KnownProxies` unchanged and F-ISO4-1. No hostname. As amended by gate 1 C-7. **Round 2, "what is refused"**, in substance: any request whose `Host` is not in `AllowedHosts` gets 400 before routing, authentication or rate limiting (with the C-7 residual for requests with no `Host`); on the Studio host, `/api/v1/public/contact` and `/api/v1/public/apply` are not served and answer as any unknown path does: 401 without a session, and with a session 405 with an empty body for a POST (the path has the shape of a content route that takes GET, PUT and DELETE) or 404 for a GET. The doc does not promise a 404 for the form paths |
| `api/README.md` | Line 3: the admin API no longer references the Forms library or serves the forms; `AllowedHosts` is required outside Development and Testing |
| `docs/changes/ISO-4/*` | The records |

### 4.2 Out of scope

| Nearby item | Where it goes |
|---|---|
| The committed route list and golden file (GAP-23, A-2) and closing GAP-36 | Wave 3, after this |
| Requiring `KnownProxies` on the admin API | F-ISO4-1, Phase D (3.3) |
| The real Studio host value, the allow-list, the exposure test | ISO-6 (O-13, GAP-37) and the Phase D deploy checklist |
| Consolidating the copies (groups A, C, E and the new `AllowedHostsSetting.cs`) | F-1 `iso-shared-hosting`, which the owner has not scheduled |
| Moving `FormsLibraryTests` and `ApplyDedupeTests` to the public suite | Not needed; they test the library, not the admin API |
| `DigitalHub.Forms`, `DigitalHub.PublicApi/Program.cs`, the public suite apart from the parity row, migrations, `studio/src/**`, `website/**` apart from `no-hiring-system.test.ts`, `.github/**` | Not changed |
| Phase docs that describe the routing (`business-analysis.md:387`, `phase-a-foundation.md:33`, `phase-b-studio.md:31, 266`, `phase-c-website.md`) | Still true or historical; not changed |

## 5. Test plan

### 5.0 Order of work

1. `git fetch origin`. If `origin/rebuild/dotnet-platform` has moved from `f3af2dc`, rebase
   (local only, nothing pushed), quote the new base, re-check section 4 against
   `git diff --name-only f3af2dc origin/rebuild/dotnet-platform` and the open pull requests,
   and take the baselines from that base's `push` CI run.
2. Before any local .NET run:
   - `tasklist | findstr /i "testhost vstest"` is empty;
   - no other session is using `DigitalHubContent_Test`;
   - no unmerged migration is applied to it (none in this change).
3. Commits:

   | Commit | What |
   |---|---|
   | c1 | Red and guard tests only. The admin `AllowedHostsSetting.cs` is a **stub** whose `Check` methods return without checking and whose `IsStrict` is real, so every test compiles and each red test fails on its own assertion. `AdminForwardedHeadersTests`, `ContactInboxTests`, H-1 and H-5 are added green (guards; see 5.1) |
   | c2 | The host check: the public extraction, the admin file filled in, the `Program.cs` call, `"AllowedHosts": "*"` removed from `appsettings.json`, the new `appsettings.Development.json`, `ApiFactory` `UseSetting("AllowedHosts", "*")` |
   | c3 | The route removal: everything in 3.1 (including the `Contact`, `Apply` and `Email` sections and the `Apply:*` lines in `ApiFactory`), the group F deletions and rewrites of 4.1, and the `no-hiring-system.test.ts` path |
   | c3b (round 2) | Test only: H-3's assertions in `AdminHostTests.cs` amended as in 5.1. No product file, no other test. The commit body cites this plan's round 2 and `implementation.md` section 3 |
   | c4 | Studio e2e (E-1 as amended in 5.1) and docs (C-7, with the round 2 wording in 4.1) |

   Gate 1 C-4 split c2 into c2a and c2b. Round 2 keeps that split and the commits already made
   (c1 `cb70193`, c2a `d271e53`, c2b `b64b68f`, c3 `4a77f13`). History is not rewritten: c3
   stays as committed, with H-3 red on it, and c3b follows it.

   **Expected state of each test, by commit.** Any other state is a stop: report it to the
   tech lead, and do not adjust the test.

   | Test | c1 | c2a | c2b | c3 | c3b | c4 |
   |---|---|---|---|---|---|---|
   | H-1 every route, website host, 400 | green | green | green | green | green | green |
   | H-2 no `api/v1/public` route | **red** | **red** | **red** | green | green | green |
   | H-3 form routes not served on the Studio host (round 2 wording) | **red** | **red** | **red** | **red** (round 1 assertion, 405; recorded) | green | green |
   | H-4 no `DigitalHub.Forms` reference (with C-5) | **red** | **red** | **red** | green | green | green |
   | H-5 `X-Forwarded-Host` ignored | green | green | green | green | green | green |
   | S-1, S-2, S-3 strict rows | **red** | green | green | green | green | green |
   | S-3 lenient and accepted rows | green | green | green | green | green | green |
   | S-4 `AllowedHosts` only in `appsettings.Development.json` | **red** | **red** | green | green | green | green |
   | S-5 Production start without `AllowedHosts` refused | **red** | **red** | green | green | green | green |
   | S-6 no `Contact`, `Apply`, `Email` in `appsettings.json` | **red** | **red** | **red** | green | green | green |
   | Parity row `AllowedHostsSetting.cs` | **red** | green | green | green | green | green |
   | `DeploymentSettingsTests` D1-D7 (unchanged) | green | green | green | green | green | green |
   | F-1 to F-3, C-1, C-2, R-1 | green | green | green | green | green | green |
   | Deleted group F tests | green | green | green | gone | gone | gone |
   | `no-hiring-system.test.ts` | green | green | green | green (new path) | green | green |
   | E-1 (CI only) | — | — | — | — | — | green, Pending CI |

   The c1 to c3 columns are the ones the developer already recorded (`implementation.md` 5.3);
   every row matched except H-3 at c3, which is the finding in 2.8. At c3b the developer runs
   5.2 checks 2 and 4 again (the admin focused run and the full admin suite) and quotes H-3's
   output line, including the control's status and the `Allow` value.

### 5.1 Tests written first (c1)

All .NET tests are in `[Collection("SqlServer")]` where they start a host. They use
`DigitalHubContent_Test` through `ApiFactory` and run in Release. Host names are RFC 2606:
`studio.test.invalid` for the Studio, and `digitalhub.test.invalid` and
`www.digitalhub.test.invalid` for the website.

**`AdminHostTests.cs`** (new). It uses a factory `StudioHostFactory : ApiFactory` that calls
`base.ConfigureWebHost`, then `UseEnvironment("Production")` and
`UseSetting("AllowedHosts", "studio.test.invalid")`. Clients are made with
`CreateClient(new WebApplicationFactoryClientOptions { BaseAddress = new Uri("http://<host>") })`.

- **H-1 `Every_admin_route_with_the_website_host_gets_400`.**
  - Sign in as the admin on the Studio host, and keep the token (control: the app answers
    there).
  - Take every `RouteEndpoint` from `EndpointDataSource`, with no filter on `api/v1`, and every
    method from `HttpMethodMetadata` (`GET` when none). Fill route parameters the way
    `CareersTests.Authorization_matches_for_every_endpoint` does.
  - Add these paths: `GET /health`, `GET /media/x.webp`, `GET /`,
    `POST /api/v1/public/contact`, `POST /api/v1/public/apply`, `GET /api/v1/no-such-route`.
  - Send each one, with the admin's bearer token, to both website hosts. Every answer must be
    400.
  - Not vacuous:
    - the endpoint list must contain `api/v1/auth/login`, `api/v1/build/content`,
      `api/v1/settings` and `health`;
    - the test reports how many requests it sent;
    - `implementation.md` quotes that number at c1 and c3. The c3 figure is the c1 figure
      minus the two removed routes, times the two hosts.
  - Controls on the Studio host: `GET /health` is not 400, and `GET /api/v1/auth/me` with the
    token is 200.
  - **Green on c1 and after.** When a value is given, the framework's host filtering already
    works. This is the Done-when test and a guard. The behaviour ISO-4 changes is held by H-2
    to H-4 and S-1 to S-4.
- **H-2 `The_admin_api_has_no_public_route`.** No `RouteEndpoint` template contains
  `api/v1/public`, in any case.
  - **Red** on c1: the two templates are found.
- **H-3 `The_form_routes_are_gone_on_the_studio_host`** (name unchanged; **round 2 assertions**,
  applied in c3b).
  - Signed in, on the Studio host, with H-3's marker email (C-9):
    - `POST /api/v1/public/contact` with a valid contact body gets **404 or 405**;
    - `POST /api/v1/public/apply` with a multipart body (a PDF-signature CV) gets **404 or
      405**;
    - **control:** `POST /api/v1/zz-control/x` with the same contact body gets a status, and
      each form path's status equals it. (At c3 the developer's probe gave 405 for all three.)
    - **shape of a 405:** for each of the three, when the status is 405, the body is empty, and
      the `Allow` header does not list `POST`. In .NET's `HttpClient`, `Allow` is a **content**
      header: the test reads `response.Content.Headers.Allow`, and also
      `response.Headers.TryGetValues("Allow", ...)`, and treats the header as absent only when
      it is in neither. The test writes the value to its output. The expected value is
      `GET, PUT, DELETE`, which ASP.NET Core's method-mismatch answer sets from the candidate
      endpoints. This is not verified here: if the header is absent from both, the assertion
      still holds and the developer records "no `Allow` header". That is not a stop.
  - Anonymous: each form path gets 401 or 404, never 2xx and never 400 (unchanged; 401 at c3).
  - **Nothing stored:** after the requests and before the `finally` cleanup, no
    `contact_requests` row has the marker email.
  - The test writes one output line with every status, the control's status and the `Allow`
    values, as it does today (`H-3: ...`).
  - **Red before the removal, by inference, not yet run:** on c1, c2a and c2b the recorded
    signed-in statuses were 201 (`implementation.md` 5.3), outside {404, 405}, and the contact
    was stored. So the amended H-3 would fail there too. To turn the inference into evidence
    (P-8, B-6), the developer runs it once: in a throwaway detached worktree at c2b
    (`b64b68f`), with c3b's `AdminHostTests.cs` copied in, run the admin focused filter
    narrowed to `FullyQualifiedName~AdminHostTests.The_form_routes_are_gone_on_the_studio_host`
    in Release, after the L0 check, and quote the failure line. The worktree is removed after;
    nothing from it is committed. If it cannot run (database not confirmed free under C-2), it is
    NOT RUN with that reason, and the inference stands as written here.
    **Red** at c3 under the round 1 assertion (405, recorded). **Green** from c3b.
  - **B-6.** "A security fix's red test is committed before the fix." It was: H-3 is in c1
    (`cb70193`), before the removal in c3. c3b amends one assertion after the fix because the
    round 1 prediction of the framework's status was wrong; the red run above shows the
    amended test still fails without the fix.
  - What it does not assert: a literal 404 for the signed-in POST. 3.1 says why.
- **H-4 `The_admin_api_does_not_reference_the_forms_library`.**
  `typeof(DigitalHub.Api.Content.ContentStore).Assembly.GetReferencedAssemblies()` contains no
  `DigitalHub.Forms`.
  - **Red** on c1.
- **H-5 `A_forwarded_host_header_does_not_change_the_host_that_is_checked`.**
  - It runs on a second factory, `StudioHostProxyFactory`, which is `StudioHostFactory` plus
    `ForwardedHeaders:KnownProxies:0 = 10.10.10.10`. That way the forwarded-headers middleware
    is really registered.
  - Requests go through `Server.SendAsync` with `Connection.RemoteIpAddress = 10.10.10.10`.
  - `GET /health` with `Host: digitalhub.test.invalid` and
    `X-Forwarded-Host: studio.test.invalid` gets 400.
  - The reverse (`Host` the Studio, `X-Forwarded-Host` the website) is not 400.
  - Green on c1 (guard): host filtering runs before forwarded headers, and the admin trusts
    `X-Forwarded-For` only.

**`AllowedHostsSettingTests.cs`** (new). S-1 to S-4 run over in-memory configuration with no
host and no database. S-5 uses a factory.

- **S-1 `Production_without_AllowedHosts_stops_and_names_the_key`.**
  - `Check(config without the key, Production)` throws `InvalidOperationException` whose
    message contains `AllowedHosts`.
  - **Red**: the stub does not throw.
- **S-2 `Production_refuses_a_wildcard_or_blank_entry`.**
  - Every `InlineData` row of `DeploymentSettingsTests.D2` (15 rows), with
    `studio.test.invalid` in place of `forms.test.invalid`.
  - Each throws, the message names `AllowedHosts`, and it does not contain `test.invalid`.
  - **Red**.
- **S-3 `Strict_outside_Development_and_Testing`.**
  - `Staging`, `Prod` and `Production` throw with no value.
  - `Development` and `Testing` do not throw, with no value or with `*`.
  - `studio.test.invalid` and `studio.test.invalid;admin.test.invalid` are accepted in
    `Production`.
  - **Red** on the strict rows; the lenient rows are green.
- **S-4 `AllowedHosts_is_set_only_for_Development`.** It reads
  `api/src/DigitalHub.Api/appsettings.json` and `appsettings.Development.json` from the
  repository root (the way `InfrastructureParityTests.RepositoryRoot` finds it):
  - `appsettings.json` has no `AllowedHosts`;
  - `appsettings.Development.json` exists and holds exactly `{ "AllowedHosts": "*" }`.

  **Red** on c1, green from c2.
- **S-6 `The_admin_settings_hold_no_form_sections`.** `appsettings.json` has no `Contact`,
  `Apply` or `Email` section. **Red** on c1 and c2, green from c3.
- **S-5 `The_admin_api_refuses_to_start_in_Production_without_AllowedHosts`.**
  - A standalone `WebApplicationFactory<Program>`, built like `MissingPasswordFactory`
    (`AuthTests.cs:297-307`). It does not derive from `ApiFactory`, because from c2
    `ApiFactory` sets `AllowedHosts` to `*`.
  - It uses `UseEnvironment("Production")`, every `Auth:*` setting, and the same unreachable
    connection string. It has no `AllowedHosts` setting.
  - `CreateClient()` throws, and the exception text contains `AllowedHosts`.
  - **Red** on c1: `appsettings.json` supplies `*` and nothing checks it. The host then either
    starts or fails later on the unreachable database. Either way the assertion (an exception
    naming `AllowedHosts`) fails, and the developer quotes which.
  - From c2 it stops at the check, before any database use.

**`InfrastructureParityTests`** (public suite): the new row `AllowedHostsSetting.cs`. **Red** on
c1: the public copy does not exist, and the admin copy is a stub.

**`AdminForwardedHeadersTests.cs`** (new). This is ISO-2 hand-off item 3. The tests mirror the
three admin contact tests they replace.

- **Factories.** `ApiFactory.RateLimited` is `sealed`, so the file has its own two:
  - `ForwardedLoginFactory : ApiFactory` overrides the protected `LoginPermitLimit`,
    `LoginFailurePermitLimit` and `ChangePasswordFailurePermitLimit` with
    `ApiFactory.RateLimited.Limit`, `FailureLimit` and `ChangePasswordLimit`. It sets
    `ForwardedHeaders:KnownProxies:0` to `10.10.10.10` after `base.ConfigureWebHost`.
  - `NoProxyLoginFactory` is the same without the proxy setting.
- **Sender.** Its own
  `LoginFromAsync(factory, IPAddress remote, IPAddress? forwardedFor, string json)`. It
  follows the admin `PublicContactTests.SendFromAsync` pattern: `Server.SendAsync`, with
  `Connection.RemoteIpAddress` and `X-Forwarded-For` set, `POST /api/v1/auth/login`. The JSON
  body comes from `LoginLimitTests.Body`.
- `LoginLimitTests.cs` is not changed.
- Each test makes its own factory, so its limits start empty.

- **F-1 `Known_proxy_limits_each_forwarded_visitor_separately`.**
  - From `10.10.10.10` with `X-Forwarded-For` A, 8 wrong passwords for one email get 401, and
    the 9th gets 429.
  - The same email with `X-Forwarded-For` B gets 401, not 429.
- **F-2 `Forged_forwarded_for_from_a_non_proxy_is_ignored`.**
  - From `203.0.113.9`, which is not a proxy, 8 wrong passwords, each with a different
    `X-Forwarded-For`, then the 9th gets 429.
- **F-3 `Empty_proxy_list_ignores_forwarded_for`.** As F-2, on the factory with no list.

All three are green on c1 and after. They move coverage; they do not prove a fix.

**`ContactInboxTests.cs`** (new). The rows are inserted through `ContentDbContext`, like
`AdminApiTests.cs:515-527`, and removed in `finally`.

- **C-1 `New_count_returns_only_new_enquiries_for_studio`**: the count goes up by one after a
  `New` row is inserted. It replaces the admin `PublicContactTests` test of the same name.
- **C-2 `A_script_in_a_contact_message_is_returned_unchanged_to_the_studio`**: a row whose
  message is `<script>alert(1)</script> Please call about a programme.` comes back unchanged
  from `GET /api/v1/contact-requests?search=` and `GET /api/v1/contact-requests/{id}`. It
  replaces the read-back half of the admin script test.

Both are green on c1 and after.

**Studio end-to-end**, in `studio/e2e/admin-host.spec.ts` (new):

- **E-1 "ISO-4 admin host".**
  - `GET ${e2eApiOrigin}/health` gets 200.
  - Through `node:http` with an explicit `Host` (the helper pattern of
    `website-forms.spec.ts:28-40`), `GET /health` on the admin port gets 400 with
    `Host: localhost` and with `Host: digitalhub.test.invalid`.
  - **Round 2.** Signed in as the e2e admin, `POST ${e2eApiOrigin}/api/v1/public/contact` gets
    404 or 405, and the same status as the control
    `POST ${e2eApiOrigin}/api/v1/zz-control/x`. Both send the JSON body `{}`. When it is 405,
    the body is empty and the `allow` response header, when present, does not list `POST`. The
    test logs both statuses and the `allow` value. A form route that still existed would answer
    `{}` with 400 `validation_failed`, outside {404, 405}, so the check is not vacuous, and it
    stores nothing in `DigitalHubContent_E2e`.
  - **No separate red run:** before c4 the harness has no `AllowedHosts`, and a red CI run
    would need a push before gate 2. This is the same reasoning as ISO-5 5.3. Its evidence is
    Pending CI (M-a).

**P-6 note.** No assertion is weakened.

- The deleted admin tests test behaviour the owner asked to remove ("the admin API drops
  `/api/v1/public/*`", refinement plan line 215, started on the owner's words of 3 December
  2026).
- Each one has a same-name twin in the public suite (2.5), and those twins stay unchanged.
- The tests with no full twin are kept or rewritten with the same assertions (C-1, C-2,
  `BuildContentTests`).
- `no-hiring-system.test.ts` keeps its assertion. Only the file it reads moves to the
  controller that now serves the route.
- `CareersTests.Authorization_matches_for_every_endpoint` keeps walking every `api/v1`
  endpoint. It simply no longer finds the two anonymous form routes, so `PROJECT_PROFILE.md`
  line 21 ("every `api/v1` route is in the role matrix") stays true. The public routes are in
  T-R1 (`PublicRouteTests`).

### 5.2 Checks after each commit (exact commands, Release)

In `api/`:

1. `dotnet build DigitalHub.slnx -c Release`: 0 errors, warning count equal to the base. On
   c3 also quote
   `grep -rn "DigitalHub.Forms\|ApplyPage\|ApplicationIntake\|ContactRateLimit\|IFormsData\|CvFile" src/DigitalHub.Api`,
   which must print nothing.
2. Red on c1, green on c2 and c3:

   ```
   dotnet test tests/DigitalHub.Api.Tests/DigitalHub.Api.Tests.csproj -c Release --no-build --filter "FullyQualifiedName~AdminHostTests|FullyQualifiedName~AllowedHostsSettingTests|FullyQualifiedName~AdminForwardedHeadersTests|FullyQualifiedName~ContactInboxTests|FullyQualifiedName~RateLimitLogTests" --logger "trx;LogFileName=iso4-focus.trx"
   ```

   (Round 2: `RateLimitLogTests` added to the filter for R-1, gate 1 C-3, as the developer
   already ran it.) The outcome is quoted per test from the trx on c1, c2a, c2b, c3 and c3b.
   Each must match the table in 5.0. At c3b the expected result is 44 passed, 0 failed (the c3
   run had 44 cases with H-3 the one failure; c3b adds no case).
3. `dotnet test tests/DigitalHub.PublicApi.Tests/DigitalHub.PublicApi.Tests.csproj -c Release --no-build --filter "FullyQualifiedName~InfrastructureParityTests|FullyQualifiedName~DeploymentSettingsTests"`:
   the parity row is red on c1 and green on c2, and every `DeploymentSettingsTests` case is
   green on c1, c2 and c3.
4. Full suites on c3, and again on c3b (round 2), one at a time, never overlapping,
   `DigitalHubContent_Test` only. At c3b the admin total stays **636** (gate 1 C-6), now with
   0 failed; the public total stays 195:
   - `dotnet test tests/DigitalHub.Api.Tests/DigitalHub.Api.Tests.csproj -c Release --no-build --logger "trx;LogFileName=admin.trx"`
   - `dotnet test tests/DigitalHub.PublicApi.Tests/DigitalHub.PublicApi.Tests.csproj -c Release --no-build --logger "trx;LogFileName=public.trx"`

   **Expected:**
   - Admin: 624 − 28 removed + 2 re-added (C-1, C-2) + the new cases, 0 failed. The new cases
     are: H-1 to H-5 (5), S-1 (1), S-2 (15), S-3 (one per row as written), S-4 (1), S-5 (1),
     S-6 (1) and F-1 to F-3 (3). The developer quotes the exact total and the diff of the
     sorted test-name lists against the base run.
   - Public: 194 + 1 (the parity row), 0 failed, names otherwise unchanged.
   - The 28 removed cases are: Careers 13, contact 7 + 2 (rewritten as C-1, C-2), body limit
     3, rate-limit log 1, aborted 2.
   - If Windows Application Control blocks the binaries, the run is NOT RUN and covered by the
     CI `api` job (M-b).

In `website/`, on c3:

5. `npm ci`, then `npm run typecheck`, then `npx vitest run test/no-hiring-system.test.ts`
   (green), then `npx vitest run`: 472 passed and 32 skipped, as in the base.

In `studio/`:

6. `npm ci`, then `npx tsc -b`, then `npm test`: 124 passed, unchanged.
7. `npm audit --audit-level=high` in `studio/` and `website/`: unchanged from the base (no
   dependency change).

End-to-end, on c4:

8. In `website/`:
   `CONTENT_SOURCE=snapshot PUBLIC_SITE_URL=https://digitalhub.com.eg PUBLIC_FORMS_API_URL=http://127.0.0.1:4293 npm run build`
   exits 0. Then in `studio/`:
   `DH_E2E_API_PORT=4291 DH_E2E_STUDIO_PORT=4292 DH_E2E_PUBLIC_API_PORT=4293 DH_E2E_WEBSITE_PORT=4294 npx playwright test`.
   - Expected: 38 + 1 = 39 passed.
   - It resets and writes `DigitalHubContent_E2e`, so it runs only when the orchestrator
     confirms no other session uses `_E2e` and the `dh_public_forms` login exists locally.
   - Otherwise it is NOT RUN locally and covered by the CI `studio` job (M-a), as in ISO-5.

Not run locally: actionlint, gitleaks and Semgrep (CI Security and Workflow lint jobs).

### 5.3 Merge conditions (Pending CI, quoted on the PR with run ids)

| Id | Job | Condition |
|---|---|---|
| M-a | `studio` | `39 passed`, 0 failed; includes "ISO-4 admin host" (E-1 with the round 2 assertions: 404 or 405, equal to the control, and its logged statuses and `allow` value quoted from the job log), 10.19, the ADM-06 paging test and the four ISO-5 tests |
| M-b | `api` | Admin and public totals as in 5.2 check 4, `failed="0"`; name diffs as stated |
| M-c | `website`, `website-browser`, `section-compare` | Unchanged from run `46891256631`: Vitest 472 passed and 32 skipped (one test file changes its path only); browser stats and section comparison as in the base |
| M-d | Security, Workflow lint | Green; Semgrep `0 new` |
| M-e | After the owner's squash-merge | CI, Security and Workflow lint green on `rebuild/dotnet-platform`, with run ids |

### 5.4 G2 checklist (`docs/changes/README.md`)

| Checklist item | How ISO-4 meets it |
|---|---|
| Follow ADR 0001 | Point 5: the routes are gone (H-2, H-3, E-1) and the admin answers only its configured host (H-1, H-5, S-1 to S-5, E-1). Point 2: no Forms reference (H-4) |
| ISO-1 changes no behaviour | Not this item. The public suite is unchanged but for one parity row (M-b) |
| The public API answers only the two form routes; every other path is 404 | `PublicRouteTests`, unchanged (M-b) |
| `dh_public_forms` cannot read users, roles, sessions or audit, or change content | `PublicFormsPermissionTests`, unchanged (M-b). ISO-4 also removes the last form path on `dh_content_app` (ISO-3 hand-off) |
| ISO-4 merges only after ISO-5 | ISO-5 merged (`f3af2dc`), and its M-g runs are green (section 1) |

## 6. Security impact

- **Routes.** Two anonymous routes leave the admin API: `POST /api/v1/public/contact` and
  `POST /api/v1/public/apply`. The admin API now has no anonymous route that writes data. The
  forms run only in the public API, on `dh_public_forms`, which closes the rest of GAP-38's
  admin side.
- **Hosts.** Outside `Development` and `Testing`, the admin API refuses to start without an
  exact `AllowedHosts`. Once started, it answers 400 to any other host, before routing,
  authentication or rate limiting run.
  - A request on the website's domain that reaches it by a routing mistake is refused (H-1).
  - `X-Forwarded-Host` is not trusted (H-5).
  - Residual: a wrong value set at deploy. The deploy notes cover it, and ISO-6's exposure test
    checks it.
- **Policies.** No change. The removed form paths become unmatched paths and answer as any
  unknown path of the same shape does (round 2, 2.8): 401 for an anonymous request; for a
  signed-in one, 405 with an empty body for a POST (the shape of `api/v1/{collection}/{id:guid}`,
  which takes GET, PUT and DELETE) and 404 for a GET. No handler runs and nothing is stored
  (H-3). The 405 tells a signed-in caller only that a content route of that shape exists, which
  the Studio's own API already shows; it exists on the base for every such path and ISO-4 does
  not change it.
- **Data.** No change to tables or grants. `dh_content_app` no longer takes form writes from
  the internet.
- **Logins, secrets, dependencies.** None new. The admin drops a project reference and adds no
  package. Lockfiles are untouched.
- **Shared check.** `AllowedHostsSetting.cs` is under the parity test, so a fix to one copy
  cannot miss the other.
- **Forwarded headers.** Unchanged, and tested again (F-1 to F-3). F-ISO4-1 records the Phase D
  question.

## 7. Migrations

None. No migration file and no model snapshot changes. The admin context keeps every entity.

## 8. Rollback

- Revert the ISO-4 pull request. That restores the admin form routes, the Forms reference and
  `AllowedHosts: "*"`.
- ISO-5 stays as it is: the website still proxies to the public API.
- The public API's extraction is reverted with it. Its behaviour does not change either way
  (`DeploymentSettingsTests`).
- Nothing is deployed before Phase D. After Phase D, use ADR 0001's rollback: redeploy the
  previous admin API release.

## 9. Owner decisions needed

None.

- The item and its order come from the refinement plan, which the owner accepted with ADR
  0001. The owner started the change in the words quoted in section 1.
- No hostname is committed (D1 is open). The Studio host is a deploy value, as ISO-5 did for
  the public API.
- **Proposed follow-up, not a decision:** **F-ISO4-1**, the admin API's
  `ForwardedHeaders:KnownProxies` for the Phase D layout. It should be required if the Studio
  API sits behind ARR, and empty if IIS hosts it in-process. It goes to the owner with ISO-6
  and the Phase D checklist.

## 10. Risks

| Risk | Effect | How the plan catches it |
|---|---|---|
| A local or e2e admin start loses `AllowedHosts` and refuses to start | `dotnet run`, parity snapshot or e2e break | `appsettings.Development.json` (S-4); `ApiFactory` sets `*`; `apiEnv` sets `127.0.0.1`; M-a; 5.2 check 8 |
| The e2e Studio sends a host other than `127.0.0.1` to the admin | Studio e2e fails with 400 | Vite proxy keeps `Host` (3.4); M-a runs the whole suite; E-1 proves filtering is on |
| The extraction changes the public API's behaviour | Public API starts with a bad value, or refuses a good one | `DeploymentSettingsTests` D1 to D7 unchanged and green (5.2 check 3); the parity row |
| A deleted admin test had no twin | Coverage lost (P-6) | 2.5 maps every deleted case to a same-name twin; the M-b name diff must show exactly those 28 removed and the new ones added |
| The forwarded-headers block goes untested | A proxy-trust regression goes unseen | F-1 to F-3 (ISO-2 hand-off item 3) |
| H-1 passes vacuously | Done-when not really shown | Named templates, the request count quoted at c1 and c3, Studio-host controls, extra paths (5.1) |
| A file elsewhere reads a deleted admin file | Another suite breaks | `git grep` over `website`, `studio`, `packages`, `.github` and `tools` found only `no-hiring-system.test.ts:158` (2.4), which moves; check 5 runs the website suite |
| The group C `InvalidModelStateResponseFactory` blocks now differ | F-1 merges them back with the apply branch | 3.1 records the divergence; `implementation.md` carries it to F-1 |
| The test factory in `Production` behaves differently (user-secrets, data protection) | H-tests fail for the wrong reason | `ApiFactory` passes every setting with `UseSetting` and an in-memory key ring; red runs are quoted per test with their messages |
| ISO-6 or another change edits `docs/security-deployment.md` at the same time | Merge conflict, "parallel changes must change different files" | ISO-4 adds its own section and changes one bullet (line 91); the developer re-checks open pull requests and worktrees before c4 and reports any overlap to gate 1 |
| The base moves before the build | Stale baselines | 5.0 step 1 |
| Round 2: accepting 405 hides a form route that came back, or a handler that still writes | The removal is not really proved | H-2 (no `api/v1/public` template) and H-4 are unchanged; H-3 requires each form path to answer exactly as the never-existing control path, an empty 405 body, an `Allow` without `POST`, and no stored row; a live form route answers 201, 400 or 503, all of which fail it (as on c1 to c2b) |
| Round 2: the `Allow` header is absent or differs from `GET, PUT, DELETE` | The planned value is wrong (not verified here) | Not a stop: the assertion is "does not list `POST`", the test prints the value, and the developer records it; the control equality carries the proof |
| Round 2: a later change adds a POST route of the shape `api/v1/{x}/{y}` (for example `{collection}/{slug}`) | The control and the form paths could start answering 401, 400 or 2xx from that route | H-3 fails, since 2xx and 400 are outside {404, 405}; that is the right moment to look again, and the failure names the path |
| Semgrep or a reviewer reads the test deletions as weakening | P-6 dispute | The P-6 note and the 2.5 table |

## 11. Coverage table

| Item | Source | Status | Evidence |
|---|---|---|---|
| The admin API has no `/api/v1/public/*` route (H-2); on the Studio host the two form paths answer as a never-existing path does, 404 or 405 signed in, 401 or 404 anonymous, and store nothing (H-3, round 2; E-1) | Refinement plan line 215; ADR 0001 point 5; this plan 2.8 and 3.1 | Planned | |
| A test sends every admin route with the website's host and gets 400 or 404 (H-1) | Refinement plan line 215, Done when | Planned | |
| `AllowedHosts` is required, exact, with no `*` or default, outside Development and Testing; no hostname committed (S-1 to S-5); the dead form settings are gone (S-6) | Refinement plan line 215; ADR 0001 point 5; ISO-5 3.5 pattern | Planned | |
| The host check is shared with the public API and cannot drift (parity row) | ISO-2 3.4.2 (T-D1); this plan 3.2 | Planned | |
| `X-Forwarded-Host` cannot change the checked host (H-5) | This plan 3.2 | Planned | |
| The admin API no longer references `DigitalHub.Forms`; the `ApplyPage` branches are gone (H-4) | ADR 0001 point 2; ISO-2 group B | Planned | |
| Group D and F code deleted, each test with a public twin or rewritten | ISO-2 hand-off item 3; this plan 2.5 | Planned | |
| A forwarded-headers test stays on the admin API (F-1 to F-3) | ISO-2 hand-off item 3 | Planned | |
| `PROJECT_PROFILE.md` line 21 stays true | ISO-2 hand-off item 7 | Planned | |
| e2e seeds repointed to the public API (`studio.spec.ts:140`, `paging.spec.ts:52`) | ISO-5 plan 4.2 | Planned | |
| `no-hiring-system.test.ts` reads the apply route from the public API, with its assertion unchanged | ISO-1 plan line 479 | Planned | |
| The Studio end-to-end suite still passes, with the admin filtering hosts (E-1, M-a) | Refinement plan line 215, Done when | Planned (Pending CI, M-a) | |
| Development and Testing keep working (`appsettings.Development.json`, `ApiFactory`) | Caller's brief; this plan 2.3 | Planned | |
| `docs/security-deployment.md` and `api/README.md` describe the new state; F-ISO4-1 recorded | This plan 4.1 | Planned | |
| G2 checklist; ISO-4 after ISO-5 and its M-g | `docs/changes/README.md`; ISO-5 `delivery-approval.md:148` | Planned | |
| Existing suites equal the base, apart from the stated deletions and additions | Run `46891256631`; 5.2 | Planned | |

## 12. Revision log

| Round | Point raised | Answer |
|---|---|---|
| 1 | None: first version | — |
| 2 | Developer, `implementation.md` section 3 (`Status: BACK TO ARCHITECT`): H-3 gets 405, not 404, for a signed-in POST to `/api/v1/public/contact` and `/apply`; rule (a) accept 405 too, or (b) a literal 404 | **(a), strengthened.** 2.8 records the finding and its cause (`ContentController.cs:14, 21, 29, 45`; the developer's probe, quoted as theirs). 3.1 rewrites "Unmatched paths": signed-in POST 404 or 405, plus three new assertions (a never-existing control path with an equal status, an empty 405 body with no `POST` in `Allow`, no stored row). (b) is rejected in 3.1: a general routing change alters other routes (`zz-control/x` is 405 today), and a prefix-specific answer is either an `api/v1/public` endpoint (H-2) or the filter already rejected in round 1 |
| 2 | Same: the wording in 3.1, section 6, M-a and C-7 depends on the ruling | 3.1 and section 6 rewritten; 5.3 M-a names E-1's round 2 assertions and keeps `39 passed`; the 4.1 deploy-doc row gives the C-7 "what is refused" content: 400 for another host before routing; on the Studio host the form paths are not served, 401 without a session, 405 (POST) or 404 (GET) with one; no promise of 404 |
| 2 | Same: H-3 was committed at c1 and is red at c3; how the change lands | New test-only commit **c3b** after c3 (5.0). History is not rewritten. The 5.0 table now has the c2a, c2b and c3b columns; c1 to c3 are as recorded, H-3 is red at c3 (recorded) and green from c3b. The c1 to c2b red runs stand, because 201 is outside {404, 405} (3.1, P-6) |
| 2 | Same: E-1 asserts the same signed-in 404 | E-1 rewritten in 5.1: 404 or 405, equal to the control `zz-control/x`, both with body `{}`; an empty 405 body; `allow` without `POST`; nothing stored |
| 2 | Caller: keep the Done-when intact | Unchanged. H-1 (every route and the two form paths, website host, 400) is not touched; host filtering answers before routing, so the 405 cannot arise there (2.8). M-b totals stay 636 and 195 (gate 1 C-6); M-a stays 39 |
| 2 | P-6 and P-7 | 3.1 quotes P-6 and explains why the amended H-3 is stronger, not weaker, and that this reviewed revision is the recorded decision. P-7: the 405 predates ISO-4 and is unchanged by it, so no behaviour change; section 9 stays "None" |
| 2 | Developer's records not raised as questions (`implementation.md` 4.3, 4.4, 5.3) | Ratified as within the approved scope, for the reviewer and gate 1 to confirm: `appsettings.Development.json` force-added past `.gitignore:37` (the plan needs it tracked for S-4; ISO-5 did the same); the three wording edits in 4.1 files (4.4); `RateLimitLogTests` added to the 5.2 check 2 filter (now in the plan). The S-5 "host started" and H-3 "201 on c1" outcomes were within the round 1 prediction table |
| 2 | Reviewer m-1 to m-11; gate 1 C-1 to C-13 | m-1 to m-11 carried unchanged. C-1, C-2, C-3, C-5, C-6 and C-9 to C-12 carried unchanged (C-3's R-1 is now also in the 5.2 check 2 filter). **Changed, for gate 1 to re-rule** (header): C-4's table (H-3 red at c3, new c3b column), C-13's pointer to it, C-7's "what is refused" wording, and C-8's H-3 evidence. `plan-approval.md` wins where it differs, so these need a new gate 1 ruling, not just this text |
| 2 | B-6 and P-8: H-3 is amended after the fix, and its redness before the fix is inferred | 5.1 H-3: B-6 is met by c1; the amended test's redness on c1 to c2b is stated as an inference from the recorded 201s, and the developer runs it once against c2b in a throwaway worktree to make it evidence, or records NOT RUN with the reason |
| 2 | Caller: does ISO-6's exposure test depend on the Studio-host answer for the form paths? | **Not affected.** In the ISO-6 plan (`dh-platform-claude-iso-6/docs/changes/ISO-6/plan.md`, under review), the Studio-host probes are S-1 `GET /` (200 HTML), S-2 `GET /api/v1/auth/me` and S-3 `GET /api/v1/build/content` (anonymous GETs on real routes, 401), S-4 the website's `Host` on the Studio (400, 404 or 421; host filtering answers before routing), S-E (recorded only) and B (no answer). None sends a POST to `/api/v1/public/*` on the Studio host. Its website-side probes judge a refusal as 400 or 404 with no JSON, so an admin 405 leaking through the website would fail them, as its risk row on the IIS 405 already notes. Nothing in ISO-6 needs to change for this ruling |

Status: Ready for plan review, round 2. No owner decision is open. Follow-up F-ISO4-1 is
proposed, not asked.
