# website-dev-hydration plan review

## Round 1

Reviewer: plan-reviewer (step 2). Plan reviewed: `docs/changes/website-dev-hydration/plan.md`, revision 0. Worktree `D:\work\DigitalHub\dh-platform-claude-website-dev-hydration`, HEAD `c061465`. Read first: `docs/changes/README.md`, `AGENTS.md`, `ENGINEERING_STANDARDS.md`, `docs/PROJECT_PROFILE.md`, `docs/quality/refinement-plan-2026-10-28.md`. The ADR 0001 and the admin audit do not apply: this is not G2 or G3, and the plan says so correctly. No earlier rounds.

For the refinement plan, I read the three-goal and track sections. I also grepped the whole file for `hydrat`, `next dev`, `dev server` and `npm run dev`, with no match, which confirms the plan's statement that the item is not in it.

One Major and six Minors, most severe first. The approach is sound. The Major is an internal contradiction in the fail-closed guard: the developer cannot satisfy section 3 and T1.5 together without going beyond the plan. Because the plan goes back for the Major, the Minors can be folded into the same revision.

### Findings

**M1. Major. Sections 3 (part 1, `devRuntimeTraces`) and 5.1 (T1.5): T1.5 cannot pass against the trace list the design specifies, so the P-5 guard is not specified correctly.**
- What is wrong: T1.5 requires `previewResponse(200, page + '<script>self.__next_x=1</script>')` to give status 500 and name the trace. Section 3 defines `devRuntimeTraces` as the five build traces plus `__next_r`, `__nextHmr`, `__NEXT_` and `webpack-hmr`/`hmr-client`. None of these matches `self.__next_x=1`:
  - the build traces are `/\/_next\//`, `/__next_f/`, the boundary marker, `/TURBOPACK/` and `/static\/chunks\//`, all case-sensitive in `src/build/strip-runtime.ts:52-58`;
  - `__NEXT_` is upper case;
  - `__next_r` and `__nextHmr` are other names.

  Built as designed, the preview would serve that page with status 200, and T1.5 would fail. A developer who makes T1.5 pass has to invent a trace the plan does not list, which the pipeline forbids. The underlying problem is that the dev trace list only names shapes already seen. It does not cover the class the plan's own risk row 1 is about: "a later Next version renders a dev runtime shape the dev removals do not know".
- Evidence: `website/src/build/strip-runtime.ts:52-58` (the `runtimeTraces` patterns). Plan section 3, part 1, the `devRuntimeTraces` bullet. Plan section 5.1, T1.5.
- What would satisfy me: section 3 defines at least one generic dev trace that covers T1.5's three cases by construction, for example any `__next` identifier, case-insensitive (`/__next/i`), alongside the specific ones. I grepped `website/design`, `website/src` (outside `src/build/strip-runtime.ts`) and `packages/blocks/src` case-insensitively for `__next` and found nothing, so such a trace would not misfire on page content today. Alternatively, T1.5 is changed to cases the list covers, but the guard then stays enumerative, and the plan would have to say why that is enough. Either way, section 3 and T1.5 must agree, and section 10 row 1 must still hold.

**m1. Minor. Section 5.1 T2 (`playwright.dev.config.ts`): the browser context is not specified, and the obvious copy of the existing config would make T2 wrong.**
- What is wrong: T2 does not name the viewport or the motion preference. The existing `website/playwright.config.ts` sets `contextOptions: { reducedMotion: 'reduce' }`. Under reduced motion, `website/design/js/hero-fluid.js:23-28` returns early (`prefers-reduced-motion: reduce` or `pointer: coarse`). Then the hero canvases stay at 300x150, the `/undefined` request never happens, and the home-page state checks in T2 fail even after the fix. The home page's `#servicesPin` script (`website/design/index.inline-4.js`) also reads `prefers-reduced-motion` (line 5) and switches on `max-width: 991px` (line 60), so the `.pin-spacer` check depends on the viewport too. The architect's evidence (2.2, 2.3, 2.5) was taken at 1440x900 with no reduced motion, in `channel: 'chrome'`. T2 says "Chromium or `PLAYWRIGHT_CHANNEL=chrome`", but only Chrome was measured. Headless Chromium without a GPU may not size the WebGL canvas in the same way.
- What would satisfy me: the plan states T2's context: viewport 1440x900, `reducedMotion: 'no-preference'`, and a non-touch pointer. It names the channel that produces the quoted evidence (`chrome`), or it says Chromium is acceptable once the developer has shown that it gives the same home state.

