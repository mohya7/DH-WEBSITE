# ISO-6 plan review

## Round 1

Reviewer: plan-reviewer, 3 December 2026. Plan reviewed: `docs/changes/ISO-6/plan.md`, round 1
(untracked in the worktree on `change/ISO-6` at `fa0ecfb`). Read first: `docs/changes/README.md`,
`AGENTS.md`, `ENGINEERING_STANDARDS.md` (P-5, O-13, A-14, section 3), `docs/PROJECT_PROFILE.md`,
`docs/quality/refinement-plan-2026-10-28.md` (lines 16, 28-30, 113, 196-217, 286),
`docs/adr/0001-split-public-forms-api.md`, and ISO-4's `plan.md` 4.1 and `plan-approval.md`
C-6 to C-13.

### Findings, most severe first

**F-1. Major. Section 3.1, "What counts as an answer", rule "Refused by the website", and W-R, W-X,
W-H, W-E. The pass rule cannot tell the website's refusal from the admin API's host-filtering
refusal, so it misses the leak ADR 0001 point 6 forbids. It is also looser than GAP-37's Done
when.**

- GAP-37 (refinement plan line 113): "The exposure test proves every non-public route returns
  **404** through the website's domain". The plan accepts "status 400 or 404; `Content-Type` that
  is not JSON; no `"code"` in the body".
- ASP.NET Core's `HostFilteringMiddleware` refuses a host not in `AllowedHosts` with 400,
  `Content-Type: text/html`, and the body "Bad Request - Invalid Hostname". That body has no
  `"code"` and is not JSON. The plan itself expects this answer: S-4 ("Status 400, 404 or 421")
  and R-4 row 4 ("400, ISO-4 host filtering").
- So a website `web.config` that proxies `/api/*` (or everything) to the admin API with
  `preserveHostHeader` passes W-R, W-X and W-H. The admin API refuses the website host with that
  HTML 400, and the test reports "safe". This is the configuration mistake ADR 0001 "Rejected"
  names ("One configuration mistake exposes every Studio route on the website's domain"). ISO-4's
  host filtering is then the only barrier, and the exposure test cannot see that the second one
  is gone.
- T-2's three leak cases (401 JSON, 200 JSON, 200 HTML) do not include it. The "good Studio"
  stand-in already emits a bare 400 for a foreign `Host`, so the shape is known to the plan.
- **What would satisfy me:** the W rules require 404 as GAP-37 says. Where a 400 is expected on
  purpose (for example a path form that IIS or http.sys refuses before routing), it is listed per
  probe with its reason, and a 400 whose body carries the host-filtering text fails. Add a T-2
  case: the website stand-in answers 400 `text/html` "Bad Request - Invalid Hostname" for an
  admin route, and `ok` is false. If the architect keeps any 400, the plan quotes GAP-37 and
  explains the departure for the tech lead.

**F-2. Major. Coverage row 1 ("runs unchanged against real servers") against section 10's risk
rows "W-H assumes separate servers" and "On IIS, the website answers PUT, PATCH or DELETE ... with
405".**

- The owner chose "the exposure-test script that takes the two host names" so that part 2 runs it
  against the servers. The plan claims it "runs unchanged against real servers".
- The risks table says two judging rules may change in part 2: W-H fails by design on a shared IIS
  server ("part 2 decides W-H's rule then"), and W-R may fail on IIS's 405 for `PUT`, `PATCH` and
  `DELETE` on a missing static path ("Part 2 settles the rule from the live evidence"). Then part 2
  has to edit the script. That contradicts row 1, and the risk rows do not cure it.
- **What would satisfy me:** either make both rules choices the runner states, recorded in the
  output and tested now (for example a layout option `separate|shared` that changes W-H, and an
  explicit, tested rule for 405 on non-GET admin routes that still fails on any JSON or `code`
  body). Or reword coverage row 1 and section 3.1 to say exactly which rules may be revised in part
  2, with review, and so what "unchanged" covers. The first option is what the owner asked for.

**F-3. Major. Section 3.1, usage errors (exit 2), and T-11. An empty or unreadable route list
passes vacuously (P-5, fail closed).**

- `--routes <file>` defaults to `admin-routes.json`. Nothing says what happens if the file is
  missing, is not JSON, is not an array of `{ method, template }`, or is `[]`. With `[]`, W-R sends
  nothing, and every other group can pass: exit 0 with no admin route probed. The plan's
  "does not pass vacuously" argument (after the probe table) covers a website that is down, not an
  empty list.
- In Phase D, a wrong `--routes` path or a stale copy on the runner would give a false "safe".
- **What would satisfy me:** a missing, unreadable, malformed or empty route list, or an entry with
  a bad method or a leading `/`, is a usage error, exit 2, before any request. T-11 gains those
  cases, and the case count and the 5.2 totals are updated.

**F-4. Minor. Section 5.2 check 1. The Vite check would give a false stop.**

