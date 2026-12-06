# website-dev-hydration plan: `npm run dev` serves pages without Next's client runtime, as the build ships them

## 1. Item

- Change id: `website-dev-hydration`. There is no plan or audit id. The item is not in `docs/quality/refinement-plan-2026-10-28.md` or in `docs/quality/admin-audit-2026-10-28.md`.
- Track: **none of G1, G2 or G3.** It is a developer-tooling defect in the website, reported by the owner. It is not a gate, an isolation step or an admin finding. Section 5 applies the general rules from `docs/changes/README.md` and the website's own checks (design check, build, section and screenshot comparison).
- "Done when": the refinement plan has no text for this item, so the acceptance criteria come from the owner's request (owner-reported 2026-12-03, passed on by the orchestrator in this change's brief):

  > "website-dev-hydration Fix the console errors the website shows under `next dev` (owner-reported 2026-12-03, reproduced on rebuild/dotnet-platform c061465 with next 16.4.6). (1) "Encountered a script tag while rendering React component. Scripts inside React components are never executed when rendering on the client" at website/src/design/Design.tsx:29 (DesignScripts renders plain <script src> elements; also the hero's own module script). (2) "Hydration failed because the server rendered HTML didn't match the client": the ported design scripts mutate the DOM before React hydrates (html data-dh-intro/classes, body classes, hero canvas width/height, h1 'ready' class and aria-hidden spans, GSAP pin-spacer wrapping #servicesPin in ServiceCards, header nav-intro vs mobile-nav), so React regenerates the tree and wipes the scripts' work — the home hero renders mostly blank in dev. (3) One resource on the home page returns 404 in dev; identify it and fix it if it belongs to this change. Context: production is a static export; src/build/strip-runtime.ts removes Next's client runtime from out/, so the shipped site never hydrates — first confirm by building and serving out/ statically on a 42xx port that the shipped site has none of these errors. Hard constraints: the shipped out/ must stay byte-identical or pass the README section/screenshot comparison against feature/interviewer-portal; scripts in out/ must still run in place, synchronously, exactly as now; do not edit website/design/ (hash-locked, the Studio build checks it); suppressHydrationWarning alone won't fix structural mismatches. The fix approach is the architect's to choose (e.g. a dev-only path that does not hydrate, or a dev preview served from out/), and must be shown not to reach the static build. Ports 42xx; a website dev server of the orchestrator is already running on 4211 and an API on 4210 and Studio on 4212 — do not stop them."

Required reading: `docs/changes/README.md`, `AGENTS.md`, `ENGINEERING_STANDARDS.md`, `docs/PROJECT_PROFILE.md` and `docs/quality/refinement-plan-2026-10-28.md` all exist and were read. The ADR and the admin audit are not required (not G2 or G3). `docs/changes/website-dev-hydration/` did not exist, so revision 0 had no review files. Revision 1 answered `plan-review.md` Round 1 (one Major, six Minors). This is **revision 2**. The change came back to step 1 from the developer (`implementation.md` "Round 2", Status: BACK TO ARCHITECT, head `d3b812c`) after the tester's `test-report.md` Round 1 (Verdict: CHANGES NEEDED; Major M-1). Revision 2 settles M-1, takes in the developer's m-1 and m-2 fixes and the tester's m-3, and records each answer in section 12.

## 2. Current state

Worktree `D:\work\DigitalHub\dh-platform-claude-website-dev-hydration`, branch `change/website-dev-hydration`, HEAD `c061465` ("ISO-6 (part 1): ..."). `website/node_modules` is not installed in this worktree.

### 2.1 How the website renders design scripts

- `website/src/design/Design.tsx` lines 24-39, `DesignScripts`: renders each script of a design set slot as a plain `<script src type integrity crossOrigin>` element. Line 29 is the `<script` that React's client warns about. `DesignFrame` (lines 45-54) places the `body-start` and `body-end` slots. `website/src/components/SiteChrome.tsx:44` places `after-nav`. `website/src/components/PageScaffold.tsx:29` passes the `hero` slot (the hero's module script `js/hero-fluid.js`) into the blocks.
- `website/src/app/layout.tsx`: `<html lang="en"><body>{children}</body></html>`. The page's body classes are carried on `<main data-body-class="...">` (`PageScaffold.tsx:36`).
- `website/src/build/strip-runtime.ts`: `stripRuntime(html)` removes six runtime shapes (`removals`, lines 17-49), then moves `data-body-class` onto `<body class>` and adds `nav-shown` (and `subpage` on case pages) to `<html>` (lines 67-76). `runtimeTracesIn(html)` (lines 80-82) checks five traces. `website/scripts/strip-runtime.ts` applies it to every page of `out/` in `npm run build`.
- `website/package.json`:
  - `"dev": "npm run gen:types -- --check && npm run prepare:content && npm run prepare:design && next dev"`
  - `"build": "... && next build && tsx scripts/strip-runtime.ts && tsx scripts/write-seo.ts && tsx scripts/write-web-config.ts && tsx scripts/check-output.ts"`
- `website/test/design.test.ts:260-263` pins the end of the `build` script string. No test, workflow or tool pins or calls the `dev` script. `grep -rn '"dev"\|run dev\|next dev'` over `.github/workflows`, `studio/e2e`, `website/tools` and `website/scripts` finds only two comments, in `prepare-content.ts:2` and `prepare-design.ts:2`.
- The docs already admit the gap. `website/README.md` says "The dev server still runs Next's client runtime, which can undo the ported scripts' changes; check their behaviour against `out/` from `npm run build`." `docs/phase-c-website.md:193` says the same.

### 2.2 The errors under `next dev` (orchestrator's server on 4211, read-only page loads)

