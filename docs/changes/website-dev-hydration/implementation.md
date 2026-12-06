# website-dev-hydration implementation

- Change: `website-dev-hydration`. Branch `change/website-dev-hydration`, worktree
  `D:\work\DigitalHub\dh-platform-claude-website-dev-hydration`.
- Base: `c061465fdd75b5d93c9581f90f886f5697c584c5` = `git merge-base HEAD origin/rebuild/dotnet-platform`
  (no rebase; C-3).
- Plan: `plan.md` revision 1, approved in `plan-approval.md` (`Verdict: APPROVED`, conditions C-1 to C-10).
- Developer, 6 December 2026. Node 24.19.0, npm 11.17.0, next 16.4.6, Playwright 1.56.1, installed Chrome.
- Scratch evidence folder (logs, screenshots, hash lists):
  `C:\Users\alimo\AppData\Local\Temp\claude\52b9fb96b355b0f8\a92668fd-8674-447d-8680-8f378053d4ea\scratchpad\dev\`,
  called `SCRATCH\dev\` below.

## Commits

| SHA | Subject | What |
| --- | --- | --- |
| `7c04511` | website-dev-hydration: Add failing tests for the dev preview without hydration | Red: T1, T2, `playwright.dev.config.ts`, `test:dev` script (C-5, C-10) |
| `a71b3d8` | website-dev-hydration: Serve npm run dev pages without Next's client runtime | Fix: `src/dev/preview-html.ts`, `scripts/dev-server.ts`, `dev` script |
| `39c4bdd` | website-dev-hydration: Document the dev preview and npm run test:dev | README and `phase-c-website.md` |

The red-test commit precedes the commit that adds `src/dev/preview-html.ts` (C-10). Every subject starts with
`website-dev-hydration:`, is imperative, and carries the attribution trailer. Nothing was pushed.

## What changed, by plan Scope (section 4)

`git diff --name-only c061465 HEAD` (besides this folder's records): exactly the files of plan section 4 (C-4).

| File | Scope item | Change |
| --- | --- | --- |
| `website/src/dev/preview-html.ts` (new) | Create | `devRemovals` (one: `"_R_ dev bootstrap"`, narrow pattern `<script id="_R_">self.__next_r="…";var __nextHmrInitialVersion="…";</script>`), `devRuntimeTraces` (the build's five, plus `__next_r`, `__nextHmr`, `__NEXT_`, `webpack-hmr`/`hmr-client`, and the generic `/__next/i`), `previewHtml`, `previewResponse`. Imports `stripRuntime`, `runtimeTraces`, `Removal` from `../build/strip-runtime` and changes none of them. `previewResponse` returns `{ status, body, traces }`; `traces` lets the server send a refused page as `text/plain` and log it. |
| `website/scripts/dev-server.ts` (new) | Create | Exports `parseDevArgs` and `createPreviewServer({ upstreamPort, log })`; runs `main()` only when executed directly. Proxy forwards path and query only to the fixed `127.0.0.1:<internal>`, rewrites `Host`, sets `accept-encoding: identity`; buffers `text/html` (except HEAD, 204, 304), applies `previewResponse`, drops `content-length`/`etag`/`transfer-encoding` and sets its own `content-length`; pipes everything else. Tunnels WebSocket upgrades over `net` with `Host` rewritten. Binds the public port before spawning `next dev`, so a taken port stops with a message and leaves nothing behind. Internal port from the OS. Child: `process.execPath node_modules/next/dist/bin/next dev -p <internal> -H 127.0.0.1`, no shell. Stop: `taskkill /PID <pid> /T /F` on win32, process group `SIGTERM` elsewhere, then waits at most 10 s for the internal port to close (C-1 below). |
| `website/test/dev-preview.test.ts` (new) | Create | T1.1 to T1.9 plus two supporting tests (removal/trace names; a refused page through the server is 500 `text/plain` and logged). Fixture is a string constant (see "Fixture"). |
| `website/dev-tests/hydration.spec.ts` (new) | Create | T2, see "T2" below. |
| `website/playwright.dev.config.ts` (new) | Create | T2 config: Chrome channel, 1440x900, `reducedMotion: 'no-preference'`, no touch, projects `dev` and `built`, `webServer` array; stops with a message when `out/index.html` is missing. |
| `website/package.json` | Change | `dev` ends in `tsx scripts/dev-server.ts` instead of `next dev`; adds `test:dev`. `build` unchanged. No dependency change, no lockfile change. |
| `website/README.md` | Change | The `npm run dev` paragraph (what it serves, no live reload, 500 passthrough, accepted arguments and refusal of others, loopback default, known differences from `out/`, `out/` stays the reference) including the C-2 sentence; a `test:dev` line and paragraph under "Tests". |
| `docs/phase-c-website.md` line 193 | Change | Last sentence matches the new `npm run dev`. |

Not touched (C-4): `src/build/*`, `scripts/strip-runtime.ts`, `scripts/check-output.ts`, `src/design/*`,
`website/design/*`, `packages/blocks/*`, any workflow, `tools/browser-suite/expected.json`, `design.test.ts`,
`strip-runtime.test.ts`, any lockfile.

### Fixture

The T1 dev-page fixture was built from my own plain `next dev` (16.4.6, port 4234, `-H 127.0.0.1`), not from
the orchestrator's 4211: `curl -H "accept-encoding: identity" http://127.0.0.1:4234/` and
`/cases/national-portal`. `stripRuntime` on both raw pages removed
`{"runtime script tags":16,"Turbopack bootstrap script":0,"runtime preload link":1,"payload scripts":2,"empty metadata outlet":1,"empty boundary markers":1}`,
`runtimeTracesIn` returned `[]`, and the `_R_ __next_r` script remained, as plan 2.5 says. The fixture keeps
every runtime element and every design script of `/` verbatim, uses the case page's `<main … data-body-class="page-case">`,
and trims page content between them. T1.4's 16.4.3 build fixture is copied verbatim from `strip-runtime.test.ts`
(that file is not changed).

### Departures from the plan's letter (reported to the tech lead; file set and server design unchanged)

- **D-1, T2's dev command adds `-H 127.0.0.1`** (point 1 below). Plan 5.1 gives `npm run dev -- -p ${WEBSITE_DEV_PORT}`.
- **D-2, `previewResponse` returns `{ status, body, traces }`**, not `{ status, body }`. The extra `traces` lets
  `dev-server.ts` send a refused page as `text/plain` and log its path and traces once, as plan section 3 asks.
- **D-3, two tests beyond T1.1 to T1.9** in `dev-preview.test.ts`: "names and explains each dev removal and trace",
  and "answers a refused page with 500, as plain text naming the trace" (through the real proxy).

### Points the tester should know

1. **T2's dev command adds `-H 127.0.0.1` (D-1).** The plan gives `npm run dev -- -p ${WEBSITE_DEV_PORT}`. My first red
   run used exactly that, and plain `next dev` then bound `0.0.0.0`, answered `403` to
   `/__nextjs_font/geist-latin.woff2`, refused its own HMR WebSocket from the `127.0.0.1` origin, and **never
   hydrated**: no hydration or script-tag message, and the home state matched `out/`. The red run could not show
   the owner's errors that way. The orchestrator's 4211, where the owner saw them, was started with a host
   (plan 2.5). So the config runs `npm run dev -- -p ${devPort} -H 127.0.0.1`. For the new `dev-server.ts`,
   `-H 127.0.0.1` is an accepted argument and equals the default, so the green run is unaffected. This is a test
   config detail; the plan's server design is unchanged.
2. **T2 uses soft assertions and polls the intro.** Each page test reports every failing check (`expect.soft`),
   so the red run shows all of them. On `/`, `<html>` gets `nav-shown` only when the intro script finishes, on
   `out/` too; the test polls for it for up to 15 s (`expect.poll`), as it does for the home state.
3. **`design:check -- --source-dir` fails on base too, for line endings.** See step 4.
4. **`npm test` opens 4284 and 4285.** The unchanged `test/screenshot-parity-browser.test.ts` listens there
   (netstat during the run: `127.0.0.1:4284` and `:4285`, PID 12032). Plan 5.2 step 3 is `npm test`; the ports are
   that existing test's, not chosen by this change (GAP-LOCAL-PORTS, #89, addresses them). Closed afterwards (final netstat, "Final checks").
5. **(Corrected in Round 2: see M-1.)** **`/favicon.ico` under `next dev` answered 500 once.** In the T2 runs `next dev` answered it 404 (red log:
   `GET /favicon.ico 404 in 10ms`; green log: `GET /favicon.ico 404 in 9ms`), and T2's allow-list took it. In the
   manual run, right after the render-error step, the `next dev` log shows
   `⨯ Error: Page "/[[...path]]/page" is missing param … page: '/favicon.ico'` and `GET /favicon.ico 500`. That is
   `next dev`'s own answer from its catch-all route (the same "missing param" error appears in the plain `next dev`
   red log too); the preview passes status 500 or above through unchanged, by design. `out/` answers 404.

## Commands run (in `website/` unless stated)

### Before: environment and ports

```
$ node --version; npm --version            -> v24.19.0, 11.17.0
$ npm ci 2>&1 | tail -8                     -> "found 0 vulnerabilities"; git status clean afterwards
  (the exit code echoed then was tail's, not npm's; npm ci's own code was not captured. Every later npm,
   tsx and Playwright command ran from that install, and no lockfile changed.)
$ netstat -ano | grep LISTEN | grep -E ':(42[0-9][0-9]) '
  TCP 127.0.0.1:4210 ... LISTENING 27136
  TCP 127.0.0.1:4211 ... LISTENING 48612
  TCP 127.0.0.1:4212 ... LISTENING 41688
```

4234 to 4239 were free before each server I started. 4210, 4211 and 4212 were not touched (C-9).

One process note: to capture the fixture I started plain `next dev` on 4234 from a background shell. Stopping that
shell left `next dev` (PID 20592) and its forked server (PID 49984) listening on 4234, which is exactly the orphan
risk the plan's tree kill addresses. Both were mine (command lines in this worktree); I stopped them with
`taskkill /PID 20592 /T /F` ("SUCCESS: The process with PID 49984 (child process of PID 20592) has been
terminated."), and netstat showed 4234 closed.

### Red: T1 (C-5)

```
$ npx vitest run test/dev-preview.test.ts        EXIT 1
 FAIL  test/dev-preview.test.ts [ test/dev-preview.test.ts ]
Error: Cannot find module '../scripts/dev-server' imported from .../website/test/dev-preview.test.ts
 ❯ test/dev-preview.test.ts:13:1
 Test Files  1 failed (1)
      Tests  no tests
```

(`npm run build` with the red tests present also fails at Next's type check:
`test/dev-preview.test.ts(15,77): error TS2307: Cannot find module '../src/dev/preview-html'`. So the red T2 run
used `out/` from the base build of step 5, copied into `website/out/`; it is byte-identical to the head's.)

### Red: T2 against plain `next dev` (C-5)

`npm run test:dev` at `7c04511` (dev script still `... && next dev`; `out/` from the base build). Log:
`SCRATCH\dev\t2-red-final.log`. EXIT 1.

```
  x   1 [dev] › / ...                      x   2 [dev] › /about ...
  x   3 [dev] › /services/ai-automation    x   4 [dev] › /cases/national-portal
  x   5 [dev] › /careers/apply             x   6 [dev] › /contact
  x   7 [dev] › /: the design scripts' work survives, as in out/
  ok  8 [built] › /   ok  9 [built] › /about   ok 10 [built] › /services/ai-automation
  ok 11 [built] › /cases/national-portal   ok 12 [built] › /careers/apply   ok 13 [built] › /contact
  ok 14 [built] › /: the design scripts' work survives, as in out/
  7 failed
  7 passed (1.9m)
```

Failing lines of the `dev` project, **condensed** (selected `Error:` and `+` lines of the log, grouped; the
`...` lines are my summaries; messages cut at 120 characters by the spec; full output in the log file):

```
Error: hydration or script-tag messages
+   "Encountered a script tag while rendering React component. Scripts inside React components are never executed when render",
Error: page errors
+   "Hydration failed because the server rendered HTML didn't match the client. As a result this tree will be regenerated on ",
Error: requests to /_next/      Expected: 0   Received: 16
Error: <body> classes
Error: <html> has nav-shown     Expected: true   Received: false
...  (/cases/national-portal, /careers/apply, /contact)
+   "A tree hydrated but some attributes of the server rendered HTML didn't match the client properties. This won't be patche",
...  (home state)
Error: data-dh-intro {"dhIntro":false,"h1Ready":false,"h1AriaHidden":0,"canvases":["300x150","300x150"],"canvasesGrown":false,"pinSpacer":false}
Error: h1 ready ...   Error: h1 aria-hidden spans ... Expected: >= 2  Received: 0
Error: hero canvases ...   Error: pin-spacer ...
Error: /_next/ scripts in the DOM   Expected: 0   Received: 17
Error: design scripts in the DOM more than once
```

The `built` project passed all seven: the shipped `out/`, served statically on 4237, has none of the errors and
keeps the scripts' work. This is the owner's "first confirm" step, committed and repeatable.

### Green

| Step (plan 5.2) | Command | Result |
| --- | --- | --- |
| 1 | `npm ci` | EXIT 0, "found 0 vulnerabilities", no tracked file changed |
| T1 | `npx vitest run test/dev-preview.test.ts` | EXIT 0, `Test Files 1 passed (1)`, `Tests 13 passed (13)` |
| 2 | `npm run typecheck` | EXIT 0 (`tsc --noEmit`, no output) |
| 3 | `npm test` | EXIT 0, `Test Files 28 passed (28)`, `Tests 516 passed \| 1 skipped (517)`. The skip is an existing test, not in `dev-preview.test.ts` (13 of 13 ran). `strip-runtime.test.ts`, `design.test.ts` ("static HTML only" scans `src/`, including `src/dev/`) and `pages.test.tsx` pass unchanged. |
| 4 | `npm run design:check -- --source-dir "D:\work\DigitalHub\New Website\DH-WEBSITE-main"` | EXIT 1: `Error: js/hero-fluid.js: line 7 is not "import WebGLFluid from \"./webgl-fluid-lib.js?v=26\";"`. **Pre-existing, not this change:** the same command from the base checkout (`c061465`) fails identically (`base EXIT 1`, same error); `file` reports the source's `js/hero-fluid.js` "with CRLF line terminators" (Windows checkout). |
| 4 (git source) | `npm run design:check` (reads `origin/feature/interviewer-portal` with `git show`) | EXIT 0: "Loading order: all 10 design sets match the 29 old pages they come from." "All 25 files match: 24 identical, 1 ported with the recorded change." And `git diff --quiet c061465 HEAD -- website/design` plus the working tree: no difference. |
| 5 | Base: `git archive c061465` into `SCRATCH\base`, `node_modules` copied (robocopy) from this worktree's `npm ci`; head: this worktree at `39c4bdd`. Both: `CONTENT_SOURCE=snapshot PUBLIC_SITE_URL=https://digitalhub.com.eg PUBLIC_FORMS_API_URL=http://127.0.0.1:5098 npm run build`, then `find . -type f -print0 \| sort -z \| xargs -0 sha256sum > out-<base\|head>.txt`, `diff out-base.txt out-head.txt` | Both builds EXIT 0 ("25 pages, plus error pages: 404.html, 500.html", "Static HTML: no page contains Next's client runtime…", "Build output checks passed."). 168 files each. `diff` printed nothing, EXIT 0. **`out/` is byte-identical to base c061465.** Repeated after the consent build below (`out-head2.txt`): `diff` EXIT 0 again. |
| 6 | `PLAYWRIGHT_CHANNEL=chrome WEBSITE_TEST_PORT=4235 npm run test:browser` | Default build: EXIT 0, `4 passed`, `25 skipped` (the 25 `consent.spec.ts` tests skip without a container id, by design). Consent build (`SNAPSHOT_SETTINGS_FIXTURE=consent`, same other env): EXIT 0, `28 passed`, `1 skipped`. All 29 tests pass across the two builds, as in the CI job; the default `out/` was then rebuilt and re-hashed equal to base. |
| 7 | `SECTION_COMPARE_PORT=4236 npm run compare:sections` | EXIT 0: "104/119 sections match; 15 accepted; 0 failures (including chrome)." Denominator 119 unchanged. |
| 8 | `WEBSITE_DEV_PORT=4234 WEBSITE_BUILT_PORT=4237 npm run test:dev` (after step 5's head build) | **One run only** (corrected in Round 2: the tester's fresh runs failed 2 of 3, M-1). EXIT 0, `14 passed (1.0m)`: all 7 `dev` and all 7 `built`. `[WebServer] Website dev preview: http://127.0.0.1:4234 (next dev on 127.0.0.1:59648, client runtime removed)`. Afterwards `netstat -ano \| grep LISTEN \| grep -E ':(4234\|4237\|59648) '` printed nothing (EXIT 1): the `webServer` teardown left no orphan, forked server included. |
| 9 | Manual check, below | Passed |
| 10 | `npm audit --audit-level=high` | EXIT 0, "found 0 vulnerabilities". No lockfile in the diff. |

C-7: T2 ran in installed Chrome (`channel: 'chrome'`) in both the red and green runs; bundled Chromium was not used.

### Step 9: manual check through the real `dev-server.ts`

Started in a Terminal-panel tab (so that a real Ctrl+C could be delivered) with a script that sets
`CONTENT_SOURCE=snapshot`, `PUBLIC_SITE_URL=http://127.0.0.1:4234` and runs `npm run dev -- -p 4234` in `website/`.
It printed `Website dev preview: http://127.0.0.1:4234 (next dev on 127.0.0.1:61649, client runtime removed)`.
Driven with a Playwright script in headed installed Chrome, 1440x900, reduced motion off
(`SCRATCH\dev\manual.mjs`).

1. **Hero not blank.** `/` answered 200. After 6 s:
   `{"dhIntro":"play","html":"lenis lenis-smooth nav-shown","h1":"h1-wrap ready","canvases":["1440x900","1425x900"],"next":0}`.
   Console: the two allowed 404s only. Screenshot `SCRATCH\dev\manual-hero.png`: nav, "Your strategy is right. /
   Your systems are holding it back.", the sub-line, the particle field, and the partner strip.
2. **Edit and reload.** Before: `/services/ai-automation` `{"status":200,"contains":false,"needle":"Agent network EDITPROBE"}`.
   Changed `packages/blocks/src/sections/ServiceHero.tsx:25` to `Agent network EDITPROBE · active`; reload:
   `{"status":200,"contains":true,"needle":"Agent network EDITPROBE"}`. Reverted with `git checkout --`; reload:
   `{"status":200,"contains":true,"needle":"Agent network · active"}` and `{"contains":false,"needle":"EDITPROBE"}`.
3. **Render error shows Next's overlay (required).** Added `throw new Error("manual render error probe");` to
   `src/app/privacy-careers/page.tsx:12`. `curl -D -` printed `HTTP/1.1 500 Internal Server Error`. In Chrome:
   `{"status":500,"overlay":{"portal":true,"mentionsError":true,...},"websockets":["ws://127.0.0.1:4234/_next/hmr?id=46LOQ5J9KD-2iugwV0w-v"]}`.
   Screenshot `SCRATCH\dev\manual-overlay.png`: Next's overlay, "Runtime Error / Server", "manual render error
   probe", `src\app\privacy-careers\page.tsx (12:9) @ PrivacyCareers`. The HMR socket went through the preview's
   tunnel. Reverted with `git checkout --`; `curl` then printed `200`, the page had 0 `/_next/` lines and
   `<h1>Applying to Digital Hub</h1>`.
4. **Stop with Ctrl+C.** Ctrl+C sent to the tab; its shell returned to the prompt. Then
   `netstat -ano | grep LISTEN | grep -E ':(4234|61649) '` printed nothing (EXIT 1), and no `node` process with this
   worktree in its command line was left (`Get-CimInstance Win32_Process` listed only my own shells). Both the
   preview port and the internal `next dev` port were closed; no orphan.

`git status --short` was empty after each edit was reverted.

### Final checks

```
$ netstat -ano | grep LISTEN | grep -E ':(423[4-9]|4284|4285) '      (after closing the terminal tab)
(no output; grep EXIT 1)

$ semgrep scan --metrics=off --disable-version-check --quiet --json --timeout 30 \
    --config p/javascript --config p/typescript --config p/csharp --config p/owasp-top-ten --config p/secrets \
    website/scripts/dev-server.ts website/src/dev/preview-html.ts website/test/dev-preview.test.ts \
    website/dev-tests/hydration.spec.ts website/playwright.dev.config.ts
semgrep EXIT 0; errors 0; results 0
```

The configs are those of `.github/security/run-semgrep.sh`; `dev-tests/` and `playwright.dev.config.ts` are not
in its roots, but were scanned here anyway. No new finding, so `known-findings.json` needs no entry.

All checks above ran on `39c4bdd` (code identical to `a71b3d8`); later commits change only this record.

### C-1: the lifecycle timeout path (quoted)

`website/scripts/dev-server.ts`, in `main()`:

```ts
  const stop = async (code: number) => {
    if (stopping) return;
    stopping = true;
    server.close();
    server.closeAllConnections();
    stopTree(child);
    for (const end = Date.now() + 10_000; Date.now() < end; ) {
      if (!(await accepting(internal))) process.exit(code);
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
    if (await accepting(internal)) {
      // C-1: never exit 0 while the internal next dev port is still held.
      console.error(`dev-server: next dev is still listening on 127.0.0.1:${internal} 10 s after the stop (child PID ${child.pid}). Stop it by hand.`);
      process.exit(1);
    }
    process.exit(code);
  };
```

It runs on SIGINT, SIGTERM and the child's `exit`. The "still listening" branch was not triggered in any run
(every stop closed the port). The live case is NOT RUN: not attempted (it could be provoked by a second process
that binds the internal port the moment `next dev` dies). No CI job covers it, nor T2: both are local only
(plan section 4, C-8); in CI only T1 guards the dev path, in the `website` job's "Tests" step. Whether the Ctrl+C in step 9 reached this handler or `next dev` exited on
its own Ctrl+C first cannot be told from the output (the success path prints nothing); the observable result,
both ports closed and no process left, is quoted above.

## The 404s on `/` (C-6)

Both 404s remain on `/`, under `npm run dev` and in the shipped `out/` alike, and both are also on the old site
(`feature/interviewer-portal`), as plan 2.4 shows:

- `GET /undefined` comes from the locked design file `website/design/js/webgl-fluid-lib.js:1495` (`Be = e()`, so
  `new Image().src = undefined`). Removing it would need an owner exception to the design lock ("do not edit
  website/design/"), in its own change.
- `GET /favicon.ico` is the browser's own request; the old site has no favicon. Adding one would need a design
  decision that changes `out/`, which this change must leave byte-identical.

T2's allow-list holds exactly these two URLs (`allowed404` in `dev-tests/hydration.spec.ts`) and cites plan
section 2.4. Under `next dev`, `/favicon.ico` answers 500 rather than 404 (point 5 above); that is `next dev`'s own
answer, unchanged by the preview. The pull request description must carry this paragraph.

## Migrations

None. No schema or data change; no database touched.

## Coverage table

| Item | Source | Status | Evidence |
| --- | --- | --- | --- |
| Shipped `out/` confirmed free of the script-tag and hydration errors, served statically on 42xx (T2 `built` project) | Owner request, "first confirm" | Done | Red run: `built` 7 of 7 passed on 4237 against plain `next dev`'s failing `dev`; green run: `built` 7 of 7 |
| (1) No "Encountered a script tag" error under `npm run dev` | Owner request (1) | Done | Red: message present on `/`, `/about`, `/services/ai-automation`; green: T2 `dev` 7 of 7 pass with the regex check |
| (2) No "Hydration failed" or attribute-mismatch error under `npm run dev`; the scripts' DOM work survives on `/` | Owner request (2) | Done | Red home state `{"dhIntro":false,…,"canvases":["300x150","300x150"],…,"pinSpacer":false}`, 17 `/_next/` scripts, duplicates; green T2 test 7 passes; manual `{"dhIntro":"play",…,"h1":"h1-wrap ready","canvases":["1440x900","1425x900"],"next":0}` |
| Body and html classes in dev equal `out/` on six pages | Owner request (2), body classes | Done | Red: `<body> classes` and `nav-shown` failures; green: T2 tests 1 to 6 pass in both projects; T1.3 |
| (3) The 404 identified: `/undefined` and `/favicon.ico`; both on the old site and in `out/`, so out of scope | Owner request (3) | Done (left, as planned) | "The 404s" section above; T2 allow-list of exactly two URLs |
| `out/` byte-identical to base (sha256 of every file) | Owner hard constraint | Done | Step 5: 168 files, `diff` empty, twice |
| Scripts in `out/` run in place, synchronously, as now | Owner hard constraint | Done | `out/` byte-identical; T2 `built` home state; T1.2 for the dev path (order, neighbours, no `async`/`defer`, `type="module"` and `integrity` kept) |
| `website/design/` unchanged; design check passes | Owner hard constraint | Done for the git-ref form; plan 5.2 step 4 as written (`--source-dir`) EXIT 1 on head and base (m-3) | `git diff` empty; `npm run design:check` (git ref) EXIT 0; `--source-dir` form fails on base identically (CRLF), see step 4 |
| Not done with `suppressHydrationWarning` | Owner hard constraint | Done | `git grep -n suppressHydrationWarning -- website packages` finds nothing (the word appears only in this folder's records); the approach removes the runtime |
| Dev preview shown not to reach the static build (T1.7) | Owner hard constraint | Done | T1.7 (a), (b), (c) pass; step 5 byte identity |
| Dev preview fails closed on an unknown runtime shape (T1.5) | P-5 | Done | T1.5 passes (four shapes, each 500 naming its trace; clean fixture 200); server test: 500 `text/plain`, logged |
| Next's error overlay still shows for a render error through the preview; WebSocket upgrades tunnelled (T1.6, T1.8, step 9) | Design, developer experience | Done | T1.6, T1.8 pass; step 9 item 3 (500, overlay, `ws://127.0.0.1:4234/_next/hmr?...`, screenshot) |
| Red tests T1 and T2 shown failing before the fix | P-4 | Done | T1 red (import error) and T2 red (7 failed `dev`, 7 passed `built`) at `7c04511`, before `a71b3d8` |
| typecheck, `npm test`, `test:browser` (29), `compare:sections` (119) pass | Website checks | Done | Steps 2, 3, 6 (4 + 28 passed across default and consent builds), 7 |
| Ports 42xx only; 4210 to 4212 untouched; only own processes stopped | Owner request, `AGENTS.md` | Done | Ports 4234 to 4237 used; netstat before and after; only PIDs 20592/49984 (mine) stopped by PID; `npm test`'s own 4284/4285 noted (point 4) |
| README and `phase-c-website.md` describe the new `npm run dev` | Docs | Done | `39c4bdd`; C-2 sentence in the README `npm run dev` paragraph |
| C-1 lifecycle timeout exits non-zero naming port and PID | Plan approval | Done (code), live case NOT RUN | Code quoted above; reason given |
| C-8 T2 output for both projects on the final head, netstat after teardown, step 9 | Plan approval | Open (M-1), see Round 2 | Step 8 and step 9; tester's fresh runs 2 of 3 failed |


## Round 2: answer to test-report.md Round 1 (CHANGES NEEDED)

- Head before this round: `062d527`. Commits this round:

| SHA | Subject |
| --- | --- |
| `c56a796` | website-dev-hydration: Add failing test for a PORT that is not a port (red for m-2) |
| `141df8d` | website-dev-hydration: Refuse a PORT that is not a port with one line (fix for m-2) |
| `dc802ce` | website-dev-hydration: Correct the README on the dev 404's robots meta (m-1) |

All checks below ran on `dc802ce`. The round-1 record above is kept; where it was wrong it is marked "corrected
in Round 2" (point 5, the step 8 row, the design-check and C-8 coverage rows), and its old status line is removed.
`test-report.md` is left untracked and unedited, as instructed.

### M-1 (Major): `/favicon.ico` answers 500 under `npm run dev`. NOT FIXED: back to the architect

**Reproduced.** Fresh preview on 4234 (`npx tsx scripts/dev-server.ts -p 4234`, internal port 51633), then four
requests with `curl -s -o /dev/null -w '%{http_code}'` (the labels in my first printout were mangled by Git Bash's
path conversion; the codes in order were):

```
/favicon.ico 500
/favicon.ico 500
/            200
/favicon.ico 404
next dev log: ⨯ Error: Page "/[[...path]]/page" is missing param "/[[...path]]" in "generateStaticParams()", which is
              required with "output: export" config.   page: '/favicon.ico'   GET /favicon.ico 500 in 772ms
              (twice), then GET /favicon.ico 404 in 17ms
```

**It predates the preview.** The same four requests against plain `next dev`
(`node node_modules/next/dist/bin/next dev -p 4238 -H 127.0.0.1`, my own process, PID 35996 with fork 34780,
stopped afterwards with `taskkill /PID 35996 /T /F`): `500, 500, 200, 404`, with the same "missing param" error
in its log. It is `next dev`'s catch-all route (`src/app/[[...path]]/page.tsx`, `output: "export"`) answering a
path it has no static param for, until `/` has been rendered once. The preview passes status 500 or above
through unchanged, as plan section 3 and T1.6 require.

**How often T2 fails.** It is a race between the browser's own favicon request and the first render of `/`.
My three fresh runs on `dc802ce` passed (`WEBSITE_DEV_PORT=4234 WEBSITE_BUILT_PORT=4237 npm run test:dev`):

```
run 1 EXIT 0 | next dev on 127.0.0.1:55093 | 14 passed (1.1m) | GET /favicon.ico 404
run 2 EXIT 0 | next dev on 127.0.0.1:51896 | 14 passed (1.1m) | GET /favicon.ico 404
run 3 EXIT 0 | next dev on 127.0.0.1:56055 | 14 passed (1.1m) | GET /favicon.ico 404
netstat after each run: nothing on 4234 or 4237
```

The tester's three fresh runs failed 2 of 3, each only on `console errors outside the allow-list` =
`500 … @ http://127.0.0.1:4234/favicon.ico`. 3 of 3 passes on my side do not make it reliable, so M-1 stands.

**Why I stop instead of fixing it.** Each fix I can see goes beyond `plan.md` and `plan-approval.md`. The approval
says a state that neither file foresees is a stop. Plan 2.4 lets the favicon error through only because it is the
same 404 on dev, `out/` and the old site, and a 500 is not that.

1. **Widen T2's allow-list to any status for `/favicon.ico`.** Plan 5.1's wording ("an allow-list of exactly two
   URLs … Any other 4xx or 5xx fails") is by URL, so this fits its letter. But it accepts a 500 that is not design
   parity and that the developer still sees in the console. It loosens a test that was red-first to get green (P-6).
   Touches only `dev-tests/hydration.spec.ts`.
2. **The preview answers `/favicon.ico` itself with a 404, as `out/` does.** This is new preview behaviour (the
   coordinator names it as an architect decision). Touches `scripts/dev-server.ts` or `src/dev/preview-html.ts`,
   plus a test.
3. **Fix the catch-all so `next dev` answers 404 for paths it has no param for.** This changes
   `src/app/[[...path]]/page.tsx` or `next.config.ts`, which is on the build path. It needs `out/` byte identity
   proven again, and it is outside plan section 4 (C-4).
4. **Warm `/` before the browser loads it in T2** (for example `webServer.url` pointing at `/`, which it already
   does, or an explicit warm-up request). This only narrows the race in the test; the developer still sees the
   500 on a cold server. Not a fix.

The choice is the architect's. I have changed nothing for M-1.

### m-1 (Minor): README states the dev 404's robots meta backwards. Fixed in `dc802ce`

Checked against the fresh preview: `curl -s http://127.0.0.1:4234/nope | grep -o '<meta name="robots"[^>]*>'` printed
`<meta name="robots" content="noindex"/>` and `<meta name="robots" content="noindex, follow"/>`;
`grep -o '<meta name="robots"[^>]*>' out/404.html` printed `<meta name="robots" content="noindex, follow"/>`.
The README now says the dev 404 page "has an extra `<meta name="robots" content="noindex"/>` before the
`noindex, follow` one that `out/404.html` has". Plan 2.5 (line 158) has the same wrong wording; correcting
`plan.md` is the architect's.

### m-2 (Minor): `PORT=abc` printed a raw stack. Fixed

- Red `c56a796`: new test "takes the port from -p, else PORT, else 3000, and refuses a PORT that is not a port".
  `npx vitest run test/dev-preview.test.ts`: EXIT 1, `TypeError: publicPort is not a function`,
  `Tests 1 failed | 13 passed (14)`.
- Fix `141df8d`: `publicPort(args, env)` in `scripts/dev-server.ts` returns `-p`, else `PORT`, else 3000. A `PORT`
  that is not an integer from 1 to 65535 throws `dev-server: PORT must be a port number from 1 to 65535, not "<value>"`.
  `main()` prints that one line and exits 2, as it does for a bad `-p`. My choice, stated: an empty `PORT=""` is
  refused too, not treated as unset.
- Green: `npx vitest run test/dev-preview.test.ts`: EXIT 0, `Tests 14 passed (14)`. `npm run typecheck`: EXIT 0.
  `PORT=abc npx tsx scripts/dev-server.ts`: `dev-server: PORT must be a port number from 1 to 65535, not "abc"`,
  EXIT 2; nothing left listening.

### m-3 (Minor, pre-existing): plan 5.2 step 4 as written exits 1, on head and on base

`npm run design:check -- --source-dir "D:\work\DigitalHub\New Website\DH-WEBSITE-main"` exits 1 on this head and
on base `c061465` alike, with `Error: js/hero-fluid.js: line 7 is not "import WebGLFluid from \"./webgl-fluid-lib.js?v=26\";"`.
The source checkout's file has CRLF line endings. Step 4 as written is therefore **not a pass**. The git-ref form,
`npm run design:check` (what CI's `website` job runs), exits 0, and `website/design/` is unchanged. The step 4 and
coverage rows above now say this. Not caused by this change, and not fixed here (the design check script is outside
plan section 4).

### What ran on `dc802ce`, and what did not

| Check | Result |
| --- | --- |
| `npx vitest run test/dev-preview.test.ts` | EXIT 0, 14 passed |
| `npm run typecheck` | EXIT 0 |
| `npm test` | EXIT 0, `Test Files 28 passed (28)`, `Tests 517 passed \| 1 skipped (518)` (one more test than round 1: the m-2 test) |
| `npm run test:dev`, 3 fresh runs | 3 of 3 EXIT 0, 14 passed each (M-1 stands on the tester's 2 of 3 failures) |
| M-1 repro, preview and plain `next dev` | 500, 500, 200, 404 on both |
| `PORT=abc` | one line, EXIT 2 |
| `npm run build` and `out/` hash | NOT RUN this round: no build-path file changed (`git diff --name-only 062d527 dc802ce`: `website/README.md`, `website/scripts/dev-server.ts`, `website/test/dev-preview.test.ts`). The round-1 identity holds (T1.7 still passes). CI job `website` builds. |
| `test:browser`, `compare:sections`, `npm audit` | NOT RUN this round, for the same reason; `out/` and dependencies are unchanged since round 1 |
| Step 9 manual check | NOT RUN this round: the proxy, upstream and lifecycle code are unchanged (only `publicPort` was added); round 1 and the tester's round 1 cover it |

Processes and ports this round: my own preview (tree from PID 57900, stopped with `taskkill /PID 57900 /T /F`),
my plain `next dev` on 4238 (PID 35996, tree-killed), and the three `test:dev` runs. Ports used: 4234, 4237, 4238
and OS-assigned internal ports. 4210 to 4212 were not touched. Final netstat:

```
$ netstat -ano | grep LISTEN | grep -E ':(423[4-9]|4284|4285|55093|51896|56055|51633) '
(no output; EXIT 1)
```

Status: BACK TO ARCHITECT