- The command `grep -rn "\.localhost" node_modules/vite/dist/node/*.js | head -5` looks only at the
  top-level files. In Vite 8.3.5 the rule is in `dist/node/chunks/node.js`. Run read-only against
  ISO-4's installed copy:

  ```
  $ cd /d/work/DigitalHub/dh-platform-claude-iso-4/studio && grep -rn "\.localhost" node_modules/vite/dist/node/*.js | head -5; echo "exit=$?"
  exit=0                       (no lines)
  $ grep -rln "\.localhost" node_modules/vite/dist/node/
  .../node_modules/vite/dist/node/chunks/node.js
  .../node_modules/vite/dist/node/index.d.ts
  $ grep -n -o ".\{0,40\}\.localhost.\{0,40\}" node_modules/vite/dist/node/chunks/node.js | head -3
  16943:e === "localhost" || hostname.endsWith(".localhost")) return true;
  ```

  So the claim in 2.5 is right, and the plan's command prints nothing, which the plan treats as a
  stop.
- **What would satisfy me:** `grep -rn 'endsWith(".localhost")' node_modules/vite/dist/node/`, or
  an equivalent that searches `chunks/`, with the expected line.

**F-5. Minor. Section 3.3, the launcher's step 4. `vite preview` needs `VITE_PUBLIC_SITE_URL` too.**

- `studio/vite.config.ts:19` calls `parseSiteUrl(loadEnv(mode, studioRoot, "VITE_")[siteUrlVariable])`
  on every config load, `vite preview` included. The plan sets `VITE_PUBLIC_SITE_URL` only for the
  build (step 2) and lists only `DH_API_URL` for preview.
- **What would satisfy me:** the preview process's environment is stated in full and includes
  `VITE_PUBLIC_SITE_URL`; L-1 or a new case asserts it.

**F-6. Minor. Sections 5.0 step 3 and 5.3 M-e. The C-10 rebase names the wrong upstream after the
local rebase.**