Headless Chrome (Playwright 1.56.1, `channel: 'chrome'`, 1440x900), loading `http://127.0.0.1:4211/` and waiting 4 s. The probe scripts are in `C:\Users\alimo\AppData\Local\Temp\claude\52b9fb96b355b0f8\a92668fd-8674-447d-8680-8f378053d4ea\scratchpad\probe\`, which section 2 calls `SCRATCH\probe\`. This one is `probe.mjs`. Output as printed, with the long lists cut where `...` appears:

```
"console": [
  "error: Failed to load resource: the server responded with a status of 404 (Not Found)",
  "error: Failed to load resource: the server responded with a status of 404 (Not Found)",
  "error: Encountered a script tag while rendering React component. Scripts inside React components are never executed when rendering on the client. ...",
  "pageerror: Hydration failed because the server rendered HTML didn't match the client. As a result this tree will be regenerated on the client. ..."
],
"bad": [ "404 image http://127.0.0.1:4211/undefined" ],
"state": {
  "htmlAttrs": [ "lang=en", "class=nav-shown" ],
  "bodyClass": "nav-ready intro-grid-reveal loaded",
  "h1": "h1-wrap", "h1aria": 0,
  "canvases": [ "heroSandCanvas:300x150", "heroFluidCanvas:300x150" ],
  "pinSpacer": false,
  ...
  "scripts": [ 16 /_next/static/chunks/... scripts, then the design scripts, then
               the hmr-client chunk, then the design scripts AGAIN, including js/hero-fluid.js ]
}
```

React's regenerated tree inserts every design `<script>` a second time, and the browser does not run the copies. The scripts' first-run work is wiped: no `data-dh-intro`, no `ready` class, no `aria-hidden` spans on the h1, canvases at the 300x150 default, and no GSAP `.pin-spacer`.

Other pages on 4211 show the same, or "A tree hydrated but some attributes of the server rendered HTML didn't match". `<body>` never gets the page's class, because nothing applies `data-body-class` in dev. The output below is as printed by the probe loop, which cuts each console message to 70 characters:

```
== 4211 /about
error: Encountered a script tag while rendering React component. Scrip | pageerror: Hydration failed because the server rendered HTML didn't ma | error: Failed to load resource: the server responded with a status of   body:  html: lang=en style=--jtl-pin-top: 142px; --jtl-nav-bottom: 94px; --jtl-pin-bottom: 48px;
== 4211 /services/ai-automation
error: Encountered a script tag while rendering React component. Scrip | pageerror: Hydration failed because the server rendered HTML didn't ma | error: Failed to load resource: the server responded with a status of   body:  html: lang=en style=--eswd-pin-top: 114px;
== 4211 /cases/national-portal
error: A tree hydrated but some attributes of the server rendered HTML | error: Failed to load resource: the server responded with a status of   body:  html: lang=en class=nav-shown
== 4211 /careers/apply
error: A tree hydrated but some attributes of the server rendered HTML | error: Failed to load resource: the server responded with a status of   body:  html: lang=en class=nav-shown
== 4211 /contact
error: A tree hydrated but some attributes of the server rendered HTML | error: Failed to load resource: the server responded with a status of   body:  html: lang=en class=nav-shown
```

### 2.3 The shipped site has none of these errors (step required by the owner)

The main checkout's `website/out/` is dated 2026-11-19, older than c061465, so it is not evidence. I built c061465 afresh in the scratchpad. The commands:

- `git archive c061465 | tar -x -C SCRATCH/build`
- `robocopy` of `D:\work\DigitalHub\dh-platform\website\node_modules`. Nothing was installed. That tree's `npm ls --depth=0` matches `package.json` exactly: next@16.4.6, react@19.3.0, playwright@1.56.1 and the rest.
- `CONTENT_SOURCE=snapshot PUBLIC_SITE_URL=http://127.0.0.1:4231 PUBLIC_FORMS_API_URL=http://127.0.0.1:5098 npm run build`

Output: `EXIT 0`, "25 pages, plus error pages", "Static HTML: no page contains Next's client runtime", "Build output checks passed."

I served it with `WEBSITE_TEST_PORT=4231 node tools/serve-built.mjs` and ran the same probe:

```
"console": [
  "error: Failed to load resource: the server responded with a status of 404 (Not Found)",
  "error: Failed to load resource: the server responded with a status of 404 (Not Found)"
],
"bad": [ "404 image http://127.0.0.1:4231/undefined" ],
"state": {
  "htmlAttrs": [ "lang=en", "data-dh-intro=play", "class=lenis lenis-smooth nav-shown", "style=" ],
  "bodyClass": "nav-ready intro-grid-reveal loaded",
  "h1": "h1-wrap ready", "h1aria": 2,
  "canvases": [ "heroSandCanvas:1440x900", "heroFluidCanvas:1440x900" ],
  "pinSpacer": true
}
```

Confirmed: the shipped site has neither the script-tag error nor the hydration error, and the hero's script work stays in place. Only the two 404s remain (2.4).

The build is deterministic. I hashed all 168 files of `out/` (`find . -type f | sort | sha256sum` per file), rebuilt the same commit with the same environment (`EXIT 0`, 24 s), and hashed again: `diff out-hash-1.txt out-hash-2.txt` printed nothing (`IDENTICAL`). Byte-identity of `out/` is therefore a usable proof for this change.

### 2.4 The 404s (item 3): identified, and not this change's

Chrome DevTools Protocol `Network.requestWillBeSent` and `responseReceived` (`SCRATCH\probe\initiator.mjs`) show two 404s per load of `/`, not one. They are the same on dev, on the static `out/`, and on the old site:

| Server | 404 1 | 404 2 |
| --- | --- | --- |
| `next dev`, 4211 | `GET /undefined` (Image, parser) | `GET /favicon.ico` (Other) |
| built `out/`, 4231 | `GET /undefined` (Image, parser) | `GET /favicon.ico` (Other) |
| `feature/interviewer-portal`, `DH-WEBSITE-main` served read-only on 4232 | `GET /undefined` (Image, parser) | `GET /favicon.ico` (Other) |

- **`/undefined`** comes from the locked design file `website/design/js/webgl-fluid-lib.js`. Line 1495 is `Be = e()`. `e(o)` (lines 1570-1583) creates `new Image()` and sets `f.src = o`, so `f.src = undefined` requests `/undefined`. Aborting only `js/hero-fluid.js` (the module that imports the library) removes the 404 (`blocked js/hero-fluid.js: no 4xx`). Aborting another script (`index.inline-2.js`) leaves it (`404 http://127.0.0.1:4231/undefined`). Blocking every `/_next/` script on 4211 also leaves it, so Next is not involved.
- **`/favicon.ico`** is the browser's automatic request. The old site has no favicon either: `git ls-files | grep -i "fav\|icon"` in `DH-WEBSITE-main` is empty, and `index.html` has no `rel="icon"`.

Both 404s are on the old site and in the shipped `out/`, so they are design parity, not dev-server defects. Fixing `/undefined` means editing `website/design/`, which the owner forbids ("do not edit website/design/"). Adding a favicon would change `out/`, which must stay byte-identical. Under the owner's words "fix it if it belongs to this change", both are **out of scope** (section 4). The plan reports both, because the orchestrator's capture saw one 404 per load and mine saw two, and I will not guess which one the owner meant.

### 2.5 Feasibility: the build's own strip function, applied to `next dev`'s HTML, removes every error

I ran a throwaway proxy in the scratchpad on 4233, in front of 4211. It applied `stripRuntime()` from `src/build/strip-runtime.ts`, plus the removal of one dev-only script, to `text/html` responses, and passed everything else through. It has since been stopped.

`stripRuntime` on raw dev HTML from 4211 removed `{"runtime script tags":16,"runtime preload link":1,"payload scripts":2,"empty metadata outlet":1,"empty boundary markers":1}`, and `runtimeTracesIn` returned `[]`. One runtime script still remained, which none of the five build traces matches:

```
<script id="_R_">self.__next_r="eIXshiFmCT1qKMuGHwqf4";var __nextHmrInitialVersion="0";</script>
```

The build's trace check therefore cannot be trusted for dev HTML on its own. The dev path needs its own removal and its own traces (section 3).

Through the proxy, the home page state equals the built `out/` exactly: `data-dh-intro=play`, `class=lenis lenis-smooth nav-shown`, `h1-wrap ready`, 2 aria-hidden spans, canvases 1440x900, `pinSpacer: true`. The only console errors left are the two 404s from 2.4. Other pages, as printed by the same loop (4233 is the proxy, 4231 the built `out/`):

```
== 4233 /about
error: Failed to load resource: the server responded with a status of   body: page-about html: lang=en class=nav-shown lenis lenis-smooth style=--jtl-pin-top: 142px; --jtl-nav-bottom: 94px; --jtl-pin-bottom: 48px;
== 4231 /about
error: Failed to load resource: the server responded with a status of   body: page-about html: lang=en class=nav-shown lenis lenis-smooth style=--jtl-pin-top: 142px; --jtl-nav-bottom: 94px; --jtl-pin-bottom: 48px;
== 4233 /services/ai-automation
error: Failed to load resource: the server responded with a status of   body: page-service html: lang=en class=nav-shown lenis lenis-smooth style=--eswd-pin-top: 114px;
== 4231 /services/ai-automation
error: Failed to load resource: the server responded with a status of   body: page-service html: lang=en class=nav-shown lenis lenis-smooth style=--eswd-pin-top: 114px;
== 4233 /cases/national-portal
error: Failed to load resource: the server responded with a status of   body: page-case html: lang=en class=nav-shown subpage
== 4231 /cases/national-portal
error: Failed to load resource: the server responded with a status of   body: page-case html: lang=en class=nav-shown subpage
== 4233 /careers/apply
error: Failed to load resource: the server responded with a status of   body: page-hub page-careers html: lang=en class=nav-shown
== 4231 /careers/apply
error: Failed to load resource: the server responded with a status of   body: page-hub page-careers html: lang=en class=nav-shown
== 4233 /contact
error: Failed to load resource: the server responded with a status of   body: page-hub page-contact html: lang=en class=nav-shown
== 4231 /contact
error: Failed to load resource: the server responded with a status of   body: page-hub page-contact html: lang=en class=nav-shown
```

