# ISO-5 plan review

## Round 1

- Reviewer: plan-reviewer, 22 November 2026.
- Reviewed: `docs/changes/ISO-5/plan.md`, round 1, on `change/ISO-5` at base
  `266b1240023f536958cdfeca6c3e4e51aa37b022` (worktree `D:\work\DigitalHub\dh-platform-claude-iso-5`).
- Read first: `docs/changes/README.md`, `AGENTS.md`, `ENGINEERING_STANDARDS.md`,
  `docs/PROJECT_PROFILE.md`, `docs/quality/refinement-plan-2026-10-28.md`,
  `docs/adr/0001-split-public-forms-api.md`, and `docs/changes/ISO-3/test-report.md`. There is no
  earlier round.
- Context given with the task: O-2 (DEP-1, F4) has been answered. The owner was asked "Should I run
  the F4 log-forging fix now as its own change, or will you accept F4 for now so ISO-5 doesn't
  wait?" and answered "Run F4 fix now" (22 November 2026). The fix is `change/log-forging-f4`, in
  plan review, and it touches only `api/`. O-1 is being put to the owner now.

### Findings, most severe first

#### F-1 (Major): the plan says `{R:1}` cannot leave `/api/v1/public/`. Its own test model breaks that, and no test checks encoded input

Sections 3.1 ("the rule cannot reach any other path on the public API"), 3.3, 6 ("Routes"), and
tests W-1, S-3 and E-3.

- **What is wrong.** The plan treats the fixed prefix in the action URL as the guarantee. But
  `{R:1}` is captured from the decoded path. The plan does not say whether
  `public-forms-proxy.mjs` matches the raw path or the decoded one. Today `serve-built.mjs:10`
  decodes the path with `decodeURIComponent` after parsing it. I ran the same steps in Node:
  - `/api/v1/public/..%2F..%2Fauth%2Flogin` comes out as `/api/v1/public/../../auth/login`. It
    matches `^api/v1/public/(.*)$` with `{R:1}` = `../../auth/login`, and the upstream server
    normalises that to `/api/auth/login`.
  - `/api/v1/public/contact%3Fx` comes out as `.../contact?x`. The encoded `?` becomes a query
    separator upstream.
  - `/api/v1/public/%252e%252e/x` comes out as `.../%2e%2e/x`. That is a second decoding stage
    for the upstream server.

  Today only the gate's two routes sit behind the target, so the impact is small. Still, the
  plan claims a security property that is false for the code it plans to write, and nothing
  tests it. For IIS, section 6 says "dot segments are normalised and double escaping is refused
  before rewrite rules run". It then leaves this to ISO-6. The web.config does not pin the
  settings that make that true: `requestFiltering allowDoubleEscaping="false"` and the URL
  Rewrite `useOriginalURLEncoding` behaviour for back-references. The encoded `/`, `?` and `#`
  forms are not mentioned at all.
