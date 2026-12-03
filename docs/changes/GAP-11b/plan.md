# GAP-11b plan: give the Tabler Icons stylesheet an integrity hash

## 1. Item

- Closes: GAP-11b, the follow-up the owner named when answering GAP-11's O-1 on 2026-11-19: "Scripts only now; the stylesheet goes to a follow-up, GAP-11b". The owner's request for this change, in full: "GAP-11b give the Tabler Icons stylesheet from cdn.jsdelivr.net an integrity hash".
- Parent item: GAP-11, refinement plan row 75 ("Integrity hash on every third-party script, or self-hosted") and row 160 ("Every external script in the built pages carries `integrity`"). The refinement plan has no row for stylesheets. This change carries the same protection over to the one third-party stylesheet that can take it.
- Track: G1, Wave 1 (gates). It adds one new gate, the external-stylesheet integrity check (B-8: one gate in this pull request).
- Done when (brief, from the orchestrator for the owner's request):
  - the failing tests come first;
  - these pass: `npm test`, the build (`CONTENT_SOURCE=snapshot`, `PUBLIC_SITE_URL=https://digitalhub.com.eg`), `design:check`, `check:csp`, the browser suite, and `npm audit --audit-level=high` (the fast-uri moderate finding is already known);
  - the built `out/` is identical to the base except for the new attributes;
  - section parity and screenshot parity hold against feature/interviewer-portal.

## 2. Current state

Worktree `D:\work\DigitalHub\dh-platform-claude-gap-11b`, branch `change/GAP-11b` at `1a2fe2e` ("GAP-11c: Harden the external-script integrity check with an HTML parser (#78)"). `docs/changes/GAP-11b/` did not exist before this plan, so this is not a revision. All the required reading exists: `docs/changes/README.md`, `AGENTS.md`, `ENGINEERING_STANDARDS.md`, `docs/PROJECT_PROFILE.md`, `docs/quality/refinement-plan-2026-10-28.md`, and `docs/changes/GAP-11/` and `GAP-11c/`, each with all six records.

- `website/src/design/sets.ts:23` declares `TABLER_ICONS = "https://cdn.jsdelivr.net/npm/@tabler/icons-webfont@2.44.0/tabler-icons.min.css"`. It is used twice:
  - `:63` in the shared `fonts` head list, next to `POPPINS` (`:21`, `https://fonts.googleapis.com/css2?...`);
  - `:135` in a set that lists it without the fonts.
- `sets.ts:31-34` defines `HeadItem`. The stylesheet variant is `{ rel: "stylesheet"; href: string }` and has no integrity field. `ScriptItem` (`:36-41`) already has `integrity?: string`, which GAP-11 added. `:27-29` hold the three script hashes.
- `website/src/design/DesignHeadItems.tsx:18` renders every stylesheet as `<link key rel="stylesheet" href precedence="design" />`, with no integrity and no crossOrigin. `Design.tsx:33-34` shows the GAP-11 script pattern this change copies: `integrity={script.integrity}` and `crossOrigin={script.integrity ? "anonymous" : undefined}`.
- `website/scripts/check-output.ts`:
  - `:332` `SRI_BLOCKING_FROM = "2026-11-26"`;
  - `:336-350` `scriptElements` walks the parse5 tree, including template `content`, for `script` only;
  - `:355-366` `isExternalSrc` resolves against `OWN_BASE`;
  - `:369-381` `checkScriptIntegrity`;
  - `:384-387` `integrityOutcome(problems, today, blockingFrom)`;
  - `:504-517` `main()` reports it.
  Nothing checks `<link>` elements for integrity.
- `checkDesignLoading` / `pageLoads` (`check-output.ts:275-297`) and `design-sources.ts:190-193` read `<link>` tags by `rel` and `href` only, so new attributes on a link do not change what they compare. The comparison's expected side, `design-sources.ts:217`, prints `rel`, `href` and, for preconnect, `crossOrigin`. An `integrity` field on a stylesheet item does not reach it.
- CSP (`website/src/iis/web-config.ts:61-65`) already allows `style-src ... ${TABLER_ICONS}` and `font-src ... ${tablerDirectory}`. Nothing there changes.
- Existing tests:
  - `website/test/design.test.ts:282-306` "third-party script integrity (GAP-11)";
  - `website/test/output.test.ts:166-281`, the three GAP-11/GAP-11c script describes.
- `website/node_modules` is not installed in this worktree, so I could not render React here (`require('react-dom/package.json')` gave MODULE_NOT_FOUND). The developer installs with `npm ci`.

### The hash, derived three ways (run 2026-11-22 in the scratchpad)

```
$ curl -sSD h.txt -o cdn.css https://cdn.jsdelivr.net/npm/@tabler/icons-webfont@2.44.0/tabler-icons.min.css
Content-Type: text/css; charset=utf-8
access-control-allow-origin: *
x-jsd-version: 2.44.0
201318 cdn.css
openssl: sha384-mY6asDzXlnHeimHHXw8cavPeArhEcAfnCibDFiaDPex3Fudo+edh/hnT7siZz8bg

npm tarball (registry.npmjs.org/@tabler/icons-webfont/-/icons-webfont-2.44.0.tgz), package/tabler-icons.min.css, node crypto:
node/npm tarball: sha384-mY6asDzXlnHeimHHXw8cavPeArhEcAfnCibDFiaDPex3Fudo+edh/hnT7siZz8bg 201318
cmp cdn.css tarball file: IDENTICAL

jsDelivr data API (/v1/package/npm/@tabler/icons-webfont@2.44.0/flat), /tabler-icons.min.css:
jsdelivr api sha256 kWlv7Gq9Q2aln+Q6TQk2AatXqeMMD7wyOc32kWfZQgc=
local sha256        kWlv7Gq9Q2aln+Q6TQk2AatXqeMMD7wyOc32kWfZQgc=
```

The three independent routes agree:
1. the CDN file through openssl;
2. the npm registry tarball through node crypto, byte-identical to the CDN file;
3. jsDelivr's own published sha256, which matches the CDN file.

The value is `TABLER_ICONS_INTEGRITY = "sha384-mY6asDzXlnHeimHHXw8cavPeArhEcAfnCibDFiaDPex3Fudo+edh/hnT7siZz8bg"`. The developer derives it again by two routes before committing it, and stops if the two do not match.

### The font files the stylesheet loads

```
url("./fonts/tabler-icons.eot?#iefix-v2.44.0")  url("./fonts/tabler-icons.eot?v2.44.0")
url("./fonts/tabler-icons.ttf?v2.44.0")         url("./fonts/tabler-icons.woff2?v2.44.0")
url("./fonts/tabler-icons.woff?")
```

- **SRI.** Subresource integrity covers only the stylesheet's bytes. The fonts it pulls in through `url()` are not covered: there is no SRI for CSS sub-resources. The pinned stylesheet does fix which font URLs are requested (version `2.44.0` in the path). CSP `font-src` already limits fonts to `https://cdn.jsdelivr.net/npm/@tabler/icons-webfont@2.44.0/`. A tampered font file could only change how the icon glyphs look; it runs no script. This is a residual risk, recorded in Risks and not fixed here. Self-hosting the font is the only full fix, and the website design is locked to the CDN.
- **CORS.** `crossorigin="anonymous"` is required. Without it, a cross-origin stylesheet is fetched in no-cors mode, its integrity cannot be checked, and the browser refuses it, so the icons would vanish. jsDelivr answers `access-control-allow-origin: *`, so the CORS fetch succeeds. Web fonts loaded from CSS are always fetched in CORS mode, whatever the link says, so the font requests do not change. The fonts already load today with the same `*` header. The browser suite and the screenshot parity are the proof that the icons still render.

### Why Google Fonts cannot take integrity

`fonts.googleapis.com/css2` returns different CSS for each user agent, with different font formats and unicode ranges. No single hash holds for every browser.

### Audit today

`npm audit` cannot run without `node_modules` in a useful way for this plan. GAP-11c recorded `fast-uri 3.0.0 - 3.1.8, moderate` as the only finding, at `--audit-level=high` 0. This change adds no dependency: parse5 is already a direct dependency since GAP-11c. The developer quotes `npm audit --audit-level=high` as run.

## 3. Design

1. **Data (`sets.ts`).**
   - Add `TABLER_ICONS_INTEGRITY` next to the script hashes.
   - Widen the stylesheet variant of `HeadItem` to `{ rel: "stylesheet"; href: string; integrity?: string }`.
   - Both places that list `TABLER_ICONS` (`:63` and `:135`) carry `integrity: TABLER_ICONS_INTEGRITY`.
   - Better still, one shared constant `tablerIcons: HeadItem = { rel: "stylesheet", href: TABLER_ICONS, integrity: TABLER_ICONS_INTEGRITY }`, used in both places, so the two cannot drift apart.
   - Extend the header comment: the stylesheet hash was derived the same way, it must change together with the version, and Google Fonts is exempt for the reason above.
2. **Render (`DesignHeadItems.tsx`).** The stylesheet `<link>` gets `integrity={item.integrity}` and `crossOrigin={item.integrity ? "anonymous" : undefined}`, the same rule as `Design.tsx:33-34` for scripts. React 19 passes `integrity` and `crossOrigin` through on `precedence` stylesheets. The render test and the built `out/` check prove it. If React drops either attribute, the gate fails the build: before the blocking date as a printed warning, which the tester reads, and after it as a failure. In that case the developer stops and the change returns to step 1.
   - `Design.tsx` itself needs no change: `DesignHead` spreads each item (`{ ...item, href }`), so `integrity` passes through. "Its render in Design.tsx" in the brief is therefore `DesignHeadItems.tsx`, which `DesignHead` calls.
3. **Gate (`check-output.ts`), following GAP-11c.**
   - Generalise the parse5 walk. `elements(html, tagName)` replaces `scriptElements`, returns the first-wins attribute maps for one tag name, and keeps the template `content` descent. `scriptElements` becomes `elements(html, "script")`, so the script check behaves the same.
   - New `checkStylesheetIntegrity(file, html): string[]` looks at every `link` element whose `rel` contains the token `stylesheet`. `rel` is split on ASCII whitespace and compared case-insensitively, so `"alternate stylesheet"` and `"STYLESHEET"` count. If `href` is external by the same `isExternalSrc`, the link must carry a full sha384 token (the same token rule as scripts, moved into a shared `hasSha384` helper) and a `crossorigin` attribute. A failing link gives `${file}: external stylesheet without integrity: ${href}`.
   - **The Google Fonts exemption, exactly.** A list `SRI_EXEMPT_STYLESHEETS = [POPPINS]` is imported from `sets.ts`, with a comment giving the user-agent reason. A link is exempt only when `new URL(href, OWN_BASE).href === new URL(POPPINS).href`: the exact URL, after parse5 decodes `&amp;` and after URL normalisation. These are not exempt:
     - any other `fonts.googleapis.com` URL, such as another family, another path, or `http:`;
     - any other host.
     The exemption is a named list of URLs, not a host rule, so a new Google Fonts stylesheet must be added on purpose and is seen in review.
   - **Its own blocking date.** `STYLESHEET_SRI_BLOCKING_FROM`, an ISO date constant, is run through the existing `integrityOutcome(problems, today, STYLESHEET_SRI_BLOCKING_FROM)`. `main()` prints its own line, `Stylesheet integrity: ...`, in the same style as the script line, and adds its failures to `report.problems`.
     - **Decision on the date:** this is a new gate. Nothing in the build checked stylesheets before, so it does not replace existing protection. The G1 rule (`docs/changes/README.md` "G1, Waves 1 to 3"; `ENGINEERING_STANDARDS.md:47-48`) is clear: "A new gate reports for seven days through a `*_BLOCKING_FROM` date, then blocks". That leaves no doubt to put to the owner, and GAP-11's tech lead applied the same default (`GAP-11/plan-approval.md`, O-2).
     - The developer sets the date to the planned merge date plus seven days. Today (2026-11-22) plus seven days gives `"2026-11-29"`.
     - If the merge slips past 2026-11-22, the tech lead at gate 2 checks that the date is still at least seven days after the actual merge, and sends it back if not.
     - It is a separate constant from `SRI_BLOCKING_FROM` (2026-11-26), which stays unchanged.
   - The stylesheet gate is clean from the start: the Tabler link gets its hash in this same change, and Poppins is exempt.
4. **Rejected alternatives.**
   - *Self-host the Tabler stylesheet and fonts.* This would also cover the fonts, but it changes the design's load sources, which are locked to feature/interviewer-portal and compared by `design:check --sets`. It is a bigger change than the owner asked for.
   - *Exempt the whole `fonts.googleapis.com` host.* Too wide: any stylesheet from that host would pass unchecked. The exact-URL list is narrower.
   - *Reuse `SRI_BLOCKING_FROM`.* That date is set for the script gate's own reporting week. A new gate gets its own week under the G1 rule.
   - *One combined check for scripts and stylesheets.* This would change the messages and the tests of an existing gate. Separate functions keep the GAP-11/GAP-11c tests unchanged.
   - *Regexp on `<link>`.* GAP-11c showed regexps miss quoted `>`, entities and whitespace. parse5 is already there.

## 4. Scope

Change:
- `website/src/design/sets.ts`:
  - add `TABLER_ICONS_INTEGRITY`;
  - add `integrity?: string` to the stylesheet `HeadItem`;
  - add one shared Tabler head item, used at the two sites;
  - add `SRI_EXEMPT_STYLESHEETS = [POPPINS]`, or export it from `check-output.ts` with POPPINS imported (the developer picks one place; I prefer `sets.ts`, next to the URLs);
  - update the header comment.
- `website/src/design/DesignHeadItems.tsx`: integrity and crossorigin on stylesheet links that carry an integrity.
- `website/scripts/check-output.ts`:
  - generalise the parse5 element walk;
  - add the `hasSha384` helper, `checkStylesheetIntegrity`, `STYLESHEET_SRI_BLOCKING_FROM`, and the report in `main()`;
  - add a header bullet describing the new check and its exemption.
- `website/test/design.test.ts`, `website/test/output.test.ts`: new tests (section 5).
- `docs/changes/GAP-11b/*`: the records.

Out of scope:
- The Google Fonts CSS, exempt as above.
- GAP-11d: scripts inside SVG and deep nesting.
- `preload as=style`, external `modulepreload`, and `@import` inside CSS. None exist on the site today. They are a possible later item, which the developer lists in `implementation.md` and does not build.
- Self-hosting the fonts, and CSP changes.
- `SRI_BLOCKING_FROM` (stays 2026-11-26).
- The `fast-uri` moderate finding.
- Anything in the API or the Studio.

## 5. Test plan

Failing tests come first. The developer commits them, or shows them, failing against the base before the fix, and quotes the failure.

`website/test/design.test.ts`, new describe "third-party stylesheet integrity (GAP-11b)":
1. **"every external stylesheet in a design set has a sha384 integrity, except the exempt Google Fonts CSS".** For every set's head items with `rel === "stylesheet"` and an `https://` href, either the href is in `SRI_EXEMPT_STYLESHEETS`, or `integrity` matches `/^sha384-[A-Za-z0-9+/]{64}$/`.
   - It asserts at least one checked item, which is Tabler.
   - It asserts that `SRI_EXEMPT_STYLESHEETS` equals `[POPPINS]`.
   - It fails today: no field, and no export.
2. **"the Tabler hash is the one derived for 2.44.0".** `TABLER_ICONS_INTEGRITY === "sha384-mY6asDzXlnHeimHHXw8cavPeArhEcAfnCibDFiaDPex3Fudo+edh/hnT7siZz8bg"`, and `TABLER_ICONS` still contains `@2.44.0`, so the version and the hash change together.
3. **"DesignHeadItems renders integrity and crossorigin on the Tabler link only".**
   - It renders `DesignHeadItems` with `designSets.home.head` inside an `html`/`head`/`body` shell with `renderToString`, because React places `precedence` links in `<head>`.
   - The Tabler `<link>` carries `integrity="sha384-mY6a…"` and `crossorigin="anonymous"`.
   - The Poppins link and a local `css/` link carry neither attribute.
   - If the shell rendering cannot show hoisted links in jsdom/node, the developer records that, and the built-page assertion in test 7 becomes the proof. The test must not be weakened to pass.
4. Update the existing "never load a script async or deferred" test only if it is affected. It reads scripts, not head items, so I expect no change. Existing tests stay unchanged.

`website/test/output.test.ts`, new describe "external stylesheet integrity check (GAP-11b)", with `bad`/`good` helpers like GAP-11c's and the message `a.html: external stylesheet without integrity: <href>`:

5. **Rejects and accepts.**
   - Rejected: a bare `https`, `http` and `//` external stylesheet.
   - Accepted: the same with a full sha384 and `crossorigin`.
   - Rejected: a sha384 without crossorigin, `sha256-abc`, and a truncated sha384.
   - Accepted: a list where one token is a full sha384.
6. **Parsed as a browser parses it.** Each of these is rejected:
   - `REL="Stylesheet"` with `HREF=` in upper case;
   - `rel="alternate stylesheet"`;
   - single-quoted and unquoted href;
   - a quoted `>` in another attribute before `href`;
   - an href with leading whitespace;
   - `\\cdn.example/x.css` (backslashes);
   - `https:&#x2F;&#x2F;cdn.example/x.css`;
   - `crossorigin` appearing only inside the href's query or in `data-crossorigin`.
   The rejected href in each message is exactly the attribute value as parse5 decodes it, with no normalisation.
7. **The exemption is exact.**
   - Accepted with no attributes: the exact POPPINS URL, written in the page with `&amp;` as React emits it.
   - Rejected:
     - `https://fonts.googleapis.com/css2?family=Roboto&display=swap`;
     - `http://` + the POPPINS host and path;
     - `https://fonts.googleapis.com/css?family=Poppins`;
     - `https://evil.example/css2?family=Poppins...` (the POPPINS path and query on another host).
8. **Not a stylesheet, or not external.** Accepted:
   - `rel="preconnect"` and `rel="icon"` to an external host;
   - `/design/abc/css/shared.css`;
   - `/behaviors/consent.1.css`;
   - an empty href.
9. **Its own blocking date.**
   - `STYLESHEET_SRI_BLOCKING_FROM` matches `/^\d{4}-\d{2}-\d{2}$/`, is at least `"2026-11-29"`, and is not `SRI_BLOCKING_FROM`'s value by reference: the test asserts that `SRI_BLOCKING_FROM` is still `"2026-11-26"`.
   - `integrityOutcome(problems, day before, date)` warns with exit 0, and on the date and after it fails with exit 1.
10. **The real build passes the gate.** A test runs `checkStylesheetIntegrity` over a page produced by the existing snapshot `checkOutput` fixture, if one is available in `output.test.ts`. Otherwise this is proven in the build step below, by the printed "Stylesheet integrity: every external stylesheet carries..." line.

After the fix, run from `website/` (Release does not apply; no .NET). Quote each with its exit code.

```
npm ci
npm test
npx tsc --noEmit            # if the package has a typecheck script, use it instead
CONTENT_SOURCE=snapshot PUBLIC_SITE_URL=https://digitalhub.com.eg npm run build
npm run design:check
npm run check:csp
npm run test:browser        # ports 42xx only
npm audit --audit-level=high
```

- **Build output.** It must print the new `Stylesheet integrity:` line with no warnings, and the `Script integrity:` line unchanged.
- **Output diff against the base.**
  1. Build base `1a2fe2e` in a detached worktree with the same environment.
  2. Run `git diff --no-index --stat` across the two `out/` folders, then a full diff.
  3. The only differences allowed are `integrity="sha384-mY6a…" crossorigin="anonymous"` on the Tabler `<link>` in every page that loads it.
  4. If the design hash folder differs, that is a failure: `website/design/` does not change.
- **Parity.** Section comparison and screenshot parity against feature/interviewer-portal (`D:\work\DigitalHub\New Website\DH-WEBSITE-main`, read-only), using the existing design-sources comparison and screenshot tooling, as in GAP-11. The tester reviews the screenshot report by hand: the Tabler icons must render, which proves the CORS fetch and the SRI match in a real browser. A browser console error "Failed to find a valid digest in the 'integrity' attribute" is a failure.
- **API/e2e.** NOT RUN locally: the local e2e harness is broken (brief). This change touches no API or Studio code. CI's `CI` workflow covers it on the pull request.

Track checklist, G1 Waves 1 to 3 (`docs/changes/README.md`):

| Rule | How it is met |
| --- | --- |
| One gate per pull request | Only the stylesheet integrity check is added |
| New gate reports for seven days through a `*_BLOCKING_FROM` date | `STYLESHEET_SRI_BLOCKING_FROM`, merge date + 7 days (test 9) |
| Committed canary fixture it must reject (GAP-21) | Tests 5-7: the bare external stylesheet, the near-miss Google Fonts URLs, and the evil-host POPPINS path |
| Actions pinned by SHA; Node and .NET exact | No workflow change |
| Baselines only shrink | No baseline touched |

## 6. Security impact

- Routes, policies, logins, data, secrets: none. This is a static website build and its check.
- Supply chain: improved. A tampered or substituted Tabler stylesheet on jsDelivr is refused by the browser. CSS can exfiltrate data through attribute selectors and `url()`, and can deface the page, so the stylesheet matters.
- Residual risk: the font files the stylesheet loads are not under SRI (section 2). They are limited by CSP `font-src` to the versioned package directory. The Google Fonts CSS stays unhashed, by the exact-URL exemption.
- CORS: `crossorigin="anonymous"` sends no credentials, and jsDelivr already answers `*`.
- Dependencies: none added. parse5 is already present.
- Availability: if jsDelivr ever served different bytes for the pinned version, the icons would stop rendering. That is the intended trade-off of SRI, as for the scripts.

## 7. Migrations

None. No database or schema is touched.

## 8. Rollback

Revert the pull request. There is no state, data or schema.

## 9. Owner decisions needed

- **O-1** (does not block the start; the plan's default applies until the owner answers): "The new stylesheet check exempts exactly one URL, the Poppins Google Fonts CSS (`https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700;800&display=swap`), because Google Fonts serves different CSS to each browser and cannot take an integrity hash. Do you accept this exemption, written as a named list of exact URLs in the code?"
  - The brief excludes Google Fonts from scope. But a hard-coded exemption in a gate is an exception, so under P-7 it needs the owner's own words.
  - The default, building the exemption as planned, follows the brief. The owner's answer must be quoted in `implementation.md` before gate 2. Without it, gate 2 is BLOCKED ON OWNER.

The blocking period is not an owner question. The G1 rule says a new gate reports for seven days, and this is a new gate (section 3, item 3).

## 10. Risks

| Risk | Caught by |
| --- | --- |
| React 19 drops `integrity` or `crossOrigin` on a `precedence` stylesheet | Test 3, the build's `Stylesheet integrity` line, and the `out/` diff. If it does, the developer stops and the change returns to step 1 (for example, to render the link without `precedence`, which affects head order) |
| Wrong hash: the icons vanish in production | Three-way derivation, test 2, browser suite, and screenshot parity |
| Missing crossorigin: the stylesheet is blocked | Test 3, the gate itself, and screenshots |
| The exemption is too wide | Test 7's near-miss URLs |
| Refactoring `scriptElements` changes the script gate | All GAP-11/GAP-11c tests stay unchanged and pass, and the `Script integrity` line is unchanged |
| Rendered output changes beyond the attributes | The `out/` diff against the base build, and `design:check` |
| The blocking date is too early if the merge slips | The gate-2 check in section 3, and test 9's lower bound |
| A Tabler version bump without a new hash | Test 2 ties the version and the hash together; the browser would refuse a mismatch |

## 11. Coverage table

| Item | Source | Status | Evidence |
| --- | --- | --- | --- |
| Tabler stylesheet carries sha384 integrity, derived twice independently and matching | owner request; brief | Planned | |
| Tabler link renders `crossorigin="anonymous"` | brief | Planned | |
| Font files' SRI and CORS position recorded | brief | Planned | |
| `check-output.ts` checks external `<link rel=stylesheet>` with parse5 | brief; GAP-11c | Planned | |
| Google Fonts exemption is the exact POPPINS URL only | brief; O-1 | Planned | |
| New gate has its own `STYLESHEET_SRI_BLOCKING_FROM` (merge + 7 days) | G1 rule | Planned | |
| `SRI_BLOCKING_FROM` stays 2026-11-26; GAP-11/11c tests unchanged and green | GAP-11c | Planned | |
| Failing tests shown first | brief | Planned | |
| `npm test`, build (snapshot, digitalhub.com.eg), design:check, check:csp pass | brief | Planned | |
| Browser suite passes | brief | Planned | |
| `npm audit --audit-level=high` passes (fast-uri moderate known) | brief | Planned | |
| Built `out/` identical to base apart from the new attributes | brief (design locked) | Planned | |
| Section and screenshot parity with feature/interviewer-portal | brief; CLAUDE.md | Planned | |
| API/e2e evidence from CI | brief | Planned | |
| O-1 answered in the owner's words | P-7 | Planned | |

## 12. Revision log

- Round 1 (this plan): first version. There was no `plan-review.md`, `plan-approval.md` or `implementation.md` in `docs/changes/GAP-11b/`.

Status: PLANNED. Waiting on plan review; O-1 is open for the owner and does not block the start.
