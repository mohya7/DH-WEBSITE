# website-dev-hydration test report

## Round 1

- Tester: step 6, round 1, 6 December 2026.
- Commit tested: `062d527635c549aef98fe1d11ebdaaf735ac5abe` (head of `change/website-dev-hydration`). Code identical to
  `a71b3d8`/`39c4bdd`; later commits change records only.
- Base for byte identity (C-3): `git merge-base 062d527 origin/rebuild/dotnet-platform` = `c061465fdd75b5d93c9581f90f886f5697c584c5`,
  which is also `origin/rebuild/dotnet-platform` itself (no rebase).
- Checkouts: `git worktree add --detach ../dh-platform-claude-website-dev-hydration-test 062d527` (head) and
  `git worktree add --detach ../dh-platform-claude-website-dev-hydration-tbase c061465` (base build). Both removed at the end.
  The developer's worktree and `D:\work\DigitalHub\dh-platform` were not used for testing.
- Node v24.19.0, next 16.4.6, installed Chrome. Logs in the session scratchpad
  `C:\Users\alimo\AppData\Local\Temp\claude\52b9fb96b355b0f8\a92668fd-8674-447d-8680-8f378053d4ea\scratchpad\wdh-test\` (called `SCR\` below).
- Ports: 4234 to 4237 only, plus 4284/4285 opened by the unchanged `npm test`, and OS-assigned internal `next dev` ports.
  Before the first server: `netstat -ano | grep LISTEN | grep -E ':(42[0-9][0-9]) '` showed only 4210 (PID 27136),
  4211 (48612), 4212 (41688); they were never started, stopped or requested.

### Checks

#### 1. Red test was red (C-5, C-10)

Commit order: `7c04511` (tests, config, `test:dev`) precedes `a71b3d8` (adds `src/dev/preview-html.ts` and `scripts/dev-server.ts`).
`git diff --stat 7c04511 062d527 -- website/test website/dev-tests website/playwright.dev.config.ts` is empty: the tests were not changed after red.
All six subjects start with `website-dev-hydration:` and carry the `Co-Authored-By` trailer.

T1 at `7c04511` (`ls website/src/dev website/scripts/dev-server.ts`: both "No such file or directory"):

```
$ npx vitest run test/dev-preview.test.ts                          EXIT 1
 FAIL  test/dev-preview.test.ts [ test/dev-preview.test.ts ]
Error: Cannot find module '../scripts/dev-server' imported from .../website/test/dev-preview.test.ts
 Test Files  1 failed (1)
      Tests  no tests
```

The plan names the missing `src/dev/preview-html.ts`; the first import that fails is `../scripts/dev-server`, which the same
commit also lacks. Both are added by `a71b3d8`. The reason is the one the plan intends (the module under test does not exist).

T2 at `7c04511` against plain `next dev` (`out/` copied from the base build, which is byte-identical to the head's, check 5):

```
$ WEBSITE_DEV_PORT=4234 WEBSITE_BUILT_PORT=4237 npm run test:dev    EXIT 1     (SCR\t2-red.log)
  x 1..7 [dev]    (all seven)
  ok 8..14 [built] (all seven)
  7 failed
  7 passed (2.0m)
```

Failing assertions in the `dev` project (counts across the seven tests): `hydration or script-tag messages` 6, `page errors` 4,
`requests to /_next/` 6, `<body> classes` 7, `<html> has nav-shown` 2, `<html> classes` 1, `console errors outside the allow-list` 6,
and on `/` `data-dh-intro {"dhIntro":false,"h1Ready":false,"h1AriaHidden":0,"canvases":["300x150","300x150"],"canvasesGrown":false,"pinSpacer":false}`,
`h1 ready`, `h1 aria-hidden spans`, `hero canvases`, `pin-spacer`, `/_next/ scripts in the DOM`, `design scripts in the DOM more than once`.
Messages include `"Encountered a script tag while rendering React component. ..."` and `"Hydration failed because the server rendered HTML didn't match the client. ..."`.
The `built` project (out/ served statically on 4237) passed all seven: the shipped site has none of the errors (owner's "first confirm").

T1 on head:

```
$ npx vitest run test/dev-preview.test.ts                          EXIT 0
 Test Files  1 passed (1)
      Tests  13 passed (13)
```

#### 2. Test plan 5.2, as written (in `website/` of the head checkout)

| Step | Command | Exit | Output |
| --- | --- | --- | --- |
| 1 | `npm ci` | 0 | "found 0 vulnerabilities"; `git status --short` empty afterwards |
| 2 | `npm run typecheck` | 0 | `tsc --noEmit`, no output |
| 3 | `npm test` | 0 | `Test Files 28 passed (28)`, `Tests 516 passed \| 1 skipped (517)`; afterwards no 42xx listener of mine left |
| 4 | `npm run design:check -- --source-dir "D:\work\DigitalHub\New Website\DH-WEBSITE-main"` | **1** | `Error: js/hero-fluid.js: line 7 is not "import WebGLFluid from \"./webgl-fluid-lib.js?v=26\";"`. Same command in the base checkout: EXIT 1, same error. `file ".../DH-WEBSITE-main/js/hero-fluid.js"`: "with CRLF line terminators". See finding m-3. |
| 4 (git ref) | `npm run design:check` | 0 | "Loading order: all 10 design sets match the 29 old pages they come from." "All 25 files match: 24 identical, 1 ported with the recorded change." `git diff --quiet c061465 062d527 -- website/design`: EXIT 0 |
| 5 | Base and head, each `CONTENT_SOURCE=snapshot PUBLIC_SITE_URL=https://digitalhub.com.eg PUBLIC_FORMS_API_URL=http://127.0.0.1:5098 npm run build`, then `find . -type f -print0 \| sort -z \| xargs -0 sha256sum`, then `diff out-base.txt out-head.txt` | 0 / 0 / 0 | Both builds "25 pages, plus error pages: 404.html, 500.html", "Static HTML: no page contains Next's client runtime…", "Build output checks passed." 168 files each, `diff` empty. Repeated after the consent build (`out-head2.txt`): `diff` EXIT 0. `grep -rl "dev-server\|preview-html\|devRuntimeTraces\|__nextHmr" out`: nothing. **out/ is byte-identical to c061465.** |
| 5 (extra) | Same with `SNAPSHOT_SETTINGS_FIXTURE=consent`, base and head | 0 / 0 / 0 | 170 files each, `diff` empty |
| 6 | `PLAYWRIGHT_CHANNEL=chrome WEBSITE_TEST_PORT=4235 npm run test:browser` (default build) | 0 | `4 passed`, `25 skipped` |
| 6 | same, consent build | 0 | `28 passed`, `1 skipped`. All 29 pass across the two builds, as in CI |
| 7 | `SECTION_COMPARE_PORT=4236 npm run compare:sections` | 0 | "104/119 sections match; 15 accepted; 0 failures (including chrome)." Denominator 119 |
| 8 | `WEBSITE_DEV_PORT=4234 WEBSITE_BUILT_PORT=4237 npm run test:dev` (after the head build), run 3 times | **1, 1, 0** | Run 1: `1 failed, 13 passed` (`x 1 [dev] › /`), preview line `next dev on 127.0.0.1:62357`. Run 2: `1 failed, 13 passed` (`x 1 [dev] › /`), internal 59594. Run 3: `14 passed (1.1m)`, internal 52792. Failure in both: `console errors outside the allow-list` = `"Failed to load resource: the server responded with a status of 500 (Internal Server Error) @ http://127.0.0.1:4234/favicon.ico"`. See finding M-1. After the runs `netstat -ano \| grep LISTEN \| grep -E ':(62357\|59594\|52792\|423[4-9]) '`: nothing (EXIT 1): no orphan, forked server included |
| 9 | Manual, below | see below | |
| 10 | `npm audit --audit-level=high` | 0 | "found 0 vulnerabilities" |

