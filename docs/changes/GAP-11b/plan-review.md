# GAP-11b plan review

## Round 1

Reviewed `plan.md` (round 1) against base `1a2fe2e`. No Blockers, no Majors.

### Findings

1. **Minor, section 3 item 3 (blocking date) and test 9.** The plan fixes `STYLESHEET_SRI_BLOCKING_FROM = "2026-11-29"` as "today plus seven days", but the merge cannot happen today: plan approval, development, testing, gate 2 and the owner's push and merge all come first. The G1 rule (`docs/changes/README.md:95-96`, `ENGINEERING_STANDARDS.md` section 3: "reports for seven days from its merge") counts from the merge, so 2026-11-29 will almost certainly give less than seven days. The plan's gate-2 check catches this, and the decision itself (new gate, so it reports first, own constant, `SRI_BLOCKING_FROM` unchanged) is correct. What would satisfy me: the developer sets the date from the expected merge date, not the plan date. `implementation.md` records the date chosen and the reason. Gate 2 recomputes it against the expected merge, and the owner is told the date when asked to confirm the push.
2. **Minor, section 5 commands.** `npx tsc --noEmit  # if the package has a typecheck script, use it instead`. The package has one (`website/package.json`: `"typecheck": "tsc --noEmit"`). Make it exactly `npm run typecheck`.
3. **Minor, section 5 tests 3 and 10.** Both are conditional ("if the shell rendering cannot show hoisted links…", "if one is available"). That is acceptable, because the built-page check and the `out/` diff are a real fallback. The developer must state in `implementation.md` which route was used, and test 3 must not be dropped silently. If test 3 cannot render the hoisted link, the replacement must be an automated assertion over the built `out/` HTML that the Tabler link carries `integrity` and `crossorigin="anonymous"`, not just the printed gate line.
4. **Minor, section 9 O-1.** Correctly raised under P-7, and correctly not treated as blocking the start. Gate 2 stays BLOCKED ON OWNER until the owner's own words, with the date, are quoted in `implementation.md`. The orchestrator's context ("Google Fonts CSS must be exempt") does not count as the owner's words.

### Checked and found sound

- Fit: the plan closes GAP-11b in the owner's exact words and cites the GAP-11 O-1 follow-up. The parent rows are quoted. It is honest that the refinement plan has no stylesheet row.
- Current state verified against the code:
  - `sets.ts:21,23` POPPINS/TABLER_ICONS, the `HeadItem` union with no stylesheet integrity, the two Tabler uses (`fonts` and `case-study`);
  - `DesignHeadItems.tsx` renders the link with `precedence="design"` and no integrity;
  - `check-output.ts` `SRI_BLOCKING_FROM = "2026-11-26"`, `scriptElements` (script only, template descent), `isExternalSrc`, `integrityOutcome(problems, today, blockingFrom)`;
  - `design-sources.ts` `setLoads` and the page reader print rel/href (and preconnect crossorigin) only, so `design:check` is unaffected;
  - CSP `style-src`/`font-src` already cover Tabler.
- Hash: derived three independent ways (CDN with openssl, npm tarball with node crypto plus byte comparison, jsDelivr's published sha256), and the developer re-derives it twice before committing. This meets "derived twice independently".
- Google Fonts exemption: an exact-URL named list compared after URL normalisation, not a host rule. Near-miss canaries are planned (another family, `http:`, `/css`, another host with the same path). The user-agent reason is correct.
- Font files: the SRI gap for `url()` sub-resources and the CORS behaviour are recorded correctly as residual risk, and CSP pins `font-src` to the versioned directory.
- Architecture and scope: website-only, one gate (B-8). No API or Studio code, no workflow, no dependency (parse5 is already present). GAP-11d is excluded. The design stays locked, with `out/` diffed against a base build and only the two attributes allowed. Section and screenshot parity are against feature/interviewer-portal, read-only.
- Gate rules: new gate in report mode with its own `*_BLOCKING_FROM`, canary fixtures in tests 5-7, the existing script gate and its tests unchanged, no baseline touched (P-6).
- Tests first: tests 1-3 and 5-9 fail today (no field, no exports, no stylesheet check), and they are named precisely.
- Security: no routes, secrets, data or migrations. The CORS mode is anonymous. The availability trade-off is stated.
- Rollback (revert, stateless) and the risk table are specific and real.

Verdict: APPROVED
