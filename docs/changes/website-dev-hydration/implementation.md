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

(Round 2 ended `BACK TO ARCHITECT` for M-1; its status line is replaced by Round 3's below.)

## Round 3: plan revision 2 (M-1 fixed by warm-up and one retry)

- Plan: `plan.md` revision 2, `plan-review.md` Round 3 APPROVED, `plan-approval.md` "Round 2" APPROVED with
  conditions C-1 to C-14 (committed as `315ba7a`). `test-report.md` stays untracked and unedited.
- Base (C-3): after `git fetch`, `git rev-parse origin/rebuild/dotnet-platform` and
  `git merge-base HEAD origin/rebuild/dotnet-platform` both print `c061465fdd75b5d93c9581f90f886f5697c584c5`. No rebase.
- Every check below ran on `3a0bc63` (the code head). Later commits change only this record.

### Commits this round

| SHA | Subject | Condition |
| --- | --- | --- |
| `6ef4ae7` | website-dev-hydration: Add failing test for next dev's unknown-path 500 after an edit | T1.10 red (C-5, C-11 case) |
| `00972e6` | website-dev-hydration: Retry next dev's unknown-path 500 once after rendering / | Fix, plan 3 "Unknown-path 500", C-11 |
| `ad98b2d` | website-dev-hydration: Require 404 in T2's failed-request check too | C-12 (R3-m2) |
| `3a0bc63` | website-dev-hydration: Document the dev preview's retry of next dev's 500 | C-14 (R3-m4) |

The red commit `6ef4ae7` sits on `315ba7a` (which is `d3b812c` plus the three plan files), before the retry code (C-5, C-10).

### What changed, by revision 2's scope

| File | Change |
| --- | --- |
| `website/scripts/dev-server.ts` | Inside `createPreviewServer` only (C-4). New option `retryTimeoutMs` (default **120 000 ms = 120 s**, at least 60 s and under T2's 180 s `webServer` timeout, C-11). For a `GET` or `HEAD` whose first answer is 500 or above, whatever the content type, the answer is discarded (`resume()`), one `GET /` warm-up is sent (`accept: text/html`, child `Host`, `accept-encoding: identity`) and read to its end whatever its status, then the original request is repeated once with the same method, path and headers, minus `content-length`/`transfer-encoding`, and **no body** (`request.end()` with nothing). The retry's answer goes through the unchanged `deliver` path (HTML 200/404 stripped, 500 and above passed through, other types piped). One log line per retry: `dev-server: next dev answered <first> for <path>; rendered / (<warm-up status>) and retried: <retry status>`. A connection error on the warm-up or the retry answers **502**, and no answer within `retryTimeoutMs` (until the warm-up's end, or until the retry's headers) answers **504**; both send one plain-text line `dev-server: warm-up GET / for <path> failed: <reason>` or `dev-server: retry <METHOD> <path> failed: <reason>` (reason `no answer in <ms> ms` for 504) and log the same line. Other methods are never retried. No cache, no loop, no hard-coded path. |
| `website/test/dev-preview.test.ts` | T1.10 (a) to (g), against a stub child that copies plan 2.6. |
| `website/dev-tests/hydration.spec.ts` | C-12 only: the failed-request check now keeps a line only if it starts with `404 ` **and** the URL is one of the two allowed paths. The allow-list is still exactly `/undefined` and `/favicon.ico` (C-4, C-6). |
| `website/README.md` | C-14 sentence in the `npm run dev` paragraph: a 500 from `next dev` on GET or HEAD is retried once after rendering `/`; an unknown path then gets `next dev`'s own 404; if the retry succeeds the first 500 shows only in the terminal, as `dev-server: next dev answered 500 for <path>; rendered / (<status>) and retried: <status>`; a repeating render error still shows the overlay; a failed warm-up or retry answers 502 (or 504 after 120 s) naming the stage. |

`git diff --name-only c061465 HEAD` lists only files in plan section 4 and this folder's records:
`docs/phase-c-website.md`, `website/README.md`, `website/dev-tests/hydration.spec.ts`, `website/package.json`,
`website/playwright.dev.config.ts`, `website/scripts/dev-server.ts`, `website/src/dev/preview-html.ts`,
`website/test/dev-preview.test.ts`, and `docs/changes/website-dev-hydration/*`. No `src/app/*`, `next.config.ts`,
`src/build/*`, design, blocks, workflow, `expected.json` or lockfile change (C-4).

T1.10 adds two cases beyond the plan's list, both for C-11: (f) the stub drops the connection on `/` (required by
C-11) and (g) the stub never answers `/`, with `retryTimeoutMs: 300` (the 504 path).

### Red: T1.10 (C-5)

At `6ef4ae7` (no retry code yet), `npx vitest run test/dev-preview.test.ts`, EXIT 1 (`SCRATCH\dev\r3-t1-red.log`):

```
     × T1.10 (a) answers an unknown path with next dev's own 404 after one warm-up and one retry, and logs the 500
     × T1.10 (b) retries again after the next edit: nothing is cached
     × T1.10 (c) keeps a real render error at 500, with the retry's own body, after one warm-up and one retry
     × T1.10 (e) retries a non-HTML path the same way
     × T1.10 (f) answers 502 naming the warm-up when next dev drops it, and does not retry
     × T1.10 (g) answers 504 naming the warm-up when next dev does not answer in time
AssertionError: expected 500 to be 404 // Object.is equality          (a: the 500 was passed through)
AssertionError: expected 500 to be 404 // Object.is equality          (b)
AssertionError: expected '<!DOCTYPE html>…' to be '<!DOCTYPE html>…'    (c: the first body, not the retry's)
AssertionError: expected 500 to be 404 // Object.is equality          (e)
AssertionError: expected 500 to be 502 // Object.is equality          (f)
AssertionError: expected 500 to be 504 // Object.is equality          (g)
 Test Files  1 failed (1)
      Tests  6 failed | 15 passed (21)
```

(d), "never retries a POST", passed in red as well, as expected: the old code never retried anything. T1.10 (a) fails
for the reason the plan gives, the 500 passed through.

### Green: plan 5.2 steps 1 to 11 on `3a0bc63`

| Step | Command | Result |
| --- | --- | --- |
| 1 | `npm ci` | EXIT 0 (captured directly this time), "added 106 packages, and audited 107 packages in 11s", "found 0 vulnerabilities"; `git status --short` afterwards shows only the untracked `test-report.md` |
| T1 | `npx vitest run test/dev-preview.test.ts` | EXIT 0, `Tests 21 passed (21)` |
| 2 | `npm run typecheck` | EXIT 0 |
| 3 | `npm test` | EXIT 0, `Test Files 28 passed (28)`, `Tests 524 passed \| 1 skipped (525)` (the 1 skip is the existing one; this round adds 7 tests) |
| 4 | `npm run design:check` (git ref) | EXIT 0: "Loading order: all 10 design sets match the 29 old pages they come from." "All 25 files match: 24 identical, 1 ported with the recorded change." `git diff --quiet c061465fdd75b5d93c9581f90f886f5697c584c5 HEAD -- website/design`: EXIT 0. (The `--source-dir` form is not used, plan 5.2 step 4 / m-3: it exits 1 on base and head alike for CRLF; not counted as a pass.) |
| 5 | Clean tree first (C-13): `git status --short` printed only `?? docs/changes/website-dev-hydration/test-report.md`. Then `rm -rf out`, `CONTENT_SOURCE=snapshot PUBLIC_SITE_URL=https://digitalhub.com.eg PUBLIC_FORMS_API_URL=http://127.0.0.1:5098 npm run build`, `find . -type f -print0 \| sort -z \| xargs -0 sha256sum > r3-out-head.txt`, `diff out-base.txt r3-out-head.txt` | Build EXIT 0, "25 pages, plus error pages: 404.html, 500.html", "Static HTML: no page contains Next's client runtime…", "Build output checks passed." 168 files. `diff` EXIT 0, no output. **`out/` byte-identical to base `c061465`.** `out-base.txt` is round 1's base build of `c061465` (`git archive c061465`, same environment), and the merge-base is still `c061465`. Repeated after the consent build: `diff out-base.txt r3-out-head2.txt` EXIT 0. `git status --short` after the builds: only `test-report.md`. |
| 6 | `PLAYWRIGHT_CHANNEL=chrome WEBSITE_TEST_PORT=4235 npm run test:browser` | Default build: EXIT 0, `4 passed`, `25 skipped` (the consent tests). Consent build (`SNAPSHOT_SETTINGS_FIXTURE=consent`): EXIT 0, `28 passed`, `1 skipped`. All 29 pass across the two builds. Default `out/` rebuilt and re-hashed equal to base. |
| 7 | `SECTION_COMPARE_PORT=4236 npm run compare:sections` | EXIT 0: "104/119 sections match; 15 accepted; 0 failures (including chrome)." |
| 8 | `WEBSITE_DEV_PORT=4234 WEBSITE_BUILT_PORT=4237 npm run test:dev`, five times, each on a fresh server, with the tightened spec (C-12) | **5 of 5 EXIT 0, 14 passed each**, output below |
| 9 | M-1 deterministic check | Passed, below |
| 10 | Manual check | Passed, below |
| 11 | `npm audit --audit-level=high` | EXIT 0, "found 0 vulnerabilities" |
| extra | `semgrep scan` with CI's configs over `scripts/dev-server.ts`, `test/dev-preview.test.ts`, `dev-tests/hydration.spec.ts` | EXIT 0, results 0, errors 0 |

### Step 8: five fresh T2 runs (C-8)

`SCRATCH\dev\r3-t2-summary.txt`, as printed. "listeners" is the count of `netstat -ano | grep LISTEN` lines on the
named ports; the favicon lines are `next dev`'s own log for `/favicon.ico`:

```
before run 1: 0 listeners on 4234/4237
run 1 EXIT 0
[WebServer] Website dev preview: http://127.0.0.1:4234 (next dev on 127.0.0.1:62654, client runtime removed)
  14 passed (1.1m)
GET /favicon.ico 404
after run 1: netstat 0 listeners on 4234/4237/62654
before run 2: 0 listeners on 4234/4237
run 2 EXIT 0
[WebServer] Website dev preview: http://127.0.0.1:4234 (next dev on 127.0.0.1:65329, client runtime removed)
  14 passed (1.1m)
GET /favicon.ico 404
after run 2: netstat 0 listeners on 4234/4237/65329
before run 3: 0 listeners on 4234/4237
run 3 EXIT 0
[WebServer] Website dev preview: http://127.0.0.1:4234 (next dev on 127.0.0.1:51034, client runtime removed)
  14 passed (1.1m)
GET /favicon.ico 404
after run 3: netstat 0 listeners on 4234/4237/51034
before run 4: 0 listeners on 4234/4237
run 4 EXIT 0
[WebServer] Website dev preview: http://127.0.0.1:4234 (next dev on 127.0.0.1:57287, client runtime removed)
  14 passed (1.1m)
GET /favicon.ico 404
after run 4: netstat 0 listeners on 4234/4237/57287
before run 5: 0 listeners on 4234/4237
run 5 EXIT 0
[WebServer] Website dev preview: http://127.0.0.1:4234 (next dev on 127.0.0.1:59254, client runtime removed)
  14 passed (1.1m)
[WebServer] dev-server: next dev answered 500 for /favicon.ico; rendered / (200) and retried: 404
GET /favicon.ico 500
GET /favicon.ico 404
after run 5: netstat 0 listeners on 4234/4237/59254
```

Run 5 hit M-1's race for real: `next dev` answered the browser's favicon request with 500, the preview rendered `/`
and retried, and the browser got 404. The spec's two checks (console and failed requests, both 404-only) passed.
Every run left 4234, 4237 and its internal port closed: no orphan.

### Step 9: M-1 check, deterministic (C-8, C-13)

Fresh `npm run dev -- -p 4234` in a Terminal-panel tab (script: `CONTENT_SOURCE=snapshot`,
`PUBLIC_SITE_URL=http://127.0.0.1:4234`), `Website dev preview: http://127.0.0.1:4234 (next dev on 127.0.0.1:56117, client runtime removed)`.
`curl` in Git Bash with `MSYS_NO_PATHCONV=1`:

```
/favicon.ico (before any page): 404           (500 on d3b812c)
  [append "// temporary edit, plan 5.2 step 9" to website/src/content/site.ts; wait 2 s]
/favicon.ico (after edit): 404
  [append a second comment line, to re-arm: the favicon retry had rendered /; wait 2 s]
/nope (after edit): 404
```

Server log, as printed (the `/` lines are the warm-ups):

```
 GET /favicon.ico 500 in 662ms
 GET / 200 in 814ms
dev-server: next dev answered 500 for /favicon.ico; rendered / (200) and retried: 404
 GET /favicon.ico 404 in 17ms
✓ Compiled in 14ms
 GET /favicon.ico 500 in 449ms
 GET / 200 in 587ms
dev-server: next dev answered 500 for /favicon.ico; rendered / (200) and retried: 404
 GET /favicon.ico 404 in 14ms
✓ Compiled in 5ms
 GET /nope 500 in 1180ms
 GET / 200 in 697ms
dev-server: next dev answered 500 for /nope; rendered / (200) and retried: 404
 GET /nope 404 in 135ms
```

Then a third comment line, wait 2 s, and `/` loaded in headed installed Chrome (`SCRATCH\dev\console-check.mjs`, 1440x900):

```
{"status":200,
 "consoleErrors":["Failed to load resource: the server responded with a status of 404 (Not Found) @ http://127.0.0.1:4234/undefined",
                  "Failed to load resource: the server responded with a status of 404 (Not Found) @ http://127.0.0.1:4234/favicon.ico"],
 "failed":["404 http://127.0.0.1:4234/undefined"]}
```

Only the two allowed 404s. (In that load the page rendered before the favicon request, so `next dev` answered 404
directly: `GET / 200`, `GET /undefined 404`, `GET /favicon.ico 404`.) Then the edit was reverted:

```
$ git checkout -- website/src/content/site.ts
$ git status --short -- website/src packages/blocks/src        (from the repository root)
(no output)
```

Ctrl+C sent to the tab; then `netstat -ano | grep LISTEN | grep -E ':(4234|56117) '` printed nothing (EXIT 1).

### Step 10: manual check (C-8, C-13)

Fresh `npm run dev -- -p 4234` in a new tab: `next dev on 127.0.0.1:61846`. Headed installed Chrome, 1440x900, reduced motion off.

1. **Hero not blank.** `/` 200; after 6 s
   `{"dhIntro":"play","html":"lenis lenis-smooth nav-shown","h1":"h1-wrap ready","canvases":["1440x900","1425x900"],"next":0}`;
   console: the two 404s only. Screenshot `SCRATCH\dev\r3-manual-hero.png` (nav, headline, sub-line, particle field, partner strip).
   The server log shows the retry working on this real browser load: `GET /favicon.ico 500`, `GET / 200`,
   `dev-server: next dev answered 500 for /favicon.ico; rendered / (200) and retried: 404`, `GET /favicon.ico 404`.
2. **Edit and reload.** Before: `{"status":200,"contains":false,"needle":"Agent network EDITPROBE"}`. With
   `packages/blocks/src/sections/ServiceHero.tsx:25` changed to `Agent network EDITPROBE · active`:
   `{"status":200,"contains":true,...}`. Reverted with `git checkout --`; `git status --short -- website/src packages/blocks/src`:
   no output; reload: `{"status":200,"contains":false,"needle":"EDITPROBE"}`.
3. **Render error shows Next's overlay (required).** `throw new Error("manual render error probe");` added at
   `src/app/privacy-careers/page.tsx:12`. `curl -D -`: `HTTP/1.1 500 Internal Server Error`. Server log:
   `GET /privacy-careers 500`, `GET / 200`, `dev-server: next dev answered 500 for /privacy-careers; rendered / (200) and retried: 500`,
   `GET /privacy-careers 500`: a repeating render error stays 500 after the one retry. Chrome:
   `{"status":500,"overlay":{"portal":true,"mentionsError":true,...},"websockets":["ws://127.0.0.1:4234/_next/hmr?id=kM2CgW_FLyDny73fb9W3o"]}`.
   Screenshot `SCRATCH\dev\r3-manual-overlay.png`: "Runtime Error / Server", "manual render error probe",
   `src\app\privacy-careers\page.tsx (12:9) @ PrivacyCareers`. Reverted with `git checkout --`;
   `git status --short -- website/src packages/blocks/src`: no output; `curl` 200, 0 `/_next/` lines, `<h1>Applying to Digital Hub</h1>`.
4. **Stop with Ctrl+C.** Sent to the tab; `netstat -ano | grep LISTEN | grep -E ':(4234|61846) '` printed nothing (EXIT 1).

### Final checks

```
$ netstat -ano | grep LISTEN | grep -E ':(423[4-9]|4284|4285) '
(no output; EXIT 1)
$ git status --short
?? docs/changes/website-dev-hydration/test-report.md
```

Processes this round: only my own: the five `test:dev` runs (Playwright's `webServer` teardown) and the two
Terminal-panel servers (stopped with Ctrl+C, tabs closed). Ports used: 4234 to 4237 and OS-assigned internal ports.
4210 to 4212 were not touched (C-9).

### Conditions C-1 to C-14

| Condition | How it is met |
| --- | --- |
| C-1 lifecycle timeout | Code unchanged since round 1; quoted in "C-1: the lifecycle timeout path". The tester ran the live case in test round 1 (exit 1 naming port 64837 and child PID 44248). |
| C-2 README on `__next` | Unchanged sentence in the `npm run dev` paragraph. |
| C-3 base | Merge-base `c061465` named and built; no rebase. |
| C-4 scope | File list above; allow-list unchanged. |
| C-5 red first | `6ef4ae7` before `00972e6`; red run quoted; (a) fails because the 500 is passed through. |
| C-6 the 404s | See below. |
| C-7 browser context | Unchanged config: Chrome, 1440x900, `reducedMotion: 'no-preference'`, no touch. |
| C-8 local checks | Steps 8, 9 and 10 above. |
| C-9 ports and processes | Final checks above. |
| C-10 commits | Subjects prefixed, imperative, with the trailer; red before fix. |
| C-11 failure modes | 502 on connection error (T1.10 (f): stub request log `GET /favicon.ico`, `GET /`, no retry), 504 after `retryTimeoutMs` (T1.10 (g)); timeout value 120 s; one-line body and log naming the stage and path; no body replayed. |
| C-12 404 in both checks | `ad98b2d`; five runs used it. |
| C-13 clean tree | Quoted after each revert in steps 9 and 10, and before step 5's build. |
| C-14 README on the retry | `3a0bc63`. |

### The 404s on `/` (C-6)

Both 404s remain on `/` under `npm run dev` and in the shipped `out/`, and both are on the old site too:
`GET /undefined` from the locked `website/design/js/webgl-fluid-lib.js:1495` (removing it needs an owner
exception to the design lock), and `GET /favicon.ico`, the browser's own request (a favicon needs a design decision
that changes `out/`). The dev-only `500 /favicon.ico` of test round 1 (M-1) is fixed by the preview's warm-up and
one retry: the favicon is now a 404 under `npm run dev`, as in `out/`. The pull request description must carry
this paragraph.

### Coverage table (Round 3, on `3a0bc63`)

| Item | Source | Status | Evidence |
| --- | --- | --- | --- |
| Shipped `out/` free of the script-tag and hydration errors, served statically on 42xx | Owner request, "first confirm" | Done | T2 `built` project 7 of 7 in all five runs; round 1 red run |
| (1) No "Encountered a script tag" under `npm run dev` | Owner request (1) | Done | T2 `dev` 7 of 7 in five runs |
| (2) No hydration or attribute mismatch; the scripts' work survives on `/` | Owner request (2) | Done | T2 test 7 in five runs; step 10 item 1 |
| Body and html classes in dev equal `out/` on six pages | Owner request (2) | Done | T2 tests 1 to 6 in five runs; T1.3 |
| (3) The 404s identified and left as design parity; the dev-only `500 /favicon.ico` fixed | Owner request (3), test-report M-1 | Done | C-6 section; step 9 curl and log; run 5 of step 8; T1.10 |
| `out/` byte-identical to base | Owner hard constraint | Done | Step 5: 168 files, `diff` empty, twice |
| Scripts in `out/` run in place, synchronously | Owner hard constraint | Done | Byte identity; T2 `built`; T1.2 |
| `website/design/` unchanged; design check | Owner hard constraint | Done (git-ref form) | Step 4; the `--source-dir` form exits 1 on base and head (CRLF, m-3), not counted |
| Not done with `suppressHydrationWarning` | Owner hard constraint | Done | `git grep -n suppressHydrationWarning -- website packages`: nothing |
| Dev preview does not reach the static build | Owner hard constraint | Done | T1.7; step 5 |
| Fails closed on unknown runtime shapes | P-5 | Done | T1.5; T1 21 of 21 |
| Unknown-path 500 retried once after rendering `/`; real render error still 500 with overlay; failures 502/504 | Plan rev. 2, C-11 | Done | T1.10 (a) to (g); step 9; step 10 item 3 |
| Error overlay and WebSocket through the preview | Design | Done | Step 10 item 3 |
| Red tests first | P-4, C-5 | Done | Round 1 (T1, T2), round 2 (m-2), round 3 (T1.10) |
| typecheck, `npm test`, `test:browser` (29), `compare:sections` (119), `npm audit` | Website checks | Done | Steps 2, 3, 6, 7, 11 |
| T2 passes on repeated fresh runs (C-8, C-12) | Test-report M-1 | Done | Step 8: 5 of 5 |
| C-1 timeout exits non-zero naming port and PID | Plan approval | Done | Code quoted; live case run by the tester in round 1 |
| `PORT` that is not a port refused in one line | Test-report m-2 | Done | Round 2 (`c56a796`, `141df8d`); in `npm test` |
| README and `phase-c-website.md` | Docs, C-2, C-14 | Done | `39c4bdd`, `dc802ce`, `3a0bc63` |
| Ports and processes | C-9 | Done | Final checks |

(Round 3's status line is replaced by Round 4's below.)

## Round 4: CodeQL alert 23 on PR #94

- Finding (coordinator, from CI on `f1ce78c`): CodeQL `js/bad-tag-filter`, alert 23, `website/test/dev-preview.test.ts:96`,
  "This regular expression does not match upper case <SCRIPT> tags." It fails the "CodeQL" check. The other open
  alerts listed for `refs/pull/94/merge` (`gh api .../code-scanning/alerts?ref=refs/pull/94/merge&state=open`) are on
  files this change does not touch; alert 23 is the only one in a file of this change.
- Fix, `20f5057` "website-dev-hydration: Match script tags case-insensitively in the T1 helper": in the test helpers,
  `scriptTags` now uses `/<script\b[^>]*>/gi` and `isRuntimeScript` matches the bare tag with `/^<script>$/i`.
  This widens what T1.2 compares (an upper-case tag is now counted on both sides) and weakens no assertion (P-6):
  T1.2 still expects the same 12 design scripts. Check: on `<SCRIPT src="x"></SCRIPT><script>`, the new regex counts 2,
  the old one 1.
- **Non-test code has no such gap that matters, so it is unchanged.** `src/dev/preview-html.ts`'s one removal (`_R_ dev
  bootstrap`) and the build's removals match `next dev`'s exact lower-case output on purpose (narrow patterns), but
  anything they leave is caught by the traces, which fail closed. Checked with `previewResponse(200, page)` on
  upper-case shapes (`npx tsx SCRATCH\dev\case.ts`):

```
500 ["the dev bootstrap (__next_r)","the HMR version (__nextHmr)","a Next identifier (__next, any case)"] <SCRIPT id="_R_">self.__next_r=...
500 ["a /_next/ URL","a Next chunk path"]                                                               <SCRIPT src="/_next/static/chunks/a.js" ...
500 ["the __next_f payload","a Next identifier (__next, any case)"]                                     <SCRIPT>(self.__next_f=...
500 ["a Next global (__NEXT_)","a Next identifier (__next, any case)"]                                  <Script>self.__NEXT_X=1</Script>
```

  Every upper-case variant is refused with a named 500, never served to hydrate. `scripts/dev-server.ts` matches no
  HTML tags. Making the removals case-insensitive would change behaviour beyond plan revision 2 and is not needed.
- Verification on `20f5057`: `npx vitest run test/dev-preview.test.ts` EXIT 0, `Tests 21 passed (21)`;
  `npm run typecheck` EXIT 0; `npm test` EXIT 0, `Tests 524 passed | 1 skipped (525)`. Only
  `website/test/dev-preview.test.ts` changed (`git diff --stat f1ce78c 20f5057`: 1 file, 3 insertions, 2 deletions),
  which is not on the build path, so the build, `out/` identity, the browser checks and T2 were not re-run (NOT RUN:
  no build-path or runtime file changed; CI's `website` job builds and runs the tests). CodeQL itself is not
  installed locally (`which codeql`: none); NOT RUN here, covered by the "CodeQL" check on the next push.
- Ports: `npm test` opened 4284/4285 and closed them; final `netstat -ano | grep LISTEN | grep -E ':(423[4-9]|4284|4285) '`
  printed nothing. `.github/` not touched. Not pushed.
- One slip, cleaned up: a mistyped `cat >` in my shell created an empty file `D:\work\DigitalHub\dh-wdh-case.ts`
  (outside every repository); I stopped that command and deleted the file (0 bytes, mine).

Status: READY FOR TEST
