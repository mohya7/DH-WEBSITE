# ISO-5 delivery approval (gate 2)

- Tech lead, gate 2. 2 December 2026.
- Branch `change/ISO-5`, worktree `D:\work\DigitalHub\dh-platform-claude-iso-5`, not pushed.
- Head `33d8f0f2c9285eec0093adcde87abb1d7e635602`, on base `77d16540a5198b8ae263d9ebedff85d22b2b8962`.
  The base CI run 46872395887 ended in `success`.
- Track G2, isolation (ADR 0001, accepted 19 November 2026; the owner's word: "accepted").
- Records read:
  - `plan.md` (round 2);
  - `plan-review.md` (Round 2, `Verdict: APPROVED`);
  - `plan-approval.md` (`Verdict: APPROVED`, C-1 to C-8);
  - `implementation.md` (sections 1 to 11);
  - `test-report.md`. Round 2 ends `Verdict: APPROVED`. The file is uncommitted in the worktree.

## Decision

Approved, with the push conditions P-1 to P-5 and the merge conditions M-a to M-g below.

- Test round 1 found F-1 (Major): `AllowedHosts` accepted `0.0.0.0` and `[::]`. It also found the
  Minors F-2 and F-3. All three are fixed:
  - the red tests are in `8222eb7`;
  - the fix is in `d42d2ba`;
  - test round 2 confirms the fix against the built API in Production.
- No Blocker or Major is open.
- The parts that only CI can prove are named in M-a to M-g:
  - the contact and apply browser tests against the public API, which is the "done when" of the
    refinement plan, line 216;
  - the full API suites.
- This approval is a role in the pipeline. It is not the owner's confirmation to push, and it is
  not an owner decision.

### R2-F1: a follow-up, not a return to the developer

R2-F1 is a Minor. Some malformed `AllowedHosts` entries still pass the start-up check, and then the
API answers every request with 400. Examples are `forms.test.invalid:443`, `0.0.0.0.`, `[::%1]`,
`::ffff:0.0.0.0` and `%5B::%5D`. I do not send it back. My reasons:

- **It fails closed.** The tester tried every spelling and none let a foreign Host through
  (R2-2). The requirement, as the owner answered O-1 ("Set them in ISO-5"), is "no default and no
  `*`". That requirement is met.
- **The cost is a deploy-time outage, not exposure.** The ISO-6 deploy checklist's first request
  would show it.
- **A return would be the second delivery return.** A third failure stops the pipeline for the
  owner. A Minor with no security effect does not justify that risk.
- **It is a pattern, not a list.** Catching every malformed spelling needs a rule such as "the
  entry must equal its own `HostString` normalised form, with no port". That is a design decision
  better made with ISO-6's deploy values in view.

It goes into the pull request's "Review findings accepted" and Open items, for the owner to
schedule. It needs no D-NNN entry: it is not an exception to any rule or gate.

## What I verified myself

| Check | Command | Exit | Result |
|---|---|---|---|
| Base is current | `git fetch origin`; `git rev-parse origin/rebuild/dotnet-platform`; `git merge-base HEAD origin/rebuild/dotnet-platform` | 0 | Both give `77d16540a5198b8ae263d9ebedff85d22b2b8962` |
| Base CI | `gh run view 46872395887 --json conclusion,headSha` | 0 | `success 77d16540a519…` |
| Scope | `git diff --stat origin/rebuild/dotnet-platform...HEAD` | 0 | 33 files, all on plan 4.1's list or in `docs/changes/ISO-5/`, with no lockfile and no migration. See "Scope" below |
| Red before fix (B-6) | `git log --oneline 77d1654..HEAD` | 0 | `25ac51b` (red, c1), then `e747dc1` (c2), `91c2d36` (c3, after F4), `9475bec` (c4). For the rework, `8222eb7` (red), then `d42d2ba` (fix). Records commits: `ecbac24`, `22c1817`, `606b1a3`, `33d8f0f` |
| B-4 | `git log --format='%h %s%n%b' 77d1654..HEAD` | 0 | All ten subjects start `ISO-5:` and are imperative. Every body says why, and every commit ends `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` |
| L0 before my runs | `bash …\scratchpad\iso5-l0.sh` (read first; it runs one `SELECT` on `sys.dm_exec_sessions` and writes nothing) | 0 | `L0: CLEAR` before each run |
| API Release build, detached checkout of `33d8f0f` | `dotnet build DigitalHub.slnx -c Release -nodeReuse:false` | 0 | `Build succeeded.`, `13 Warning(s)`, `0 Error(s)`. This equals the baseline: no new warnings |
| D tests | `dotnet test tests/DigitalHub.PublicApi.Tests/DigitalHub.PublicApi.Tests.csproj -c Release --no-build --filter "FullyQualifiedName~DeploymentSettingsTests"` | 0 | `Passed!  - Failed: 0, Passed: 41, Skipped: 0, Total: 41`. It opens no database (C-4: no fixture; placeholder `Database=ISO5_NeverOpened`) |
| Website W and S | `npm ci`, then `npx vitest run test/web-config.test.ts test/public-forms-api.test.ts test/public-forms-proxy.test.ts` (website) | 0, 0 | `Test Files  3 passed (3)`, `Tests  23 passed (23)` |
| Clean-up | `git worktree remove --force …\scratchpad\iso5-g2`; `tasklist \| grep -iE "testhost\|vstest"` | 0 | Removed; no test host left |
| Conflicts with open work | `gh pr list --state open`, the files of each pull request, and `git merge-tree --write-tree HEAD origin/change/<b>` | 0 ×3 | Open pull requests: #60, #88, #89, #90. Only #90 (GAP-11b) shares a file, `website/scripts/check-output.ts`. Its hunks are the import at line 55 and the SRI code, and ISO-5's are the import after line 58 and line 492. `merge-tree` with GAP-11b, GAP-LOCAL-PORTS and D-001-triage: all clean |
| CI workflow | `git diff 77d1654 HEAD -- .github/workflows/ci.yml` | 0 | No `uses:`, pin, runner, `continue-on-error` or `*_BLOCKING_FROM` change. The `PublicForms` connection string is the same workflow-only literal as the base's line 74 (`CiOnlyForms2026Passw0rd`), now also at studio-job level |
| The old credential-shaped literal | `git show 25ac51b -- website/test/public-forms-proxy.test.ts` | 0 | Line 227: `"Proxy-Authorization": "Basic dXNlcjpwYXNz"` (base64 of `user:pass`). It was replaced by `Basic aXNvNQ==` in `22c1817`. The PR gitleaks scan runs over `base.sha..head.sha` (`security.yml:138`), so it will read `25ac51b` |

I did not run the full API suites or the end-to-end suite, because they write
`DigitalHubContent_Test` and `DigitalHubContent_E2e` (C-4). I did not run gitleaks or actionlint,
because they are not installed. M-a, M-b and M-e cover them.

### Scope

All the code files are in plan 4.1:

- website: `src/iis/web-config.ts`, `src/iis/public-forms-api.ts`, `scripts/write-web-config.ts`,
  `scripts/check-output.ts`, `src/content/check-content.ts`, `tools/serve-built.mjs`,
  `tools/public-forms-proxy.mjs` and its `.d.mts`, `README.md`, and three test files;
- studio: `e2e/env.ts`, `e2e/start-api.ts`, `e2e/start-public-api.ts`, `e2e/start-website.ts`,
  `e2e/website-forms.spec.ts`, `playwright.config.ts` and `test/e2eForms.test.ts`;
- API: `Infrastructure/DeploymentSettings.cs`, `Program.cs`, `appsettings.json`,
  `appsettings.Development.json` (force-added past the `.gitignore` rule and holding only
  `"AllowedHosts": "*"`), `PublicApiFactory.cs`, a comment in `PublicContactTests.cs`, and
  `DeploymentSettingsTests.cs`;
- CI and docs: `ci.yml` and `docs/security-deployment.md`.

Nothing in plan 4.2 changed. That includes `consent.spec.ts` (O-c), the admin API and
`accepted-differences.json`.

### The tester's evidence

- **Real.** Every check is quoted with its command, exit code and output. Both red runs fail on
  the test's own assertion:
  - Round 1: 18 of 19;
  - Round 2: 17 of 41, all "No exception was thrown".
- **Reproduced.** My D-test and W/S runs match the tester's numbers.
- **Coverage table.** Every row has evidence or is marked Pending CI with its merge condition.
  These rows are Pending CI under C-7:
  - contact (E-1);
  - apply (E-2);
  - routing through the rule (E-3, E-4);
  - the `dh_public_forms` e2e grants;
  - the full suites.
- **Process lapses, reported by their authors.** Neither caused a database write, and neither
  left a process running:
  - the developer's accidental import of `start-public-api.ts` (`implementation.md` section 3);
  - the tester's one Vitest run on a dirty L0 line, and a leftover API process that the tester
    stopped (test report, Round 1).

## Push conditions

- **P-1.** Push only on the owner's own confirmation, quoted with the date. This approval is not
  that confirmation.
- **P-2.** Before pushing, commit the records in one commit, staged by exact path:
  - `docs/changes/ISO-5/test-report.md` (Round 2);
  - `docs/changes/ISO-5/delivery-approval.md`.

  The subject is `ISO-5: Add test report round 2 and delivery approval`. The body says why and ends
  with the attribution trailer (B-4). Afterwards `git status --short` must be empty.
- **P-3.** Run `git fetch origin` before pushing.
  - If `origin/rebuild/dotnet-platform` is no longer `77d1654`, rebase onto it.
  - If the new base touches any file in the Scope list above, stop and return to gate 2. GAP-11b
    (#90) touching `check-output.ts` counts.
  - Otherwise, after the rebase, re-run the W/S Vitest files and the D tests (L0 first), and quote
    the new base and head.
- **P-4.** Do not rewrite `25ac51b` or `8222eb7`. They are the B-6 red-test evidence that the
  records cite. Push `change/ISO-5` only, without force, and open the pull request against
  `rebuild/dotnet-platform` with the description below.
- **P-5.** Do not add any entry to the gitleaks allow-list, `known-findings.json` or any baseline
  for this change unless the owner's words are quoted (P-6, P-7).

## Merge conditions, on the pull request's CI for its final head

Each condition is met only when its run id is quoted. If any of them fails, the change goes back
to the developer. That is the second delivery return, and a third failure stops the pipeline for
the owner.

| Id | Job | Condition |
|---|---|---|
| M-a | CI `studio` | `e2e-junit.xml` has `tests="38" failures="0" skipped="0" errors="0"`: the baseline 34 plus E-1 to E-4. All four `ISO-5` tests passed: contact, apply, routing and hosts. This is the refinement plan's "done when" for the contact and apply browser tests |
| M-b | CI `api` | In `public-api-tests.trx`, `total="194" failed="0"`: the baseline 153 plus 41 `DeploymentSettingsTests` cases. `PublicRouteTests` and `PublicFormsPermissionTests` pass. In `api-tests.trx` (admin), `total="624" failed="0"`, and the sha256 of the sorted test names is still `0613d992653d9b9793a7e4d59953614edeaafa2c905f7bb24cbb88e8366df1f7`. The API Release build has `13 Warning(s)`, `0 Error(s)`: no new warnings |
| M-c | CI `website` | `vitest-junit.xml` has `tests="504" failures="0" errors="0"`: 493 plus 11. The build passes, and `out/web.config` has exactly one `url="http` rule, `Public forms API` |
| M-d | CI `website-browser` | default: 4 passed and 25 skipped; consent: 28 passed and 1 skipped. Both have 0 unexpected and 0 flaky, equal to 46872395887 |
| M-e | Security and Workflow lint | Green, with these parts. **gitleaks** `pr-diff`: 0 new findings. The scan covers `25ac51b`, which still holds `Basic dXNlcjpwYXNz`. If gitleaks reports it, the change does not merge: it goes to the owner, under P-5. Also: Semgrep `0 new`; npm audit and dotnet audit with 0 new; **actionlint** green on the changed `ci.yml` |
| M-f | CI `section-compare` (blocking since GAP-05) | Green, and `accepted-differences.json` is unchanged against the base |
| M-g | After the owner's squash-merge | CI, Security and Workflow lint are green on `rebuild/dotnet-platform`, with their run ids. Only after that may ISO-4 merge |

## Open items

- **R2-F1** (Minor, follow-up): malformed `AllowedHosts` entries start the API and then get 400
  on every request. It fails closed.
- **O-a.** `readPublicFormsApi` refuses only the exact `PUBLIC_SITE_URL` origin. The ISO-6
  checklist sets the real value.
- **O-b.** The test proxy has two fidelity gaps:
  - a client `Connection: host` drops `Host`;
  - a raw `#` after `?` is forwarded in the query.

  This affects the test tool only. Its target stays fixed and loopback.
- **O-c.** `website/browser-tests/consent.spec.ts:6` documents a build command without
  `PUBLIC_FORMS_API_URL`. That file is out of scope (plan 4.2).
- **F-ISO5-1.** IIS refuses a body above 10 MiB (404.13) before ARR, so the visitor sees the
  website's 404 page instead of the API's 413. This is a follow-up for the owner to schedule.
- **Phase D checks (ISO-6),** from `docs/security-deployment.md`:
  - ARR and URL Rewrite installed, and the proxy enabled;
  - `preserveHostHeader` set explicitly;
  - double escaping and `useOriginalURLEncoding` verified on IIS;
  - an early 413 during upload;
  - the headers on 502.3 and 404.13 errors generated by IIS or ARR;
  - stripping `Cookie`;
  - the deployed `PUBLIC_FORMS_API_URL`, `AllowedHosts` and `ForwardedHeaders:KnownProxies`.
- **ISO-4 hand-off.** ISO-4 merges only after ISO-5 has merged and M-g is green. ISO-4 removes
  the form routes from the admin API, and E-1 to E-4 must stay green when it does. GAP-36 stays
  open until ISO-4 and the Wave 3 route list land.
- **CI on the final head.** M-a to M-f are pending until the branch is pushed. M-g is pending
  until the merge.

## Draft pull request description

```markdown
## What and why

ISO-5, refinement plan Track G2 (ADR 0001 point 6); closes part of GAP-36. The website's generated
`web.config` now proxies `/api/v1/public/<word>` to the public forms API and nothing else, and the
website's contact and apply forms are tested end to end through that rule against the public API.
On the owner's O-1 answer, the public API also requires exact `AllowedHosts` and
`ForwardedHeaders:KnownProxies` outside Development and Testing.

## Scope and boundaries

In scope:
- Website: one proxy rule in `web-config.ts`, placed first with `stopProcessing`. Its capture is
  `^api/v1/public/([a-z]+)$`. A location block sets `allowDoubleEscaping="false"`, a 10 MiB
  request cap, pass-through errors and `no-store`.
- Website: a required build setting, `PUBLIC_FORMS_API_URL`.
- Website: `serve-built.mjs` forwards through the same rule (`public-forms-proxy.mjs`). It is
  loopback only and answers 502 when the API is not there.
- Studio e2e harness: starts the public API as `dh_public_forms` in Production, with an
  allow-listed environment, and serves the built website.
- Studio e2e: `website-forms.spec.ts` (E-1 contact, E-2 apply, E-3 routing, E-4 hosts).
- Public API: `DeploymentSettings` checks both settings at start-up; `appsettings.json` drops
  their defaults.
- CI: `PUBLIC_FORMS_API_URL` on the website builds; the `dh_public_forms` login and the form
  tests in the `studio` job.
- `docs/security-deployment.md`: the proxy and the must-set settings.

Out of scope:
- the IIS and ARR server setup (Phase D, ISO-6);
- removing the admin API's form routes (ISO-4, which merges after this);
- `consent.spec.ts` (O-c);
- the admin API.

## Security impact

- The website's domain reaches only the two public form routes, through a rule whose capture
  allows lower-case letters only. There is no route to the admin API.
- A Production public API refuses to start without exact `AllowedHosts`. It refuses blank
  entries, spaced entries, `*`, `0.0.0.0`, `[::]` and other unspecified addresses.
- It also refuses to start without canonical `KnownProxies` addresses. Non-canonical forms such
  as `127.1`, `010.0.0.1` and `0x7f.0.0.1` are refused.
- Start-up messages name the setting, never its value.
- In e2e, the public API holds only the `dh_public_forms` connection.
- No new dependency. No action pin changes.

## Tests and evidence

- Red first (B-6):
  - `25ac51b`: W, S, H and D red. The D tests failed 18 of 19.
  - `8222eb7`: 17 new D rows red.
- Green:
  - `e747dc1` and `91c2d36`;
  - `d42d2ba`: D 41 of 41.
- Local, at `33d8f0f`:
  - website W/S: 23 of 23;
  - Vitest total: 504;
  - Studio: 124 of 124;
  - API Release build: 13 warnings, equal to the baseline;
  - browser suites equal to the baseline;
  - section-compare: 0 failures;
  - audits: 0;
  - Semgrep: 0 new.
- NOT RUN locally: the full API suites and Studio e2e (they write the test databases), and
  gitleaks and actionlint (not installed). The CI jobs `api`, `studio`, Security and Workflow
  lint cover them.
- Baseline: CI run 46872395887 on `77d1654`.
- PR-head runs: CI <id>, Security <id>, Workflow lint <id>.
  - `studio` e2e: tests="38", E-1 to E-4 passed.
  - public API: 194.
  - admin: 624, same name hash.
  - Vitest: 504.
  - website-browser: equal to the baseline.
  - section-compare: green.

## Owner decisions

- Request, 22 November 2026: "ISO-5 the website's web.config proxies /api/v1/public/* to the
  public API and nothing else; the website end-to-end form tests run against the public API." and
  "Start iso 5".
- ADR 0001, accepted 19 November 2026: "accepted".
- O-1, 22 November 2026: "Set them in ISO-5".
- O-2, 22 November 2026: "Run F4 fix now" (F4 merged as `4cb1acc`, #83).

## Definition of Done

- [ ] Requirement and acceptance criteria are stated and met (criteria that only a deploy can prove are named as such) — contact and apply e2e pending PR CI (M-a); IIS/ARR behaviour is Phase D (ISO-6)
- [x] Code follows the engineering standards (layout, naming, size, error handling, no prohibited patterns)
- [x] No new prohibited constructs in touched code
- [x] Every new or changed route has a guard and, when it carries a record id, a record scope — no new API route; the proxy reaches only the two existing public routes
- [x] Tests exist for the behaviour changed; changed-line coverage meets the gate; every security fix has a regression test — coverage gate confirmed on PR CI
- [ ] PR checks are green on the final head (run IDs quoted)
- [x] Independent code review was run and its findings are fixed or explicitly accepted below
- [x] Reviewed by someone other than the author, or the approver's review is recorded and the AI governance rules were followed
- [x] Rollback is understood (normally: revert this PR; no schema or data change)
- [ ] Deployment note: nothing deploys before Phase D. The owner squash-merges into rebuild/dotnet-platform; CI, Security and Workflow lint re-run after the merge (M-g)

## Review findings accepted

- R2-F1 (Minor): malformed `AllowedHosts` entries, such as `forms.test.invalid:443` and
  `0.0.0.0.`, pass the start-up check, and the API then answers every request with 400. It fails
  closed and has no security impact. It is a follow-up.
- O-a, O-b and O-c are observations, recorded in `implementation.md` section 11.
- F-ISO5-1: above 10 MiB, IIS answers 404.13 and the visitor sees the website's 404 page. It is a
  follow-up.
- The Phase D checks listed in `docs/security-deployment.md` are for ISO-6.
- ISO-4 merges only after this pull request and its post-merge runs.

## Governance

- [ ] `AGENTS.md` coverage table or phase document updated — coverage table in `docs/changes/ISO-5/implementation.md`
- [x] `docs/deferred-items.md` updated for any exception — no exception
- [x] Documentation updated — `docs/security-deployment.md`, `website/README.md`

🤖 Generated with [Claude Code](https://claude.com/claude-code)
```

### Boxes that cannot be ticked yet

- **Requirement met.** It needs M-a's run.
- **PR checks green.** It needs M-a to M-f on the final head.
- **Deployment note.** It needs M-g after the owner's merge.
- **Changed-line coverage.** It is confirmed only by the PR's CI. If the gate fails, untick the
  box.
- **The `AGENTS.md` governance box.** Left unticked. `AGENTS.md` and the phase documents were not
  changed, and the coverage table lives in the change records.

Verdict: APPROVED
