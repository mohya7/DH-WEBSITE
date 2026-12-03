# ISO-6 test report

## Round 1

- Tester: senior tester and security engineer, 3 December 2026.
- Commit tested: **`7ac61c4`** ("ISO-6: Record c3 to c6 and the local two-host runs"), the head that
  `implementation.md` marks "Status: READY FOR TEST". `ISO6_BASE` = `b521398` (ISO-4's head, PR #92).
- Where: a detached worktree, `git -C D:/work/DigitalHub/dh-platform worktree add --detach
  ../dh-platform-claude-iso-6-test 7ac61c4`. The red runs checked out `4ced032` (c1) and `c1a1f00`
  (c3) in that worktree, then went back to `7ac61c4` (`git rev-parse HEAD` =
  `7ac61c44022a4fc09c89ba45bb4692f11470fad1`). Nothing was committed, pushed or edited there, and
  `git status --short` stayed empty. The worktree is removed at the end of this round.
- Read first: `docs/changes/README.md` (roles, verdicts, the G2 checklist), `AGENTS.md` (the
  tester, port and database lines), `ENGINEERING_STANDARDS.md` (P-4 to P-6, B-4 to B-6), `plan.md`
  round 2 in full, `plan-review.md` Round 1 headings and Round 2 (lines 257 onward, the R2-F1 to
  R2-F5 headings and text needed here), `plan-approval.md` in full (C-1 to C-12),
  `implementation.md` in full, and ISO-4's `delivery-approval.md` at `b521398` (the F-ISO4-3
  routing).
- Databases: the orchestrator cleared this run as the only writer of `DigitalHubContent_Test` and
  `DigitalHubContent_E2e`. `iso5-l0.sh` printed `L0: CLEAR` (exit 0) before every database run
  (X-1 at c3, the .NET suites at the head, the simulation, the e2e suite). `DigitalHubContent` was
  never opened; the only statement against `master` was the `sys.databases` SELECT below.
- Ports: 4261-4266 for the simulation (free before, `netstat` empty), 4281-4284 for the e2e suite,
  port 0 for my stand-ins. Every process I started was stopped by its own PID (R-8).
- Tooling installed in the test worktree: `npm ci` in `studio/` (exit 0, `found 0 vulnerabilities`)
  and `website/` (exit 0). No lockfile changed.

### 1. The red tests were red, and are green on the head

**c1 (`4ced032`), red.**

```
$ git checkout -q --detach 4ced032
$ (studio) npx tsc -b                                                   exit 0
$ (studio) npx vitest run test/exposure.test.ts --reporter=verbose      exit 1
 Test Files  1 failed (1)
      Tests  54 failed | 3 passed (57)
 ✓ ... T-6 blocked mode passes only when the Studio gives no HTTP answer: no listener passes
 ✓ ... T-8 --closed: no listener passes
 ✓ ... A-1 the Studio's web.config has no IP restriction while O-13 is open
```

- 54 `FAIL` headers. Every failure is an `AssertionError` on the test's own assertion; a grep for
  `TypeError|ENOENT|SyntaxError|ReferenceError|timed out` finds nothing. The three greens are exactly
  the 5.0 table's controls (the two "no listener" rows and A-1).
- This is the first run of c1 on its rebased SHA; the developer's was on `7755c18`, before the rebase.

**c3 (`c1a1f00`), red.**

```
$ (studio) npx tsc -b                                                   exit 0
$ (studio) npx vitest run test/exposure.test.ts                         exit 1
     × T-13 the committed admin route list is well formed and has no public form route
AssertionError: ...\deploy\exposure\admin-routes.json: expected false to be true
      Tests  1 failed | 57 passed (58)
$ (api) dotnet build DigitalHub.slnx -c Release --no-incremental        exit 0   13 Warning(s), 0 Error(s)
$ (api) dotnet test tests/DigitalHub.Api.Tests/DigitalHub.Api.Tests.csproj -c Release --no-build \
        --filter "FullyQualifiedName~ExposureRouteListTests" --logger "trx;LogFileName=iso6t-x1-c3.trx"   exit 1
  Failed DigitalHub.Api.Tests.ExposureRouteListTests.The_exposure_route_list_is_every_admin_endpoint [3 s]
   deploy\exposure\admin-routes.json does not exist. Write this text to it:
Failed!  - Failed:     1, Passed:     0, Skipped:     0, Total:     1
```

The text X-1 printed at c3, cut out and compared with `git show 7ac61c4:deploy/exposure/admin-routes.json`
(line ends normalised): `diff` prints nothing, **IDENTICAL**. 61 entries, none containing `public`.
So "copied verbatim from X-1's failure message" holds.

**Head (`7ac61c4`), green.**

```
$ (studio) npx tsc -b                                                   exit 0
$ (studio) npx vitest run test/exposure.test.ts --reporter=verbose      exit 0   Tests  58 passed (58)
$ (studio) npm test                                                     exit 0   Test Files 18 passed (18); Tests 182 passed (182)
$ (api) dotnet build DigitalHub.slnx -c Release --no-incremental        exit 0   13 Warning(s), 0 Error(s)
$ (api) dotnet test DigitalHub.slnx -c Release --no-build --logger "trx;LogFileName=iso6t-head.trx"   exit 0
Passed!  - Failed:     0, Passed:   195, Skipped:     0, Total:   195 - DigitalHub.PublicApi.Tests.dll
Passed!  - Failed:     0, Passed:   637, Skipped:     0, Total:   637 - DigitalHub.Api.Tests.dll
```

182 = 124 + 58 (5.2 check 4); admin 637 = ISO-4's 636 + X-1 (check 8); 13 warnings = ISO-4's 13
(check 6); public suite unchanged at 195.

### 2. The test plan (5.2) and the role's command list

