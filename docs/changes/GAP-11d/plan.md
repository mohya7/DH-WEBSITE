# GAP-11d plan: check inline-SVG script href and walk the tree iteratively

## 1. Item

- Closes deferred items **D-002** and **D-003** in `docs/deferred-items.md`, both follow-ups of GAP-11 / GAP-11c.
- Track: **G1, Wave 1** (gates). This tightens the existing GAP-11 script-integrity gate. It is not a new gate, so it uses the existing `SRI_BLOCKING_FROM = "2026-11-26"`, which stays unchanged.
- "Done when" (`docs/quality/refinement-plan-2026-10-28.md` line 160, GAP-11): "Every external script in the built pages carries `integrity`".
- D-002 follow-up text: "GAP-11d makes `checkScriptIntegrity` flag `<svg><script href|xlink:href>` with an external URL".
- D-003 follow-up text: "GAP-11d replaces the recursive `walk` with an iterative one, with a test at 5000 and 20000 levels".
- Owner's request: "Start gap-11d". The owner's definition of done (via the coordinator): npm test, build (`CONTENT_SOURCE=snapshot`, `PUBLIC_SITE_URL=https://digitalhub.com.eg`), `check:csp` and `npm audit --audit-level=high` pass, and the built `out/` is identical to base.

All the required reading exists: `docs/changes/README.md`, `AGENTS.md`, `ENGINEERING_STANDARDS.md`, `docs/PROJECT_PROFILE.md` and the refinement plan. The folder `docs/changes/GAP-11d/` was new, so there is no `plan-review.md`, `plan-approval.md` or `implementation.md`. This is revision 0.

## 2. Current state

Worktree `D:\work\DigitalHub\dh-platform-claude-gap-11d`, branch `change/GAP-11d`, HEAD `3b31f96` ("ADM-12e: Refuse an import that blanks alt text a target use relies on (#81)").

`website/scripts/check-output.ts`:
- Line 332: `export const SRI_BLOCKING_FROM = "2026-11-26";`
- Line 335: `type ParsedNode = { tagName?; attrs?: { name; value }[]; childNodes?; content? }`. It has no `namespaceURI` and no attribute `namespace` or `prefix`.
- Lines 337-351, `scriptElements(html)`: a recursive closure `walk(node)` over `childNodes` and `content` (template). It collects each `<script>`'s attributes into a `Map` keyed by `attr.name`, and the first one wins.
- Lines 367-380, `checkScriptIntegrity(file, html)`: reads only `attrs.get("src")`. An SVG `<script href>` has no `src`, so it is skipped.

Evidence from `docs/changes/GAP-11c/test-report.md`:
- Minor 1: `checkScriptIntegrity("a.html", '<svg><script href="https://evil/x.js"></script></svg>')` returns `[]`. The report notes: "browsers load inline-SVG script `href`, and SRI does not apply to it".
- Minor 2: `"<div>".repeat(5000) + '<script src="https://evil/x.js"></script>'` throws `RangeError: Maximum call stack size exceeded`. It also throws at 20000 levels, and at 200000 levels parse5 did not finish in 300 s.

Existing tests are in `website/test/output.test.ts`, in the describe blocks "external script integrity check (GAP-11)" (line 166), "external script integrity check, round 2 (GAP-11)" (line 207) and "external script integrity check, parsed (GAP-11c)" (line 241). The helper `page(body)` wraps a body in a minimal document.

`website/node_modules` is not installed in this worktree (`npm ls parse5` prints `(empty)`), so the developer runs `npm ci` first.

Overlap with GAP-11b, from `git diff origin/rebuild/dotnet-platform...change/GAP-11b -- website/scripts/check-output.ts`:
- GAP-11b renames `scriptElements` to a generic `elements(html, tagName)` that keeps the same recursive `walk`, and adds back `const scriptElements = (html) => elements(html, "script")`.
- It moves the integrity test out of `checkScriptIntegrity` into a new `hasSha384(...)`.
- It adds `checkStylesheetIntegrity` and `STYLESHEET_SRI_BLOCKING_FROM`.
- It also edits `website/test/output.test.ts`.

The two changes therefore edit the same functions.

## 3. Design

**D-003, iterative walk.** Replace the recursive closure in `scriptElements` with an explicit stack. Push the root, then repeatedly pop a node, record it if it is a `script`, and push its `content` (if any) and its `childNodes` in reverse order. This keeps document order, so problems are reported in the same order as today, which the existing tests rely on. Without recursion, depth is limited only by heap.

**D-002, SVG script href.** Extend `ParsedNode` with `namespaceURI?: string`, and add `namespace?: string; prefix?: string` to its attributes (parse5 already supplies these fields). For each script, `scriptElements` returns a small record `{ svg: boolean, attrs: Map, href?: string }`. For a script in the SVG namespace (`namespaceURI === "http://www.w3.org/2000/svg"`), `href` is the URL a browser would load: the plain `href` (no namespace) if present, otherwise `xlink:href` (namespace `http://www.w3.org/1999/xlink`). This matters because parse5 rewrites `xlink:href` as an attribute named `href` with prefix `xlink`, so the current Map keyed by name would mix up the two. SVG 2 prefers the plain `href`.

