# GAP-11b delivery approval (gate 2)

Head `4cbd8b0` on `change/GAP-11b`. Date 2026-12-02. Owner's request: "GAP-11b give the Tabler Icons stylesheet from cdn.jsdelivr.net an integrity hash".

## Decision

Approved for the owner's push confirmation. The diff, the test-first order, the evidence and the commits all hold up. Three points are judged below. This approval does not count as an owner decision. The owner still confirms the push and squash-merges.

## What I verified myself

- **Base is current.** I ran `git fetch origin`. `origin/rebuild/dotnet-platform` is `77d1654`, which is also `git merge-base HEAD origin/rebuild/dotnet-platform`. No rebase is needed.
- **Scope.** `git diff --stat origin/rebuild/dotnet-platform...HEAD` shows only the planned files: `website/scripts/check-output.ts`, `website/src/design/DesignHeadItems.tsx`, `website/src/design/sets.ts`, `website/test/design.test.ts`, `website/test/output.test.ts`, and the records in `docs/changes/GAP-11b/`. I read the source diff. It matches plan section 3: `hasSha384` is factored out of the script check with the same regex, `linkElements` walks the DOM the same way `scriptElements` does, `checkStylesheetIntegrity` compares exemptions by exact normalised URL, `STYLESHEET_SRI_BLOCKING_FROM` is its own constant, and `SRI_BLOCKING_FROM` stays `2026-11-26`. The link gets `crossOrigin="anonymous"` only when it has an integrity value. Nothing is out of scope.
- **Failing test first (B-6).** `1646792` (tests only: `design.test.ts` and `output.test.ts`) comes before the fix in `8febac1`. The tester ran it at `1646792` and got exit 1, with exactly the 8 new tests failing.
- **Fastest suite re-run.** In this worktree at `4cbd8b0`, `npx vitest run test/design.test.ts test/output.test.ts` gave exit 0 and `Tests 70 passed (70)`.
- **Tester evidence.** `test-report.md` round 1 lists real commands, exit codes and output lines. The hash was recomputed from the CDN. The `out/` diff against the base is exactly the two attributes on 28 files. Build, typecheck, design:check, check:csp, Playwright, the audit, the audit gate and Semgrep all exited 0. Both section-parity runs had 0 failures. Screenshot parity is the same on the change and the base: 32 non-matching rows each, and the rows that differ between the two runs flip in both directions. Every coverage row in `implementation.md` has evidence.
- **Commits (B-4).** All nine subjects start with `GAP-11b:`, use the imperative and have no trailing period. Each body gives the reason. Each commit has the `Co-Authored-By` trailer.

## Points judged

**(a) O-1.** Plan-approval condition 4 asked for the owner's own words and the date. `implementation.md` now quotes the option the owner chose on 2026-11-22: "Accept (Recommended)": "Exempt only that exact Poppins URL, listed by name in the code; anything else is flagged". The orchestrator session asked the owner directly and relayed the answer. The record states this provenance openly. In this pipeline the orchestrator session is the only channel to the owner, so the condition meant that the orchestrator's own context does not count. It did not mean that a direct owner answer relayed word for word does not count. I accept the answer. The code matches it: `SRI_EXEMPT_STYLESHEETS = [POPPINS]`, and the tester's probe flags every variant that is not the exact URL. The owner's "Yes, resume GAP-11b" (2026-12-02) only lets work continue. It decides nothing about the exemption. Condition: when the owner is asked to confirm the push, the O-1 wording above must be shown again, so that the owner confirms it first-hand.

**(b) Blocking date.** Under the G1 rule, a new gate reports for seven days from its merge. The earliest possible merge is the owner's push and squash-merge after this gate, about 2026-12-03 or 2026-12-04. That gives 2026-12-10 or 2026-12-11. `2026-12-11` therefore meets the rule if the merge happens on or before 2026-12-04. If the merge comes later, the date must move to merge + 7 before the merge, and test 9's lower bound must move with it. The owner must be told "2026-12-11, valid for a merge by 2026-12-04" when asked to confirm the push.

**(c) Screenshot-parity browser test.** It did not run in the tester's round because another agent held port 4284. Its only green run is the developer's own round-3 run, and that is not independent. It runs only locally, so no CI job covers it. Port 4284 was free during this gate, so I ran it myself at `4cbd8b0`: `npx vitest run test/screenshot-parity-browser.test.ts` gave exit 0, `Tests 30 passed | 1 skipped (31)`, duration 343.65s. That is an independent green run, so this item is closed.

## Open items

1. CI (CI, Security, Workflow lint) on the final head, with run IDs. This needs the push, which needs the owner's confirmation.
2. The owner confirms O-1 first-hand when shown it with the push request, as in (a).
3. A merge after 2026-12-04 means `STYLESHEET_SRI_BLOCKING_FROM` must move first, as in (b).
4. gitleaks did not run locally. The `security.yml` job covers it.
5. Commit `test-report.md` and this file on the branch before the push.