**m2. Minor. Section 5.2 and coverage row 1: no step proves "the shipped site has none of these errors" for the head build, and the evidence for it exists only in a scratchpad.**
- What is wrong: the owner asked to "first confirm by building and serving out/ statically on a 42xx port that the shipped site has none of these errors". Section 2.3 did this for the base, using `probe.mjs` in the architect's session scratchpad. That scratchpad is not committed and can be cleared. In 5.2, byte identity (step 5) proves the claim only indirectly, by reference to an uncommitted probe. `test:browser` (step 6) does not assert the absence of hydration or script-tag messages.
- What would satisfy me: run `dev-tests/hydration.spec.ts` against the head's built `out/` as well, served by `tools/serve-built.mjs` on a 4234-4239 port. A second project or a `baseURL` switch in `playwright.dev.config.ts` would do. List that run in 5.2 as the committed, repeatable evidence for coverage row 1.

**m3. Minor. Section 3 part 2 (lifecycle) and section 10: on Windows, stopping the child does not stop `next dev`'s own forked server.**
- What is wrong: `next dev` 16.4.6 forks its server as a grandchild process (`node_modules/next/dist/cli/next-dev.js:393`, `(0, _child_process.fork)(startServerPath, ...)`). On Windows, `child.kill()` is TerminateProcess on the direct child only. It runs no SIGTERM handler, and the forked server, which holds the internal port, can be left running. The plan says "the other is stopped" but does not say how. Step 9 checks only the Ctrl+C path, where the console delivers CTRL_C to the whole process group, so that path can pass while the programmatic path (the proxy failing, or `SIGTERM` from a parent) leaves an orphan.
- What would satisfy me: the design kills the whole tree on win32 (for example `taskkill /PID <pid> /T /F`) and uses `process.kill` with a signal elsewhere. Step 9, or a check after step 8, confirms with `netstat -ano` that neither the public port nor the internal port is listening after Ctrl+C and after the Playwright `webServer` teardown of `npm run test:dev`.

**m4. Minor. Sections 3 and 10 disagree on when `accept-encoding: identity` is set.**
- What is wrong: section 3 part 2 lists it as one of the two headers the proxy always rewrites. The section 10 risk row says "on HTML requests". The proxy cannot know that a response is HTML before it sends the request, so only "always" works. The architect's prototype (`probe/proxy2.ts`) sets it on every request.
- What would satisfy me: one statement, "on every proxied request", in both places. T1.8 should assert the header the stub receives.

**m5. Minor. Section 5.1 T1.7 (c): the import-boundary walk leaves out `next.config.ts`.**
- What is wrong: `next.config.ts` is the one file on the build path outside `src/`, `scripts/` and `packages/blocks/src` that `next build` executes. An import of `src/dev` or `dev-server` from it would reach the build, and T1.7 would not see it. Step 5's byte-identity check would probably catch it, but T1.7 is the guard that stays in CI.
- What would satisfy me: T1.7 (c) also scans `website/next.config.ts`. T1.7 (c) should also fail if the walk finds no files, so that it cannot pass on an empty set.

**m6. Minor. Section 3 part 2 (argument handling) and section 5.1 T1.1: two small gaps in the specification.**
- What is wrong: (a) The `dev` script used to end in `next dev`, so `npm run dev -- <any next flag>` reached Next. The plan defines only `-p`/`--port` and `-H`/`--hostname`, and does not say what happens to other arguments. They could be silently dropped, forwarded to the child, or refused. (b) T1.1 says the `removed` counts are "exact", but gives no number for "payload scripts" or "boundary markers".
- What would satisfy me: (a) the plan states the rule: unknown arguments are refused with a message (fail closed), or forwarded to the `next dev` child, and the README says which. (b) T1.1 states the expected counts for the committed fixture, or says that they are taken from the fixture and asserted with `toEqual` on the whole `removed` object.

### Checked and found sound