In `checkScriptIntegrity`:
- HTML scripts are unchanged: an external `src` needs sha384 and crossorigin.
- SVG scripts: if the chosen `href` passes `isExternalSrc`, report `${file}: external SVG script cannot carry integrity: ${href}`, **even if it has an `integrity` attribute**. SVG `<script>` does not implement SRI, so `integrity` there gives false assurance. The problem goes through the same `integrityOutcome`: a warning until 2026-11-26, a failure from then on. An SVG script with no href, or with a relative or same-origin href, is not reported, the same rule as for HTML.
- An HTML-namespace `<script href>` with no `src` is still not reported, because browsers ignore `href` on an HTML script.

Update the header comment (lines 35-39) to mention SVG `href` and `xlink:href`.

Rejected alternatives:
- Accept an SVG script that carries `integrity`. Rejected: browsers do not enforce integrity on an SVG script, so this would pass an unchecked external script.
- Use parse5's traversal utilities or a walker library. Rejected: a dependency or extra API for a ten-line loop.
- Raise the Node stack size (`--stack-size`). Rejected: it hides the symptom and depends on the platform.
- Keep recursion but fail above a depth cap. Rejected: the check would still fail on legal input, and D-003 asks for an iterative walk.
- Wait for GAP-11b to merge first. Rejected: the owner chose to run now (section 9).

## 4. Scope