- **What would satisfy me:**
  1. The model is defined to match the raw request path, the way IIS does. It refuses, with no
     forwarding, any `{R:1}` that contains `..`, `%2F`, `%5C`, `\`, `%25`, `%3F` or `%23`.
     Alternatively, the rule's capture is narrowed to a safe class, for example
     `^api/v1/public/([a-z]+)$`. That is still "`/api/v1/public/*` and nothing else", only
     stricter.
  2. S-3 gains those inputs as cases. E-3 gains at least `..%2F` and `%2e%2e` probes through
     the website, which must answer 404 and never reach a different upstream path.
  3. The `api/v1/public` location writes `allowDoubleEscaping="false"` explicitly. W-2 asserts
     it. `docs/security-deployment.md` names the URL Rewrite encoding setting to verify at
     Phase D. The section 6 sentence is restated as a residual for ISO-6, not as a fact.

#### F-2 (Major): the IIS body limit equals the API limit, so the friendly "CV too large" page can never be shown through the website

Sections 3.1 (location block, "`existingResponse="PassThrough"` ... the apply form's ... 413 ...
pages carry the message the visitor needs") and W-2.

- **What is wrong.** `RequestBodyLimitMiddleware.RefuseAsync`
  (`api/src/DigitalHub.PublicApi/Infrastructure/RequestBodyLimit.cs`) writes the apply 413 page
  (`ApplyPage ... "too_large", ApplicationIntake.CvRejected`) when the body is over
  `CvFile.BodyLimit`, which is 5,308,416 bytes. The plan sets `maxAllowedContentLength="5308416"`,
  the same number. IIS request filtering runs before ARR. So every body over the limit is refused
  by IIS with 404.13 and never reaches the API.

  The API's own 413 page then answers only the narrow case of a file over 5 MB inside a body that
  is still under the limit (`ApplicationIntake.cs:81`). The form has no size check in the browser
  (`ApplyForm.tsx`: `<input name="cv" type="file" ...>`, no script). A visitor who picks a 6 MB
  CV gets the IIS or website error, not "the CV is too large". With PassThrough and no body
  coming back from upstream, that may be a blank 404.

  The plan presents the equal limit as a benefit and presents PassThrough as what delivers the
  413 page. The two contradict each other. The Node model does not enforce the limit, so nothing
  in the plan would catch this.
- **What would satisfy me:** Set the IIS limit above the API's. For example, `BodyLimit` plus a
  stated margin, still far below the 30,000,000 default, so the API answers 413 with its own page.
  Or add an explicit 404.13 handling in the location that is shown to give the visitor the CV
  message. W-2 asserts the chosen relation to `CvFile.BodyLimit`, not equality to it. The
  behaviour is listed as a Phase D check in `docs/security-deployment.md` and in the risks table.

#### F-3 (Major): the proof for the Done-when, and the red run for E-1 to E-3, depend on a CI run the pipeline does not have before gate 2

Sections 5.1 ("End-to-end ... red in CI only"), 5.2 ("CI on the pull-request head") and 11.

- **What is wrong.** The Done-when is "the contact and apply browser tests pass". In this plan
  those tests are E-1 and E-2. They run only in the CI `studio` job (local end-to-end is NOT RUN,
  2.4). The branch is pushed only when the owner confirms after gate 2. `docs/changes/README.md`
  says so ("When the owner confirms, `/change` pushes the branch"), and ISO-3's tester recorded
  "The CI run on the PR head | Not pushed | ... after the owner confirms the push"
  (`docs/changes/ISO-3/test-report.md:279`).

  As written:
  - Nobody can show E-1 to E-3 red on commit 1 (P-4, S-3).
  - The tester and gate 2 cannot see the acceptance tests pass.
  - The plan does not say who records the CI run id, or when.
- **What would satisfy me:** The plan states the evidence path for E-1 to E-3, red and green, and
  the coverage rows for contact and apply stay "Pending CI" until a quoted run id exists. It also
  takes one of these routes:
  - It lists, as a BLOCKED owner question, permission to push `change/ISO-5` for CI before gate 2.
    The test-only commit would be pushed first, for the red run.
  - It states that gate 2 is conditional and the owner's merge waits for the quoted green `studio`
    run.
  - It names an owner-run local end-to-end, with the steps.

  Whichever route is chosen, the plan must say that the W, S and H tests carry P-4 locally, and
  why that is enough for the E tests.

#### F-4 (Major): O-2 and DEP-1 are out of date, and the baselines will move when F4 merges

Sections 1 (DEP-1), 2.7, 5.2, 9 (O-2), 11 (last row) and the status line.

- **What is wrong.** The plan still records O-2 as unasked and says "No owner words accepting F4
  are recorded". The owner has answered: "Run F4 fix now" (22 November 2026). That rules out the
  acceptance branch of DEP-1. Gate 1 now waits for `change/log-forging-f4` to merge.

  When it merges, `origin/rebuild/dotnet-platform` moves. ISO-5 must then be cut again or rebased.
  The fixed expectations in 5.2 and 5.3 will be wrong, because F4 adds a red test in both APIs:
  - "`api-tests.trx` `total="596"`, `public-api-tests.trx` `total="102"`, the same as base run
    45004337026"
  - "The sorted test names are unchanged"
  - "admin 596, public 102"
- **What would satisfy me:**
  - O-2 quotes the question and the owner's answer exactly, with the date.
  - DEP-1 reads "met when `change/log-forging-f4` has merged", with nothing about acceptance.
  - The plan says ISO-5 is re-based on the post-F4 commit before the developer starts. The API
    baselines are re-taken from that commit's CI run, named by run id, rather than hard-coded.
  - The overlap check against the F4 change's file list is repeated at that point. Today it
    touches only `api/` and ISO-5 touches none of `api/`, so there is no overlap.

#### F-5 (Minor): the P-6 note says nothing is dropped, but W-1 drops `type="Proxy"`, and its "absolute URL" test is loose

Section 5.1, the W-1 bullets and the P-6 note.

- **What is wrong.**
  - The current test (`website/test/web-config.test.ts:149-154`) asserts
    `not.toMatch(/type="Proxy"|<proxy|reverseProxy|applicationRequestRouting/i)`. W-1 lists
    `<proxy`, `reverseProxy` and `applicationRequestRouting`, but not `type="Proxy"`. So "Nothing
    it checked is dropped" is not accurate.
  - W-1 and S-2 count absolute targets as `url="http...`. A protocol-relative `//host/...` target,
    or a server-variable target like `{HTTP_HOST}`, would get past that count.
- **What would satisfy me:**
  - W-1 keeps `type="Proxy"`.
  - W-1 asserts that every other `<action ... url="...">` is site-relative. That means it starts
    with `/` or is the clean-URL `{R:1}.html`, it has no scheme and no `//` prefix, and it has no
    `{...}` other than `{R:1}`.
  - S-2 uses the same definition, so the website test and the proxy model agree.

#### F-6 (Minor): `publicApiProcessEnv` strips by a deny-list that misses some forms .NET reads

Section 3.4.1 and H-2.

- **What is wrong.** `WebApplication.CreateBuilder` also reads `ASPNETCORE_`- and
  `DOTNET_`-prefixed variables into configuration, with the prefix removed. On Windows, a variable
  name may use `:` instead of `__`. So `ASPNETCORE_Auth__SigningKey`, `DOTNET_ConnectionStrings__ContentAdmin`
  and `Auth:SigningKey` would pass the `Auth__` and `ConnectionStrings__` filter.
  `Program.cs:38-41` would still refuse to start on any `Auth` value, so that half fails closed.
  An elevated connection string that slips through would sit unused in the process.

  Unrelated settings, such as `ForwardedHeaders__*` and `AllowedHosts`, would also be inherited.
  The point of H-2 is that the CI `studio` job carries `ConnectionStrings__ContentAdmin` (the `sa`
  account) and `Auth__SigningKey` at job level (`ci.yml:244-247`).
- **What would satisfy me:**
  - Either build the environment from an allow-list (`PATH`, `HOME` or `USERPROFILE`, `TEMP` or
    `TMP`, `SystemRoot`, `DOTNET_ROOT`, plus the named settings), or extend the deny-list to
    `[ASPNETCORE_|DOTNET_](Auth|ConnectionStrings)(__|:)`, case-insensitive.
  - H-2 gains those three cases.
  - H-1 also refuses `Integrated Security=SSPI`, `Trusted_Connection=yes` and
    `Authentication=Active Directory Integrated`. The regex form in TypeScript does not get these
    for free the way `SqlConnectionStringBuilder` does in `PublicApiFactory`.

#### F-7 (Minor): the forwarding in `serve-built.mjs` needs its failure modes stated

Section 3.3 and S-1 to S-4.

- **It is not an open proxy.** It listens only on `127.0.0.1` (`serve-built.mjs:23`). Its target
  is fixed at startup from `out/web.config` and checked to be loopback. A request cannot choose
  the host, and an absolute-form request target is reduced to its path.
- **Unstated failure modes:**
  - What happens when the upstream refuses the connection or times out. In the `website-browser`
    job nothing listens on `127.0.0.1:5098`, so an unmocked form post must give a 502, not crash
    the server that serves the whole suite.
  - A target equal to the server's own listen origin, which would make it forward to itself.
    `readPublicFormsApi` only refuses the `PUBLIC_SITE_URL` origin, which is not the test origin.
  - Hop-by-hop headers.
  - Whether `X-Forwarded-For` is appended or replaced.
- **What would satisfy me:** the model's rules for each of these, and an S-test for the 502 on
  refusal and for the self-target refusal.

#### F-8 (Minor): W-3 and the S tests would be red for the wrong reason

Section 5.1.

- **What is wrong.** W-3 is placed in `website/test/web-config.test.ts`, which then imports
  `readPublicFormsApi` from a module that does not exist yet. The whole file fails to load, so
  every existing test in it shows red as well. The red run proves only "module not found".
- **What would satisfy me:** W-3 in its own file, or the module stubbed in commit 1 to throw "not
  implemented". The red run is quoted per test, with each failing on its stated assertion.

#### F-9 (Minor): smaller gaps in the location block

Section 3.1 and `docs/security-deployment.md`.

- **What is wrong.**
  - Removing `X-Content-Type-Options`, `Referrer-Policy` and `X-Frame-Options` on
    `api/v1/public` is right for upstream answers. I checked `SecurityHeadersMiddleware`: it sends
    all three. It sends no `Cache-Control`. HSTS is off by default (`Security:HstsEnabled: false`).
    So there are no duplicates. But errors that IIS or ARR generate on that path (502.3 when the
    API is down, 404.13) will now carry none of the three headers.
  - ARR forwards the website domain's cookies (consent, analytics) to the public API, which needs
    none of them.
- **What would satisfy me:** both stated in the risks table and in the new
  `docs/security-deployment.md` section as Phase D checks, or handled.

#### F-10 (Minor): evidence references

Sections 1 and 2.4.

- **What is wrong.**
  - `studio/e2e/start-api.ts` has 120 lines. The cited lines 185-192, 201-208, 220, 222-226 and
    231-250 do not exist. The content is at 10-15 (environment spread), 26-33 (reset), 45 (build),
    47-51 (migrate) and 57-75 (grants).
  - The text "ISO-4 merges only after ISO-5" is the G2 checklist's (`docs/changes/README.md`).
    Refinement plan line 215 says "Merged after ISO-5".
- **What would satisfy me:** corrected references.

#### F-11 (Minor): the rollback ignores ISO-4

Section 8.

- **What is wrong.** If ISO-4 has merged, reverting ISO-5 takes away ISO-4's precondition (the
  form tests through the public API) while the admin routes stay dropped.
- **What would satisfy me:** one line saying ISO-4 is reverted first, or with it.

#### F-12 (Minor): O-1 can be recorded for Phase D. Make the hand-off durable

Sections 3.5 and 9.

- **My judgement:** O-1 does not have to be decided before gate 1.
  - Nothing deploys before Phase D.
  - Both values depend on D1 (the domains, open) and on the server layout, so any value set now
    would be a guess.
  - Setting them in ISO-5 would change `api/src/DigitalHub.PublicApi/appsettings.json` or
    `Program.cs` while `change/log-forging-f4` changes `api/`. That breaks "Parallel changes must
    change different files" (`AGENTS.md`).
  - The plan already takes "record only" as its default and does not presume the owner's answer.
- **What would satisfy me:**
  - The new `docs/security-deployment.md` section marks `AllowedHosts: "*"` and an empty
    `KnownProxies` as values that must change before the first deploy.
  - The plan names ISO-6 (or the Phase D deploy checklist) as the item that sets them, so the
    hand-off from ISO-2 gate 2 does not end in a document nobody is required to read.
  - If the owner answers O-1 with "set them in ISO-5", the plan is revised and re-checked for
    overlap with F4.

### Checked and found sound

- **Fit.**
  - The Done-when is quoted word for word from refinement plan line 216.
  - ADR 0001 point 6 is quoted exactly.
  - The plan closes ISO-5 and part of GAP-36 without claiming all of it.
  - The owner's request and the ADR acceptance are quoted with their dates.
- **The current state, verified in the code.**
  - `web-config.ts` has no absolute rewrite and no proxy.
  - The quoted test is at lines 149-154.
  - The three callers of `renderWebConfig` are where the plan says (`write-web-config.ts:40`,
    `check-output.ts:461`, `check-content.ts:25`).
  - The site-wide `existingResponse="Replace"` and the site-wide headers are as described.
  - `serve-built.mjs` serves only `out/` and is used only by `website/playwright.config.ts`.
  - There is no apply browser test.
  - The admin seed specs post to the admin API's copy of the contact route.
- **Public API facts.**
  - `PublicRouteGate` answers 404 `not_found` to everything but POST on the two paths, so E-3's
    GET probe can tell the two APIs apart.
  - It refuses to start with any `Auth` section and needs `ConnectionStrings:PublicForms`.
  - `DigitalHub.PublicApi.csproj` has no `UserSecretsId`. The test project shares the admin
    API's, so the local source in 3.4.1 is right.
  - With `Email:Host` empty, nothing is sent and the form is accepted.
  - `CareersEmail` falls back to `Email`.
  - The admin contact list takes `search`, so E-1's inbox check works.
- **Rule design.**
  - The case-sensitive match, the rule placed first with `stopProcessing`, and `appendQueryString`
    (the API ignores query strings) are sound.
  - There is no rule to the admin API.
  - The target is a required build setting that fails closed, with sound rejected alternatives.
    The server-farm option is rejected for a real reason: resolution of a single-label host name.
- **Headers.** `Cache-Control: no-store` for form answers is right. HSTS and CSP Report-Only stay
  inherited, and the public API does not send them by default, so there is no duplication.
- **Architecture.**
  - There are no `api/` code changes and no layering change (A-11, S-1).
  - The website gets no admin code (ADR 0001, isolation).
  - The Studio harness stays the single owner of `DigitalHubContent_E2e`, which avoids a second
    reset path (the rejected alternative is real).
- **Logins and secrets.**
  - The harness creates only the `dh_public_forms` user and its `dh_public_forms_role`
    membership, with the statements of `docs/security-deployment.md:44-47`. It never sees a
    password.
  - In CI the login comes from the workflow-level `FORMS_LOGIN` and `FORMS_PASSWORD`
    (`ci.yml:38-40`), the way the ISO-3 `api` job does it (`ci.yml:74, 97, 130-131`).
  - The connection string names `DigitalHubContent` and is rewritten to `_E2e`, with
    `assertSafeCatalog`, the same pattern as `ConnectionStrings__Content` today.
  - H-1 refuses Windows authentication and the wide logins.
  - Nothing is printed.
  - No migration; section 7 is correct.
- **CI.**
  - Every job that runs `npm run build` in `website/` gets `PUBLIC_FORMS_API_URL`: `website`,
    `website-browser`, and the new `studio` step. `section-compare` and `screenshot-parity` only
    download `website-out`.
  - `ci.yml` has no path filters, so the `studio` job runs on this change.
  - No action, pin, runner, `continue-on-error`, `*_BLOCKING_FROM` or `expected.json` change. No
    gate is weakened, and no new gate is added (P-6).
- **Overlap.**
  - ISO-5 touches nothing under `api/`, so there is no overlap with the F4 change.
  - Draft #60 is only `studio/e2e/redirects.spec.ts`, which ISO-5 does not touch. Adding web
    servers to `playwright.config.ts` does not conflict with it.
  - ISO-4's files are out of scope.
- **Testability.**
  - The W, S and H tests are named and would fail today.
  - The local commands use 42xx ports (4277, 4298) and no Debug .NET.
  - Everything not run locally is marked NOT RUN with its CI job.
  - The negative build check (step 6) proves the setting fails closed.
- **Owner decisions.** Nothing is assumed. O-1 and O-2 are both listed as open. O-2 is now
  answered; see F-4.

Round 1 verdict, kept as a note: CHANGES NEEDED (F-1 to F-4 Major). Round 2 below replaces it.

## Round 2

- Reviewer: plan-reviewer, 22 November 2026.
- Reviewed: `docs/changes/ISO-5/plan.md`, round 2 (893 lines, not committed), in the worktree
  `D:\work\DigitalHub\dh-platform-claude-iso-5`.
- Base: `origin/rebuild/dotnet-platform` is now `aca11b0` (#80). I ran
  `git diff --name-only 266b124 aca11b0`. It lists six files under
  `docs/changes/GAP-11c-deferred/` and `docs/deferred-items.md`, none of them ISO-5's, so the move
  does not affect this change.
- Owner answers recorded in the plan, both given on 22 November 2026 in a Claude Code session:
  - O-2: "Run F4 fix now".
  - O-1: "Set them in ISO-5".

  Both are quoted exactly in section 9, with the question that was asked. O-1 overrides my F-12
  suggestion, and the plan says so.

### Round 1 findings, rechecked

| Finding | Status | Evidence in plan round 2, checked against the code |
|---|---|---|
| F-1 Major, the rule escaping its prefix | **Resolved** | See note 1 below |
| F-2 Major, the CV-too-large page unreachable | **Resolved, with a residual left for Phase D** | See note 2 below |
| F-3 Major, no evidence path for E-1 to E-4 | **Resolved** | See note 3 below |
| F-4 Major, O-2 and the baselines out of date | **Resolved** | See note 4 below |
| F-5 | Resolved | `type="Proxy"` is kept (W-1 item 5). Section 3.3 defines "site-relative" once, and W-1 and S-2 both use it. S-2 includes the `//host/x` and `{HTTP_HOST}/x` targets |
| F-6 | Resolved | `publicApiProcessEnv` is now an allow-list, with a final check that refuses keys starting `ASPNETCORE_` or `DOTNET_` (optional) then `Auth` or `ConnectionStrings`, then `__` or `:`. H-2 covers the `:`, `ASPNETCORE_` and `DOTNET_` forms. H-1 refuses `SSPI`, `yes` and `Authentication` |
| F-7 | Resolved | Section 3.3: an upstream failure gives a 502 `text/plain` and the server keeps serving; it refuses to target itself; hop-by-hop headers are dropped both ways; `X-Forwarded-For` is appended. Tested by S-5 to S-7 on 42xx ports |
| F-8 | Resolved | W-3 is in its own file. Commit c1 adds stubs that throw, so every test file loads and fails on its own assertion |
| F-9 | Resolved | Section 3.1 lists the missing headers on errors IIS or ARR generate, and the forwarded cookies, as Phase D checks. They are also in the risks table and in the new deploy-notes section |
| F-10 | Resolved | The table in 2.4 matches `start-api.ts`: lines 10-17, 26-33, 45, 47-51 and 56-75. Section 1 attributes the order rule correctly, and quotes line 215 as "Merged after ISO-5" |
| F-11 | Resolved | Section 8: if ISO-4 has merged, ISO-4 is reverted first, or in the same step |
| F-12 | Superseded by O-1 | The deploy notes still mark both settings must-set and name ISO-6 for their values |

**Notes on the four Majors:**

1. **F-1, the rule escaping its prefix.**
   - The capture is now `^api/v1/public/([a-z]+)$`. Lower-case letters cannot contain `.`, `/`,
     `\`, `%`, `?` or `#`. So no encoding can turn `{R:1}` into another path, whether IIS matches
     the raw URL or the decoded one.
   - This still fits the owner's words ("/api/v1/public/* ... and nothing else"): it is the same
     prefix, made stricter. Rejecting `(contact|apply)` so the website does not copy the API's
     route list is a real alternative with a sound reason.
   - The test proxy matches the raw path, with no decoding, in section 3.3.
   - W-1 item 7 and S-3 list every case I raised: `..%2F`, `../`, `%2e%2e`, `%3F`, `%23`, `%252e`,
     `%5C`, `\`, a trailing `/`, the empty word, and upper case.
   - E-3 adds `..%2F..%2Fauth%2Flogin` and `contact%3Fx`. I confirmed in round 1 that a WHATWG
     parser leaves `%2F` and `%3F` alone. The plan states, and is right, that Playwright cannot send
     `%2e%2e` unchanged, so that case is covered by W-1 and S-3.
   - `allowDoubleEscaping="false"` is written explicitly and W-2 asserts it.
   - The IIS behaviour is restated as a residual for ISO-6. `useOriginalURLEncoding` is listed in
     the deploy notes.
2. **F-2, the CV-too-large page.**
   - The IIS limit is now 10,616,832 bytes, twice `CvFile.BodyLimit`.
   - The API refuses at once from `Content-Length` (`RequestBodyLimit.cs:29-31`), before reading
     the body. Both form routes carry the attribute (`PublicApplyController.cs:17`,
     `PublicContactController.cs:25`). So a body between the two limits reaches the API's own 413
     page.
   - New risk from doubling: none found.
     - Today, with no location block, the IIS default of 30,000,000 bytes applies. 10 MiB is still
       a third of that.
     - A large declared body is refused by the API from its header. A chunked body is cut off at
       5.3 MB by `LimitedReadStream`, so what is read and forwarded is capped either way.
     - The apply rate limits (10 an hour per IP) and the contact limit are unchanged.
     - Whether ARR stages request bodies in memory or streams them is an IIS fact that cannot be
       tested here.
   - The early-413 connection-reset risk is listed for Phase D (risks table), which is the honest
     place for it.
   - W-2 asserts `5308416 < L ≤ 10616832`.
   - The 404.13 answer above 10 MiB is a stated residual, with the follow-up F-ISO5-1 left for the
     owner. It is not assumed to be fixed.
3. **F-3, the evidence path for E-1 to E-4.**
   - Section 5.3 uses a conditional gate 2 with merge conditions M-a to M-g on the PR-head CI. That
     is the ISO-2 precedent: `docs/changes/ISO-2/delivery-approval.md:150`, "Merge conditions
     (PR-head CI on the final head; the owner squash-merges)", M1 to M8. It needs no new owner
     question.
   - The coverage rows for contact, apply and routing stay "Pending CI".
   - No separate red run of E-1 to E-4 is acceptable. On c1 the harness cannot start, so the E
     tests would fail for the wrong reason, which is what F-8 objects to. A CI red run would need a
     push before gate 2, which `docs/changes/README.md` does not allow. P-4 rests on the W, S, H and
     D tests, each red on c1 for its stated reason, and between them they cover every unit the E
     tests combine.
4. **F-4, O-2 and the baselines.**
   - O-2 is quoted exactly. DEP-1 now reads "met when `change/log-forging-f4` has merged".
   - Section 5.0 orders the work: wait for F4; then a local-only rebase; re-check the overlap
     against F4's merged squash commit and the open pull requests; re-take every baseline from the
     post-F4 `push` run, with its run id and a sha256 of the sorted test names. The hard-coded
     totals are gone; M-a to M-d compare against section 5.0.
   - The only shared file, `api/src/DigitalHub.PublicApi/Program.cs`, is named in 2.6 and 4.1.
     ISO-5 changes lines 48-53 and F4 changes lines 24-26 and 137. ISO-5 edits the file only after
     F4 has merged, which keeps the rule "Parallel changes must change different files".
   - I checked `InfrastructureParityTests`. It compares only the six files it names, so a new
     `DeploymentSettings.cs` does not trip it.

### The O-1 design (section 3.5, D-1 to D-7, E-4), checked

- **Strict by default.**
  - The ASP.NET Core default host builder turns a missing `AllowedHosts` into `*`. So "required"
    has to be enforced in code, and it is.
  - `DeploymentSettings` is strict everywhere except `Development` and `Testing`. That includes an
    unset environment and typos such as `Prod`. Making it strict in `Production` only is correctly
    rejected, because a typo would fall back to `*`.
  - Values that are blank, contain `*`, or are not IP addresses stop the API at startup. The
    message names the key, never the value, so it fails closed (P-5).
- **No invented values.**
  - The tests use only `forms.test.invalid` and `127.0.0.1`.
  - `appsettings.json` loses both keys.
  - The only `*` is in the new `appsettings.Development.json` and in `PublicApiFactory` (`Testing`).
  - D-7 pins both files.
- **Existing tests keep working.**
  - `PublicContactTests.cs:181` sets `KnownProxies:0` under `Testing`, and
    `PublicApiIsolationTests.cs:219` uses `Development`. Both are lenient, so neither is affected.
  - No test in `DigitalHub.PublicApi.Tests` uses `Production`.
  - M-b checks that the admin suite's total and name hash are unchanged.
- **The e2e harness.**
  - The public API runs as `Production` with `AllowedHosts=127.0.0.1` and `KnownProxies=127.0.0.1`,
    so the strict path is exercised for real.
  - Proxied requests keep `Host: 127.0.0.1:<port>`. Host filtering ignores the port, so E-1 and
    E-2 get through.
  - E-4 checks the refusal directly.
- **D-1 to D-7** each fail today for a stated reason, as the plan claims: the stub throws, the API
  starts with `*`, or the old keys are still present. D-5 checks the 400 from host filtering and
  the 404 from the gate without touching a database.

### New findings (round 2)

#### R2-1 (Minor): E-4's `localhost` request may not reach the server for reasons that have nothing to do with hosts

Section 5.1, E-4.

- **What is wrong.** The public API binds only to `127.0.0.1`. A request to
  `http://localhost:<port>/x` can resolve to `::1` first on the CI runner. It would then be refused
  at the connection, which fails the test or makes it flaky, not the 400 from host filtering it is
  meant to show.
- **What would satisfy me, for the developer to settle in the spec:** send to
  `http://127.0.0.1:<port>/x` with an explicit `Host: localhost` header, using Node's `http` module
  if Playwright's request API will not override `Host`. Then assert the 400 and the 404 as planned.
  This does not need another plan round.

#### R2-2 (Minor): the red run for the D tests has no named fallback

Sections 5.2, step 15, and 5.3.

- **What is wrong.** Step 15 says the D tests are NOT RUN if Windows Application Control blocks
  them, "covered by the CI `api` job". But section 5.3 rules out a push before gate 2. So if the
  block applies, nobody would see D-1 to D-7 red before the fix, and S-3 asks for that for a
  security hardening.
- **What would satisfy me:** ISO-3 had the same problem and solved it with a control run by the
  orchestrator (`docs/changes/ISO-3/test-report.md:174`). The developer or the orchestrator shows
  the red run of c1 the same way, and the tester quotes it. Otherwise implementation.md records
  plainly that the red run is missing, for gate 2 to weigh.

#### R2-3 (Minor): naming and a comment that will no longer be true

Section 3.5.

- **What is wrong.**
  - `DeploymentSettings.KnownProxies(...)` also has to check `AllowedHosts`. The name hides that,
    and the plan does not say which call checks the hosts.
  - `PublicContactTests.cs:188` says "The production default: `ForwardedHeaders:KnownProxies` is
    empty". After ISO-5 that is no longer true; it is only the `Testing` behaviour.
- **What would satisfy me, for the developer:** a name, or one line in the plan or
  implementation.md, that says the one startup call checks both settings. The comment changes to
  "The Testing and Development behaviour". Editing that comment is not a test change, so P-6 is
  not involved.

### Checked and found sound in round 2

- **Fit.**
  - The Done-when (refinement plan line 216) and ADR 0001 point 6 are still quoted word for word.
  - The owner's two answers are quoted exactly, with the question and the date.
  - Bringing O-1 into scope is explained under B-8 (section 3.6): without it, a Production public
    API behind the new rule would accept any host.
- **Scope.**
  - The `api/` edits are limited to the public API: `Program.cs` lines 48-53,
    `DeploymentSettings.cs` (new), `appsettings.json`, `appsettings.Development.json` (new),
    `PublicApiFactory.cs`, and `DeploymentSettingsTests.cs` (new).
  - No admin API, `DigitalHub.Forms` or migration changes.
  - No file is shared with draft #60.
- **Gates.**
  - No gate, pin, runner, `continue-on-error`, `*_BLOCKING_FROM` or `expected.json` change.
  - W-1 is stricter than the test it replaces and keeps all of that test's patterns (P-6).
- **Security.**
  - There is still no route to the admin API.
  - The proxy model is loopback-only, cannot target itself, and has its target fixed at startup.
  - The e2e public API runs as `dh_public_forms` only, from an allow-listed environment.
  - No secrets, no new dependencies, no migration.
- **Commands.** Exact, in Release, on 42xx ports. Everything not run locally is marked NOT RUN
  with the CI job that covers it.
- **Rollback and risks.** Specific, including the ISO-4 order and the strict settings stopping a
  deploy that forgot them, which is intended.

None of R2-1 to R2-3 needs a change to the design. The developer can settle each one within the
approved plan and record it in implementation.md. Gate 1 still waits for DEP-1: it can approve
only after `change/log-forging-f4` has merged, and then the work follows section 5.0.

Verdict: APPROVED