- **Fit.** The plan names the item, says there is no refinement-plan or audit text, and quotes the owner's request word for word. I compared it with the brief and it is identical. It addresses (1), (2) and (3) and the "first confirm" step. Each hard constraint has a coverage row. Track "none" is correct, and the general rules are applied in 5.3.
- **Current state, verified against the code.**
  - `Design.tsx:29` is the `<script` element.
  - `src/build/strip-runtime.ts` has six removals, five traces and the `data-body-class`/`nav-shown`/`subpage` handling, as described. Its Turbopack pattern is narrow (`\(globalThis\["TURBOPACK"\]`), so it does not match the dev shape `<script id="_R_">self.__next_r=...`. I saw that shape in `probe/dev-index.html`, and it is the one line left in `probe/dev-index.stripped.html`.
  - The `dev` and `build` scripts in `website/package.json` are as quoted. `design.test.ts:260-263` pins the end of the build script.
  - Nothing in `.github`, `studio/e2e`, `website/tools`, `website/scripts` or `website/test` calls the website `dev` script.
  - The `README.md:50` and `docs/phase-c-website.md:193` texts are as quoted.
- **404 identification (item 3).** `webgl-fluid-lib.js:1495` is `Be = e()`, and `e(o)` at lines 1570-1583 sets `f.src = o` on a `new Image()`, which requests `/undefined`. That file is under hash-locked `website/design/`. The favicon reasoning holds. Leaving both out of scope follows the owner's own condition ("fix it if it belongs to this change") and the "do not edit website/design/" and byte-identity constraints, so no owner decision is needed. Section 9 also names, for information only, the exception a fix would need.
- **Build determinism.** `out-hash-1.txt` and `out-hash-2.txt` in the scratchpad have 168 lines each, and `diff` prints nothing. Byte identity is therefore a valid proof for the hard constraint, and the plan's "any difference stops the change" is stricter than the owner's "or pass the comparison" fallback. That is acceptable.
- **Architecture.** A dev-only proxy that reuses the build's `stripRuntime` unchanged keeps the build path untouched: `src/build/*`, `scripts/strip-runtime.ts`, `check-output.ts`, `src/design/*`, `website/design/*` and the workflows. The site/admin isolation rule and A-11, S-1 and A-12 are not affected, because this is website-only local tooling with no API surface. The rejected alternatives are real alternatives, each with a concrete reason:
  - serving from `out/` costs a full rebuild per edit;
  - `suppressHydrationWarning` was ruled out by the owner, and the mismatches are structural;
  - rendering scripts differently in dev changes `Design.tsx`, which is on the build path;
  - Next 16 has no switch to turn hydration off;
  - widening the build's removals would change a file on the build path.
- **Fail closed (P-5), apart from M1.** The decision is sound: a page with traces left is answered with 500 and the traces are named. The dev traces add `__next_r`, `__nextHmr`, `__NEXT_` and `hmr-client`. I grepped `website/design`, `website/src` and `packages/blocks/src` for these strings and found no matches, so they will not misfire on page content. Status 500 passes through, which keeps Next's overlay. This was prototyped, and step 9 requires it on the real server.
- **Not reaching the build.** T1.7 checks the build script and the import walk, and step 5 checks the hash of every file in `out/`. `next build` bundles only what `src/app` imports. The new `src/dev/preview-html.ts` falls under `design.test.ts` "static HTML only" (it walks `src/`). Being pure functions with no hooks and no `"use client"`, it passes that test, which does not need to change.
- **Scope (B-8).** One topic. The listed files exist or are new on purpose. `website/test/` has no fixtures folder, so the inline fixture follows `strip-runtime.test.ts`. The 16.4.3 build fixture that T1.4 reuses exists (`strip-runtime.test.ts:24`, `:80`, `:142`). `dev-tests/` and `playwright.dev.config.ts` are outside Vitest's `include` (`test/**`) and the CI Playwright `testDir` (`./browser-tests`), so `tools/browser-suite/expected.json` (`minimumTests: 29`) is unaffected. Parallel work: I diffed each local `change/*` and `phase-e/*` branch against its merge base with `c061465`, limited to `website/package.json`, `website/README.md`, `docs/phase-c-website.md`, `website/playwright.config.ts`, `website/scripts` and `website/src/build`. That found GAP-11, GAP-11b, GAP-11c, GAP-11d, GAP-34, GAP-LOCAL-PORTS and ISO-5. `c061465`'s log shows GAP-11, GAP-11c, GAP-11d, GAP-34 and ISO-5 as squash-merged. GAP-11b and GAP-LOCAL-PORTS (unmerged) touch only `scripts/check-output.ts` and `scripts/check-csp.ts` within those paths, and this plan changes neither. I found no overlap. I did not check remote-only branches.
- **Testability.** T1 runs in CI in the `website` job's Vitest step (`ci.yml:189-195`). It is red first because the module is missing. T2 is red first against plain `next dev` on 4234, which is the meaningful red. The ports in 5.2 are real: `WEBSITE_TEST_PORT` (`serve-built.mjs:7`) and `SECTION_COMPARE_PORT` (`section-compare/run.mjs:42`), with denominator 119 (`run.mjs:90`). All are in 4234-4239, and 4210-4212 are excluded. On this machine, only 4210, 4211 and 4212 are listening in the 42xx range today. `design:check` accepts `--source-dir` (`scripts/design-sources.ts:9-10`, `:121`). `compare:sections` defaults its old root to `DH-WEBSITE-main` and its new root to `out` (`run.mjs:37-38`), so the port is the only variable it needs. `PUBLIC_FORMS_API_URL` is read only by the `web.config` writer (`src/iis/`), not by page rendering, so T2's `webServer.env` can leave it out. There are no .NET tests, so there is no Release concern.
- **Quality gates (P-6).** No gate, guard, baseline or test is weakened. `design.test.ts`, `strip-runtime.test.ts`, `expected.json` and `check-output.ts` are unchanged. No new CI gate is added, so no `*_BLOCKING_FROM` date or canary fixture applies.
- **Security.**
  - No route, policy, `web.config` or CSP change.
  - No dependency change, so no lockfile change; `tsx` and `@playwright/test` are already devDependencies.
  - No secrets, and no logging of bodies or headers.
  - The preview binds loopback, and the internal `next dev` is loopback-only. That is narrower than plain `next dev`'s default of `0.0.0.0`.
  - The upstream is fixed at start, and T1.8 tests absolute-form and spoofed `Host` requests, so the proxy is not an open proxy.
  - No migrations, and no database is touched.