| Check | Command | Exit | Result |
|---|---|---|---|
| 1 Vite `*.localhost` rule | `npm ci` (studio); `grep -rn 'endsWith(".localhost")' node_modules/vite/dist/node/` | 0, 0 | `node_modules/vite/dist/node/chunks/node.js:16943:	if (hostname === "localhost" \|\| hostname.endsWith(".localhost")) return true;` |
| 2 | `npx tsc -b` (studio) | 0 | c1, c3 and head |
| 3 | `npx vitest run test/exposure.test.ts` | 1 / 1 / 0 | c1 54 red 3 green; c3 1 red 57 green; head 58 green |
| 4 | `npm test` (studio) | 0 | 182 passed |
| 5 | `npm audit --audit-level=high` (studio, website) | 0, 0 | `found 0 vulnerabilities` each |
| 6 | `dotnet build DigitalHub.slnx -c Release --no-incremental` | 0 | 13 warnings, 0 errors (c3 and head) |
| 7 | X-1 filter run | 1 at c3, 0 at head (inside the full run) | As planned |
| 8 | Full admin suite | 0 | 637 / 637 |
| 9-16 | R-1 to R-8 | see section 3 | All as planned |
| Studio build | `npm run build` (studio) | 1, then 0 | Without `VITE_PUBLIC_SITE_URL` it stops at `VITE_PUBLIC_SITE_URL is not set` (pre-existing guard, CI sets it). With `VITE_PUBLIC_SITE_URL=https://digitalhub.com.eg`: `✓ built`, exit 0. The launcher's own Studio build also succeeded in R-1 |
| Website typecheck | `npm run typecheck` (website) | 0 | `tsc --noEmit` clean |
| Studio e2e | `DH_E2E_API_PORT=4281 DH_E2E_STUDIO_PORT=4282 DH_E2E_PUBLIC_API_PORT=4283 DH_E2E_WEBSITE_PORT=4284 npm run test:e2e` | 1, then 0 | **Attempt 1, exit 1:** the harness stopped before any test: `E2E website: website/out/web.config proxies the forms to http://127.0.0.1:4263/api/v1/public/{R:1}, not to this run's public forms API (http://127.0.0.1:4283/...). Rebuild it`. The simulation's build had left `website/out` pointing at 4263 (note N-4). I rebuilt as the message says (`CONTENT_SOURCE=snapshot PUBLIC_SITE_URL=https://digitalhub.com.eg PUBLIC_FORMS_API_URL=http://127.0.0.1:4283 npm run build`, exit 0, `Build output checks passed.`). **Attempt 2** (after `L0: CLEAR`), exit 0: **`39 passed (3.6m)`**, the 39 M-a expects. Ports 4281-4284 free afterwards, no `testhost` process |
| Website `npm test`, `npm run build`, `design:check`, `compare:sections` | — | NOT RUN | No file under `website/` changed (`git diff --name-only b521398..7ac61c4` lists none). The launcher's website build ran in R-1 and succeeded. Covered by CI `website`, `website-browser` and `section-compare` (M-c) |

### 3. The local two-host simulation (R-1 to R-8), from the test worktree

**Launcher refusals first, proving it touches nothing when it refuses.** `sys.databases.create_date`
for `DigitalHubContent_E2e` read `2026-12-03T14:57:37.570` before and after both:

```
$ node deploy/local-two-hosts/start.ts                                   exit 2
--reset-e2e is required: this simulation drops DigitalHubContent_E2e and must not run during an end-to-end run.
$ node deploy/local-two-hosts/start.ts --reset-e2e --bogus               exit 2
unknown option --bogus
$ (my own listener on 127.0.0.1:4261) node deploy/local-two-hosts/start.ts --reset-e2e --no-build    exit 1
two-host simulation: ports failed: port 4261 is in use; nothing was reset or started; nothing more was started.
```

**R-1.** `L0: CLEAR`, ports 4261-4266 free, then `node deploy/local-two-hosts/start.ts --reset-e2e`
in the background (launcher Windows PID 29540). Full build, reset, migrations and both grant stages,
then:

```
two-host simulation ready (DigitalHubContent_E2e, reset at this start):
  website: http://digitalhub.localhost:4261
  Studio:  http://studio.localhost:4262
  sign in as e2e-admin@digitalhub.test (the end-to-end test account)
  Ctrl+C stops every process this launcher started.
```

`netstat`: 4261 (PID 52976), 4262 (48436), 4263 (50832), 4264 (47660), 4265 (52408), **all bound to
`127.0.0.1`**. Every one was a descendant of 29540 (`Win32_Process` parent chain checked before R-8).

**R-2 (exit 0).**

```
$ node deploy/exposure/exposure-test.mjs --website http://digitalhub.localhost:4261 --website-connect 127.0.0.1:4261 --studio http://studio.localhost:4262 --studio-connect 127.0.0.1:4262 --closed http://127.0.0.1:4266
rules: layout=separate website-405=strict foreign-host-400=refuse studio-expect=answer routes=...\deploy\exposure\admin-routes.json (61 entries)
W-R: 61 probes, 0 failed   W-X: 10, 0   F-1..F-4: 1 each, 0   W-H: 2, 0   W-E: 2, 0
S-1..S-4: 1 each, 0   S-5: 2, 0   S-E: 1, 0   C: 1, 0
residual m-4: 400
exposure: 87 probes, 0 failed
```

No `note:` line. 87 = 61 + 25 + 1. **Writes nothing:** row counts of every table in
`DigitalHubContent_E2e` (`sys.partitions`, SELECT only) were identical before and after R-2
(`diff` empty; `contact_requests 0`, `audit_log 0`, `application_counts 0` both times).

**R-3 (exit 1), swapped entries.** `exposure: 86 probes, 82 failed`, matching the record. My own
breakdown of the failed W probes:

| Group | Status | Count |
|---|---|---|
| W-R | 401 problem JSON | **58** (57 `unauthorized`, 1 `GET api/v1/build/content` "A valid build token is required") |
| W-R | 400 problem JSON (`POST api/v1/auth/login`) | 1 |
| W-R | 204 empty (`POST api/v1/auth/logout`) | 1 |
| W-R | 200 `text/html` (`GET /health`, Vite) | 1 |
| W-X | 401 | 6 (`auth/me`, `build/content`, `/media/...webp`, `contact/`, `..%2F..`, `contact%3Fx`) |
| W-X | 400 (`auth/login`), 200 (`/health`, `//api/v1/settings`) | 1, 2 |

- **No W probe that reached the admin API got 404 or 405** (`W 404/405 fails: 0`). The one W pass is
  `POST /API/v1/public/contact` (404, empty body), answered by Vite. So C-7's conclusions hold.
- The record's "56 W-R probes" with 401 is wrong; it is 58 (finding m-2).

**R-4 (curl).** All five as expected: `404 text/html; charset=utf-8`;
`400 application/problem+json; charset=utf-8`; `401 application/problem+json`; `400 text/html`
(host filtering behind the Studio entry); `401 application/problem+json` (anonymous contact on the
Studio host).