On these pages the one remaining 404 is `/favicon.ico`.

I also compared the proxied HTML byte for byte with `out/` for all 25 pages, `/privacy-careers` and a missing path, with the two origins normalised. 4 were equal and 23 differed. I classified all 23 with one loop. It removed three kinds of difference from both sides: `<!-- -->` text separators, `rel="preconnect"` links, and `<meta name="robots" content="noindex">`. After that, 22 files had `residual_diff_lines=0`. The 23rd, `/services/outsourcing`, had 5 lines, and inspecting them showed an artefact of my line-splitting around the removed `<!-- -->` (`</a>.<!-- --></p>`), not content. So the only differences are these three, all dev-against-production rendering by React and Next, not runtime:

- Dev SSR omits the two `<link rel="preconnect">` for Google Fonts. `DesignHeadItems` calls `preconnect()` from a client component, and in dev the hint is only in the payload.
- Production emits `<!-- -->` text separators that dev does not, for example `never slows down</a>.<!-- --></p>` on `/services/outsourcing`.
- Dev's 404 page has an extra `<meta name="robots" content="noindex"/>` before the `<meta name="robots" content="noindex, follow"/>` that `out/404.html` has. *(Corrected in revision 2. Revision 0 said dev "has no" `noindex`, which was backwards: the tester's `curl` on the preview printed both metas and `out/404.html` only the second, test-report m-1. The README was corrected in `dc802ce`.)*

None of these changes what renders. They are the reason the acceptance test for dev is browser state and console, not HTML equality. `out/` stays the reference (section 10).

**Error pages, HMR socket and edits through the proxy.** I started `next dev -p 4237 -H 127.0.0.1` in the scratch copy, and a second prototype proxy on 4238 that passes responses with status 500 or above through unchanged, tunnels WebSocket upgrades to the child, and rewrites `Host` to the child's address. Both are now stopped.

- I added `throw new Error("scratch render error")` to the scratch copy's `src/app/privacy-careers/page.tsx`. `curl -D -` printed `HTTP/1.1 500 Internal Server Error` and `Content-Type: text/html; charset=utf-8`. The body still loads `/_next/static/chunks/...hmr-client...` and React.
- Loading it through 4238 in Chrome gave `500 {"portal":true,"mentionsError":true,...}`. Next's error overlay (`nextjs-portal`) rendered and showed the error. The proxy logged `upgrade /_next/hmr?id=I2v-R6QT0GrOecrW6SUG-`, so the overlay needs that socket tunnelled.
- After the file was restored, the same path returned `status 200`, and 0 lines of the stripped page contained `/_next/`.
- Edit and reload, without any HMR client: I changed the h1 text to "Applying EDITPROBE". The next `curl` through 4238 printed `<h1>Applying EDITPROBE</h1>`, and after the file was restored it printed `<h1>Applying to Digital Hub</h1>`. `next dev` recompiles on request, so a page reload shows edits.

**`next dev`'s default host.** `node node_modules/next/dist/bin/next dev --help` (16.4.6) prints `-H, --hostname <hostname> Specify a hostname on which to start the application (default: 0.0.0.0).` The orchestrator's 4211 listens on `127.0.0.1` because it was started with a host.

### 2.6 `next dev` answers unknown paths with 500 when no page has rendered since start or since the last edit (revision 2, test-report M-1)

The tester's T2 failed 2 of 3 fresh runs on the home page with `"Failed to load resource: the server responded with a status of 500 (Internal Server Error) @ http://127.0.0.1:4234/favicon.ico"`. The server log showed:

```
⨯ Error: Page "/[[...path]]/page" is missing param "/[[...path]]" in "generateStaticParams()", which is required with "output: export" config.  page: '/favicon.ico'
GET /favicon.ico 500
```

The developer reproduced it on plain `next dev` with the codes `500, 500, 200, 404` for `/favicon.ico`, `/favicon.ico`, `/`, `/favicon.ico`. The red run's log also has `GET /favicon.ico 500` (`SCR\t2-red.txt` line 912). So it is `next dev`'s own behaviour for the catch-all `src/app/[[...path]]/page.tsx` (`dynamicParams = false`, `output: "export"`), and the preview passes it through because the status is 500 or above.

I measured it further on plain `next dev` 16.4.6. I used my scratch copy of c061465 (`SCRATCH\build\website`), on port 4238, started by me and since tree-killed. The labels in this output were mangled by Git Bash path conversion; the request order was `/favicon.ico /nope /about /favicon.ico /nope / /favicon.ico /nope /x/y.png`:

```
favicon.ico 500 / nope 500 / about 200 / favicon.ico 404 / nope 404 / (/) 200 / favicon.ico 404 / nope 404 / x/y.png 404
```

- **Any unknown path, not only the favicon, gets 500 until one real page has rendered.** `/nope` did too. Any real page clears it; `/about` did.
- **Every source edit brings it back.** I appended a comment to the scratch copy's `src/app/privacy-careers/page.tsx`, and later to `packages/blocks/src/index.ts`. After each, `/favicon.ico` answered `500` again, every time I asked, until a page rendered. Both files were restored afterwards and checked against `git show c061465:`.

So it is not only a cold-start race in the test. In daily use, after every edit, the browser's own favicon request on the next page load can race the page's render and log a 500 in the console. The tester saw that on a warm server too.

**Prototype of the fix** (`SCRATCH\probe\proxy3.ts`, on 4239 in front of 4238, both since stopped). For a GET or HEAD the child answers with status 500 or above, it renders `/` once and retries the original request once. Output as printed:

```
4238 /favicon.ico 500          (direct to next dev, after an edit)
4239 /favicon.ico 404          (through the prototype)
4239 /nope 404
4239 /favicon.ico 404          (after the next edit)
4239 /privacy-careers 500      (a real render error, throw added in the scratch copy)
4239 /privacy-careers 200      (after the throw was removed)

proxy log:
retry /favicon.ico: first 500, warm / 200, retry 404
retry /favicon.ico: first 500, warm / 200, retry 404
retry /privacy-careers: first 500, warm / 200, retry 500
```

The 404 the browser then gets is `next dev`'s own not-found answer, the same 404 status that `out/`, `serve-built.mjs` and the old site give for `/favicon.ico` (2.4). A real render error is still 500 after the retry, so Next's overlay still shows. I also loaded `/` three times in Chrome through the prototype, re-arming the 500 with an edit before each load (`initiator.mjs`). Each load printed `RESP 404 .../undefined` and `RESP 404 .../favicon.ico` and nothing else. In those three loads the page rendered before the favicon request, so the retry was not exercised by the browser; the curl lines above exercise it.

## 3. Design