Change:
- `website/scripts/check-output.ts`: the `ParsedNode` type, `scriptElements` (iterative, namespace-aware, returns the SVG script's URL), `checkScriptIntegrity` (new SVG branch) and the header comment. Nothing else in the file.
- `website/test/output.test.ts`: one new block, `describe("external script integrity check, SVG and depth (GAP-11d)")`, added after the GAP-11c block and using the existing `page` helper. No existing test is edited.
- `docs/deferred-items.md`: remove the D-002 and D-003 entries. The register holds only open exceptions, and both waivers end with this change. The pull request description names both ids as closed.
- `docs/changes/GAP-11d/*`: the pipeline records.

Out of scope:
- `SRI_BLOCKING_FROM`, which stays 2026-11-26.
- `integrityOutcome` and `isExternalSrc`.
- Stylesheet integrity and `hasSha384`, which belong to GAP-11b.
- Any file under `src/`, and any rendered output.
- parse5's own slowness at 200000 levels, which is in parse5, not in our walk.
- Other SVG elements that load URLs, such as `<use href>` and `<image href>`. These are not scripts. Scripts inside `<foreignObject>` are HTML scripts and the new walk already reaches them.

## 5. Test plan

The tests are written first and shown failing on base `3b31f96`. The developer records the failing run in `implementation.md`. They go in `website/test/output.test.ts`, in a new block, "external script integrity check, SVG and depth (GAP-11d)":

1. `flags an inline SVG script href to another host`: `<svg><script href="https://evil.example/x.js"></script></svg>` returns `["a.html: external SVG script cannot carry integrity: https://evil.example/x.js"]`. It fails today (returns `[]`). This is the canary fixture for the new case (GAP-21).
2. `flags an inline SVG script xlink:href`: `<svg xmlns:xlink="http://www.w3.org/1999/xlink"><script xlink:href="//evil.example/x.js"></script></svg>` returns one problem naming `//evil.example/x.js`. It fails today.
3. `flags an SVG script even when it carries integrity and crossorigin`: with a valid 64-character `sha384-` value and `crossorigin`, there is still one problem. It fails today.
4. `prefers href over xlink:href, as SVG 2 does`: `href="/local.js" xlink:href="https://evil.example/x.js"` returns `[]`, and `href="https://evil.example/x.js" xlink:href="/local.js"` returns one problem naming the https URL. The second assertion fails today.
5. `ignores SVG scripts that are inline or same-origin`: `<svg><script>alert(1)</script></svg>` and `<svg><script href="/design/abc/x.js"></script></svg>` both return `[]`. This passes today and guards against over-reporting.
6. `ignores href on an HTML script`: `<script href="https://evil.example/x.js"></script>` returns `[]`, because browsers ignore it. This passes today and pins the namespace check.
7. `survives 5000 and 20000 levels of nesting`: for n in [5000, 20000], `page("<div>".repeat(n) + '<script src="https://evil.example/x.js"></script>')` returns exactly one problem. It fails today with `RangeError`. If parse5 is slow, raise this test's timeout only, and record the measured time.
8. `reports problems in document order`: two external scripts, one inside a `<template>` and one after it, reported in that order. This pins the order produced by the stack.

Afterwards, run these from `D:\work\DigitalHub\dh-platform-claude-gap-11d\website`:
- `npm ci`
- `npm test` (vitest run): everything passes, including the existing GAP-11 and GAP-11c blocks, unchanged.
- `CONTENT_SOURCE=snapshot PUBLIC_SITE_URL=https://digitalhub.com.eg npm run build`: passes. The build's own type check covers TypeScript. The "Script integrity: ..." log line matches base, with no new problem, because the site has no inline SVG script.
- `npm run check:csp`: passes.
- `npm audit --audit-level=high`: 0 high.
- Output identity: build base `3b31f96` and this branch with the same environment into two folders, then compare them (`git diff --no-index --stat out-base out-change`, or a list of hashes). There are no differences.
- End-to-end: the local harness is broken, so CI covers e2e. No e2e change is expected, since only the check script changes.

Track checklist (G1, Waves 1 to 3):
- One gate per pull request: yes, only the GAP-11 script-integrity gate.
- Reporting period: this is not a new gate. It extends the existing one, so it reports until the existing `SRI_BLOCKING_FROM` (2026-11-26) and then blocks.
- Canary fixture the gate must reject: tests 1, 2, 3 and 7.
- Pinning: no action, image or runtime changes.
- Baselines only shrink: no baseline changes, and the deferred register loses two entries.

## 6. Security impact

This strengthens a build gate. An external script loaded through inline SVG, which SRI cannot protect, is now reported, and from 2026-11-26 it blocks the build. No route, policy, login, data, secret or dependency changes. No new package (parse5 is already a dependency). The iterative walk also removes a way for input to crash the check.

## 7. Migrations

None. No database or schema is involved.

## 8. Rollback

Revert the pull request. The revert also puts D-002 and D-003 back in the register, which is correct, because the waivers would apply again.

## 9. Owner decisions needed

None open.

Already given: GAP-11b (`change/GAP-11b`, unmerged, in test, worktree `D:\work\DigitalHub\dh-platform-claude-gap-11b`) also edits `website/scripts/check-output.ts` and `website/test/output.test.ts`, and `CLAUDE.md` says parallel changes must change different files. The owner was asked and chose **"Run it all now"**, accepting a likely merge conflict with GAP-11b (via the coordinator, 2026-11-22).

## 10. Risks

- **Merge conflict with GAP-11b** (accepted by the owner). Both changes rewrite the walk in `scriptElements` and the body of `checkScriptIntegrity`. To keep the overlap small:
  - Touch only `ParsedNode`, `scriptElements`, `checkScriptIntegrity` and the header comment.
  - Do not rename `scriptElements`, do not extract helpers that GAP-11b already extracts (`hasSha384`), and do not reformat nearby code.
  - Add the tests as one new describe block after the GAP-11c block, not mixed into the existing ones.

  Whichever change merges second rebases onto the other and resolves the conflict:
  - If GAP-11b lands first, the iterative walk goes into its generic `elements(html, tagName)`, so stylesheets get it too, and `hasSha384` stays on the HTML-script path only (SVG scripts are flagged regardless).
  - If GAP-11d lands first, GAP-11b's `elements` must take over the iterative walk and keep the namespace fields.

  After the rebase, the second change reruns the full test plan.
- **Problems reported in the wrong order** by the stack walk would break existing tests that compare exact arrays. Test 8 and the existing suites catch this.
- **The shape of parse5's attributes** (`prefix` and `namespace` on a rewritten xlink attribute) is assumed from how parse5 handles attributes on SVG elements. Tests 2 and 4 check it against the installed version.
- **Over-reporting on real pages** would only warn before 2026-11-26 but fail the build after it. The build run and the out/ identity check show there is no new problem on current output.
- **A slow 20000-level test**, because of parse5's cost. Measure it, and raise only that test's timeout.
- **Register ids**: removing D-002 and D-003 renumbers nothing. The "whoever lands second renumbers" rule covers new entries only.

## 11. Coverage table

| Item | Source | Status | Evidence |
| --- | --- | --- | --- |
| SVG `<script href>` to an external URL is reported | D-002, GAP-11c test-report Minor 1 | Planned | |
| SVG `<script xlink:href>` to an external URL is reported | D-002 | Planned | |
| SVG script reported even with integrity (SRI unsupported) | D-002, design | Planned | |
| Iterative walk, one problem at 5000 and 20000 levels | D-003, GAP-11c test-report Minor 2 | Planned | |
| Existing GAP-11 / GAP-11c tests pass unchanged | GAP-11 Done when | Planned | |
| D-002 and D-003 removed from `docs/deferred-items.md` | Owner request | Planned | |
| `SRI_BLOCKING_FROM` stays 2026-11-26 | Owner request | Planned | |
| Built `out/` identical to base | Owner request | Planned | |
| npm test, build (snapshot), check:csp, npm audit --audit-level=high pass | Owner request | Planned | |

## 12. Revision log

- Revision 0 (round 1): first plan. No review points yet.