- **Owner decisions.** None needed. The approach was explicitly left to the architect, and the out-of-scope 404s fall under the owner's own condition. No exception is claimed, so no D-NNN is required.
- **Rollback and risks.** Reverting the pull request restores plain `next dev`, and nothing persistent is created. The risk rows are specific, and each names its catch: an unknown Next shape, a build leak, script order, the error overlay, edits, orphans, port collisions, and treating dev as the parity reference.

Round 1 verdict, kept as a note: CHANGES NEEDED (M1 Major; m1 to m6 Minor). Round 2 below replaces it.

## Round 2

Reviewer: plan-reviewer (step 2), round 2. Plan reviewed: `plan.md` revision 1 ("Revised after plan review round 1; ready for plan review, round 2."). I checked each Round 1 point against the revision log and against the plan text itself, then looked for anything the revision introduced.

### Round 1 points

| Point | Where answered | Status | What I checked |
| --- | --- | --- | --- |
| M1 (T1.5 against the trace list) | Section 3, part 1, `devRuntimeTraces` "Generic"; T1.5; revision log | Closed | `/__next/i` matches all four T1.5 cases by construction: `self.__next_x`, `__NEXT_DATA__` (also matched by `__NEXT_`), `__NextDevtools` (mixed case), and the `/_next/` stylesheet link (build trace `/\/_next\//`). T1.5 also asserts that the clean fixture answers 200. The no-misfire claim is true: `grep -rli '__next'` over `website/design`, `website/src`, `packages/blocks/src` and `website/fixtures` (snapshot and settings) finds only `website/src/build/strip-runtime.ts`, and `grep -lic '__next'` over the 54 files in the probe `cmp` folder finds 0. Section 10, row 1 now holds, because T1.5 exercises the generic net. |
| m1 (T2 browser context) | Section 5.1, T2 "Browser context" | Closed | Chrome, 1440x900, `reducedMotion: 'no-preference'`, `hasTouch: false`, `isMobile: false`. The reasons cite `hero-fluid.js:23-28` and `index.inline-4.js:5` and `:60`, which I confirmed in round 1. The plan forbids copying the `reduce` setting, and Chromium is accepted only with quoted equivalence. |
| m2 (repeatable proof for `out/`) | T2 `built` project; 5.2 step 8; coverage row 1 | Closed | The same spec runs against the head's `out/` through `tools/serve-built.mjs` (`WEBSITE_TEST_PORT`, `serve-built.mjs:7`) on 4237. The `built` project also passes during the red run, so it proves the shipped site independently of the fix. |
| m3 (Windows orphan) | Section 3, part 2, Lifecycle; section 10; 5.2 steps 8 and 9 | Closed | Tree kill: `taskkill /PID <pid> /T /F` on win32 via `spawnSync` with no shell, and a process group elsewhere. It cites the fork at `next-dev.js:393`, which I verified in round 1. The plan waits for the internal port to close. Ports are checked after both the Playwright teardown and Ctrl+C, the internal port included. |
| m4 (`accept-encoding`) | Sections 3 and 10; T1.8 | Closed | "on every proxied request" in both places, with the reason, and T1.8 asserts the header on every request the stub receives. |
| m5 (`next.config.ts`, empty walk) | T1.7 (c) | Closed | `website/next.config.ts` is scanned. The walk asserts it found that file and at least one file in each of the three folders. |
| m6 (arguments, counts) | Section 3, part 2, Arguments; T1.9; T1.1; section 4 README line | Closed | (a) Unknown arguments are refused before anything starts, with a named message, tested by T1.9, and the README states it. `npm run dev -- -p N` still works, because npm appends the arguments to the last command in the chain, `tsx scripts/dev-server.ts`. (b) T1.1 uses `toEqual` on the whole `removed` object. Its keys match the six build removal names in `src/build/strip-runtime.ts:17-49` exactly, plus `"_R_ dev bootstrap"`, and the counts 16/0/1/2/1/1/1 agree with the 2.5 measurement. |