C-7: `playwright.dev.config.ts` sets `channel: "chrome"`, 1440x900, `reducedMotion: "no-preference"`, `hasTouch: false`, `isMobile: false`; all T2 runs used installed Chrome.

#### 3. Step 9 manual check through the real `dev-server.ts` (C-8)

Started with `CONTENT_SOURCE=snapshot PUBLIC_SITE_URL=http://127.0.0.1:4234 npm run dev -- -p 4234`:
`Website dev preview: http://127.0.0.1:4234 (next dev on 127.0.0.1:60593, client runtime removed)`. Driven with a Playwright
script in headed installed Chrome, 1440x900, reduced motion off.

- **Hero not blank.** `/` 200, after 6 s: `{"dhIntro":"play","html":"lenis lenis-smooth nav-shown","h1":"h1-wrap ready","canvases":["1440x900","1425x900"],"next":0,"h1text":"Your strategy is right.\nYour systems are holding it back."}`.
  Screenshot `SCR\shots\home.png`: nav, headline, sub-line, particle field, partner strip. Console on that load: `404 /undefined` and **`500 /favicon.ico`** (M-1).
  Five more loads on the warm server: four completed, each with only `404 /undefined` and `404 /favicon.ico`; one did not complete (the headed window closed, "Target page, context or browser has been closed"; no result, not counted).
- **Edit and reload.** `/services/ai-automation` before: `{"status":200,"editprobe":false,"original":true}`. After changing
  `packages/blocks/src/sections/ServiceHero.tsx` "Agent network · active" to "Agent network EDITPROBE · active" in my detached checkout:
  `{"status":200,"editprobe":true,"original":false}`. Reverted with `git checkout --`: `{"status":200,"editprobe":false,"original":true}`.
- **Render error shows Next's overlay (required).** Added `throw new Error("tester render error probe");` as the first line of
  `PrivacyCareers()` in `src/app/privacy-careers/page.tsx` (my checkout only). `curl -D -`: `HTTP/1.1 500 Internal Server Error`.
  Chrome: `{"status":500,"overlay":{"portal":true,"mentions":true,...},"ws":["ws://127.0.0.1:4234/_next/hmr?id=epsYh-CK5BofL0aFw_Xqf"]}`.
  Screenshot `SCR\shots\overlay.png`: "Runtime Error / Server", "tester render error probe", `src\app\privacy-careers\page.tsx (12:9) @ PrivacyCareers`.
  Reverted; `curl` 200, 0 `/_next/` lines, `<h1>Applying to Digital Hub</h1>`. `git status --short` clean afterwards.
- **Stop.** Not stopped with Ctrl+C (a background shell cannot deliver a console Ctrl+C here). Stopped instead by killing the
  direct `next dev` child, which exercises the `child.on("exit")` path of `stop()`:
  `taskkill /PID 35476 /F` (the `next dev -p 60593` child of my preview PID 60708) gave "SUCCESS". The preview then exited 1,
  the forked server PID 4768 was gone, and `netstat ... ':(4234|60593) '` printed nothing. The SIGINT path is NOT RUN (see below).

#### 4. C-1 lifecycle timeout, live case (was NOT RUN in implementation.md)

Preview started on 4234 (`next dev on 127.0.0.1:64837`). A helper (`SCR\grab.mjs`) retried binding 127.0.0.1:64837 every 20 ms;
then `taskkill /PID 44248 /F /T` killed my `next dev` child and its forked server ("SUCCESS ... PID 34756 (child process of PID 44248)").
The helper bound the port at 10:31:21.953Z. Preview output:

```
dev-server: next dev is still listening on 127.0.0.1:64837 10 s after the stop (child PID 44248). Stop it by hand.
PREVIEW EXIT 1 10:31:32
```

C-1 holds: it names the internal port and the child PID and exits non-zero. The helper released the port after 25 s; netstat then showed 64837 closed.
A second run, tree-killing the child with no helper (internal 54251): preview `EXIT 1`, 4234 and 54251 closed.

#### 5. Track checklist

This change is in no track (plan section 1); no G1, G2 or G3 checklist applies. General rules checked: red first (check 1),
no gate or test weakened (`git diff --stat c061465 062d527` touches only the 12 files of plan section 4 and the records:
no change to `src/build/*`, `scripts/strip-runtime.ts`, `scripts/check-output.ts`, `src/design/*`, `website/design/*`,
`packages/blocks/*`, workflows, `expected.json`, `design.test.ts`, `strip-runtime.test.ts` or any lockfile; C-4),
`out/` identity, design check (git ref), section comparison, ports 42xx.

#### 6. Security