**R-5 (gate stand-in; not IIS, not a security group, not GAP-37 evidence).**

1. `allow-list-gate.mjs --listen 4266 --target 4264 --allow 127.0.0.2` printed
   `allow-list gate (stand-in): 127.0.0.1:4266 -> 127.0.0.1:4264, allow=127.0.0.2`.
2. Blocked mode: `B: 2 probes, 0 failed`, `exposure: 81 probes, 0 failed`, exit 0.
3. Answer mode: exit 1, `86 probes, 6 failed`: S-1 to S-5, each `no HTTP answer (ECONNRESET)`.
4. Gate killed by its PID (49908), restarted `--allow 127.0.0.1` (PID 46900): answer mode exit 0,
   `86 probes, 0 failed`.
5. Gate killed by its PID; `netstat` shows 4266 free.

**R-6 (exit 1).** `--closed http://127.0.0.1:4263`: `C: 1 probes, 1 failed`,
`FAIL C GET / host=127.0.0.1:4263 status=400 type=text/html reason=HTTP 400: any answer fails here`.

**R-7 (writes only `_E2e`).** A scratch script connecting to 127.0.0.1 with the two host names, the
committed e2e password read from `env.ts`, the token never printed:

```
R-7 contact through digitalhub.localhost:4261 -> 201
R-7 sign-in through studio.localhost:4262 -> 200
R-7 inbox search through the Studio entry -> 200 total 1
signed-in inbox through the website entry -> 404 no inbox data
signed-in inbox, Studio entry, website Host -> 400 no inbox data
```

The last two are beyond the plan: a valid admin token sent through the website's entry gets the
website's 404, and on the Studio entry with the website's `Host` gets host filtering's 400.

**Logs.** `artifacts/two-hosts/logs/{admin-api,public-api,website,studio-preview,allow-list-gate}.log`
and the launcher's own output: a grep for `Password=|PWD=|User ID=|Server=.*Database=|E2e-Only-Passw0rd|Bearer eyJ|accessToken`
finds nothing. `git status --short` stays empty (outputs are ignored).

**R-8.** `taskkill //PID 29540 //T //F` terminated 52408, 50832, 35064, 33336, 52976, 47660, 48436 and
29540, all of them the launcher's tree. `netstat -ano | grep -E ":426[1-6] .*LISTENING"` then
printed nothing (exit 1). `DigitalHubContent_E2e` was left as R-7 left it (and the e2e suite reset
it afterwards).

### 4. Track checklist (G2, `docs/changes/README.md`)