- After step 3 rebases ISO-6 onto `change/ISO-4`'s c4, ISO-6 no longer sits on `fa0ecfb`. When
  ISO-4 is later squash-merged as `<S>`, C-10's form is `git rebase --onto <S> <the ISO-4 commit
  ISO-6 sits on> change/ISO-6`. M-e says only "rebased with `--onto` (C-10)", and the only concrete
  upstream in the plan is `fa0ecfb`, which would replay ISO-4's commits.
- **What would satisfy me:** M-e names the upstream as the ISO-4 commit recorded at step 3, quoted
  with its SHA, and the step-3 record keeps that SHA for later.

**F-7. Minor. Section 5.0 step 4, c6, against `AGENTS.md` "Parallel changes must change different
files".**

- C-11's two conditions hold once ISO-4's c4 exists. But ISO-4 still has its test and delivery
  loops ahead, and a fix there may edit `docs/security-deployment.md` (it is in ISO-4's 4.1) while
  ISO-6's c6 edits the same file.
- **What would satisfy me:** c6 waits for ISO-4's gate 2 (or its merge), or step 1's
  `git diff --name-only` check is run again before c6, and a change in ISO-4's copy of that file
  is a stop.

**F-8. Minor. Sections 3.3 and 9. What the owner gets from the simulation, and `_E2e` for the
owner's use.**

- The GAP-37 honesty is sound (see "Checked and sound"). These are smaller gaps in what the owner
  asked for ("simulating two seaprated servers"):
  - The fidelity list omits that the admin API runs as `Development`, not `Production` as on the
    server.
  - W-H and W-E cannot fail on the simulation: `serve-built.mjs` ignores `Host`
    (`website/tools/serve-built.mjs`, the whole handler), so R-2's pass on those groups proves
    nothing locally. `implementation.md` should say which groups discriminate locally and which
    pass by construction.
  - O-step 1 is the owner looking at the simulation, which `AGENTS.md` calls manual review
    ("Manual review: DigitalHubContent_Studio"). The plan's reasons for `_E2e` are real, but the
    one-writer guard (orchestrator confirmation before R-1) covers only the developer's runs. An
    owner start from `deploy/README.md` drops `_E2e` with `ROLLBACK IMMEDIATE` (copied from
    `start-api.ts:27-33`) under any running end-to-end session, and any later e2e run wipes the
    owner's session.
- **What would satisfy me:** add `Development` to the fidelity list; label the non-discriminating
  local groups; `deploy/README.md` states that the simulation resets and owns `_E2e`, must not run
  while any end-to-end run is in progress, and that its data is disposable; the plan records the
  `_E2e`-for-owner-viewing choice against the `_Studio` rule explicitly, for the tech lead.

**F-9. Minor. Section 3.3 "Rejected: Changing env.ts or start-api.ts". The reason given for
copying the destructive reset does not hold at c5.**

- `start-api.ts` is not in ISO-4's 4.1 (ISO-4 `plan.md` 4.1 lists only `env.ts`, `studio.spec.ts`,
  `paging.spec.ts` and `admin-host.spec.ts` under `studio/e2e`), and `start.ts` is written at c5,
  after the rebase, when C-11 no longer applies. Sharing the reset would still change the e2e
  harness, which the plan keeps out of scope, so the choice may stand, but the stated reason is
  wrong.
- The copy is a second `DROP DATABASE` path. L-2 guards `simulationEnv`, not the SQL the
  launcher sends.
- **What would satisfy me:** correct the reason; and either a test that the launcher's reset
  targets only `e2eCatalog` (for example the SQL is built by a pure function in `sim-env.ts` that
  L-2 also exercises), or a line that `assertSafeCatalog(e2eCatalog)` runs immediately before the
  reset, as `start-api.ts:7` does.

**F-10. Minor. Section 5.1, fixed ports 4271-4279 in a unit test.**

- They are in the 42xx range and clash with nothing tracked (`git grep` below finds only
  `e2eForms.test.ts:121`, which sets `4277` as a string and listens on nothing). But open PR #89,
  "GAP-LOCAL-PORTS: Let local test runs find free ports", moves local tests away from fixed ports.
  Since the script takes `--*-connect`, the stand-ins can listen on port 0 and pass the port in.
  The "no listener" port can be one obtained and closed by the test.
- **What would satisfy me:** port 0 for the stand-ins, or a sentence on why fixed ports are kept
  against #89's direction.

**F-11. Minor. Section 3.2, X-1 is a blocking drift check landed ahead of GAP-23.**

- X-1 fails CI on any new admin route until `admin-routes.json` is updated. Every G3 change that
  adds a route after ISO-6 merges must update a file it did not plan for. B-3 (rebase before
  review) keeps the integration branch green, so this is not a broken base, but it is a
  narrower GAP-23 gate without the report week section 3 of the standard gives a new gate.
- **What would satisfy me:** the plan says that X-1 is a regression test for this script's input,
  not the GAP-23 gate, and names the effect on G3 changes; the tech lead rules on whether a report
  week applies. The plan's hand-off to GAP-23 (3.2, 4.2) is otherwise sound.

**F-12. Minor. Section 1, "Left open". Part 2 has no change id.**

- `docs/changes/README.md`: one folder per change, named by the item. Part 1 uses `ISO-6`. Part 2
  needs its own id and folder (for example `ISO-6b`) so its records do not overwrite these.
- **What would satisfy me:** name part 2's id in sections 1, 4.2 and 11.

### Checked and sound

Commands were run read-only on 3 December 2026; anything else is NOT RUN.

- **Fit.** Item text and both Done-when quotes match the refinement plan word for word (line 217:
  "From outside the list, the Studio host does not answer; through the website's domain only the
  two forms answer"; line 113, quoted above). The owner's three answers are quoted exactly as the
  brief gives them, with date and question.
- **Honesty against GAP-37.** Part 1 closes nothing; GAP-37 and ISO-6 are "Moved: ISO-6 part 2,
  Phase D"; the gate is labelled a stand-in that "is **not** GAP-37 evidence"; O-13 is left open
  and nothing assumes its answer; the allow-list templates stay off (A-1, A-2). This follows the
  owner's "Mark the live run as open for Phase D".
- **Owner decisions.** None is assumed. "None new" holds: O-13 is not asked again and nothing is
  applied; the owner steps (hosts file, the `dh_public_forms` login) are system or secret steps,
  correctly left to the owner.
- **Secrets and addresses.** No address is committed (A-2 forbids IPv4 and IPv6 literals and
  `0.0.0.0/0`); the templates hold placeholders; the only password is the committed e2e test one
  (`studio/e2e/env.ts:10`); the script sends no `Authorization`, `Cookie` or `X-Build-Token`
  (T-9). `https://digitalhub.com.eg` in the launcher is the public domain already in
  `studio/e2e/start-website.ts:18`, not a secret.
- **Writes nothing.** The only anonymous admin routes are `auth/login`, `auth/refresh`,
  `auth/logout`, `build/content` and `/health`
  (`grep -rn -A3 "AllowAnonymous" api/src/DigitalHub.Api`), so W-R's `{}` bodies cannot create
  data; the contact `{}` stops at `validation_failed` (`PublicContactStore.cs:60-66`), and the
  apply JSON stops at `!request.HasFormContentType` (`ApplicationIntake.cs:20-21`).
- **Code claims in 2.2 hold:** `PublicRouteGate.cs` (POST on the two paths only, else 404
  `not_found`); the admin `OnChallenge` with `HandleResponse()` and `unauthorized`
  (`Program.cs:226-231`); `MapHealthChecks("/health"` (`Program.cs:299`); `BuildContentController`
  401 `Problem`; `data-code` in `ApplyPage.cs:10`; `rate_limited` in the public API
  (`PublicApi/Program.cs:85`); `GET api/v1/contact-requests?search=` exists
  (`AdminControllers.cs:124-129`) for R-7. `site-url.ts` accepts `http` only for `localhost` and
  `127.0.0.1`, so the `https://digitalhub.com.eg` build choice is forced.