**Approach: a dev-only preview server that strips the runtime.** `npm run dev` keeps running `next dev`, on a private loopback port. In front of it, a small Node server on the port the developer opens passes each page's HTML through the same `stripRuntime()` the build uses, plus dev-only removals. Every other response passes through unchanged. The browser never receives React or Next's client code, so nothing hydrates. That removes error (1), which only React's client emits, and error (2), which only hydration causes. The ported scripts run in place and synchronously, on the same HTML the build would ship, with the body and html classes applied as in `out/`. Pages are still rendered on demand by `next dev` from current source, so an edit shows on the next reload with no build.

Parts:

1. **`website/src/dev/preview-html.ts`** (new, pure functions, no I/O):
   - `devRemovals: Removal[]`: the dev-only runtime shapes, each with a `why`, in the same form as `removals`. To start, one, named `"_R_ dev bootstrap"`: the `<script id="_R_">self.__next_r=...;var __nextHmrInitialVersion=...;</script>` bootstrap. The pattern is narrow, like the build's Turbopack pattern.
   - `devRuntimeTraces`, in two kinds:
     - **Named:** `runtimeTraces` plus `__next_r`, `__nextHmr`, `__NEXT_` and `webpack-hmr`/`hmr-client`. These say exactly which known piece is left.
     - **Generic, the fail-closed net:** `/__next/i`, any `__next` identifier in any case. It covers runtime shapes no one has seen yet, for example `self.__next_x`, `__NEXT_DATA__` or `__nextDevtools`. That is the class of risk named in section 10, row 1. Together with the build trace `/\/_next\//`, it catches any page that still names Next's client runtime, script or global.
     - **No misfire on page content today:** `grep -rli '__next'` over `website/design`, `website/src`, `packages/blocks/src` and `website/fixtures/snapshot` finds only `website/src/build/strip-runtime.ts`, which is build code, not page content. Case-insensitive `grep -lic '__next'` over all 54 HTML files in `SCRATCH\probe\cmp\` gives 0. Those are the 27 proxied dev pages, with the `_R_` script removed, and the 27 built `out/` pages. The one hit before the dev removal, in `dev-index.stripped.html`, is the `_R_ __next_r` script that `devRemovals` takes out. T1.1 asserts that the generic trace is silent on the stripped fixture, and T1.5 asserts that it fires.
     - If content ever legitimately contains `__next`, for example a blog post about Next.js internals, the page answers 500 and names the trace. That is the fail-closed choice (P-5). The fix then is a narrower trace in a reviewed change, not a silent pass.
   - `previewHtml(html): { html, removed, traces }`: `stripRuntime(html)`, then `devRemovals`, then `devRuntimeTraces` on the result.
   - `previewResponse(status, html): { status, body }`, the server's decision. Status 200 or 404 with no traces left: the stripped page. Traces left: status 500 and a plain-text body naming each trace and saying to add a dev removal. This fails closed (P-5): a dev page never silently hydrates. Status 500 or above: Next's own dev error page, passed through unchanged, so a compile or render error still shows Next's error overlay (the one case where the runtime is wanted). Other statuses (redirects, 304): passed through.
   - It imports `stripRuntime`, `runtimeTraces` and the `Removal` type from `../build/strip-runtime` and changes none of them.
2. **`website/scripts/dev-server.ts`** (new), the process `npm run dev` ends with. It exports `createPreviewServer({ upstreamPort })` for T1.8, and runs `main()` only when executed directly, like `scripts/strip-runtime.ts`:
   - Arguments: only `-p`/`--port <n>` and `-H`/`--hostname <h>` are accepted. Any other argument, such as `npm run dev -- --turbo` or `--experimental-https`, stops the server before anything starts, with `dev-server: unknown argument <arg>; accepted: -p/--port, -H/--hostname`. This is fail closed: a flag is never silently dropped, and never forwarded to a child whose host and port the preview must own. The README says so.
   - Public port: `-p`/`--port` argument, else `PORT`, else 3000, which is the interface `next dev` had. Host: `-H`/`--hostname`, else `127.0.0.1`. If the public port is taken, it stops with a message and never reuses an occupied port, like the other website servers.
   - Internal port: a free loopback port from the OS (listen on port 0, read it, close it). It is passed to `next dev -p <port> -H 127.0.0.1`, which is spawned as `process.execPath node_modules/next/dist/bin/next dev ...` with no shell, its output inherited. The internal port is never a fixed default, so it cannot collide with 4210 to 4212 or another agent's port.
   - Proxy: forwards method, path, query, body and headers, except two. It rewrites `Host` to the child's `127.0.0.1:<internal>`, which Next's dev origin checks need. It sets `accept-encoding: identity` on every proxied request, because whether the response is HTML is known only after the request is sent. For `text/html` responses it buffers the body, applies `previewResponse`, and drops `content-length` and `etag`. Everything else, `/_next/` included, is piped unchanged. WebSocket upgrades are tunnelled to the child over a raw `net` socket, with `Host` rewritten the same way. A stripped page never opens one. Next's 500 error page does (`/_next/hmr`, 2.5), and its overlay needs it. Each page refused for traces is logged once with its path and traces.
   - Lifecycle: when either process exits, the other is stopped, on SIGINT, SIGTERM and the child's `exit`. `next dev` 16.4.6 forks its own server as a grandchild (`node_modules/next/dist/cli/next-dev.js:393`, `(0, _child_process.fork)(startServerPath, ...)`), and that grandchild holds the internal port. So stopping means the whole tree. On win32, `dev-server.ts` runs `taskkill /PID <child pid> /T /F` (`spawnSync`, no shell). Elsewhere it spawns the child `detached` and runs `process.kill(-pid, 'SIGTERM')` on the process group. It then waits until the internal port stops accepting connections, at most 10 s, before exiting itself. It prints `Website dev preview: http://<host>:<port> (next dev on 127.0.0.1:<internal>, client runtime removed)`.
   - **Unknown-path 500 from `next dev` (revision 2, 2.6):** for a `GET` or `HEAD` the child answers with status 500 or above, whatever the content type, the preview discards that answer. It sends one `GET /` to the child (`accept: text/html`, the child's `Host`), discards its body whatever its status, and repeats the original request once with the same method, path and headers. The second answer is then handled by the normal rules: stripped if HTML and 200 or 404, passed through unchanged if 500 or above. Never more than one warm-up and one retry per request, with no loop and no cache. Other methods are never retried. Each retry is logged on one line, naming the path and all three statuses, for example `dev-server: next dev answered 500 for /favicon.ico; rendered / (200) and retried: 404`, so the 500 is never hidden. No path is hard-coded, and the preview never makes up a response: whatever the browser receives is `next dev`'s own answer.
   - **Public port from `PORT` (developer, `141df8d`, test-report m-2):** `publicPort(args, env)` returns `-p`, else `PORT`, else 3000. A `PORT` that is not an integer from 1 to 65535, the empty string included, stops the server with `dev-server: PORT must be a port number from 1 to 65535, not "<value>"`, exit 2, the same as a bad `-p`. It is tested in T1 ("takes the port from -p, else PORT, else 3000, and refuses a PORT that is not a port").
3. **`website/package.json`**: `"dev"` becomes `npm run gen:types -- --check && npm run prepare:content && npm run prepare:design && tsx scripts/dev-server.ts`. `"build"` is unchanged.
4. **Docs**: `website/README.md` and `docs/phase-c-website.md:193` say what `npm run dev` now serves, that it does not live-reload (reload after an edit), its known differences from `out/` (2.5), and that `out/` from `npm run build` stays the reference for parity.

**Why this cannot reach the static build.** The new code is only `src/dev/` and `scripts/dev-server.ts`. No page, layout, component, adapter, block or build script imports them. `next build` bundles only what `src/app` imports, and the build script never runs `dev-server.ts`. `src/build/strip-runtime.ts`, `scripts/strip-runtime.ts`, `Design.tsx` and `website/design/` are not touched. A Vitest guard proves the import boundary (test T1.7), and a full `out/` hash comparison against the base build proves the bytes (section 5).

**Alternatives rejected:**

For M-1 (revision 2), against the four options the developer listed:

- **(1) Allow `/favicon.ico` with any status in T2.** It weakens a red-first test to get green, which P-6 forbids, and the developer would still see a 500 in the console that `out/` never gives.
- **(2) The preview answers `/favicon.ico` itself with 404.** It hard-codes one path, and the preview would invent a response Next never gave. It also leaves every other unknown path (a mistyped URL, a broken link being fixed) answering 500 with an error overlay after each edit, where `out/` gives the 404 page.
- **(3) Change the catch-all route or `next.config.ts` so `next dev` answers 404.** Both are on the build path (`src/app/[[...path]]/page.tsx` renders every page of `out/`). `dynamicParams = false` is what makes the export refuse unknown paths, and touching it would risk `out/` for a dev-only defect.
- **(4) Warm `/` in T2 only.** It hides the race in the test and fixes nothing for the developer: the 500 comes back after every edit (2.6).

The chosen fix, warm-up and one retry in the preview, is generic, uses only Next's own answers, keeps real render errors at 500, and stays off the build path.

- **Dev preview served from `out/`** (`npm run build`, then `serve-built.mjs`, rebuilding on file change). Its fidelity is exact, but every edit costs a full build (24 s measured, plus the content and design prepare), and it is a second build path to watch and debounce. The owner's complaint is about `next dev`. The proxy keeps on-demand rendering and uses the build's own strip function. Building and serving `out/` stays the documented final check.
- **`suppressHydrationWarning`.** Ruled out by the owner, and it only silences attribute and text mismatches. The structural mismatch (scripts inserted, pin-spacer wrappers, spans) still makes React regenerate the tree and wipe the scripts' work.
- **Render scripts differently in dev** (for example `next/script`, `<template>`, or scripts injected after hydration). This changes `Design.tsx`, which is on the build's render path, so it risks `out/` and the "run in place, synchronously" constraint. It also does not fix the body class, html class or hero mismatches, which come from the scripts mutating the DOM before hydration.
- **Turning hydration off inside Next.** Next 16's App Router has no option to render without hydrating. Deleting the runtime with Next middleware is not available under `output: "export"`, and would put dev code into the app.
- **Adding the `_R_ __next_r` dev shape to the build's `removals` and `runtimeTraces`.** It would widen the build's strip function for a shape the build never produces, and change a file on the build path. The dev removals and traces stay in `src/dev/`.

## 4. Scope

Create:

- `website/src/dev/preview-html.ts`: `devRemovals`, `devRuntimeTraces`, `previewHtml`, `previewResponse` (section 3).
- `website/scripts/dev-server.ts`: the preview server and `next dev` child (section 3). Revision 2 adds the unknown-path warm-up and retry inside `createPreviewServer`, and only there.
- `website/test/dev-preview.test.ts`: Vitest tests T1.1 to T1.10 (section 5).
- The dev-page fixture is a string constant inside `website/test/dev-preview.test.ts`, as `test/strip-runtime.test.ts` does for its build fixtures (`website/test/` has no fixtures folder). It is a page as `next dev` 16.4.6 renders it, copied from 4211's real `/` and `/cases/national-portal` output and trimmed the same way. It contains, as on the real page, 16 `/_next/` chunk scripts including `hmr-client`, 1 runtime preload link, 2 `__next_f` payload scripts, 1 metadata outlet, 1 empty boundary-marker pair, the `_R_ __next_r` script, design scripts in order, and `<main data-body-class="page-case">`.
- `website/dev-tests/hydration.spec.ts` and `website/playwright.dev.config.ts`: the local browser check T2 (section 5). They are a separate config and folder, so the CI browser suite (`browser-tests/`, `tools/browser-suite/expected.json`, 29 tests) and Vitest (`include: test/**`) do not pick them up.
- `docs/changes/website-dev-hydration/implementation.md`: the developer's record.

Change:

- `website/package.json`: the `dev` script only, as in section 3. Add `"test:dev": "playwright test -c playwright.dev.config.ts"`. No dependency changes, so no lockfile change.
- `website/README.md`: the `npm run dev` paragraph under "Build" (revision 2: one sentence on the retry and its log line), covering the accepted arguments (`-p`, `-H`), that any other argument is refused, the known differences from `out/`, and "reload after an edit". A `test:dev` line under "Tests", covering its two projects and the build it needs first.
- `docs/phase-c-website.md` line 193: the last sentence, to match.

`website/scripts/prepare-content.ts:2` and `prepare-design.ts:2` say "runs before `next build` and `next dev`". That stays true, so they are not changed.

Out of scope, deliberately:

- `GET /undefined` from `website/design/js/webgl-fluid-lib.js:1495` (2.4). It is in the locked design and on the old site. It needs an owner exception to the design lock, not this change.
- `GET /favicon.ico` 404 (2.4). The old site has no favicon. Adding one changes `out/` and the locked design parity.
- Dev-against-production rendering differences that are not runtime: preconnect hints, `<!-- -->` separators, the extra `noindex` meta on the dev 404 (2.5).
- `src/build/strip-runtime.ts`, `scripts/strip-runtime.ts`, `scripts/check-output.ts`, `src/design/*`, `website/design/*`, `packages/blocks/*`, every workflow, and `tools/browser-suite/expected.json`.
- A CI job for T2. It would need `next dev` in CI and a workflow change. If wanted, it is a follow-up change.
- Live reload in the preview.

## 5. Test plan

### 5.1 Written first and shown failing

**T1, `website/test/dev-preview.test.ts` (Vitest, runs in CI in the `website` job's "Tests" step).** It fails first because `src/dev/preview-html.ts` does not exist (import error). The developer commits it red and quotes the failure, then adds the module.

| Id | Test name | Asserts |
| --- | --- | --- |
| T1.1 | removes the dev runtime from a page next dev rendered | `previewHtml(fixture).html` contains no `/_next/`, `__next_f`, `__next_r`, `__nextHmr`, `TURBOPACK`, `static/chunks/`, `hmr-client` or boundary marker. `traces` is `[]`, so neither the named traces nor the generic `/__next/i` fire. `removed` is asserted with `toEqual` on the whole object, with the counts measured on 4211's real `/` (2.5): `{"runtime script tags": 16, "Turbopack bootstrap script": 0, "runtime preload link": 1, "payload scripts": 2, "empty metadata outlet": 1, "empty boundary markers": 1, "_R_ dev bootstrap": 1}`. The fixture keeps every runtime element of the real page, and trims only page content between them, so these counts hold for it. |
| T1.2 | keeps every design script in place, in order, and synchronous | The list of `<script ...>` opening tags (excluding the removed runtime) is identical before and after, in the same order and at the same neighbours: `body-start` first in `<body>`, `after-nav` after `</nav>`, the hero module script inside the hero. No `async` or `defer` is added, and `type="module"` and `integrity` are unchanged. |
| T1.3 | applies the page's body and html classes as the build does | Fixture with `data-body-class="page-case"` gives `<body class="page-case">` and `<html lang="en" class="nav-shown subpage">`, the same result as `stripRuntime` on the build shape. |
| T1.4 | matches the build's stripping on a built page | For the 16.4.3 build fixture already in `test/strip-runtime.test.ts`, `previewHtml(x).html === stripRuntime(x).html`. The dev path adds removals and never changes the build's. |
| T1.5 | refuses a runtime shape it does not know, rather than serving it | Each of these, appended to the stripped fixture and passed to `previewResponse(200, ...)`, gives status 500 and a body naming the trace that matched: `<script>self.__next_x=1</script>` (generic `/__next/i`); `<script>window.__NEXT_DATA__={}</script>` (`__NEXT_` and generic); `<script>self.__NextDevtools=1</script>` (generic, mixed case); `<link rel="stylesheet" href="/_next/static/css/a.css">` (build trace `/_next/`). The fixture alone gives 200, so the guard does not misfire on design scripts, JSON-LD or page text. |
| T1.6 | passes Next's dev error pages through unchanged | `previewResponse(500, html)` returns the input byte for byte. `previewResponse(404, notFoundPage)` returns the stripped page with status 404. |
| T1.7 | the static build cannot reach the dev preview | (a) `scripts.build` in `package.json` does not contain `dev-server` or `src/dev`, and still ends with the pinned chain from `design.test.ts`. (b) `scripts.dev` ends with `tsx scripts/dev-server.ts`. (c) Walking every `.ts`/`.tsx` under `website/src` (except `src/dev/`), `website/scripts` (except `dev-server.ts`) and `packages/blocks/src`, plus `website/next.config.ts`, no file imports `src/dev`, `@/dev/` or `dev-server`. The walk asserts it found `next.config.ts` and at least one file under each of the three folders, so it fails on an empty or wrong set instead of passing. |
| T1.8 | tunnels WebSocket upgrades to the child and is not an open proxy | Starts `dev-server.ts`'s proxy, as an exported `createPreviewServer({ upstreamPort })`, against a stub HTTP and WebSocket-upgrade server on an OS-assigned loopback port. An upgrade request reaches the stub with `Host: 127.0.0.1:<stub port>`. An HTML GET with `Host: evil.example` and an absolute-form target `http://evil.example/x` still goes only to the stub. A non-HTML response is piped byte for byte. Every request the stub receives, HTML or not, carries `accept-encoding: identity`. |
| T1.10 | after an edit, answers an unknown path with next dev's own 404, not its 500 (revision 2, written red first against `d3b812c`) | `createPreviewServer` against a stub child that copies 2.6. It answers `GET /favicon.ico` and `/nope` with 500 (HTML body) until `/` has been requested, then 404 with a not-found HTML page, and it can be re-armed to copy an edit. (a) `GET /favicon.ico` through the proxy gives 404 with the stub's not-found page, stripped. The stub's request log is exactly `/favicon.ico`, `/`, `/favicon.ico`, and one log line names `/favicon.ico` and the statuses 500, 200, 404. (b) After re-arming, `GET /nope` is again retried and gives 404, so nothing is cached. (c) A path the stub always answers with 500 (a render error) gives 500 with the stub's second body byte for byte. The log is `/broken`, `/`, `/broken`: one warm-up, one retry, no loop. (d) `POST /favicon.ico` answered 500 is passed through with no warm-up (the log is only `/favicon.ico`). (e) A 500 on a non-HTML path, for example `/x.png`, is retried the same way. |
| T1.9 | refuses arguments it does not know | The exported argument parser accepts `-p 4234`, `--port 4234`, `-H 127.0.0.1` and `--hostname 127.0.0.1`. It throws, naming the argument, for `--turbo`, `--experimental-https` and a stray `foo`. |

**T2, `website/dev-tests/hydration.spec.ts` with `website/playwright.dev.config.ts` (local).**

- Browser context, fixed in the config because the state checks depend on it:
  - `channel: 'chrome'` (installed Chrome), the browser that produced the evidence in 2.2, 2.3 and 2.5.
  - `viewport: { width: 1440, height: 900 }`. `#servicesPin` (`design/index.inline-4.js:60`) switches at `max-width: 991px`.
  - `reducedMotion: 'no-preference'`. `design/js/hero-fluid.js:23-28` returns early under `prefers-reduced-motion: reduce` or `pointer: coarse`, which would leave the canvases at 300x150. `index.inline-4.js:5` reads the same preference.
  - `hasTouch: false` and `isMobile: false`, so the pointer is fine.
  - The config must not copy `playwright.config.ts`'s `reducedMotion: 'reduce'`. Bundled Chromium is accepted only if the developer first shows it gives the same home state as Chrome, quoted in `implementation.md`. Otherwise Chrome is used.
- Two Playwright projects with the same spec, so the same assertions prove both sides:
  - **`dev`:** `baseURL http://127.0.0.1:${WEBSITE_DEV_PORT}` (default 4234), served by `npm run dev`.
  - **`built`:** `baseURL http://127.0.0.1:${WEBSITE_BUILT_PORT}` (default 4237), served by `node tools/serve-built.mjs` with `WEBSITE_TEST_PORT=${WEBSITE_BUILT_PORT}`, from the head's `out/`. This is the committed, repeatable evidence for the owner's "first confirm" (coverage row 1), replacing the scratchpad-only probe of 2.3.
  - `webServer` is an array of both servers.
  - `npm run test:dev` runs both projects. It needs a prior `npm run build`, and if `out/index.html` is missing the config stops with that message.

- The `dev` server: `webServer.command` is `npm run dev -- -p ${WEBSITE_DEV_PORT}`, with `WEBSITE_DEV_PORT` defaulting to 4234, `reuseExistingServer: false` and `timeout` 180 s. The environment it needs, `CONTENT_SOURCE=snapshot` and `PUBLIC_SITE_URL=http://127.0.0.1:<port>`, is set in the config's `webServer.env`.
- Shown red first: the developer writes the spec before `dev-server.ts` exists and runs it against the current `npm run dev` (plain `next dev` on 4234). The `dev` project must fail on the hydration and script-tag messages and on the home state checks, while the `built` project passes. That pass is the head-independent proof that `out/` has none of the errors. The developer quotes both.

For each of `/`, `/about`, `/services/ai-automation`, `/cases/national-portal`, `/careers/apply`, `/contact`:

- No console message matches `/Hydration failed|Encountered a script tag|didn't match|hydrated but some attributes/`. There are no `pageerror` events and no request to `/_next/`.
- Every console error is in an allow-list of exactly two URLs, `/undefined` and `/favicon.ico` (2.4), and the allow-list cites section 2.4. Any other 4xx or 5xx fails.
- `document.body.className` contains the page's `data-body-class`, and `<html>` has `nav-shown` (and `subpage` on the case page).

On `/` only, matching the built `out/` (2.3):

- `<html>` has `data-dh-intro`.
- The `h1` has class `ready` and 2 or more `[aria-hidden]` spans.
- Both hero canvases are larger than 300x150.
- A `.pin-spacer` contains `#servicesPin`.
- Every design script appears exactly once in the DOM (no regenerated copies).

### 5.2 Run afterwards, by exact command (in `D:\work\DigitalHub\dh-platform-claude-website-dev-hydration\website`)

1. `npm ci`. The worktree has no `node_modules`. `npm ci` installs from the committed lockfile and changes nothing.
2. `npm run typecheck`: exit 0.
3. `npm test`: exit 0, including T1 and the unchanged `strip-runtime.test.ts`, `design.test.ts` and `pages.test.tsx`.
4. `npm run design:check` (the git-ref form CI's `website` job runs, against `origin/feature/interviewer-portal`): exit 0. Also `git diff --quiet c061465 HEAD -- website/design`: exit 0. *(Revision 2, test-report m-3: the `--source-dir "D:\work\DigitalHub\New Website\DH-WEBSITE-main"` form exits 1 on base `c061465` and on head alike, `js/hero-fluid.js: line 7 is not ...`, because that checkout's file has CRLF line endings. It is a pre-existing problem outside this change and is not used as a pass.)*
5. **`out/` byte-identity against the base.** Build the base (`git worktree add` a detached checkout of `c061465` in the scratchpad, or `git archive`, as in 2.3) and the change head with the same environment, `CONTENT_SOURCE=snapshot PUBLIC_SITE_URL=https://digitalhub.com.eg PUBLIC_FORMS_API_URL=http://127.0.0.1:5098 npm run build`. In each `out/`, run `find . -type f -print0 | sort -z | xargs -0 sha256sum > <dir>/out-<base|head>.txt`, then `diff <dir>/out-base.txt <dir>/out-head.txt`, where `<dir>` is the role's own scratchpad. The expected result is no output, over 168 files. The build is deterministic (2.3), so any difference is a failure.
6. `npm run test:browser` with `PLAYWRIGHT_CHANNEL=chrome` and `WEBSITE_TEST_PORT=4235`: 29 pass against the head build, the same as base.
7. `npm run compare:sections` with `SECTION_COMPARE_PORT=4236`: exit 0, with the denominator 119 unchanged. Since step 5 proves `out/` identical, this is a confirmation, not the proof.
8. After step 5's head build, run `npm run test:dev` with `WEBSITE_DEV_PORT=4234` and `WEBSITE_BUILT_PORT=4237` **five times, each on a fresh server** (the `webServer` starts one per run): T2 passes in both projects, `dev` and `built`, in all five. T2's allow-list stays exactly as it is: `/undefined` and `/favicon.ico` with status 404 only, and any other 4xx or 5xx fails (P-6). Quote each run's `next dev on 127.0.0.1:<port>` line, its result line, and any `dev-server: next dev answered 500 ...` retry lines. Then `netstat -ano | grep LISTEN | grep -E ':(4234|4237) '` prints nothing. Also record the `next dev` internal port from the `Website dev preview: ...` line and show it is not listening, which proves the Playwright `webServer` teardown left no orphan, forked server included.
9. **M-1 check, deterministic, quoted in `implementation.md`.**
   - Fresh `npm run dev -- -p 4234`. Before any page, `curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:4234/favicon.ico` must print `404`; it was `500` on `d3b812c` (2.6). Set `MSYS_NO_PATHCONV=1` in Git Bash.
   - Then append a comment line to `src/content/site.ts` and wait 2 s. `curl` `/favicon.ico` and `/nope` must both print `404`, and the server log must show a `dev-server: next dev answered 500 ...` line for each. Revert the edit with `git checkout --`.
   - Then load `/` in headed Chrome right after another such edit. The console holds only the two 404s.
   - Then stop the server and check the ports, as in step 10.
10. Manual check, quoted in `implementation.md`. Run `npm run dev -- -p 4234`, open `/` in headed Chrome and screenshot the hero (not blank). Edit a visible string in a section component, reload, and see the change, which proves on-demand rendering still works through the proxy. Revert the edit. **Required:** add a `throw new Error(...)` to a page component, reload, and confirm that the response is 500 and Next's error overlay shows the error. The overlay needs the HMR WebSocket tunnelled. This was shown on a prototype only (2.5), not on the real `dev-server.ts`. Revert the edit and reload to 200. Stop the server, and confirm with `netstat -ano | grep LISTEN` that both the preview port and its internal `next dev` port are closed, so no orphan is left.
11. `npm audit --audit-level=high` in `website/`: unchanged from base (no dependency change). Quote it.

Ports: the developer and tester use 4234 to 4239 only. Never 4210 to 4212. Stop only what you start, by PID.

### 5.3 Track checklist

This change is in no track (section 1), so no track checklist from `docs/changes/README.md` applies. The general rules do: evidence quoted as run (P-8), red test first (P-4), no gate or test weakened (P-6; `design.test.ts`, `strip-runtime.test.ts`, `expected.json` and `check-output.ts` unchanged), and ports 42xx. The website's design-lock checks apply too: the design check, `out/` identity, and the section comparison (5.2 steps 4, 5 and 7). A screenshot comparison is not needed because `out/` is proven byte-identical. If step 5 shows any difference, the change stops and goes back to the architect.

## 6. Security impact

- **Routes and policies:** none. No API, public forms API, `web.config` or CSP change. `out/` is byte-identical.
- **Shipped site:** none. The dev preview is not in `out/` (T1.7, step 5).
- **Local exposure:** the preview listens on `127.0.0.1` by default, and the internal `next dev` always listens on `127.0.0.1`. Plain `next dev` binds `0.0.0.0` by default (`next dev --help`: "(default: 0.0.0.0)", 2.5), so this narrows exposure. `-H` can still widen the public port on purpose. The proxy forwards only to its own loopback child. It is not an open proxy, because the target host and port are fixed at start, never taken from the request.
- **Data, logins, secrets:** none. The preview logs paths and trace names only, never bodies or headers. `CONTENT_BUILD_TOKEN`, if set for `CONTENT_SOURCE=api`, is read by `next dev` as before and never by the proxy.
- **Dependencies:** none added (Node `http`, `net` and `child_process`, plus `tsx`, already a devDependency).

## 7. Migrations

None. No schema or data change.

## 8. Rollback

Revert the pull request. `npm run dev` goes back to plain `next dev`. Nothing persistent is created.

## 9. Owner decisions needed

None. The owner chose to leave the approach to the architect: "The fix approach is the architect's to choose (e.g. a dev-only path that does not hydrate, or a dev preview served from out/), and must be shown not to reach the static build." The 404s are left out on the owner's own condition, "fix it if it belongs to this change", because both are on the old site and in the shipped `out/` (2.4). No exception or behaviour change of the shipped site is asked for.

For information only, not a decision this plan waits on: removing the `/undefined` request would need an owner exception to the design lock on `webgl-fluid-lib.js`, and a favicon would need a design decision. Either would be its own change.

## 10. Risks

| Risk | How it is caught |
| --- | --- |
| A later Next version renders a dev runtime shape the dev removals do not know, and the page would hydrate again | Fail closed: `previewResponse` answers 500 naming the trace (T1.5). T2 fails on any `/_next/` request. |
| The preview changes the build | No build-path file changes. T1.7 guards the import boundary and the build script. 5.2 step 5 proves `out/` byte-identical over 168 files. |
| Design scripts reordered, made async, or duplicated in dev | T1.2 (order, attributes, neighbours). T2 (each design script exactly once, state equals `out/`). |
| Developers lose Next's error overlay | Status 500 or above passes through unchanged (T1.6). WebSocket upgrades are tunnelled (T1.8). 5.2 step 10 must trigger a render error and see the overlay. The unknown-path retry leaves a real render error at 500 (T1.10 (c)). |
| Edits no longer show without a full restart | 5.2 step 10 (edit, reload, see the change). |
| `next dev` answers an unknown path (`/favicon.ico`) with 500 after start or after every edit (2.6, test-report M-1) | Warm-up and one retry in the preview. T1.10 (red first). 5.2 step 8 (five fresh T2 runs with the strict allow-list unchanged) and step 9 (deterministic `curl` after an edit). |
| The retry hides a real error, or loops | Only status 500 or above on GET or HEAD; one warm-up and one retry, never more; the second answer is passed through as is; every retry is logged with its three statuses (T1.10 (c), (d)). |
| Orphan `next dev` child or its forked server holding a port on Windows | Tree kill (`taskkill /T /F` on win32, process group elsewhere). 5.2 step 8 checks after the Playwright `webServer` teardown, and step 10 after Ctrl+C, with `netstat` that both ports are closed. |
| Port collision with the orchestrator's 4210 to 4212 | The internal port comes from the OS, and the public port is explicit and refused if occupied. Tests use 4234 to 4239. |
| Dev and `out/` still differ in small non-runtime ways (2.5) and someone treats dev as the parity reference | The README states the differences and that `out/` from `npm run build` remains the reference. |
| `CONTENT_SOURCE=api` dev with a compressed or chunked upstream response | `accept-encoding: identity` on every proxied request (T1.8 asserts the header the stub receives). The body is buffered before rewriting, with `content-length` and `etag` dropped. |

## 11. Coverage table

| Item | Source | Status | Evidence |
| --- | --- | --- | --- |
| Shipped `out/` confirmed free of the script-tag and hydration errors, served statically on 42xx (T2 `built` project) | Owner request, "first confirm" | Planned | |
| (1) No "Encountered a script tag" error under `npm run dev` | Owner request (1) | Planned | |
| (2) No "Hydration failed" or attribute-mismatch error under `npm run dev`; the scripts' DOM work (`data-dh-intro`, classes, canvases, h1 `ready` and spans, pin-spacer) survives on `/` | Owner request (2) | Planned | |
| Body and html classes in dev equal `out/` on six pages | Owner request (2), body classes | Planned | |
| (3) The 404 identified: `/undefined` from locked `webgl-fluid-lib.js:1495`, and `/favicon.ico`; both on the old site and in `out/`, so out of scope | Owner request (3) | Planned | |
| `out/` byte-identical to base (sha256 of every file) | Owner hard constraint | Planned | |
| Scripts in `out/` run in place, synchronously, as now | Owner hard constraint | Planned | |
| `website/design/` unchanged; design check passes | Owner hard constraint | Planned | |
| Not done with `suppressHydrationWarning` | Owner hard constraint | Planned | |
| Dev preview shown not to reach the static build (T1.7) | Owner hard constraint | Planned | |
| Dev preview fails closed on an unknown runtime shape (T1.5) | P-5 | Planned | |
| Next's error overlay still shows for a render error through the preview; WebSocket upgrades tunnelled (T1.6, T1.8, 5.2 step 10) | Design, developer experience | Planned | |
| Red tests T1 and T2 shown failing before the fix | P-4 | Planned | |
| typecheck, `npm test`, `test:browser` (29), `compare:sections` (119) pass | Website checks | Planned | |
| Ports 42xx only; 4210 to 4212 untouched; only own processes stopped | Owner request, `AGENTS.md` | Planned | |
| README and `phase-c-website.md` describe the new `npm run dev` | Docs | Planned | |
| `/favicon.ico` and other unknown paths answer `next dev`'s 404, not 500, under `npm run dev`, cold and after an edit (T1.10, 5.2 steps 8 and 9) | test-report Round 1 M-1; owner request (1)-(3), console errors | Planned | |
| T2 passes on 5 of 5 fresh runs with the allow-list unchanged | test-report Round 1 M-1; P-6 | Planned | |
| `PORT` that is not a port refused with one line, exit 2 | test-report Round 1 m-2 | Planned | |

## 12. Revision log

- Revision 0 (round 1): first plan. No review points yet.
- Revision 1 (answers plan-review Round 1, verdict CHANGES NEEDED):
  - **M1** (T1.5 could not pass against the trace list): section 3 now has a generic fail-closed trace, `/__next/i`, next to the named ones. T1.5's cases are listed, each with the trace it trips (`self.__next_x`, `__NEXT_DATA__`, mixed-case `__NextDevtools`, a `/_next/` link). It also asserts that the clean fixture gives 200. Evidence that the trace does not misfire: a grep of design, src, blocks and the snapshot content finds only `src/build/strip-runtime.ts`, and 0 of the 54 proxied-dev and built HTML pages contain `__next` once `_R_` is removed. Section 10, row 1 holds by construction. A legitimate `__next` in content fails closed with a named trace.
  - **m1** (T2 context): T2 is fixed to Chrome, 1440x900, `reducedMotion: 'no-preference'`, with no touch, giving the reasons (`hero-fluid.js:23-28`, `index.inline-4.js:5`, `:60`). Chromium is accepted only after shown equivalent.
  - **m2** (repeatable "out/ has none of the errors"): T2 gains a `built` project against the head's `out/`, served by `tools/serve-built.mjs` on 4237. It is listed in 5.2 step 8 and in coverage row 1.
  - **m3** (Windows orphan): the lifecycle kills the whole tree, with `taskkill /PID /T /F` on win32 and the process group elsewhere, then waits for the internal port to close. It cites `next-dev.js:393` (fork, verified). 5.2 step 8 checks both ports after the `webServer` teardown, and step 9 after Ctrl+C.
  - **m4**: `accept-encoding: identity` is set on every proxied request, in sections 3 and 10 alike, and T1.8 asserts it.
  - **m5**: T1.7 (c) also scans `website/next.config.ts`, and fails if it finds that file missing or any of the three folders empty.
  - **m6**: (a) arguments other than `-p/--port` and `-H/--hostname` are refused with a message (fail closed), tested by the new T1.9, and the README says so. (b) T1.1 asserts the whole `removed` object with `toEqual`, with exact counts from the real page: 16, 0, 1, 2, 1, 1, plus 1 dev bootstrap. The fixture keeps every runtime element.

- Revision 2 (back from the developer, `implementation.md` Round 2, after `test-report.md` Round 1):
  - **M-1** (T2 failed 2 of 3 fresh runs on `500 /favicon.ico`): new section 2.6 measures the cause. It is `next dev`'s own 500 for every unknown path under the `output: "export"` catch-all, until a page renders, and again after every source edit; it is not only a cold-start race. The fix is in the preview only (section 3): for GET or HEAD with status 500 or above, render `/` once and retry once, log it, and pass the second answer through the normal rules. A prototype showed `500 -> 404` for `/favicon.ico` and `/nope` after an edit, with a real render error still 500. The developer's options (1) to (4) are each rejected in section 3, with reasons: (1) weakens a test (P-6), (2) hard-codes one path and invents a response, (3) touches the build path, (4) hides the race only in the test. Tests: new T1.10, red first. 5.2 step 8 now needs five fresh T2 runs, with the allow-list unchanged at exactly two URLs, 404 only. New step 9 is a deterministic `curl` check before any page and after an edit. Coverage rows and risk rows are added. No build-path file is touched, so `out/` byte identity (step 5) still applies and must be re-run on the final head.
  - **Developer note on 2.5's `noindex` wording:** corrected in 2.5 and in section 4, marked as a correction (dev's 404 has an extra bare `noindex`, not a missing one).
  - **m-2** (`PORT` validation, fixed by the developer in `c56a796`/`141df8d`): reflected in section 3 (`publicPort`, the empty `PORT` refused, exit 2) and in a coverage row. It is the developer's stated choice and is accepted.
  - **m-3** (step 4 as written exits 1 on base and head, CRLF in the source checkout): step 4 now uses the git-ref `npm run design:check` that CI runs, plus `git diff --quiet` on `website/design`. The `--source-dir` failure is recorded as pre-existing and is not counted as a pass.
  - No owner decision: the fix stays within the approach the owner delegated ("The fix approach is the architect's to choose"). It changes nothing in `out/` or the shipped site, and loosens no test.

Status: Revised after test report round 1 (back to architect); ready for plan review, round 3. No owner decision is open.