## Draft pull request description

```markdown
## What and why

GAP-11b, the follow-up the owner named when answering GAP-11's O-1 on 2026-11-19. Owner's request: "GAP-11b give the Tabler Icons stylesheet from cdn.jsdelivr.net an integrity hash". A tampered or substituted stylesheet on cdn.jsdelivr.net could deface the pages or leak data through CSS. The Tabler Icons link (`@tabler/icons-webfont@2.44.0`) now has `integrity="sha384-mY6asDzXlnHeimHHXw8cavPeArhEcAfnCibDFiaDPex3Fudo+edh/hnT7siZz8bg"` and `crossorigin="anonymous"`. `check-output` gains a new gate: every external `<link rel=stylesheet>` must have a sha384 integrity and crossorigin, apart from the exact Poppins Google Fonts URL.

## Scope and boundaries

In scope: `website/src/design/sets.ts`, `website/src/design/DesignHeadItems.tsx`, `website/scripts/check-output.ts`, `website/test/design.test.ts`, `website/test/output.test.ts`, `docs/changes/GAP-11b/`.
Out of scope: self-hosting the fonts, CSP changes, `preload as=style`, the font files loaded through `url()` (CSP `font-src` pins those). The design stylesheets are unchanged. The script gate (GAP-11, GAP-11c, GAP-11d) is unchanged, and `SRI_BLOCKING_FROM` stays 2026-11-26.

## Security impact

Adds SRI to one third-party stylesheet and a build gate for external stylesheets. No routes, policies, data, secrets or dependencies change. New gate (B-8): it reports until `STYLESHEET_SRI_BLOCKING_FROM = 2026-12-11` (merge + 7 days, G1), then blocks.

## Tests and evidence

- Red first: at `1646792`, `npx vitest run test/design.test.ts test/output.test.ts`: exit 1, 8 failed | 62 passed.
- At `4cbd8b0`: the same command gives exit 0, 70 passed (tester, and re-run at gate 2).
- `npm test`: every file green except `screenshot-parity-browser.test.ts`, which hit EADDRINUSE on 4284 (another agent's run). Its independent re-run at gate 2: exit 0, 30 passed | 1 skipped.
- typecheck 0; build 0 (`Stylesheet integrity: ... (warning only until 2026-12-11)`); design:check 0; check:csp 0 (only the known `/careers/apply` inline style); Playwright 0 (4 passed, 25 skipped by design); `npm audit --audit-level=high` 0; audit gate 0; Semgrep 0 (1 known, 0 new).
- Hash recomputed from the CDN: it matches.
- `out/` against the base: same file list, 28 files changed, only by the two attributes.
- Section parity 104/119 with 0 failures, the same on the change and the base. Screenshot parity: the same non-matching count (32) on the change and the base, which is run-to-run noise.
- NOT RUN locally: gitleaks (`security.yml` covers it); API, Studio and e2e (no files changed; the CI `api` and `e2e` jobs cover them).
- CI run IDs: <to add on the final head>.

## Owner decisions

- O-1, 2026-11-22, the owner's answer to the orchestrator session's question, relayed word for word: "Accept (Recommended)": "Exempt only that exact Poppins URL, listed by name in the code; anything else is flagged".
- GAP-11 O-1, 2026-11-19: "Scripts only now; the stylesheet goes to a follow-up, GAP-11b".

## Definition of Done

- [x] Requirement and acceptance criteria are stated and met
- [x] Code follows the engineering standards
- [x] No new prohibited constructs in touched code
- [x] Every new or changed route has a guard and record scope (no routes changed)
- [x] Tests exist for the behaviour changed; every security fix has a regression test (red-first commit `1646792`)
- [ ] PR checks are green on the final head (run IDs quoted)
- [x] Independent code review was run (plan-reviewer, tester, tech lead gate 2); findings fixed or accepted below
- [x] The approver's review is recorded, and the AI governance rules were followed
- [x] Rollback is understood: revert this PR (no schema or data change)
- [ ] Deployment note: nothing deploys until Phase D. The owner squash-merges into rebuild/dotnet-platform, and CI, Security and Workflow lint re-run after the merge.

## Review findings accepted

- Plan-review Minors 1 to 4, each handled by a plan-approval condition.
- Tester Minor: `screenshot-parity-browser.test.ts` was blocked by another agent's port in the tester's round (environment, not this change).
- Accepted residual risk: the Tabler font files loaded through `url()` are not under SRI, and only CSP `font-src` pins them.

## Governance

- [x] Change records in `docs/changes/GAP-11b/`
- [x] `docs/deferred-items.md`: no new exception
- [x] Documentation updated (`check-output.ts` header)

🤖 Generated with [Claude Code](https://claude.com/claude-code)
```

Verdict: APPROVED