| Item | Result |
|---|---|
| Follow ADR 0001 | Points 5 and 6 are probed: S-5 (Studio host serves no form) and W-R/W-X/W-H/W-E (no route from the website's domain to the admin API) passed on the simulation; R-3 and R-6 show they fail when the routing is wrong. The allow-list stays OFF (A-1; no `ipSecurity` in `studio/public/web.config`, `grep` exit 1) |
| ISO-1 changes no behaviour | Not this item; no product code changed (`git diff --name-only b521398..7ac61c4` has nothing under `api/src`, `website/`, `studio/src`, `studio/e2e`, `.github`, no lockfile, no migration) |
| The public API answers only the two form routes; every other path 404 | `PublicRouteTests` unchanged and green (public suite 195/195); F-3 and F-4 passed from outside on the simulation |
| `dh_public_forms` cannot read users, roles, sessions, audit or change content | `PublicFormsPermissionTests` unchanged and green (195/195); the simulation's public API ran as `dh_public_forms` (the grant stage passed) |
| ISO-4 merges only after ISO-5 | Holds; ISO-6 sits on ISO-4 (`b521398`) and merges after it (M-e) |

### 5. Security

**Dependencies.**

```
$ (studio)  RUNNER_TEMP=... sh ../.github/security/run-npm-audit.sh studio    exit 0   studio: 0 finding(s) at the gate's level; 0 known, 0 new.
$ (website) RUNNER_TEMP=... sh ../.github/security/run-npm-audit.sh website   exit 0   website: 0 finding(s) at the gate's level; 0 known, 0 new.
$ (api)     RUNNER_TEMP=... sh ../.github/security/run-dotnet-audit.sh        exit 0   dotnet: 0 finding(s) at the gate's level; 0 known, 0 new.
```

**Semgrep** (installed locally).

```
$ RUNNER_TEMP=... sh .github/security/run-semgrep.sh                          exit 0
semgrep: 1 finding(s) at the gate's level; 1 known, 0 new.
$ semgrep scan --metrics=off --config p/javascript --config p/typescript --config p/owasp-top-ten --config p/secrets deploy   exit 0
results 0, errors 0
```

`run-semgrep.sh`'s roots do not include `deploy/`, so CI's Semgrep job does not scan the new code
(finding m-3). My separate scan of `deploy/` with the same packs found nothing.

**gitleaks:** NOT RUN, not installed (`which gitleaks` finds nothing). Covered by the `gitleaks-pr`
and `gitleaks-history` jobs in `.github/workflows/security.yml` (M-d).

**No real address, host name or secret committed.** Greps over the whole `b521398..7ac61c4` diff:

- IP literals outside `docs/changes`: only `127.0.0.1`, `127.0.0.2` (G-1's unlisted address), and
  `0.0.0.0` / `10.0.0.1` in G-3's refusal case and `0.0.0.0/0` in runbook/README text and A-2's
  negative assertion. No real address.
- Host names: `digitalhub.localhost`, `studio.localhost`, `*.test`, `exposure.invalid`, and
  `digitalhub.com.eg`. The last is the public domain, already at `b521398` in
  `studio/e2e/start-website.ts:18` (`PUBLIC_SITE_URL=https://digitalhub.com.eg`) and in
  `website/src/seo/site-url.ts:18`; the launcher uses it the same way, for canonical links only.
  Not a secret and not a new disclosure.
- Secrets: the only password is the committed e2e one, read from `env.ts`; the only connection
  string is L-1's fake `Password=content-test-only` test value. No token, key or security-group id.
- Templates: placeholders only (`<OFFICE_ADDRESS>`, `<VPN_CIDR>`, `<BUILD_MACHINE_ADDRESS>`,
  `<STUDIO_SECURITY_GROUP_ID>` ...), `allowUnlisted="false" denyAction="AbortRequest"`, port 443 only.

**The probes send no credentials and write nothing.** My own recording stand-ins (port 0) with the
committed 61-route list received 86 requests: **0** carried `authorization`, `cookie`,
`x-build-token` or `proxy-authorization`; the only bodies were `""` and `{}`; the only
`Content-Type` was `application/json` (or none). On the real stack, R-2 changed no row (section 3).
Redirects are not followed (T-10, green).

**The launcher's DROP DATABASE path is guarded to `_E2e` only.**

- The diff has exactly one `DROP DATABASE` / `ALTER DATABASE`, in `e2eResetSql`, and one call,
  `runSql(e2e, "master", e2eResetSql(e2eCatalog))`; the other two `runSql` calls are grants on
  `e2eCatalog`.
- `e2eResetSql` called from a scratch script: `"DigitalHubContent_E2e"` gives SQL whose only bracketed
  name is `[DigitalHubContent_E2e]` and only `N'...'` name `N'DigitalHubContent_E2e'`. It **throws**
  for `digitalhubcontent_e2e`, `DigitalHubContent_E2E`, trailing and leading spaces,
  `DigitalHubContent_E2e];DROP DATABASE [DigitalHubContent`, `DigitalHubContent`,
  `DigitalHubContent_Test`, `DigitalHubContent_Studio`, `DigitalHubCöntent`, `""` and a trailing NUL.
- The refusal paths (no flag, unknown flag, a port in use) leave `_E2e`'s `create_date` unchanged
  (section 3).

**Routes:** none added or changed (no file under `api/src`), so the role matrix, unknown-field,
body-size and error-shape checks are N/A for this change. The host checks were measured anyway on
the simulation: the website host on admin paths gets the website's 404 (W-R, R-4 row 1, R-7 row 4);
the website host on the Studio entry gets host filtering's 400 (S-4, R-4 row 4, R-7 row 5).

**Local exposure:** every simulation process bound to `127.0.0.1`; G-3 green.

### 6. F-ISO4-3 and c6's edit of ISO-4's bullet

- **The choice (wording only, no new probe) fits the routing.** ISO-4's `delivery-approval.md`
  (`b521398`) offers exactly two options: add an HTTP/1.1 empty-`Host:` variant to W-E and S-E, "or
  the text says that only the no-`Host` HTTP/1.0 case is probed". c6 takes the second. It also does
  the first half of F-ISO4-3, "no `Host` header, or an empty one".
- **The choice also fits ISO-6's own approval.** `plan-approval.md` C-5 fixes the counts ("58
  Vitest cases, 57 at c1, 181 on c2 and 182 on c4") and plan 5.1 T-1 fixes the probe count at
  "R + 25". An HTTP/1.1 empty-`Host:` probe on W-E and S-E would change both, which C-12 ("Exactly
  4.1 and 4.2") and the "state that neither file foresees is a stop" rule do not let the developer
  do alone. So wording was the only option open without a plan change.
- **The edit's place fits.** The routing names the target as "`docs/security-deployment.md`,
  'Studio API: the required host', 'What is refused'", which is ISO-4's residual bullet, and says
  ISO-6's c6 "can fix both halves of the sentence together". c6 edits that bullet (4 lines) and adds
  row 7. ISO-4's gate 2 also said the scope is decided by ISO-6's gate; ISO-6's `plan-approval.md`
  predates the routing and has no ruling, and plan 4.1 describes c6 as "the new section". So the
  scope ruling is **open for ISO-6's gate 2** (note N-1). It is not a defect.
- **The facts in the new text are right.** Measured on the running simulation with raw sockets:

  | Port | `GET /health`, HTTP/1.1 `Host:` empty | `GET /health`, HTTP/1.0 no `Host` |
  |---|---|---|
  | 4265 admin API | **200** | 200 |
  | 4263 public API (`POST /api/v1/public/contact` `{}`) | 400 problem JSON (`validation_failed`, so host filtering let it through) | 400 problem JSON (same) |
  | 4263 public API, `Host: evil.example` (control) | 400 `text/html` host-filtering page | — |
  | 4262 Studio entry (Vite) | 403 | 200 |
  | 4261 website | 404 | 404 |

  So "Host filtering on both APIs lets through ... no `Host` header, or an empty one" and "200 on
  `/health`" are true. `deploy/README.md` (lines 66-77), runbook step 4's W-E line ("no `Host`
  header") and row 7 agree with each other and with the bullet.

### 7. Beyond the plan

| Probe | Result |
|---|---|
| `https` origin, TLS error after the server accepted the connection, on B and C | **Fails open** (finding M-1) |
| The timeout fix `7f673b0`: a listener that accepts and never answers, as `--closed`, `--timeout-ms 200` | The whole run took 255 ms; C `pass no answer`. The option is honoured |
| `fillTemplate` over all 61 committed templates | No `{` or `}` survives |
| A `--routes` template with a space | Parsed as valid, then the run rejects mid-way with `exposure test error: Request path contains unescaped characters`, exit 1, after sending earlier entries (finding m-4) |
| A website answer with `\n` and a forged `exposure: 0 probes, 0 failed` line in the body | Escaped: one summary line only, `ok` false |
| My stand-in that proxies every `/api/v1/public/*` path to the public API | The script fails W-X `contact/`, `..%2F..` and `contact%3Fx` (404 problem JSON `not_found`), i.e. it catches a proxy rule broader than the two forms |
| Commits (C-12, B-4) | All 12 start `ISO-6:`, carry the trailer; 11 have a body. `0c84b43` ("ISO-6: Plan") has no body, like ISO-4's `fa0ecfb`; it holds exactly the three records |

### State left at the end of this round

- `DigitalHubContent_E2e`: reset by the simulation, then reset again and populated by the 39/39
  e2e run. `DigitalHubContent_Test`: as the 637 + 195 .NET run left it. Nothing else was written.
- No process of mine is running: 4261-4266 and 4281-4284 are free, and there is no `testhost`.
- The test worktree is removed (`git worktree remove --force ../dh-platform-claude-iso-6-test`,
  exit 0; it no longer appears in `git worktree list`; one empty `studio/node_modules/@digitalhub`
  link folder that git left was deleted).
- Scratch scripts and outputs are in the session scratchpad only, not in any repository.

### 8. Gate 1 conditions C-1 to C-12, against what this round saw

| Condition | Evidence |
|---|---|
| C-1 sequence | Records `0c84b43` (exactly the three records), c1 `4ced032` red, c2 `edfa921`, c3 `c1a1f00` red, c4 `95fbe31`, c5 `4e04cd3`, c6 `56abc59`, all on `b521398` (`git log`); c6's diff of ISO-4's file is the residual bullet plus the new section |
| C-2 merge conditions | Pending CI; nothing pushed |
| C-3 X-1 and T-13 agree | X-1's printed text equals the committed file; T-13 green; `health` has no leading slash in the file |
| C-4 the `accept` options' basis, "possible forward" | Runbook step 3 and README lines 80-90 state it; `refusedByWebsite` says "possible forward" on every 400 (lines 317-321) |
| C-5 counts and stubs | 57 at c1 (54 red, 3 green), 58 at head, 182 total; G-3 rejects `0.0.0.0` and `10.0.0.1` |
| C-6 databases | `L0: CLEAR` before each run; only `_Test` and `_E2e` written |
| C-7 R-3 list | Re-measured: no admin 404 or 405 among the W probes; count error m-2 |
| C-8 TL-1 wording | `launcherUsage` and README lines 113-120 carry all four points |
| C-9 hand-offs | `implementation.md` "Hand-offs" and the draft description |
| C-10 honesty | No text claims GAP-37, ISO-6 or the allow-list met; coverage rows "Moved: ISO-6b" kept |
| C-11 GAP-23 watch | Recorded by the developer; not re-run here |
| C-12 scope, red first, commits | Diff is exactly 4.1; c6 also edits ISO-4's bullet (note N-1); m-1 for the timeout commit |

### Findings, most severe first

**M-1. Major. The exposure test counts a TLS failure as "no answer", so probes B and C pass against
an `https` server that accepted the connection (fails open, against P-5).**

- Where: `deploy/exposure/exposure-test.mjs`. `send()` stores any request error (line 209:
  `answer.error = ... error.code`) with `answered = false`, and `judgeSilent()` (line 395-396) and
  `refusedByWebsiteServer()` (line 327) pass any unanswered probe: `pass("no answer")`. A certificate
  error happens after TCP and TLS have both been answered by the server.
- Steps (scratch scripts, loopback, port 0; `openssl` self-signed certificate for
  `studio.example.test`, trusted through `NODE_EXTRA_CA_CERTS`, served by an `https` server that
  answers 200 to everything):
  1. Blocked mode by name, `--studio https://studio.example.test --studio-connect 127.0.0.1:<p>
     --studio-expect blocked`: B `fail: 200 HTTP 200` (correct: the name matches).
  2. The same server as `--closed https://127.0.0.1:<p>`, which is runbook step 3(c)'s "the Studio
     server's raw address": **C `pass: no answer`, `C: 1 probes, 0 failed`.** The server saw no
     request because the client gave up with `ERR_TLS_CERT_ALTNAME_INVALID` (a certificate for the
     name does not name the address).
  3. Without trusting the certificate, B in blocked mode against the same server: both B probes
     `pass no answer` (self-signed), and C passes too.
- Expected, from the approved design: plan 3.1 defines **"No answer: connection refused, reset or
  closed with no status line, or the timeout."** A certificate error is none of these: the server
  accepted TCP and sent its TLS certificate. So B and C (and W-H and W-E's "or no answer") should
  pass only on refused, reset, closed or timeout, and a TLS failure should fail the probe (P-5: "a
  check that cannot decide blocks").
- Actual: any TLS certificate error (wrong name, untrusted, expired) is a pass for B and C.
- Why Major: B and C are the only evidence the kit has for ISO-6's "From outside the list, the
  Studio host does not answer" and ISO-5's "the public API's binding is not reachable". The plan
  says ISO-6b runs the script **as committed** and rules out editing it at go-live (3.1,
  "Rejected"). Runbook step 3(c) has the runner put `--closed` on "the Studio server's raw
  address". The committed security-group template opens **TCP 443 only**, so an `http://<address>`
  probe sees nothing whether or not the list works, and the meaningful probe is
  `https://<address>`. When the runner gives such an `https` URL for a raw address, and the server
  presents a certificate for its host name, **C passes whether or not the address is closed**. The
  plan's own risk row ("The exposure test passes vacuously -> A false 'safe' in Phase D") is
  realised. No unit test uses `https` (`studio/test/exposure.test.ts` has no `https` or `tls`), so
  nothing caught it.

**m-1. Minor. The timeout fix `7f673b0` has no failing test before it (P-4) and was not stopped for
the tech lead.** It is outside the approved commit order (c1 to c6), and gate 1 says "A state that
neither file foresees is a stop, reported to the tech lead". The developer did report it, before
fixing, in `implementation.md`, and kept the fixed 58-case count. I verified the behaviour (255 ms
for a run with a hanging `--closed` at `--timeout-ms 200`). For gate 2 to rule on; no change
requested beyond that ruling. If M-1 is fixed, a case covering both the timeout and the TLS paths
would close this too.

**m-2. Minor. `implementation.md` misstates R-3's 401 count.** It says "401 `application/problem+json`:
56 W-R probes". My R-3 gives **58** (57 `unauthorized` and `GET api/v1/build/content`). The record's own
numbers do not add up (56 + login + logout + `/health` = 59 of 61). C-7's conclusions (no admin 404,
no 405) are unaffected. Expected: the quoted list matches the run.

**m-3. Minor. CI's Semgrep does not scan `deploy/`.** `run-semgrep.sh` lists its roots
(`api`, `website/...`, `studio/...`, `packages`, `.github/security`); `deploy/` is not one, so M-d's
"Semgrep `0 new`" does not cover the launcher (which runs `sqlcmd`, `dotnet`, `npm` and
`taskkill`) or the exposure test. My local scan of `deploy/` with the same packs found 0 results.
Changing the roots is a security-workflow change (golden `run-semgrep.expected.sh`), outside ISO-6's
scope; I propose it as a follow-up and that M-d's wording says what it covers.

**m-4. Minor. A route-list template the HTTP client cannot send is not a usage error.** A template
with a space parses, then the run stops with `exposure test error: Request path contains unescaped
characters`, exit 1, after sending the earlier entries, instead of exit 2 before anything is sent
(plan 3.1, "Usage errors (exit 2) are refused before any request is sent"). It fails closed, and X-1
keeps the committed list to ASP.NET templates, so the impact is a `--routes` file written by hand.

**Notes (not findings).**

- **N-1.** F-ISO4-3's scope: c6 edits ISO-4's residual bullet as ISO-4's gate 2 routed it; ISO-6's
  gate 2 should record that it accepts it in ISO-6's scope (section 6).
- **N-2.** The commit `0c84b43` has no body, as ISO-4's records commit `fa0ecfb` did.
- **N-4.** After the simulation, `website/out/web.config` forwards to 4263, so the next local
  `npm run test:e2e` stops at the harness's own check until the website is rebuilt (attempt 1 in
  section 2). The harness says so and fails safe; `deploy/README.md` does not mention it (a grep for
  `out/`, `rebuild` and `web.config` finds no such line). Worth one line in the README's owner
  steps; not a defect.
- **N-3.** Vite's `/api` proxy is case-sensitive (R-3's `POST /API/v1/public/contact` was answered by
  Vite); already carried to ISO-6b in `implementation.md`.

### Coverage table rows verified

| Item | Status | Evidence (this round) |
|---|---|---|
| Exposure test takes the two host names and URLs; options printed and tested | Verified on stand-ins and locally, **except** M-1 (https "no answer") | T-1, T-14 to T-16 red at `4ced032`, green at head; R-2 `rules:` line |
| W-R and W-X need 404; any 400 a possible forward; 405 option; foreign-host-400 option | Verified | T-2, T-14, T-16 red then green; R-2 0 failed; R-3 70 of 71 W probes failed |
| Empty, missing or malformed route list is exit 2 before any request | Verified for the listed cases; m-4 for unsendable templates | T-11 (16), T-17 red then green |
| S-5: the Studio host does not serve the forms | Verified | T-18; R-2 S-5 0 failed; R-4 row 5 `401` |
| W-R and W-X refused on the simulation | Verified | R-2; R-4 row 1 |
| F-1 to F-4 on the simulation | Verified | R-2; R-4 row 2; R-7 contact 201 |
| S-1, S-2 on the simulation | Verified | R-2; R-4 row 3; R-7 sign-in 200, total 1 |
| S-4: admin API refuses the website's host | Verified | R-2; R-4 row 4 `400 text/html`; R-7 row 5 |
| Empty-`Host`: W-E judged, S-E recorded; the empty `Host:` form documented | Verified, with measurements | R-2 `residual m-4: 400`; section 6 table |
| S-3 build route reachable locally | Verified | R-2 |
| Probe C: local negative control | Verified for `http`; **fails open for `https`** (M-1) | R-6 exit 1 |
| B and the gate stand-in | Verified as a stand-in; **B fails open for `https`** (M-1) | R-5 steps 2 to 4; T-6, G-1 to G-3 |
| Not vacuous, writes nothing | Verified for `http` | Recording stand-ins (0 credential headers, bodies `{}`); R-2 row counts unchanged; R-3, R-6 |
| Route list complete and guarded (X-1, T-13) | Verified | Red at `c1a1f00`, green at head; X-1 text identical to the committed file |
| Local two-host simulation on 4261-4266, `_E2e`, no system change | Verified | R-1, R-4, R-7, R-8; L-1 to L-4 green; refusals leave `_E2e` untouched |
| Allow-list OFF, placeholders only | Verified | A-1, A-2; templates read; diff grep |
| Runbook section after ISO-4's c4 | Verified | `git diff b521398..7ac61c4 -- docs/security-deployment.md` |
| Studio Vitest 182; admin 637; nothing else changes | Verified locally; CI pending | Section 1 |
| Live run, O-13, GAP-37 closure | Moved to ISO-6b (not tested here, as planned) | — |

Verdict: CHANGES NEEDED

## Round 2

- Tester, 3 December 2026. Commit tested: **`23a1f3b`** ("ISO-6: Record test round 1's answers");
  `git rev-parse HEAD` = `23a1f3b8d602a40bb0f5e44a1557022f5f3c8825`. `ISO6_BASE` = **`df11307`**,
  ISO-4's squash merge (#92), now `origin/rebuild/dotnet-platform`.
- Where: a fresh detached worktree, `git -C D:/work/DigitalHub/dh-platform worktree add --detach
  ../dh-platform-claude-iso-6-test 23a1f3b`. The red run checked out `cfd887f` there, then went
  back to `23a1f3b`. Nothing was committed, pushed or edited there, and `git status --short`
  stayed empty. The worktree was removed at the end (`git worktree remove --force`, exit 0; it no
  longer appears in `git worktree list`).
- Read: the section "Test round 1: CHANGES NEEDED, and the answers (developer, round 2)" of
  `implementation.md` in full, and the diffs of `cfd887f`, of `caddac8` and of
  `1e8497e..23a1f3b`.
- Databases: I was again the only writer cleared. `iso5-l0.sh` printed `L0: CLEAR` before the .NET
  run and before the simulation. Only `DigitalHubContent_Test` and `DigitalHubContent_E2e` were
  written.
- Installed: `npm ci` in `studio/` (exit 0, `found 0 vulnerabilities`) and in `website/` (exit 0).
  No lockfile changed.

### R2-1. The rebase

```
$ git diff b521398 df11307 --stat        (empty: the trees are identical)
$ git log --oneline df11307..23a1f3b | wc -l
15
$ git diff --name-only df11307...HEAD
api/tests/DigitalHub.Api.Tests/ExposureRouteListTests.cs
deploy/README.md
deploy/allow-list/studio-ipsecurity.config.template
deploy/allow-list/studio-security-group.template.json
deploy/exposure/admin-routes.json
deploy/exposure/exposure-test.d.mts
deploy/exposure/exposure-test.mjs
deploy/local-two-hosts/allow-list-gate.d.mts
deploy/local-two-hosts/allow-list-gate.mjs
deploy/local-two-hosts/sim-env.ts
deploy/local-two-hosts/start.ts
docs/changes/ISO-6/implementation.md
docs/changes/ISO-6/plan-approval.md
docs/changes/ISO-6/plan-review.md
docs/changes/ISO-6/plan.md
docs/security-deployment.md
studio/test/exposure.test.ts
studio/tsconfig.node.json
```

- The diff is exactly plan 4.1 plus the records: the same 18 files as round 1.
- The 15 commits are round 1's 12, rebased (the mapping table in `implementation.md` lists them),
  plus `cfd887f`, `caddac8` and `23a1f3b`.
- Round 2 itself (`git diff --stat 1e8497e..23a1f3b`) changes only these files:
  - `deploy/README.md` (+8);
  - `deploy/exposure/exposure-test.mjs` (+51 and -);
  - `docs/security-deployment.md` (+3);
  - `studio/test/exposure.test.ts` (+92);
  - `implementation.md`.
- Each of the three new commits starts `ISO-6:`, has a body (8, 11 and 4 lines) and carries the
  attribution trailer. `cfd887f` touches only the test file.

### R2-2. Red, then green

**`cfd887f`, red:**

```
$ (studio) npx tsc -b                                                 exit 0
$ (studio) npx vitest run test/exposure.test.ts --reporter=verbose    exit 1
 × T-6 blocked mode passes only when the Studio gives no HTTP answer: a listener answering 403
 × T-6 blocked mode passes only when the Studio gives no HTTP answer: a listener answering 200
 × T-8 --closed: a listener fails
 × T-11 refuses bad arguments before sending anything: an entry whose template starts with /
AssertionError: expected true to be false // Object.is equality       (T-6, T-8)
AssertionError: expected undefined to be an instance of Error         (T-11)
      Tests  4 failed | 54 passed (58)
```

All four fail on their own assertions, with no other kind of error. The count stays 58, because the
new assertions sit inside existing cases, as C-5 requires.

**`23a1f3b`, green:**

```
$ (studio) npx tsc -b                                                 exit 0
$ (studio) npx vitest run test/exposure.test.ts                       exit 0   Tests  58 passed (58)
$ (studio) npm test                                                   exit 0   Test Files 18 passed (18); Tests 182 passed (182)
$ (api) dotnet build DigitalHub.slnx -c Release --no-incremental      exit 0   13 Warning(s), 0 Error(s)
$ (api) dotnet test DigitalHub.slnx -c Release --no-build --logger "trx;LogFileName=iso6t-r2.trx"   exit 0
Passed!  - Failed:     0, Passed:   195, Skipped:     0, Total:   195 - DigitalHub.PublicApi.Tests.dll
Passed!  - Failed:     0, Passed:   637, Skipped:     0, Total:   637 - DigitalHub.Api.Tests.dll
```

- X-1 is green inside the 637, on `df11307`'s tree.
- The test's `https` stand-in builds its certificate at run time: `studio/test/exposure.test.ts:151`
  writes the PEM armour around a key it generates. No key or certificate is committed.

### R2-3. M-1: my own reproduction against the new script

I re-ran round 1's scratch scripts (loopback, port 0, the `openssl` certificate for
`studio.example.test`):

| Case | Round 1 (`7ac61c4`) | Round 2 (`23a1f3b`) |
|---|---|---|
| Trusted certificate, `--closed https://127.0.0.1:<p>` (runbook 3(c)'s raw address) | `pass: no answer` | **`fail: TLS failure after the server accepted the connection (ERR_TLS_CERT_ALTNAME_INVALID): not "no answer"`**, `C: 1 probes, 1 failed` |
| Trusted certificate, blocked mode by name | B `fail: 200` | B `fail: 200` (unchanged, correct) |
| Untrusted (self-signed) certificate, blocked mode and `--closed` | B and C `pass no answer` | Both B probes and C **`fail ... (DEPTH_ZERO_SELF_SIGNED_CERT): not "no answer"`** |
| A listener that accepts and never answers, `--closed http://...`, `--timeout-ms 200` | `pass no answer`, 255 ms | `pass no answer`, 290 ms. The timeout still counts as silence, as plan 3.1 says |

On the real stack (R2-4):

- `--closed https://127.0.0.1:4263` (a TLS client against the public API's `http` port) now fails,
  with `reason=TLS failure after the server accepted the connection (EPROTO)`.
- `--closed https://127.0.0.1:4266` (nothing listening) still passes.
- The gate stand-in's `ECONNRESET` still counts as silence (R-5 below).
- `deploy/README.md` and runbook row 4 now say what "no answer" means, and what a TLS failure on B
  or C means (`git diff 1e8497e..23a1f3b`).

**M-1 is fixed.** One residual is recorded as note R2-N1 below. A server that completes the TLS
handshake and then never sends an HTTP answer is judged "no answer" when the timeout runs out: in my
scratch case with `--timeout-ms 300`, B and W-E gave `pass no answer`. That is the plan's own
definition ("or the timeout"), so it is not a defect of this change.

### R2-4. The simulation, R-1 to R-8 (re-run because the script changed)

- **R-1.** `L0: CLEAR`, and 4261-4266 were free. I ran `node deploy/local-two-hosts/start.ts
  --reset-e2e` (full build; launcher Windows PID 31416).
  - The ready lines printed as in round 1.
  - 4261 (PID 53752), 4262 (30312), 4263 (44224), 4264 (42156) and 4265 (21280) were all bound to
    `127.0.0.1`, and all were in 31416's process tree.
- **R-2, exit 0.** `exposure: 87 probes, 0 failed`; every group 0 failed; `residual m-4: 400`; no
  `note:` line. The row counts in `_E2e` were identical before and after (`diff` empty).
- **R-3, exit 1.** `exposure: 86 probes, 82 failed`. The W-R failures were 58 × 401, 1 × 400,
  1 × 204 and 1 × 200, which matches the corrected record (m-2).
- **R-4.** All five as expected: `404 text/html; charset=utf-8`;
  `400 application/problem+json; charset=utf-8`; `401 application/problem+json`; `400 text/html`;
  `401 application/problem+json`.
- **R-5 (stand-in).**
  - With `--allow 127.0.0.2`: blocked mode exited 0 (`B: 2 probes, 0 failed`, `81 probes, 0
    failed`). Answer mode exited 1 with 6 failed: S-1 to S-5, each `no HTTP answer (ECONNRESET)`.
  - With `--allow 127.0.0.1`: answer mode exited 0, 86 probes, 0 failed.
  - I stopped both gates by their PIDs (37232, 45388), and 4266 was free afterwards.
- **R-6, exit 1.** `--closed http://127.0.0.1:4263` gives `C: 1 probes, 1 failed` (status 400).
  - I added `--closed https://127.0.0.1:4263 --closed https://127.0.0.1:4266`. It gives `C: 2
    probes, 1 failed`: the 4263 probe fails on `EPROTO`, and the empty 4266 passes.
- **R-7.**
  - Contact through the website entry: 201.
  - Sign-in through the Studio entry: 200.
  - Inbox search through the Studio entry: `total 1`.
  - The same token through the website entry: 404, with no inbox data.
  - The same token on the Studio entry with the website's `Host`: 400, with no inbox data.
- **Logs.** I grepped `artifacts/two-hosts/logs/*.log` and the launcher's output for
  `Password=|PWD=|User ID=|Server=.*Database=|E2e-Only-Passw0rd|Bearer eyJ|accessToken`. Nothing
  matched.
- **R-8.** I checked the parent chain first, then ran `taskkill //PID 31416 //T //F`. It terminated
  21280, 44224, 51424, 12864, 53752, 42156, 30312 and 31416: the launcher's tree only. Afterwards
  4261-4266 and 4281-4289 were free, and no `testhost` was running.

### R2-5. m-1 to m-4 and the notes, as handled

| Item | Developer's answer | Tester's check |
|---|---|---|
| m-1, timeout fix with no red test | Recorded as a departure from P-4 and from the "stop" rule, and put to gate 2. No test added, because only the phase before connecting changed, and testing it needs a lookup hook or a network that drops packets | The reason is sound: an idle-socket stand-in cannot tell the old code from the new. Behaviour re-measured (290 ms). **Open for gate 2's ruling**, as round 1 asked; not a blocker |
| m-2, R-3 count | Corrected to 58 W-R 401s | Matches my R-3 in round 1 and round 2 (58) |
| m-3, Semgrep roots | Follow-up F-ISO6-3 proposed; M-d's wording now says Semgrep does not cover `deploy/` | Accepted as a follow-up. My scan at `23a1f3b` of `deploy/` and `studio/test/exposure.test.ts`, with `p/javascript`, `p/typescript`, `p/owasp-top-ten` and `p/secrets`: `results 0 errors 0` |
| m-4, unsendable template | `parseArgs` refuses any template whose filled path has a character outside `!` to `~`; T-11 asserts it | CLI: `usage error: route list space.json: entry 1 has template api/v1/has space, which cannot be sent as a request path`, **exit 2**. My stand-ins received **0** requests. T-13 is green, so the 61 committed templates pass |
| N-1, F-ISO4-3 scope | Left for gate 2 | Still open for gate 2 |
| N-2, records commit without a body | Left as is, to avoid rewriting history | Agreed |
| N-4, `website/out` after the simulation | One line added to `deploy/README.md`'s owner steps | Present: "After the simulation: `website/out/web.config` forwards the forms to port 4263 ..." |

### R2-6. Other checks

| Check | Command | Exit | Result |
|---|---|---|---|
| npm audit | `npm audit --audit-level=high` (studio, website) | 0, 0 | `found 0 vulnerabilities` each |
| Credentials and bodies | Round 1's recording stand-ins, with the committed 61-route list | 0 | 86 requests: 0 credential headers; bodies only `""` and `{}` |
| Output forging, `fillTemplate` | Round 1's scratch cases | 0 | One summary line only; no `{` or `}` left in any filled template |
| Studio e2e (`npm run test:e2e`) | — | NOT RUN | No `studio/e2e` or product file changed since round 1, which ran 39/39 on the same tree (`b521398` = `df11307`). Covered by CI `studio` (M-a) |
| Website suites | — | NOT RUN | No `website/` change. Covered by CI `website`, `website-browser` and `section-compare` (M-c) |
| gitleaks | — | NOT RUN | Not installed. Covered by `gitleaks-pr` and `gitleaks-history` in `.github/workflows/security.yml` (M-d). The round 2 diff adds no key, certificate, address or password; the test certificate is generated at run time |

### Findings, most severe first

There is no Blocker and no Major.

- Round 1's M-1 is fixed and verified.
- m-2 and m-4 are fixed.
- m-3 is a recorded follow-up (F-ISO6-3).
- m-1 awaits gate 2's ruling, as round 1 asked.

**R2-m1. Minor. A sentence in `implementation.md` is duplicated and broken, under "Hand-offs:
changes since run 2".**

- Actual: lines 1334-1336 give the new merge line, then repeat its tail as a fragment ("and ISO-6
  already sits on `df11307`. That line now reads: ...").
- Expected: the line once.
- It affects the records only, not the code.

**Notes (not findings).**

- **R2-N1.** A timeout after a completed TLS handshake still counts as "no answer" (R2-3), per
  plan 3.1's definition. A Studio that is really open would answer, so this is unlikely to hide a
  reachable Studio. ISO-6b's plan may still want to tell "silent at TCP" from "silent after TLS".
- **R2-N2.** Errors outside the silent list (for example `ENOTFOUND` or `EHOSTUNREACH`) now fail B,
  C, W-H and W-E instead of passing them. That fails closed (P-5). In Phase D, a DNS or routing
  failure on an outside runner will stop the run rather than pass it, and the runner must find out
  why.

### Coverage table rows verified in round 2

| Item | Status | Evidence |
|---|---|---|
| B and C cannot pass on a TLS failure | Verified | T-6 and T-8 red at `cfd887f`, green at `23a1f3b`; my trusted-certificate raw-address case now fails C; R-6's `https` probe on the simulation |
| An unsendable route template is exit 2 before any request | Verified | T-11 red, then green; the CLI exits 2 with 0 requests sent |
| `--timeout-ms` covers connecting | Behaviour verified; no unit test (for gate 2) | 290 ms run |
| Semgrep covers `deploy/` | Moved: F-ISO6-3 | Local scan: 0 results |
| All of round 1's verified rows | Still verified on `23a1f3b` | R2-2 (182, 637, 195); R2-4 (R-1 to R-8) |
| Rebase onto `df11307`; scope `df11307...HEAD` | Verified | R2-1 |

### State left

- `DigitalHubContent_E2e` was reset by this round's simulation. It holds R-7's contact and the
  seeded users.
- `DigitalHubContent_Test` is as the 637 + 195 run left it.
- `DigitalHubContent` was never opened.
- Nothing of mine is running: 4261-4266 and 4281-4289 are free, and there is no `testhost`.
- The test worktree is removed. The scratch scripts are in the session scratchpad only.

Verdict: APPROVED