- **Case handling.** The website rule is `<match url="^api/v1/public/([a-z]+)$" ignoreCase="false" />`
  (`website/src/iis/web-config.ts:225`), so W-X's `POST /API/v1/public/contact` is refused by the
  website on IIS too; the Node model honours `ignoreCase` (`public-forms-proxy.mjs:69,76`).
- **L-1 and L-2 are satisfiable with `env.ts` unedited.** `toE2eCatalog` rewrites a
  `DigitalHubContent` name to `_E2e` and throws "must name DigitalHubContent." on
  `DigitalHubContent_Test` with no connection-string text (`env.ts:226-250`).
- **Vite allows `*.localhost`.** Vite 8.3.5, `chunks/node.js:16943` (F-4 above), so 2.5's claim
  holds.
- **Ports and databases.** 4261-4266 and 4271-4279 are Claude Code 42xx and clash with no tracked
  listener (`git grep -n -E "\b42(6[0-9]|7[0-9])\b" -- ':!docs'` finds only the common-passwords
  list and `e2eForms.test.ts:121-125`); ISO-4 uses 4291-4294. Only `DigitalHubContent_E2e` is
  written, behind `assertSafeCatalog`; `DigitalHubContent` and `_Studio` are never touched; the
  e2e local runs and `_Test` runs wait for the orchestrator's one-writer confirmation.
- **Ignored outputs.** `git check-ignore -v artifacts/two-hosts/x studio/dist/x website/out/x`
  matches `.gitignore:10 artifacts/`, `:16 dist/`, `:21 out/`.
- **Ordering against ISO-4.** c1 and c2 touch only new files plus `studio/tsconfig.node.json`,
  which is not in ISO-4's 4.1; `env.ts` is imported and not edited (C-11's `env.ts` check holds);
  the doc edit is last and after the rebase (C-11, subject to F-7); ISO-4 merges first on another
  day with its M-e quoted (C-12); rollback reverts ISO-6 first (C-10). `deploy/` does not exist
  (`ls deploy`: "No such file or directory"); the base `f3af2dc` is the tip of
  `origin/rebuild/dotnet-platform` (`git merge-base --is-ancestor` true, no commits after it).
  No open pull request touches a 4.1 file (`gh pr list --state open`: #90, #89, #88, #60; #89's
  files are under `.github/security/`, `website/scripts` and `website/test`).