### New findings in revision 1

No Blocker and no Major. Two Minors. The tech lead can carry both as gate 1 conditions, as was done for ISO-5, ISO-6, GAP-11d and ADM-12e. Neither needs another plan revision.

**R2-m1. Minor. Section 3, part 2, Lifecycle: the plan does not say what happens if the internal port is still open after 10 s.**
- What is wrong: "waits until the internal port stops accepting connections, at most 10 s, before exiting itself". If the tree kill fails, the plan does not say whether the preview exits silently or loudly. A silent exit would hide the very orphan that m3 is about.
- What would satisfy me, as a condition: after 10 s, `dev-server.ts` prints the internal port and the child PID that are still listening, and exits non-zero. `implementation.md` quotes that code path.

**R2-m2. Minor. Section 3, part 1, the generic trace: the dev-only cost is recorded in the plan but not where developers will see it.**
- What is wrong: with `CONTENT_SOURCE=api`, content an editor writes, such as a post that mentions `__next`, would make that page answer 500 in `npm run dev` only. The plan accepts this as the fail-closed choice (P-5), and I agree with that trade-off: it never reaches `out/`, and the 500 body names the trace. But section 4's README text lists the accepted arguments and the differences from `out/`, and not this behaviour.
- What would satisfy me, as a condition: the README's `npm run dev` paragraph adds one sentence. A page whose HTML contains `__next` in any case is refused with a 500 that names the trace, and the fix is a reviewed change to `src/dev/preview-html.ts`.

### Checked in revision 1 and found sound

- **Nothing outside the round 1 points regressed.** Sections 1, 2, 6, 7, 8 and 9 are unchanged in substance. The approach, the build-path boundary, the byte-identity step (5.2 step 5) and the out-of-scope list are as approved in substance in round 1.
- **Two-project T2.**
  - Ports 4234 (dev) and 4237 (built) are inside the 4234-4239 range and distinct from step 6 (4235) and step 7 (4236). The architect's prototype that used 4237 is recorded as stopped.
  - Today only 4210, 4211 and 4212 listen in the 42xx range.
  - A `webServer` array starts both servers for either project. That is harmless, and the config stops with a message if `out/index.html` is missing.
  - The allow-list (`/undefined`, `/favicon.ico`) holds for both sides, per 2.4.
- **T1.9.** The parser is exported from `dev-server.ts` and imported only by `test/`. T1.7 (c) excludes `dev-server.ts` from the build-side walk and does not walk `test/`, so there is no conflict with the import boundary.
- **Tree kill and the build.** `taskkill` and the process group live only in `scripts/dev-server.ts`, which the build never runs (T1.7 (a)).
- **P-6.** No gate, guard, baseline or test is weakened. `design.test.ts`, `strip-runtime.test.ts`, `expected.json` and `check-output.ts` stay unchanged.
- **Owner decisions.** None are needed. The `/__next/i` trade-off is dev-only, so it is not a behaviour change of the shipped site, and it does not require P-7.

Verdict: APPROVED