| Check | Command | Exit | Output |
| --- | --- | --- | --- |
| npm audit, website, full tree | `npm audit --audit-level=high` | 0 | found 0 vulnerabilities |
| npm audit, studio, full tree | `npm audit --audit-level=high` (in `studio/`, from the lockfile) | 0 | found 0 vulnerabilities |
| Gate script, website | `RUNNER_TEMP=SCR/rt-web sh ../.github/security/run-npm-audit.sh website` | 0 | "website: 0 finding(s) at the gate's level; 0 known, 0 new." |
| Gate script, studio | `RUNNER_TEMP=SCR/rt-studio sh ../.github/security/run-npm-audit.sh studio` | 0 | "studio: 0 finding(s) at the gate's level; 0 known, 0 new." |
| Semgrep gate | `RUNNER_TEMP=SCR/rt-sg sh .github/security/run-semgrep.sh` (repo root) | 0 | "semgrep: 1 finding(s) at the gate's level; 1 known, 0 new." 9 results, none in a changed file (`dev-server`, `preview-html`, `dev-preview`). |
| Semgrep, paths outside the gate's roots | `semgrep scan ... --config p/javascript --config p/typescript --config p/owasp-top-ten --config p/secrets website/dev-tests website/playwright.dev.config.ts` | 0 | results 0, errors 0 |
| gitleaks | NOT RUN: gitleaks is not installed (`which gitleaks`: no gitleaks). Covered by `security.yml` jobs `gitleaks-pr` and `gitleaks-history`. |
| Secrets in the diff | `git diff c061465 062d527 \| grep -inE "^\+.*(password\|secret\|token\|api[_-]?key\|bearer\|BEGIN .* PRIVATE\|connectionstring)"` | | 3 lines, all prose in the records (semgrep's `p/secrets` config name, "No secrets", `CONTENT_BUILD_TOKEN` mentioned by name). No value. No secret in any log above. |
| `run-dotnet-audit.sh` | NOT RUN: no .NET file or package changed. Covered by `security.yml` job `dotnet-vulnerable`. |

Routes: the change adds no API, form or admin route and no `web.config`/CSP change, and `out/` is byte-identical, so the
role matrix, the website-host checks on admin/auth routes, unknown-field rejection, body cap and RFC 7807 shape are not applicable.
No login or permission changed. The dev preview is a local proxy; I probed it as one (server on 4234):

- Not an open proxy: `curl -H "Host: evil.example" /about` 200 from the local child; `--request-target "http://evil.example/about"` 200 and
  `--request-target "//evil.example/about"` 200, both answered by the local child (T1.8 asserts the same on a stub).
- Next's own dev cross-origin guard survives the proxy (it forwards `Origin` unchanged): WebSocket upgrade to `/_next/hmr` with
  `Origin: http://127.0.0.1:4234` gets `101 Switching Protocols`, with no Origin `101`, with `Origin: http://evil.example` or `null` `Unauthorized`
  (also with `Host: evil.example`); `curl -H "sec-fetch-mode: no-cors" -H "sec-fetch-site: cross-site" -H "referer: http://evil.example/" /_next/static/chunks/x.js` 403.
- Encoding: `accept-encoding: gzip, br` from the client still gets plain HTML with 0 matches of `__next`, `/_next/` or `TURBOPACK`, `content-length: 62177`.
- `HEAD /`: 200 with headers, no body.
- Arguments (`npx tsx scripts/dev-server.ts <args>`): `--turbo`, `-p`, `-p 0`, `-p 70000`, `-p 42x4`, `--port=4235`, `-H`, `-H -p`, `foo` each EXIT 2 with a message naming the argument.
  Port already taken (`-p 4234` while my preview held it): "dev-server: 127.0.0.1:4234 is already in use. Choose another with -p." EXIT 1, no `next dev` started.
  `PORT=abc`: see m-2.
- Default bind: the preview listens on `127.0.0.1:4234` and the child on `127.0.0.1:<internal>` (netstat), narrower than plain `next dev`.

#### 7. NOT RUN

- `dotnet test -c Release` in `api/`: no file under `api/` changed. CI job `api`.
- Studio `npm test`, `npm run build`, `npm run test:e2e`: no file under `studio/` or `packages/` changed. CI job `studio`.
- Ctrl+C (SIGINT) stop of `npm run dev`: a console Ctrl+C cannot be sent from my background shell. The child-exit and C-1 timeout
  paths were run instead (checks 3 and 4). No CI job covers it (T2 and the dev server are local only, C-8).
- gitleaks and `run-dotnet-audit.sh`: above.

### Findings

**M-1. Major. T2 (`npm run test:dev`, plan 5.2 step 8, required for gate 2 by C-8) fails in 2 of 3 runs on the head: `/favicon.ico` answers 500 under `npm run dev`, a console error outside the allow-list on the home page.**

- Steps to reproduce (head checkout, `website/`, after `npm run build`):
  1. `WEBSITE_DEV_PORT=4234 WEBSITE_BUILT_PORT=4237 npm run test:dev`. Runs 1 and 2: EXIT 1, `x 1 [dev] › /: no hydration, no runtime, ...`,
     `Error: console errors outside the allow-list` with
     `"Failed to load resource: the server responded with a status of 500 (Internal Server Error) @ http://127.0.0.1:4234/favicon.ico"`.
     Server log: `⨯ Error: Page "/[[...path]]/page" is missing param "/[[...path]]" in "generateStaticParams()", which is required with "output: export" config. ... page: '/favicon.ico'` then `GET /favicon.ico 500 in 586ms`. Run 3: EXIT 0.
  2. Deterministic form: start `npm run dev -- -p 4234` fresh, then `curl /favicon.ico` 500, `curl /favicon.ico` 500, `curl /` 200, `curl /favicon.ico` 404.
  3. It is not limited to the first request: my first headed home load on the already-warm server (after the curl sequence above) also logged `500 /favicon.ico`
     (server log: `GET /undefined 404`, the same "missing param" error, `GET /favicon.ico 500 in 587ms`). The next four completed home loads logged 404.
- Expected: plan 5.1 T2 and C-8: "T2 passes in both projects, `dev` and `built`" on the final head; every console error on `/` under `npm run dev`
  is one of the two allowed 404s (the owner asked for the dev console errors to be fixed, and item (3) for the home page's failing resource).
- Actual: on a fresh server the `dev` project's `/` test fails in 2 of 3 runs; under `npm run dev` the home page intermittently shows a 500 for `/favicon.ico`.
- Attribution: the 500 is `next dev`'s own answer from the catch-all route, which the preview passes through by design (status 500 or above).
  It is not new: in the red run on plain `next dev` the server log also has `GET /favicon.ico 500 in 576ms` (`SCR\t2-red.txt` line 912).
  But the change's own gate test does not pass reliably, and `implementation.md` point 5 ("In the T2 runs `next dev` answered it 404")
  and step 8 (`14 passed`) do not describe what a fresh run gives. The fix is the developer's/architect's to choose.

**m-1. Minor. `website/README.md` states the dev 404 difference backwards.**

- Steps: with the preview running, `curl -s http://127.0.0.1:4234/nope | grep -o '<meta name="robots"[^>]*>'` and `grep -o '<meta name="robots"[^>]*>' out/404.html`.
- Expected (README): "its 404 page has no `noindex` meta".
- Actual: dev 404 has two, `<meta name="robots" content="noindex"/>` and `<meta name="robots" content="noindex, follow"/>`; `out/404.html` has only
  `<meta name="robots" content="noindex, follow"/>`. Dev's 404 has an extra bare `noindex`, not a missing one (plan 2.5 line 158 has the same wording).

**m-2. Minor. A non-numeric `PORT` environment variable gives a raw stack trace, not a message.**

- Steps: `PORT=abc npx tsx scripts/dev-server.ts`.
- Expected: a one-line `dev-server:` message as for `-p abc` (EXIT 2), since the README documents `PORT` as the default source of the port.
- Actual: `RangeError [ERR_SOCKET_BAD_PORT]: options.port should be >= 0 and < 65536. Received type number (NaN).` with a stack, EXIT 1. Nothing is left listening.

**m-3. Minor (pre-existing, not caused by this change). Plan 5.2 step 4 as written exits 1, on head and on base.**

- Steps: `npm run design:check -- --source-dir "D:\work\DigitalHub\New Website\DH-WEBSITE-main"` in the head and the base checkouts.
- Expected: exit 0 (plan 5.2 step 4).
- Actual: EXIT 1 on both, `Error: js/hero-fluid.js: line 7 is not "import WebGLFluid from \"./webgl-fluid-lib.js?v=26\";"`;
  `file` reports the source checkout's `js/hero-fluid.js` "with CRLF line terminators". The git-ref form `npm run design:check` (what CI's
  `website` job runs) passes, and `website/design/` is unchanged. Recorded so the planned command is not reported as passing.

### Coverage table rows verified

| Item | Status | Evidence (this round) |
| --- | --- | --- |
| Shipped `out/` free of the script-tag and hydration errors, served statically on 42xx | Verified | Red run, `built` 7 of 7 on 4237 against plain `next dev` |
| (1) No "Encountered a script tag" under `npm run dev` | Verified | Red: present; green runs 1 to 3: `hydration or script-tag messages` never failed |
| (2) No hydration/attribute mismatch; scripts' work survives on `/` | Verified | Green: test 7 `[dev]` passed in all 3 runs; manual home state and screenshot |
| Body and html classes in dev equal `out/` on six pages | Verified | Tests 2 to 6 `[dev]` passed in all 3 runs; test 1's class checks did not fail |
| (3) The 404s identified and left as design parity | Partly | `/undefined` and `/favicon.ico` 404 confirmed; but `/favicon.ico` also answers 500 under dev (M-1) |
| `out/` byte-identical to base | Verified | 168 files, `diff` empty, twice; consent build 170 files, empty |
| Scripts in `out/` run in place, synchronously | Verified | Byte identity; `built` home state; T1.2 |
| `website/design/` unchanged; design check | Verified (git ref) | `git diff --quiet` 0; `design:check` 0; `--source-dir` form fails on base too (m-3) |
| Not done with `suppressHydrationWarning` | Verified | Runtime removed; T1.1 and T2 `/_next/` checks |
| Dev preview does not reach the static build (T1.7) | Verified | T1.7 passes; `out/` greps clean; byte identity |
| Fails closed on unknown runtime shapes (T1.5) | Verified | T1 13 of 13 |
| Error overlay through the preview; WebSocket tunnelled | Verified | Manual: 500, overlay, `ws://127.0.0.1:4234/_next/hmr?...`, screenshot |
| Red tests first | Verified | Check 1 |
| typecheck, `npm test`, `test:browser` (29), `compare:sections` (119) | Verified | Check 2 |
| T2 passes on the final head (C-8) | **Not verified** | 2 of 3 runs EXIT 1 (M-1) |
| Ports and processes (C-9) | Verified | Only 4234 to 4237 and internal ports used; netstat clean after every run; 4210 to 4212 untouched |
| C-1 timeout exits non-zero naming port and PID | Verified, live | Check 4 |
| README and `phase-c-website.md` | Verified, one error | m-1 |

### Notes on my own run

- My two temporary source edits (ServiceHero string, render-error throw) were in my detached test checkout only, each reverted with `git checkout --`; `git status --short` was clean after each.
- A probe script I copied into the checkout (`website/manual-tmp.mjs`) was removed; the checkout was clean before removal.
- One shell of mine waited on a wrong output-file name; I killed that shell (my PID 63397, a `bash` loop running `sleep`). It had started nothing.
- Processes I stopped, all my own and all in this test checkout: `next dev` children 35476, 35420 (tree), 44248 (tree). Nothing else.

Round 1 verdict, kept as a note: CHANGES NEEDED (M-1 Major; m-1, m-2, m-3 Minor). Round 2 below replaces it.

## Round 2

- Tester: step 6, round 2 (the last allowed round), 6 December 2026.
- Commit tested: `e715884698be6937eb1fd0d19de8b3627de9b34c` (`change/website-dev-hydration`; code last changed at `3a0bc63`).
  Against plan revision 2 (`315ba7a`) and `plan-approval.md` "Round 2", conditions C-1 to C-14.
- Base (C-3): `git merge-base HEAD origin/rebuild/dotnet-platform` = `c061465fdd75b5d93c9581f90f886f5697c584c5`. No rebase.
- Fresh checkouts: `git worktree add --detach ../dh-platform-claude-website-dev-hydration-test2 e715884` and
  `../dh-platform-claude-website-dev-hydration-tbase2 c061465`. Both had `npm ci` EXIT 0. Both were removed at the end
  (`git worktree remove --force`, EXIT 0 each; `git worktree list` now shows only the developer's worktree).
  I did not use the developer's worktree or `D:\work\DigitalHub\dh-platform` for testing.
- Logs: `C:\Users\alimo\AppData\Local\Temp\claude\52b9fb96b355b0f8\a92668fd-8674-447d-8680-8f378053d4ea\scratchpad\wdh-test2\` (`SCR2\` below).
- Ports: 4234 to 4237, plus OS-assigned internal and stub ports. `npm test` opened 4284/4285 itself. 4210, 4211 and 4212 were listening
  throughout and I never touched them.

### Scope and commits (C-4, C-10)

- `git diff --stat c061465 e715884`: the same 12 files as Round 1, nothing else.
- Since `062d527`, the commits touched these files:
  - `c56a796` and `6ef4ae7`: `test/dev-preview.test.ts`.
  - `141df8d` and `00972e6`: `scripts/dev-server.ts`.
  - `ad98b2d`: `dev-tests/hydration.spec.ts`.
  - `dc802ce` and `3a0bc63`: `README.md`.
  - The rest are records.
- Nothing changed in `src/build/*`, `src/app/*`, `next.config.ts`, `src/design/*`, `website/design/*`, `packages/blocks/*`, workflows,
  `expected.json`, `design.test.ts`, `strip-runtime.test.ts` or any lockfile.
- All 10 new subjects start with `website-dev-hydration:` and carry `Co-Authored-By: Claude Opus 5.5`.
- Each red commit precedes its fix. `git diff --stat 6ef4ae7 e715884 -- website/test` is empty: the tests were not changed after red.

### 1. Red tests were red (C-5)

```
$ git checkout --detach c56a796 && npx vitest run test/dev-preview.test.ts            EXIT 1
     × takes the port from -p, else PORT, else 3000, and refuses a PORT that is not a port
      Tests  1 failed | 13 passed (14)
$ git checkout --detach 6ef4ae7 && npx vitest run test/dev-preview.test.ts            EXIT 1   (on top of 315ba7a/d3b812c, before the retry)
     × T1.10 (a) ... AssertionError: expected 500 to be 404
     × T1.10 (b) ... expected 500 to be 404
     × T1.10 (c) ... (body: first 500's body, not the retry's)
     × T1.10 (e) ... expected 500 to be 404
     × T1.10 (f) ... expected 500 to be 502
     × T1.10 (g) ... expected 500 to be 504
      Tests  6 failed | 15 passed (21)
```

T1.10 (a) fails for the reason the plan gives: the 500 is passed through. T1.10 (d), POST not retried, passes on red, as it should.
On head, `npx vitest run test/dev-preview.test.ts` gives EXIT 0, `Tests 21 passed (21)`.

### 2. Plan 5.2, revision 2, as written

| Step | Command | Exit | Output |
| --- | --- | --- | --- |
| 1 | `npm ci` | 0 | head and base checkouts |
| 2 | `npm run typecheck` | 0 | no output |
| 3 | `npm test` | 0 | `Test Files 28 passed (28)`, `Tests 524 passed \| 1 skipped (525)`; no 42xx listener of mine afterwards |
| 4 | `npm run design:check` (git ref) and `git diff --quiet c061465 HEAD -- design` | 0 / 0 | "All 25 files match: 24 identical, 1 ported with the recorded change." The `--source-dir` form still exits 1 with the same `js/hero-fluid.js: line 7` error as on base. It is pre-existing and is not counted as a pass (m-3, accepted in plan revision 2). |
| 5 | Base and head builds, each `CONTENT_SOURCE=snapshot PUBLIC_SITE_URL=https://digitalhub.com.eg PUBLIC_FORMS_API_URL=http://127.0.0.1:5098 npm run build`, then sha256 of every file and `diff` | 0 / 0 / 0 | Before the head build, `git status --short` printed 0 lines (C-13). Both builds: "Build output checks passed." 168 files, `diff` empty. Repeated after the consent build: `diff` EXIT 0. Consent build (`SNAPSHOT_SETTINGS_FIXTURE=consent`) on base and head: 170 files, `diff` empty. **`out/` is byte-identical to c061465.** |
| 6 | `PLAYWRIGHT_CHANNEL=chrome WEBSITE_TEST_PORT=4235 npm run test:browser` | 0 / 0 | Default build: `4 passed`, `25 skipped`. Consent build: `28 passed`, `1 skipped`. All 29 pass across the two. |
| 7 | `SECTION_COMPARE_PORT=4236 npm run compare:sections` | 0 | "104/119 sections match; 15 accepted; 0 failures (including chrome)." |
| 8 | `WEBSITE_DEV_PORT=4234 WEBSITE_BUILT_PORT=4237 npm run test:dev`, **8 fresh runs** (plan asks for 5), with the tightened spec of C-12 | 0 × 8 | See the table below. |
| 9 | M-1 deterministic check | pass | See section 3. |
| 10 | Manual check | pass | See section 4. |
| 11 | `npm audit --audit-level=high` | 0 | found 0 vulnerabilities |

Step 8, one line per fresh run. "Retry lines" counts `dev-server: next dev answered` lines. "next dev 500s" counts `next dev`'s own `GET /favicon.ico 500` log lines.
"Left listening" counts listeners on 4234, 4237 and the internal port after teardown.

| Run | EXIT | `next dev on 127.0.0.1:` | Result | Retry lines | `next dev` 500s | Left listening |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 0 | 52065 | 14 passed (1.1m) | 0 | 0 | 0 |
| 2 | 0 | 60885 | 14 passed (1.2m) | 1 | 1 | 0 |
| 3 | 0 | 56528 | 14 passed (1.2m) | 0 | 0 | 0 |
| 4 | 0 | 49757 | 14 passed (1.1m) | 1 | 1 | 0 |
| 5 | 0 | 63337 | 14 passed (1.1m) | 0 | 0 | 0 |
| 6 | 0 | 61313 | 14 passed (1.1m) | 1 | 1 | 0 |
| 7 | 0 | 59322 | 14 passed (1.1m) | 0 | 0 | 0 |
| 8 | 0 | 49351 | 14 passed (1.1m) | 0 | 0 | 0 |

The retry lines in runs 2, 4 and 6 are each:
`[WebServer] dev-server: next dev answered 500 for /favicon.ico; rendered / (200) and retried: 404`.
So the race that failed Round 1 happened in 3 of 8 runs, and each time the browser received a 404 and the test passed.
In Round 1 the same race failed the test. After all runs, `netstat -ano | grep LISTEN | grep -E ':(423[4-9]) '` printed nothing (EXIT 1).
C-7 holds: the config is unchanged, with installed Chrome, 1440x900, reduced motion off and no touch.
C-12 holds: `hydration.spec.ts:74` now counts a failed request as allowed only when it `startsWith("404 ")`.

### 3. Step 9, M-1 deterministic check (C-8)

Fresh `CONTENT_SOURCE=snapshot PUBLIC_SITE_URL=http://127.0.0.1:4234 npm run dev -- -p 4234` (4234 shown free first):
`Website dev preview: http://127.0.0.1:4234 (next dev on 127.0.0.1:51542, client runtime removed)`. `MSYS_NO_PATHCONV=1`.

- **Before any page:** `curl` printed `/favicon.ico 404`, `/favicon.ico 404`, `/nope 404`, `/x/y.png 404`.
  - Server log: `GET /favicon.ico 500 in 687ms`, then `dev-server: next dev answered 500 for /favicon.ico; rendered / (200) and retried: 404`.
  - In Round 1, on 062d527, the same first two curls gave `500`.
- **After an edit:** appended `// tester edit probe 1` to `src/content/site.ts` and waited 2 s. `curl` printed `/favicon.ico 404` and `/nope 404`.
  - Log: `GET /favicon.ico 500`, then `dev-server: next dev answered 500 for /favicon.ico; rendered / (200) and retried: 404`.
  - `/nope` came second and needed no retry, because the favicon's warm-up had already rendered `/`.
  - Re-armed with a second edit and asked `/nope` first: `/nope 404`. Log: `GET /nope 500 in 1155ms`, then
    `dev-server: next dev answered 500 for /nope; rendered / (200) and retried: 404`. Then `HEAD /favicon.ico` gave 404.
  - Each edit was reverted with `git checkout --`. From the repository root, `git status --short -- website/src packages/blocks/src` printed nothing (C-13).
- **Headed Chrome right after an edit, three times** (append, wait 2 s, load `/`, revert):
  - Each load gave `{"status":200,"dhIntro":"play","html":"lenis lenis-smooth nav-shown","h1":"h1-wrap ready","canvases":["1440x900","1425x900"],"next":0}`.
  - The console held exactly `404 .../undefined` and `404 .../favicon.ico`, and nothing else.
  - Server log: `GET /favicon.ico 404` each time. The page rendered first, so the browser did not exercise the retry here; T2 runs 2, 4 and 6 above did.
  - After each revert, `git status --short -- website/src packages/blocks/src` printed nothing.

### 4. Step 10, manual check through the real `dev-server.ts` (C-8)

Same server, headed installed Chrome at 1440x900, reduced motion off.

- **Hero:** see the three loads above. Screenshots are `SCR2\shots\home1.png` to `home3.png`.
- **Edit and reload:**
  - Before the edit: `{"status":200,"editprobe":false,"original":true}`.
  - After changing `ServiceHero.tsx` to "Agent network EDITPROBE · active": `{"status":200,"editprobe":true,"original":false}`.
  - After reverting: `{"status":200,"editprobe":false,"original":true}`.
- **Render error (required):**
  - I added `throw new Error("tester render error probe");` to `PrivacyCareers()`. `curl /privacy-careers` gave `500`.
  - Chrome: `{"status":500,"overlay":{"portal":true,"mentions":true},"ws":["ws://127.0.0.1:4234/_next/hmr?id=UWs1DNLaCIydECKXLVQKf"]}`. Screenshot `SCR2\shots\overlay.png`.
  - Log: `dev-server: next dev answered 500 for /privacy-careers; rendered / (200) and retried: 500`. The real error is not hidden, and Next's overlay still shows.
  - After reverting: `200`, 0 `/_next/` lines, `<h1>Applying to Digital Hub</h1>`.
  - From the repository root: `git status --short -- website/src packages/blocks/src` and `git status --short` both printed nothing (C-13).
- **Stop:**
  - `taskkill /PID 60600 /F` on my preview's `next dev` child (tree: tsx 54732, preview 992, next dev 60600, forked server 27572). This exercises the child-exit path.
  - The preview exited 1. `netstat ... ':(4234|51542) '` printed nothing, and none of the four PIDs was left.
  - Ctrl+C is NOT RUN, as in Round 1: a background shell cannot deliver it. No CI job covers it.

### 5. The retry, probed for abuse (C-11)

`SCR2\probe.mts` and `SCR2\probe2.mts` run the real `createPreviewServer` with `retryTimeoutMs: 1500` against a stub child on OS-assigned loopback ports.
`npx tsx ...` EXIT 0 both times, and no uncaught exception (`crashed: ""`).
The table lists what the stub received and what the client got.

| Case | Stub saw | Client got | Log |
| --- | --- | --- | --- |
| Persistent GET 500 (real error) | `GET /broken`, `GET /`, `GET /broken` | 500, the retry's body | `...answered 500 for /broken; rendered / (200) and retried: 500` |
| Everything 500, `/` included | `GET /x`, `GET /`, `GET /x` (no loop) | 500 | `rendered / (500) and retried: 500` |
| POST, PUT, PATCH, DELETE, OPTIONS with a body, answered 500 | one request each, body delivered (3 bytes) | 500, passed through | none: not retried |
| GET with a 15-byte body (`content-length`), and GET chunked (6 bytes) | first `body=15` / `body=6`; warm-up `body=0`; retry `body=0` | 500 | one retry line: **no body is replayed** |
| HEAD 500 | `HEAD`, `GET /`, `HEAD` | 500, no body | one line |
| 503 | retried the same way | 503 | `answered 503 ... retried: 503` |
| Retry hangs | `GET /hang`, `GET /`, `GET /hang` | **504** `text/plain` `dev-server: retry GET /hang failed: no answer in 1500 ms` | same line |
| Warm-up hangs | `GET /hang2`, `GET /` (no retry) | **504** `dev-server: warm-up GET / for /hang2 failed: no answer in 1500 ms` | same line |
| Warm-up connection dropped | `GET /drop`, `GET /` (no retry) | **502** `dev-server: warm-up GET / for /drop failed: socket hang up` | same line |
| `Host: evil.example` / absolute-form `http://evil.example:80/steal?q=1` / `//evil.example/steal`, each answered 500 | all three requests at the stub with `host=127.0.0.1:<stub>`, paths `/a`, `/steal?q=1`, `/steal` | stub's 500 | one line each: **not an open proxy** through the retry |
| Path `/<script>alert(1)</script>?x=%0d%0aInjected:1` with a dropped warm-up | — | 502 `text/plain; charset=utf-8`, path percent-encoded (`%3Cscript%3E...%0d%0a`) | one line, no CR/LF |
| 10 parallel cold unknown paths | 10 first tries, 10 `GET /`, 10 retries | `404` × 10 | 10 lines (one extra render each, accepted in plan-approval Round 2) |
| Client aborts during the warm-up | `GET /abort`, `GET /`, `GET /abort` | — | one line; the proxy kept answering (`still alive`: 200) |

The 502/504 bodies carry only the stage, the method, the encoded path and the error text. No headers, request body or upstream content leak.
The timeout is 120 000 ms by default (`retryTimeoutMs`), which meets C-11's "at least 60 s and under 180 s".
On the live server, `Host: evil.example` on `/nope2` and `--request-target http://evil.example/zzz` both gave the local child's `404`.
A WebSocket upgrade with `Origin: http://127.0.0.1:4234` got `101`, and with `Origin: http://evil.example` got `Unauthorized` (Next's own guard, unchanged).

### 6. Round 1 findings re-checked

- **M-1: fixed.**
  - `/favicon.ico` and other unknown paths answer `next dev`'s 404 cold and after edits (section 3).
  - T2 passed 8 of 8 fresh runs with the tightened spec. The race occurred in 3 of them and was absorbed by the logged retry.
- **m-1: fixed** (`dc802ce`, `3a0bc63`).
  - The README now says dev's 404 "has an extra `<meta name="robots" content="noindex"/>` before the `noindex, follow` one that `out/404.html` has".
  - On the live server, `/nope` printed exactly those two metas.
- **m-2: fixed** (`141df8d`). With `npx tsx scripts/dev-server.ts`, each of `PORT=abc`, `PORT=""`, `PORT=0`, `PORT=70000` and `PORT=4238x` exits 2 with
  `dev-server: PORT must be a port number from 1 to 65535, not "<value>"`.
- **m-3: handled as the plan revision decided.** The `--source-dir` form still exits 1 (CRLF in the read-only source checkout), the same as on base. Step 4 now uses CI's git-ref form, which passes. Nothing is left to fix in this change.

### 7. Conditions C-1 to C-14

| Condition | Result |
| --- | --- |
| C-1 timeout path | Code unchanged since Round 1: `git diff 062d527 e715884 -- website/scripts/dev-server.ts` touches no `stopTree`, `accepting`, "still listening" or `process.exit` line. Round 1 ran the live case and it passed (exit 1, naming the port and PID). |
| C-2 README `__next` sentence | Present (1 match) |
| C-3 base | c061465 = merge-base; built and named |
| C-4 scope | Holds (Scope above); allow-list unchanged at `/undefined`, `/favicon.ico` |
| C-5 red first | Holds (section 1) |
| C-6 404 wording | `implementation.md` names `/undefined` (`webgl-fluid-lib.js:1495`) and `/favicon.ico`, and says the dev-only 500 is fixed by the retry (line 669). The pull request description is not written yet, so it is not checkable here. |
| C-7 browser context | Holds |
| C-8 gate-2 evidence | Step 8 (8 runs), step 9 and step 10: above; Ctrl+C is NOT RUN (child-exit stop shown instead) |
| C-9 ports, processes | Holds; netstat clean; 4210 to 4212 untouched |
| C-10 commits | Holds |
| C-11 failure modes | Holds (section 5; T1.10 (f), (g) pass) |
| C-12 404-only check | Holds |
| C-13 clean tree | Holds (quoted in sections 2, 3, 4) |
| C-14 README retry sentence | Present, with the exact log-line form; 502 and 504 after 120 s are named |

### 8. Security

| Check | Command | Exit | Output |
| --- | --- | --- | --- |
| npm audit, website | `npm audit --audit-level=high` | 0 | found 0 vulnerabilities |
| npm audit, studio | `npm audit --audit-level=high` | 0 | found 0 vulnerabilities |
| Gate script | `RUNNER_TEMP=SCR2/rt-web sh ../.github/security/run-npm-audit.sh website` and `... studio` | 0 / 0 | "website: 0 finding(s) at the gate's level; 0 known, 0 new." and the same for studio |
| Semgrep gate | `RUNNER_TEMP=SCR2/rt-sg sh .github/security/run-semgrep.sh` | 0 | "semgrep: 1 finding(s) at the gate's level; 1 known, 0 new."; 9 results, 0 in a changed file |
| Semgrep, `dev-tests/` and `playwright.dev.config.ts` | same packs, those paths | 0 | results 0, errors 0 |
| Secrets in the diff | `git diff c061465 e715884 -- website \| grep -inE "^\+.*(password\|secret\|token\|api[_-]?key\|bearer\|PRIVATE KEY)"` | 1 | no match |
| gitleaks | NOT RUN: not installed. Covered by `security.yml` jobs `gitleaks-pr` and `gitleaks-history`. |
| `run-dotnet-audit.sh` | NOT RUN: no .NET change. Covered by `security.yml` job `dotnet-vulnerable`. |

No route, API, `web.config` or CSP changed, and `out/` is byte-identical, so the role matrix, host checks, unknown fields, body cap and RFC 7807 do not apply.
The proxy itself was probed in section 5 and in Round 1.

### 9. NOT RUN

- `dotnet test -c Release` in `api/`: no `api/` change. Covered by CI job `api`.
- Studio tests, build and end-to-end: no `studio/` or `packages/` change. Covered by CI job `studio`.
- Ctrl+C stop of `npm run dev`: see step 10. No CI job covers it.
- gitleaks and `run-dotnet-audit.sh`: see section 8.

### Findings

None at Blocker, Major or Minor.

Observations (no change requested):
- The retry also re-renders a page with a real render error and adds one render of `/` per request, so each failing request costs two extra renders.
  It is logged, and the 500 and overlay still reach the browser.
- A transient 500 that succeeds on retry is visible only in the terminal, as C-14 and the README state.

### Coverage table rows verified (Round 2)

| Item | Status | Evidence |
| --- | --- | --- |
| `/favicon.ico` and unknown paths answer `next dev`'s 404 under `npm run dev`, cold and after an edit (T1.10, steps 8 and 9) | Verified | Sections 2, 3, 5 |
| T2 passes on 5 of 5 fresh runs, allow-list unchanged | Verified (8 of 8) | Step 8 table |
| `PORT` that is not a port refused with one line, exit 2 | Verified | Section 6 |
| `out/` byte-identical to base | Verified | Step 5, default and consent |
| Owner items (1) and (2), body/html classes, scripts' work on `/` | Verified | T2 8 of 8; headed loads |
| Error overlay and HMR WebSocket through the preview; edits show on reload | Verified | Section 4 |
| Dev preview not on the build path (T1.7), fails closed (T1.5) | Verified | T1 21 of 21; byte identity |
| typecheck, `npm test`, `test:browser` (29), `compare:sections` (119), design check (git ref) | Verified | Section 2 |
| Ports and processes | Verified | netstat after each server; only my own PIDs stopped (60600 this round) |

### Notes on my own run

- My temporary edits were all in my detached checkout, and each was reverted with `git checkout --`:
  - `src/content/site.ts`: five comment lines, one at a time.
  - The `ServiceHero.tsx` string.
  - The `privacy-careers` throw.
- A copied probe script, `website/manual-tmp.mjs`, was removed. `git status --short` was empty before I removed the worktree.
- The process I stopped this round was my own `next dev` child, PID 60600. The Playwright `webServer` stopped its own servers. Nothing else was stopped.

Round 2 verdict, kept as a note: APPROVED (no findings). Round 3 below replaces it.

## Round 3

- Tester: step 6, round 3, 6 December 2026.
- Commit tested: `3719f858c3a076dae9a2ea838e1eea3e8f04e28f` (`change/website-dev-hydration`, PR #94).
  - The code change is `20f5057`, which answers CodeQL alert 23 "Bad HTML filtering regexp" at `website/test/dev-preview.test.ts:96`, raised on the pushed head `f1ce78c`.
  - The CI failures of the `API` and `Studio` jobs on `f1ce78c` (pinned mssql image digest gone from MCR) are outside this change. As instructed, I did not test or touch them.
- Fresh checkout: `git worktree add --detach ../dh-platform-claude-website-dev-hydration-test3 3719f85`, then `npm ci` (EXIT 0). It was removed at the end (`git worktree remove --force`, EXIT 0).
  The developer's worktree was not used for testing.
- Logs: `C:\Users\alimo\AppData\Local\Temp\claude\52b9fb96b355b0f8\a92668fd-8674-447d-8680-8f378053d4ea\scratchpad\wdh-test3\` (`SCR3\` below).

### 1. Scope of the change since the pushed head

```
$ git diff --stat f1ce78c 3719f85
 .../website-dev-hydration/implementation.md        | 38 ++++++++++++++++++++++
 website/test/dev-preview.test.ts                   |  5 +--
 2 files changed, 41 insertions(+), 2 deletions(-)
```

That is only the test helper and the record. `f1ce78c` itself, against `e715884` (the commit Round 2 approved), adds only `delivery-approval.md` and `test-report.md`.
So the code under test equals Round 2's except for these 5 lines:

```diff
-const isRuntimeScript = (tag: string) => /\bsrc="\/_next\//.test(tag) || /\bid="_R_"/.test(tag) || tag === "<script>";
-const scriptTags = (html: string) => html.match(/<script\b[^>]*>/g) ?? [];
+const isRuntimeScript = (tag: string) => /\bsrc="\/_next\//.test(tag) || /\bid="_R_"/.test(tag) || /^<script>$/i.test(tag);
+// Case-insensitive, so an upper-case <SCRIPT> tag is counted too (CodeQL js/bad-tag-filter, alert 23).
+const scriptTags = (html: string) => html.match(/<script\b[^>]*>/gi) ?? [];
```

### 2. Widens, does not weaken (P-6)

Both helpers are used only in T1.2 (`dev-preview.test.ts:119-121`):
`before = scriptTags(devPage).filter(t => !isRuntimeScript(t))`, `after = scriptTags(html)`, then `expect(before.length).toBe(12)` and `expect(after).toEqual(before)`.

- `scriptTags` now also returns `<SCRIPT ...>` and mixed-case tags.
  - `after` is not filtered, so any upper-case script tag left in the preview's output now appears in `after` and fails `toEqual`. Before the change it was invisible.
  - That is strictly wider.
- `isRuntimeScript`'s bare-tag test changes from `tag === "<script>"` to `/^<script>$/i`.
  - It is still anchored to the whole tag. It only adds `<SCRIPT>` and its case variants, which the old `scriptTags` never returned, so nothing that was compared before is excluded now.
  - It applies only to `before`, the dev input. The output side stays unfiltered.
- No expected value changed: the count is still 12, and every `toContain`/`toMatch` is unchanged.

### 3. Tests on 3719f85 (in `website/`)

| Command | Exit | Output |
| --- | --- | --- |
| `npx vitest run test/dev-preview.test.ts` | 0 | `Test Files 1 passed (1)`, `Tests 21 passed (21)` |
| `npm run typecheck` | 0 | no output |
| `npm test` | 0 | `Test Files 28 passed (28)`, `Tests 524 passed \| 1 skipped (525)`. Afterwards `netstat -ano \| grep LISTEN \| grep -E ':(42[3-9][0-9]) '` printed nothing; only 4210 to 4212 remained, untouched |
| `semgrep scan ... --config p/javascript --config p/typescript --config p/owasp-top-ten --config p/secrets website/test/dev-preview.test.ts website/src/dev/preview-html.ts` | 0 | results 0, errors 0 |
| CodeQL | NOT RUN | `codeql` is not installed (`which codeql`: none). Covered by the `CodeQL` workflow (`.github/workflows/codeql.yml`) on PR #94, which must show alert 23 closed on the new head. |

### 4. The developer's claim checked: upper- and mixed-case runtime shapes are refused, not served

`SCR3\case.mts` calls the real `previewResponse` from `src/dev/preview-html.ts` (unchanged since Round 2).
Each shape is injected into a page with one design script, with input status 200 and again with 404 (`npx tsx`, EXIT 0, log `SCR3\case.log`):

| Shape injected | Result (200 and 404 alike) | Traces named |
| --- | --- | --- |
| none (clean page) | served, same status | — |
| `<SCRIPT src="/_next/static/chunks/a.js" async="">` | **500** | a /_next/ URL, a Next chunk path |
| `<Script src="/_next/static/chunks/main.js">` | **500** | same |
| `<script SRC="/_next/...">` | **500** | same |
| `<SCRIPT id="_R_">self.__next_r=...;var __nextHmrInitialVersion=...` | **500** | __next_r, __nextHmr, generic __next |
| `<SCRIPT ID="_R_">(globalThis["TURBOPACK"]...` | **500** | the Turbopack runtime |
| `<SCRIPT>(self.__next_f=...` and `<sCrIpT>self.__next_f.push(...)` | **500** | __next_f, generic __next |
| `<SCRIPT>window.__NEXT_DATA__={}` | **500** | __NEXT_, generic __next |
| `<LINK rel="preload" as="script" href="/_next/...">` | **500** | a /_next/ URL, a Next chunk path |
| `<SCRIPT\nsrc="/_next/...">`, single-quoted `src`, unquoted `src` | **500** | a /_next/ URL, a Next chunk path |
| `<SCRIPT src="/_NEXT/static/chunks/a.js">` (invented: no such Next path) | **500** | a Next chunk path |
| `<!--$--><!--/$-->` | served; the marker is removed by the build's own strip | — |
| `<SCRIPT>globalThis["turbopack"]=1</SCRIPT>` (invented, lower-case) | served | — |

The claim holds. The build's removal patterns are case-sensitive, so upper-case runtime tags are not removed. They are then caught by the case-insensitive or path-based traces, and the page is refused with 500 naming the trace. No real Next runtime shape got through.
The one served case, `globalThis["turbopack"]` in lower case, is not a shape Next emits. It loads no runtime code, because every runtime chunk lives under `/_next/` and that path is refused, so nothing can hydrate from it.
I record it as an observation, not a finding. `src/dev/preview-html.ts` needs no change for alert 23, because the alert was in the test helper's tag counter, not in a filter that protects anything.

### 5. Build-path checks: not re-run, with the reason

No build-path file changed since Round 2. `git diff --stat e715884 3719f85` touches only `website/test/dev-preview.test.ts` and records.
The test file is not imported by `next build`, `strip-runtime`, `write-seo`, `write-web-config` or `check-output`: T1.7 walks the build path and passes, and tests sit outside `src/`.
So Round 2's results stand for this head:
- `out/` byte-identical to c061465 (168 files default, 170 consent).
- `test:browser` 29.
- `compare:sections` 104/119 with 0 failures.
- Design check (git ref) passes.
- 8 of 8 `test:dev` runs passed.

These are NOT RUN this round, by decision. CI's `website` job (snapshot build, design check), `website-browser` and `section-compare` jobs run them on PR #94.
The `npm audit` results are unchanged: no `package.json` or lockfile changed.

### Findings

None at Blocker, Major or Minor.

Observation (no change requested): the preview's traces do not name an invented lower-case `turbopack` inline global (section 4). It is not a Next shape and loads no runtime code.

### Notes on my own run

- No source edit. The probe script lives in the scratchpad only.
- No server started other than the unchanged `npm test`'s own 4284/4285, which closed afterwards.
- No process stopped. Worktree removed; `git worktree list` shows only the developer's worktree for this change.

Verdict: APPROVED