- **Testability.** Red tests come first (c1, c3) with an expected-state table per commit; stubs
  make each red test fail on its own assertion; T-6 and T-8 have controls; R-3, R-5 and R-6 are
  negative controls on the real stack. The counts add up: 31 Vitest cases, 124 + 31 = 155 (124 is
  ISO-5's recorded `Tests 124 passed (124)`, `ISO-5/test-report.md:86`), admin 636 + 1 = 637 (C-6).
  .NET commands are Release.
- **Typecheck.** `studio/tsconfig.node.json` is `composite: true` and lists outside files
  explicitly, so the `include` addition is needed; `.d.mts` beside `.mjs` follows
  `website/tools/public-forms-proxy.d.mts`.
- **Quality gates.** No gate, guard, baseline or test is weakened; no dependency or lockfile
  changes; no migration (the launcher applies the existing ones to `_E2e`, as `start-api.ts`
  does).
- **Rejected alternatives** are real (a .NET test project, status-only rules, `curl --resolve`,
  `_Studio`, editing `env.ts`), apart from the reason in F-9.
- **Rollback** is specific and correct (revert; ISO-6 before ISO-4).

NOT RUN: no test, build or script was run; the plan creates none yet. Vite's rule was read from
ISO-4's installed `node_modules`, not from this worktree's (not installed).

Verdict: CHANGES NEEDED

## Round 2

Reviewer: plan-reviewer, 3 December 2026. Plan reviewed: `docs/changes/ISO-6/plan.md`, round 2
(untracked in the worktree on `change/ISO-6` at `fa0ecfb`; `git status --short` shows only
`?? docs/changes/ISO-6/`). Read again: `docs/changes/README.md`, `AGENTS.md`,
`ENGINEERING_STANDARDS.md` (P-4 to P-7, B-8, S-3), `docs/PROJECT_PROFILE.md`, the refinement plan
lines 113 and 217, ADR 0001. ISO-4's round 2 is read as committed on `change/ISO-4`: `2307e99`
("ISO-4: Plan, round 2": `plan.md`, `plan-review.md` Round 2 and `plan-approval.md` Round 2,
both `Verdict: APPROVED`), and `5a965d0` (c3b, "ISO-4: Accept the routing's 405 for the removed
form paths in H-3").

No Blocker and no Major. Every round 1 finding is settled in the terms round 1 asked for, and the
new material (S-5, the three runner options, `--reset-e2e`, ISO-6b, TL-1 to TL-3) does not open a
default-path false "safe". The five Minors below are each one line a gate 1 condition can carry.
Finding ids are `R2-F<n>`, so they do not clash with round 1's F-1 to F-12 or with the probe
groups F-1 to F-4.

### Findings, most severe first

**R2-F1. Minor. Sections 3.2, 5.1 X-1 and T-13. As written, X-1 and T-13 cannot both be green
at c4: `/health` has a leading slash, and no sort order is named.**

- X-1 writes "every `RouteEndpoint`" from `EndpointDataSource` as it finds it. `/health` is mapped
  with a leading slash (`api/src/DigitalHub.Api/Program.cs:299`, `app.MapHealthChecks("/health", ...)`),
  so its `RoutePattern.RawText` is `/health` (inferred from the mapping and from H-1's need to
  trim, below; not printed from a running host). `parseArgs` and T-13 refuse a template that starts
  with `/` (3.1, T-11 case 16, T-13). The c4 file "from the X-1 failure message" would then fail
  T-13, or a trimmed file would fail X-1.
- ISO-4's H-1, which 3.2 cites as the model, does trim: `git show 5a965d0:api/tests/DigitalHub.Api.Tests/AdminHostTests.cs`,
  line 52, `(endpoint.RoutePattern.RawText ?? "").Trim('/')`. The plan does not say X-1 does.
- X-1 sorts "by template, then method" in C#, and T-13 asserts "is sorted" in JavaScript. With
  `{`, `*` and mixed case in templates, a culture-aware C# sort and a code-unit JS sort can
  disagree.
- Checked: there is no sixth verb. `grep -rn "HttpHead\|HttpOptions\|AcceptVerbs\|MapMethods\|MapFallback\|HttpPatch" api/src/DigitalHub.Api`
  prints nothing (`echo exit=$?` gives `exit=1`). T-13's `api/v1/settings` is a literal
  template (`AdminControllers.cs:56`, `[Route("api/v1/settings")]`).
- **What would satisfy me (one line):** X-1 renders each template as H-1 does,
  `RawText.Trim('/')`, and sorts with `StringComparer.Ordinal` (template, then method); T-13
  checks the order by UTF-16 code-unit comparison.

**R2-F2. Minor. Section 3.1, "Why 405 is an option, and positive"; section 3.5 row 4. The "empty
body against non-empty HTML" signature does not survive the website's IIS configuration. The
option is still safe, but for a different reason.**

- Outside `api/v1/public`, the website's IIS site has
  `<httpErrors errorMode="Custom" existingResponse="Replace">` (`website/src/iis/web-config.ts:306`).
  `PassThrough` is set only in the `api/v1/public` location (`:235-242`). If a misconfiguration
  forwarded an admin route through ARR, IIS would replace the upstream error body with its own
  page. An admin routing 405 would then reach the runner as a non-empty HTML 405, the "website
  signature". The admin host-filtering 400 would arrive as IIS's 400 page, without
  `Bad Request - Invalid Hostname`. This is IIS behaviour I have not seen run here (no IIS),
  NOT RUN.
- What actually keeps `--website-405 accept` safe is that an anonymous request never gets the
  admin API's 405. The fallback policy answers 401 before the routing 405 runs: ISO-4's evidence
  `H-3: ... anonymous contact -> 401; anonymous apply -> 401` (ISO-4 `plan.md` 2.8 at `2307e99`).
  A forwarded 401 fails W-R under every option, and so does any 400.
- Row 4 of the runbook says a failure "whose reason names the admin API's host-filtering answer"
  means a forward. On IIS that text would usually be replaced, so a plain 400 on W-R or W-X is
  the sign.
- **What would satisfy me (one line):** 3.1 gives the anonymous-401 reason, with the ISO-4
  evidence, as the basis of the 405 option, and calls the empty-body test a stand-in check only.
  3.5 row 4 says that any 400 on a W-R or W-X probe, with or without the host-filtering text, is
  to be read as a possible forward.

**R2-F3. Minor. Sections 3.1 ("The departure from GAP-37 is the runner's stated choice ...
explain it to the tech lead") and 3.5 step 3; TL-3. Closing GAP-37 with `--website-405 accept`
departs from an owner-set Done when.**

- GAP-37's Done when ("returns **404** through the website's domain", refinement plan line 113)
  is in the owner's reviewed plan. In ISO-6b, closing GAP-37 on a run that accepted a 405 would
  be an exception to it. Under P-7 and `docs/changes/README.md`, only the owner decides an
  exception, quoted, with a D-NNN entry. 3.1 and 3.5 ask only for "the reason" in the record and
  ISO-6b's tech lead.
- TL-3's closing sentence ("If the tech lead finds that either needs the owner, the verdict is
  BLOCKED ON OWNER") leaves room for this, so it is not a bypass in part 1, where both options
  default to strict and nothing is closed.
- `--foreign-host-400 accept` concerns W-H and W-E. Those probes send another host or none, so
  they do not go through the website's domain in GAP-37's sense, and I accept the plan's reading
  there.
- **What would satisfy me (one line):** 3.1 and 3.5 say that if ISO-6b closes GAP-37 on a run
  with `--website-405 accept`, it needs the owner's words and a D-NNN entry (P-7), not only its
  own gate 1.

**R2-F4. Minor. Section 5.0, c1 stubs. The stub list leaves out two exports the tests import, so
the c1 state table cannot hold as written.**

- c1's stubs name `parseArgs`, `runExposure`, the gate "listens and forwards nothing",
  `simulationEnv`, `e2eResetSql` and `parseLauncherArgs`. T-12 calls `fillTemplate` (3.1 lists it
  among the exports), and no `fillTemplate` stub is named. 5.1 says the gate exports `startGate`,
  which returns the bound port for G-1 to G-3; the c1 row says the gate stub "listens", so that
  half is probably meant, but it is not stated.
- An ESM named import of a missing export fails when the module links. The whole test file would
  then error at c1, and the 5.0 table's green controls (T-6 and T-8 "no listener passes", A-1)
  would be red. The rule that "each red test fails on its own assertion" (P-4) would not hold.
- 5.0 puts "the `.d.mts`" in c2, but 5.2 check 2 runs `npx tsc -b` on c1. The test file's
  imports of `.mjs` modules have no declarations at c1, so that check has nothing to pass on.
- **What would satisfy me (one line):** the c1 stubs export every name the test file imports,
  `fillTemplate` (returning `""`) and `startGate` included, and the two `.d.mts` files that
  declare them are in c1, not c2.

**R2-F5. Minor. Text drift a developer could follow literally.**

- 12, F-3 row: "T-11 gains seven route-list cases and two option-value cases (6 to 15)". 5.1
  lists three option-value cases (`--layout`, `--website-405`, `--foreign-host-400`) and 16 cases
  in all. The 16 and the 58 total are right; the log is not.
- 3.5 step 3, the `deploy/README.md` row in 4.1 and coverage row 1 name only `--layout` and
  `--website-405`. They leave out `--foreign-host-400`, which the 3.1 table and T-16 add.
- G-3 tests "a non-loopback `--listen-address`", but the gate's interface in 3.3 is
  `--listen <port> --target <port> --allow ...`, with no address option.
- T-16 covers W-H only. No case shows W-E's 400 under `refuse` and `accept`, although 3.1 applies
  the option to both. T-16 case b's "every W-R probe in the same run still got 404" is right, but
  W-X is not asserted.
- 2.6 cites the fallback policy at `Program.cs:229-230`. That is the numbering at ISO-4's
  `5a965d0`; at this worktree's `f3af2dc` it is `:242-243`. Say which tree.
- The header and 2.4/2.6 call ISO-4's round 2 records "uncommitted". They are committed at
  `2307e99`, c3b is `5a965d0`, and ISO-4's C-14 puts a records commit before c3b. "ISO-4's c4"
  still means its last code commit, so nothing changes in substance.
- 3.1 "Cost per run" and 3.5 row 5 say one contact submission and one `build-content` request.
  Under `--layout shared`, W-H's `GET /api/v1/build/content` also reaches the admin API, and on a
  pre-ISO-4 Studio entry S-5's contact POST reaches the old handler's limiter.
- **What would satisfy me (one line):** correct these seven places. None changes a rule or a
  count.

### Round 1 findings: settled

| Finding | Settled? | Where, and what I checked |
|---|---|---|
| F-1 (Major) | Yes | 3.1 splits the rule. W-R and W-X accept **only 404** (plus the opt-in 405, R2-F2), and any 400 fails. W-H and W-E refuse any 400 by default. T-2 case 4 is the host-filtering page. I checked 2.6's walk of every W-X path against `website/tools/serve-built.mjs:12-27`: `..%2F` decodes to `out/api/auth/login`, which is inside `out`, so neither the 403 at line 20 nor the 400 at line 15 fires. `//api/v1/settings` parses `api` as the host. Every path ends at the 404 at line 26. So a strict 404 costs nothing locally, as the plan says. The `--foreign-host-400 accept` departure is stated, and its residual is printed and put to TL-3, as I asked for "if the architect keeps any 400" |
| F-2 (Major) | Yes, first option | `--layout` and `--website-405` (and `--foreign-host-400`) are runner options with strict defaults, printed on the `rules:` line and tested now (T-14, T-15, T-16). "As committed" is defined: an unforeseen shape fails closed and goes back through review, not a script edit. The two deferring risk rows are gone. The rejected "absence" rule for 405 is a real alternative, rejected for a real reason |
| F-3 (Major) | Yes | `parseArgs` reads and checks the route list before any request. T-11 has 7 route-list cases, and T-17 proves exit 2 with nothing sent. The non-route cases pass a valid one-entry list, so before c4 they fail for their own reason |
| F-4 | Yes | Ran read-only against ISO-4's install: `cd .../dh-platform-claude-iso-4/studio && grep -rn 'endsWith(".localhost")' node_modules/vite/dist/node/`, exit 0, one line: `node_modules/vite/dist/node/chunks/node.js:16943: if (hostname === "localhost" \|\| hostname.endsWith(".localhost")) return true;`. That is the plan's expected line |
| F-5 | Yes | 3.3 step 4 gives the preview environment in full, and L-1 asserts it. Also checked: `vite preview` uses `server.proxy` when `preview.proxy` is unset (`chunks/node.js:35765`, `proxy: preview?.proxy ?? server.proxy`), so the `/api` proxy in `vite.config.ts:41-53` applies to preview, and the risk row is a fallback only |
| F-6 | Yes | `ISO6_BASE` is recorded by `git merge-base` at step 3, updated on any later rebase, and M-e uses `--onto <S> <ISO6_BASE>`, with the `fa0ecfb` form only when ISO-4 merged first |
| F-7 | Yes | c6 waits for ISO-4's gate 2 or merge, then re-runs the `--name-only` diff. A change to `docs/security-deployment.md` stops the work |
| F-8 | Yes | `Development` is in the fidelity list. The 3.3 table labels W-H and W-E "pass by construction" locally. `deploy/README.md` carries the `_E2e` ownership warnings, and `--reset-e2e` is required (L-4). The `_Studio` rule is put to gate 1 as TL-1, not called "not an exception" |
| F-9 | Yes | The reason is corrected. `e2eResetSql` asserts and accepts only `_E2e`, and L-3 tests it. I checked that the copied drop-and-create batch (`studio/e2e/start-api.ts:26-33`) brackets only `[${e2eCatalog}]`, so L-3's "every bracketed name" assertion can hold. The grant batches bracket login names, but `e2eResetSql` covers only the drop-and-create, as 3.3 says |
| F-10 | Yes | Port 0 everywhere in the tests. The "no listener" port is obtained and closed, and the race is a named risk |
| F-11 | Yes | 3.2 says X-1 is a regression test for the script's input, not the GAP-23 gate, names the effect on G3 changes, and gives the `EXPOSURE_ROUTES_BLOCKING_FROM` alternative (TL-2) |
| F-12 | Yes | ISO-6b and `docs/changes/ISO-6b/` are named in sections 1, 4.2 and 11 |

### The ISO-4 405 input: settled

- ISO-4's ruling, as committed at `2307e99`, is: signed in, a POST to a form path gets 404 or
  405; anonymous, it gets 401 (coverage row: "401 or 404 anonymous").
- S-5 is anonymous. It accepts 401, or 404 or 405 with no form answer, so it holds under that
  ruling and under F-ISO4-2 either way (T-18 cases c and d).
- S-4 refuses 405, rightly: host filtering runs before routing (ISO-4 2.8).
- S-5 can fail for real on a pre-ISO-4 Studio entry. At this worktree's base, both old form
  controllers are `[AllowAnonymous]` (`PublicContactController.cs:10`, `PublicApplyController.cs:10`),
  so `{}` reaches them and stops at `validation_failed` or `invalid_form` without a write. T-18
  cases a and b model a real answer.
- **For the tech lead.** ISO-4's `plan-approval.md` Round 2, "ISO-6", says "no ISO-6 probe POSTs
  to `/api/v1/public/*` on the Studio host". With S-5 that premise is stale. The conclusion still
  holds ("this ruling needs no change in ISO-6"), because S-5 is anonymous and accepts ISO-4's
  whole anonymous range. No ISO-4 condition is affected.

### New material: checked and sound

Commands were run read-only on 3 December 2026.

- **S-5** is above. T-9 now covers its bodies and its lack of credentials.
- **The three options.**
  - Defaults are strict, and an out-of-list value is exit 2 (T-11).
  - Each option prints on the `rules:` line, and each `accept` prints a `note:`.
  - The `shared` rule is tied to the same run's S-2 or S-3 class, so it cannot pass a 200 JSON
    (T-15 case c).
  - The 405 option is limited to non-`GET` probes (T-14 case c).
  - The `--foreign-host-400` residual (a second site that drops `Host`) is stated honestly. W-R
    covers a forward from the website's own site, and W-R probes carry the website's `Host`. A
    forward that keeps that `Host` gets the admin API's 400. One that rewrites it to a host the
    admin API accepts gets 401 JSON. Both fail the strict 404.
- **`--reset-e2e`, L-3 and L-4** close the owner-start path that round 1 raised. Only
  `DigitalHubContent_E2e` is written. `DigitalHubContent` and `_Studio` are never touched, and the
  one-writer confirmation guards the developer's runs.
- **The simulation's host checks will behave as planned.** The admin API's `AllowedHosts=studio.localhost`
  matches `Host: studio.localhost:4262`, because host filtering compares the host without its
  port. NOT RUN here. The repository supports it: `publicApiProcessEnv` sets
  `AllowedHosts: "127.0.0.1"` (`studio/e2e/env.ts`), and the website proxy keeps a `Host` that
  carries a port. R-2's S-2 proves it locally. Vite admits `*.localhost` (F-4 above).
- **The launcher runs as planned.** It runs under plain `node` on this machine with no root
  `package.json`. `ls D:/work/DigitalHub/dh-platform-claude-iso-6/package.json` (and every parent
  folder) gives "No such file or directory". A scratch check in my scratchpad,
  `node start.ts` importing `./sub/lib.ts` with type annotations and no `package.json`, printed
  `ok 2`, exit 0, on `v24.19.0`. `studio/tsconfig.node.json` already has
  `allowImportingTsExtensions` and lists outside files, so the `../deploy/**` include is
  consistent.
- **`env.ts` stays unedited by ISO-6, and the `env.ts` that ISO-4's c4 brings still works with
  it.** ISO-4's working-tree c4 change (`git diff studio/e2e/env.ts` in its worktree) only swaps
  `Contact__PermitLimit` for `AllowedHosts: "127.0.0.1"` in `apiEnv`. `simulationEnv` overrides
  `AllowedHosts`, so L-1's `studio.localhost` holds after the rebase. The export names
  (`e2eEnv`, `publicApiProcessEnv`, `assertPublicApiEnv`, `assertSafeCatalog`, `e2eCatalog`) are
  unchanged.
- **Counts.**
  - T-1's R + 25 is R + 10 + 4 + 2 + 2 + 4 + 2 + 1, and W-X has 10 paths.
  - 58 Vitest cases (1+5+2+1+1+3+1+2+1+1+16+1+1+3+3+2+1+4+3+4+2), 57 at c1. That gives 182 on c4
    and 181 on c2 over ISO-5's 124.
  - Admin is ISO-4's c4 total + 1, which is 637 under ISO-4's C-6. M-a's 39 end-to-end matches
    ISO-4's M-a.
- **Red-first, per commit.** Apart from R2-F4, every row of the 5.0 table holds against the stubs
  as described. Each "pass" case also asserts recorded probe verdicts or the `rules:` line, so
  the stub's `ok: true` cannot turn it green at c1.
- **Scope and parallel work.**
  - `ls deploy` gives "No such file or directory".
  - `git diff --name-only fa0ecfb 5a965d0 | grep -E "^deploy/|security-deployment|tsconfig.node|ExposureRoute|studio/test/exposure"`
    prints nothing (exit 1), so ISO-4 through c3b touches no 4.1 file.
  - `gh pr list --state open` lists #90, #89, #88 and #60, and none of them touches a 4.1 file.
  - ISO-6 is still records only, so C-11 holds.
- **ISO-6b and gate 1.**
  - ISO-6b has its own id and folder, and it closes GAP-37 and ISO-6. Part 1 closes nothing, so
    the honesty against GAP-37 from round 1 stands.
  - TL-1 to TL-3 are framed as rulings for gate 1, with BLOCKED ON OWNER as the stated way out.
    No owner answer is assumed, and O-13 stays open.
- **My view on TL-1 to TL-3, for the tech lead:**
  - **TL-1.** Acceptable with the safeguards. The agent's evidence runs under the end-to-end
    rule. Only the owner's optional O-step 1 is in question, and it holds disposable data the
    owner has been warned about.
  - **TL-2.** X-1 checks a committed input, and its failure prints the fix. Blocking at once is
    defensible, but the report week is the tech lead's call.
  - **TL-3.** Keep both options. Using `--website-405 accept` to close GAP-37 needs the owner
    (R2-F3).
- **Unchanged from round 1 and still sound:**
  - secrets, with no address committed and the templates as placeholders (A-2);
  - writes nothing (T-9, T-10);
  - no dependency, lockfile or migration change;
  - ports 4261-4266 are Claude Code's;
  - .NET commands run in Release;
  - rollback is ISO-6 first.

NOT RUN: no test, build, script or simulation. The plan creates none yet. The IIS behaviours in
R2-F2 are not run (no IIS on this machine). Vite was read from ISO-4's installed
`node_modules`, not this worktree's, which has none.

Verdict mechanics: each round ends with its own verdict line, appended, as in ISO-4's
`plan-review.md`. Round 1's `CHANGES NEEDED` above is superseded by this round, and the last line
of the file is the current verdict.

Verdict: APPROVED
