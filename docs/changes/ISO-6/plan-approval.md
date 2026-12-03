# ISO-6 plan approval (gate 1)

- Change: ISO-6 part 1. Branch `change/ISO-6` at `fa0ecfb`, worktree
  `D:\work\DigitalHub\dh-platform-claude-iso-6`. The records are untracked.
- Tech lead, gate 1, 3 December 2026.
- Plan: `plan.md` round 2.
- Review: `plan-review.md`. Round 1 was `CHANGES NEEDED` (F-1 to F-12). Round 2 is
  `Verdict: APPROVED`, with no Blocker, no Major, and Minors R2-F1 to R2-F5.
- Read in full: `docs/changes/README.md`, `AGENTS.md`, `ENGINEERING_STANDARDS.md`,
  `docs/PROJECT_PROFILE.md`, `plan.md`, `plan-review.md` (Round 1 and Round 2).
- Read in part:
  - the refinement plan: lines 14-32 (goals and execution order), 101-113, 194-217, 267-288;
  - ISO-4's `plan-approval.md`: C-10 to C-13, "ISO-6: not ruled on here", and Round 2's "ISO-6".

## Decision

Approved, under conditions C-1 to C-12 below. Where this file and `plan.md` differ, **this file
wins**. The developer does not edit `plan.md`. A state that neither file foresees is a stop,
reported to the tech lead.

Reasons:

- **It is the right change.** ISO-6 is Wave 4, Phase D ("Need the servers", refinement plan line
  30). The owner chose to build the server-free parts now. These are the owner's words, verbatim,
  as the orchestrator relayed them in the ISO-6 brief, all given 3 December 2026 in the owner's
  Claude Code session:
  - "i want to run iso 4 and 6";
  - on O-13: "can we host the two application now on local on my machine simulating two
    seaprated servers then i will prepare the server";
  - on ISO-6 now: "Build the parts now (Recommended)". The option read "Run it through /change
    now for what works without servers: the exposure-test script that takes the two host names,
    the allow-list config and the deploy runbook steps. Mark the live run as open for Phase D."

  These words cover running part 1 ahead of Wave 4, with a local simulation. They decide nothing
  else:
  - O-13 stays open, and the allow-list stays OFF;
  - no database or catalog is named in them;
  - none of them is an exception to GAP-37 or to any rule.
- **It is at the right point in the order.**
  - It is G2, in slot 2.
  - ISO-5 merged (`f3af2dc`, #91), so "ISO-4 after ISO-5" holds.
  - ISO-6 merges after ISO-4, on a different day (ISO-4 C-12, restated in C-2).
  - It closes no Blocker or Major finding and holds none back. Part 1 ships no product code.
- **The review passed it.** I checked the two findings that the rulings rest on myself:
  - **R2-F1.** `AdminHostTests.cs:52` at ISO-4's `5a965d0` trims with
    `(endpoint.RoutePattern.RawText ?? "").Trim('/')`. `/health` is mapped with a leading slash at
    `api/src/DigitalHub.Api/Program.cs:299`.
  - **R2-F2.** `website/src/iis/web-config.ts:306` sets
    `httpErrors errorMode="Custom" existingResponse="Replace"` for the site.
    `existingResponse="PassThrough"` is set only in the `api/v1/public` location (`:240`).
- **The risk is acceptable.**
  - No product code, migration, lockfile or workflow changes.
  - The only data written is `DigitalHubContent_E2e`. It is guarded by `assertSafeCatalog`, by
    `e2eResetSql` (L-3) and by `--reset-e2e` (L-4).
  - The allow-list is placeholders only (A-2).
  - The script is anonymous, writes nothing (T-9) and follows no redirect (T-10).
- **No owner decision is missing.** O-13 is open, and nothing in part 1 depends on its answer.
  The three TL rulings below are the tech lead's, under the standards as written. None of them
  sets a rule aside.

## What I checked myself (read-only, 3 December 2026)

- **ISO-4's state.** `git -C .../dh-platform-claude-iso-4 log --oneline -12` shows:
  - head `d679abc` "ISO-4: Record round 2: c3b, the c2b red run and c4";
  - `fbe7c8d` "ISO-4: Point the Studio e2e at the host check and document the Studio host", which
    is ISO-4's c4;
  - `5a965d0` (c3b) and `2307e99` (plan, round 2).

  `docs/changes/ISO-4/` holds no `test-report.md` or `delivery-approval.md`. A detached tester
  worktree, `dh-platform-claude-iso-4-test`, sits at `d679abc`. So ISO-4 is in testing now.

  **The plan's 2.4 is stale on this.** It says ISO-4 stopped at c3. C-11's first condition ("ISO-4's
  c4 exists") now holds. C-1 below restates the sequence with today's SHAs.
- **ISO-4's footprint against ISO-6's 4.1.** I ran `git diff --name-only fa0ecfb d679abc | wc -l`.
  It prints `35`. The only one in ISO-6's 4.1 is `docs/security-deployment.md`. There is no
  `deploy/`, no `studio/tsconfig.node.json`, no `studio/test/exposure.test.ts` and no
  `ExposureRouteListTests.cs`.
- **The `studio/e2e/env.ts` overlap.** ISO-4 C-11 hands this check to this gate by name.
  - ISO-4's c4 edits `env.ts`.
  - ISO-6 imports it and does not edit it (4.1).
  - At `d679abc` it still exports what `sim-env.ts` needs: `e2eCatalog` (line 6),
    `publicApiProcessEnv` (89), `assertPublicApiEnv` (116), `e2eEnv` (136) and
    `assertSafeCatalog` (186).
  - `apiEnv` now sets `AllowedHosts: "127.0.0.1"` (line 171). `simulationEnv` overrides it, and
    L-1 asserts that it does.

  No conflict.
- **Other open work.**
  - `gh pr list --state open`: #90 (GAP-11b), #89 (GAP-LOCAL-PORTS), #88 (D-001-triage) and #60
    (`studio/e2e/redirects.spec.ts`). None touches a 4.1 file.
  - Every live `change/*` worktree, diffed against `origin/rebuild/dotnet-platform`: none touches
    `deploy/`, `studio/tsconfig.node.json`, `studio/test/exposure*` or `ExposureRoute*`.
    `studio/e2e/env.ts` was not in that loop's pattern; its one overlap, ISO-4, is checked above.
  - `phase-e/studio-partner-editor` and `phase-e/design-refresh`: none of those paths, and
    `studio/e2e/env.ts` neither.
  - The other hits in my loop (ADM-04, ADM-05, ISO-1, ISO-2, ISO-3, ISO-5, log-forging-f4) are
    already squash-merged into `origin/rebuild/dotnet-platform` (`git log --oneline` shows #58,
    #59, #71, #76, #79, #91 and #83). They are not conflicts.
  - No GAP-23 branch exists. `git branch -a | grep -i "gap-23\|route"` prints only
    `remotes/origin/change/GAP-REACT-ROUTER`.
- **Anonymous admin endpoints at `d679abc`**, for TL-3:
  - `[AllowAnonymous]` appears at `AuthController.cs:22`, `:126` and `:162`, and at
    `BuildContentController.cs:20`;
  - `/health` is `.AllowAnonymous()` (`Program.cs:307`);
  - static `/media` is served before authorization: `UseAuthentication` at line 260,
    `UseStaticFiles` with `RequestPath = "/media"` at 269-272, `UseAuthorization` at 282;
  - everything else falls to `RequireAuthenticatedUser` (`Program.cs:242` in this worktree).
- **Tooling.**
  - `.gitignore` ignores `artifacts/` (line 10) and `out/` (line 21), so the simulation's build
    outputs stay untracked.
  - `studio/vitest.config.ts` includes `test/**/*.test.ts` with `environment: "node"`.
  - `studio/tsconfig.node.json` is composite, with `types: ["node", "vite/client"]`, as 2.5 says.

NOT RUN: no build, test, script or simulation. There is nothing to run before c1.

## Rulings

### TL-1. `DigitalHubContent_E2e` for the simulation, including the owner's optional viewing

**Ruling: no `AGENTS.md` database rule is set aside, so no owner decision is needed.**

The rules are:

- never `DigitalHubContent`;
- integration tests on `_Test`;
- "End-to-end: DigitalHubContent_E2e, reset before every run";
- "Manual review: DigitalHubContent_Studio".

The simulation is an end-to-end run in that rule's own terms:

- it starts the whole stack;
- it resets `_E2e` first, every time (step 3, `--reset-e2e`);
- everything in it is disposable.

The developer's R-1 to R-8 are such runs.

O-step 1 is the owner looking at a stack that has just been reset. It is not the manual-review
environment, which `_Studio` exists to protect: review work that survives between sessions. The
simulation never touches `_Studio`, so that protection is intact.

The rule holds only if the simulation is never presented or used as the place where manual review
happens. Hence C-8. If the owner wants to review content on the simulation and keep it, that would
be manual review on `_E2e`. It needs either a `_Studio` set-up (an elevated owner step) or the
owner's own words. It is not planned here.

### TL-2. Does section 3's report week apply to X-1?

**Ruling: no. X-1 blocks at once, with no `EXPOSURE_ROUTES_BLOCKING_FROM`.**

X-1 is one more test in the admin test project. It runs under the existing G-2 gate ("Build and
unit tests, every package; 0 failures", Met). It is not a new gate in section 3's sense:

- no new tool or job;
- no threshold or baseline;
- no workflow edit.

Every change in this pipeline adds tests that block from their merge. Treating X-1 as a gate
would bring in the rest of a gate's machinery, all of which 4.2 rightly excludes: one gate per
pull request (B-8), a canary fixture (GAP-21) and a workflow edit. Its red run at c3 is the proof
that it fires. It does not pre-empt GAP-23 (3.2, 4.2).

Who regenerates `deploy/exposure/admin-routes.json`:

- after ISO-6 merges, any change that adds, removes or re-templates an admin route regenerates it
  in its own pull request, from X-1's failure message;
- a change already in flight then does it at its B-3 rebase.

ISO-6's `implementation.md` and pull-request description state this hand-off (C-9), so the other
pipelines see it. ISO-6's own exposure to routes that others add before it merges is caught by
M-b on the rebased head (C-2).

### TL-3. The two opt-in relaxations

**Ruling for part 1: keep both options, with strict defaults. Every part 1 run uses the
defaults.**

Part 1 ships the options and tests them on stand-ins (T-14, T-16). It approves neither for use
against a live server.

**`--website-405 accept`.** R2-F2 is correct, so the plan's own basis for this option does not
hold on IIS.

- With `existingResponse="Replace"` on the website's site (`web-config.ts:306`), IIS would
  replace a forwarded admin error body. The empty-body test therefore tells the shapes apart on
  stand-ins only. I verified the configuration line, not IIS's behaviour: that behaviour is NOT RUN
  (no IIS on this machine), as in the review.
- The option is safe for a different reason: an anonymous request is answered by the fallback
  policy (401) before the routing 405 can arise. ISO-4's evidence at `2307e99`: `H-3: ...
  anonymous contact -> 401; anonymous apply -> 401`.
- A forwarded 401, or any 400, fails W-R and W-X under every option, because the rule is a
  strict 404 by status.

That is the basis recorded (C-4, R2-F2). Using the option in ISO-6b needs ISO-6b's own gate 1.
Closing GAP-37 on a run that used it departs from an owner-set Done-when ("returns 404"). It
therefore needs the owner's words and a D-NNN entry (P-7), not only a tech lead (C-4, R2-F3).

**`--foreign-host-400 accept`.**

- W-H and W-E send another host or none, so they are not "through the website's domain" in
  GAP-37's sense. The option departs from the reviewer's F-1 condition, not from an owner-set
  criterion.
- Using it in ISO-6b needs ISO-6b's gate 1, with the IIS site and binding list quoted as the
  evidence for the residual the option prints (3.5 row 6).
- ISO-6b's gate 1 may still escalate it.

**Carried to ISO-6b (not blocking here): where W-R's strict 404 cannot see a forward.** If IIS
`Replace` behaves as documented (NOT RUN here), a request forwarded to the admin API that the admin API answers with 404 would come
back as the website's own `404.html`. That is indistinguishable from a correct refusal.

- The anonymous fallback makes this rare.
- The candidates are the anonymous surfaces above: a missing `/media/<file>`, and any
  `[AllowAnonymous]` action that answers 404 to a filled template.

C-7 makes R-3 name these probes locally, so ISO-6b starts from a measured list.

## What the local two-host simulation can and cannot prove against GAP-37

GAP-37's Done-when is about **deployed** routing: "The exposure test proves every non-public route
returns 404 through the website's domain, and the Studio subdomain still answers". ISO-6's adds
"From outside the list, the Studio host does not answer".

**The local run is evidence for the script and the route list. It is no evidence for GAP-37 or
ISO-6.**

It can show:

- **The script discriminates against the real application binaries.** W-R, W-X, F-1 to F-4,
  S-1 to S-5 and C pass on the correct stack. R-3 (swapped entries) and R-6 (a reachable public
  API) fail as they should.
- **The script's inputs are right.** X-1 proves the route list is every admin endpoint. T-13
  proves it holds no form route.
- **The applications behave as ISO-4 and ISO-5 intend, behind two host names:**
  - the admin API answers `studio.localhost` and refuses `digitalhub.localhost` (S-2, S-4);
  - the public API answers only the two forms (F-3, F-4);
  - the Studio host serves no form (S-5);
  - the full path works end to end on `_E2e` (R-7).

It cannot show these, and part 1 records them as such (3.3 table):

- **Pass by construction:** W-H and W-E. `serve-built.mjs` ignores `Host`.
- **Stand-in only:**
  - B and R-5, against the TCP gate, which is not IIS `ipSecurity` or a security group;
  - `--layout shared` and both `accept` options, on unit-test stand-ins.
- **Absent:**
  - IIS, ARR and URL Rewrite; `serve-built.mjs` and `public-forms-proxy.mjs` are a model of
    `web.config`, not the thing GAP-37 tests;
  - HTTP.sys;
  - `https`, TLS and SNI;
  - real DNS;
  - Production mode for the admin API;
  - two machines and a network;
  - the build machine;
  - the public API's binding seen from outside.

So GAP-37, ISO-6 and the "build machine on the list" stay open for ISO-6b, Phase D (C-10).

## Conditions the developer must meet

**C-1. Sequence, with today's SHAs (ISO-4 C-10 and C-11).**

1. **Records commit first.** One commit, `ISO-6: Plan`, staging exactly
   `docs/changes/ISO-6/plan.md`, `plan-review.md` and `plan-approval.md`. It goes on
   `change/ISO-6` before c1, as ISO-4 did with `fa0ecfb`.
2. **c1 and c2 may start now.** They hold only new files outside ISO-4's 4.1, plus the
   `studio/tsconfig.node.json` `include` line. Run 5.0 step 1 first:
   - `git fetch origin`;
   - `git log --oneline -1 change/ISO-4`;
   - `git diff --name-only fa0ecfb change/ISO-4`, which today lists no 4.1 file except
     `docs/security-deployment.md`;
   - `gh pr list --state open --json number,files`.

   Quote each.
3. **Rebase before c3.** ISO-4's c4 exists (`fbe7c8d`), so C-11's first condition holds. Before
   c3, rebase onto `change/ISO-4`'s current head (`d679abc` today, or later), using
   `git rebase change/ISO-4 change/ISO-6`. Then record and quote `ISO6_BASE` from
   `git merge-base`, with its subject.
4. **If ISO-4 gains commits after that** (its tester or developer loops):
   - rebase again;
   - update `ISO6_BASE`;
   - re-run 5.2 checks 2 to 4 and 6 to 8 (X-1 included), under C-6.
5. **c6 waits for ISO-4's gate 2.** c6 is the `docs/security-deployment.md` edit.
   - It starts only after `docs/changes/ISO-4/delivery-approval.md` on `change/ISO-4` ends
     `Verdict: APPROVED`, or ISO-4 has merged.
   - Then follow 5.0 step 4: fetch, run `git diff --name-only <ISO6_BASE> change/ISO-4`, and
     stop if it lists `docs/security-deployment.md`.
   - Until then, report the wait. Do not work around it.
6. **Merge order (ISO-4 C-12).** ISO-4 merges first, and its M-e holds with run ids. Then ISO-6
   follows M-e as written: `git rebase --onto <S> <ISO6_BASE> change/ISO-6`. ISO-6 merges on a
   different day.
7. **Scope diff for gate 2.** Until ISO-4 merges, ISO-6's diff is `git diff <ISO6_BASE>...HEAD`,
   not `origin/rebuild/dotnet-platform...HEAD`, which would include ISO-4. `implementation.md`
   quotes it.

**C-2. Merge conditions stand.** M-a to M-e stand as in 5.3.

- M-b on the final rebased head is where X-1 meets any admin route merged by others in the
  meantime.
- The rollback order is ISO-6 first (plan section 8; ISO-4 C-10).

**C-3. R2-F1, X-1 and T-13 agree. Fold in exactly.**

- X-1 renders each template as `(RawText ?? "").Trim('/')`, as ISO-4's H-1 does. `/health`
  becomes `health`.
- X-1 sorts with `StringComparer.Ordinal`, by template and then by method. `admin-routes.json`
  is written in that order.
- T-13 checks the order by UTF-16 code-unit comparison (JavaScript `<` on strings). That is the
  same order as `Ordinal`.

**C-4. R2-F2 and R2-F3, as text.** In `deploy/README.md` (c5) and in the runbook section (c6):

- **The basis of `--website-405 accept`** is the anonymous 401 before routing, citing ISO-4's
  H-3 evidence. The empty-body check is named a stand-in check only.
- **Runbook row 4.** Any 400 on a W-R or W-X probe, with or without the host-filtering text, is
  to be read as a possible forward, and stops go-live.
- **Closing GAP-37 needs the owner** if ISO-6b closes it on a run with `--website-405 accept`:
  the owner's words and a D-NNN entry (P-7), not only ISO-6b's gate 1.
- **`--foreign-host-400 accept`** in ISO-6b needs its gate 1, with the site and binding list
  quoted.

The script's failure-reason text for a W-R or W-X 400 says "possible forward" whether or not the
host-filtering text is present. It names the host-filtering answer when the text is there. No
test count changes.

**C-5. R2-F4 and R2-F5, folded in without changing any count.** The counts stay 58 Vitest cases,
57 at c1, 181 on c2 and 182 on c4, over the Studio base.

1. **c1 stubs (R2-F4).**
   - Every name the test file imports is exported at c1: `parseArgs`, `runExposure`,
     `fillTemplate` (returning `""`), `startGate`, `simulationEnv`, `e2eResetSql` and
     `parseLauncherArgs`.
   - Both `.d.mts` files are in **c1**, not c2, so `npx tsc -b` passes on c1.
   - The `startGate` stub binds and resolves its port but forwards nothing.
2. **G-3 interface (R2-F5).** This is my choice, and the developer does not choose another.
   - The CLI stays `--listen <port> --target <port> --allow off|<address,...>`.
   - The exported `startGate({ listenPort, targetPort, allow, listenHost = "127.0.0.1", targetHost = "127.0.0.1" })`
     rejects before listening when `listenHost` or `targetHost` is anything other than
     `127.0.0.1`.
   - G-3 is one case. It asserts the rejection for `listenHost: "0.0.0.0"` and for
     `targetHost: "10.0.0.1"`, and that each call rejects without returning a port.
   - The c1 stub binds `127.0.0.1` whatever `listenHost` it is given, so the red run never opens
     a listener on `0.0.0.0`.
3. **T-16 (R2-F5).** W-E and W-X are added as assertions inside the two existing cases. No case
   is added.
   - The stand-in answers requests with no `Host` with the same 400 page.
   - Case a also asserts that the W-E probes fail and name the host-filtering text.
   - Case b also asserts that both W-E probes passed with 400, and that every W-X probe still
     got 404.
4. **`--foreign-host-400` everywhere the other two options are named (R2-F5).** That is
   `deploy/README.md`, runbook step 3, and the coverage row in `implementation.md`.
5. **Cost per run (R2-F5).** Under `--layout shared`, W-H's `GET /api/v1/build/content` also
   reaches the admin API's limit. On a Studio entry from before ISO-4, S-5's contact POST reaches
   the old handler's limiter. State both in `deploy/README.md` and the runbook.
6. **Accepted as left (R2-F5), with the correct reading recorded here.** The developer follows
   these readings, and does not edit `plan.md`.
   - The revision log's "two option-value cases": 5.1 is right, with three cases and 16 in all.
   - `Program.cs:229-230` is ISO-4's `5a965d0` numbering. At `f3af2dc` it is `:242-243`.
   - ISO-4's round 2 records are committed (`2307e99`), not "uncommitted".

**C-6. Databases.** ISO-4's tester is live on `d679abc`. So:

- X-1 and the full admin suite (checks 7 and 8, on `DigitalHubContent_Test`) run only after the
  orchestrator confirms that no other session is writing `_Test`.
- R-1 to R-8, which drop and recreate `DigitalHubContent_E2e`, run only after the orchestrator
  confirms that no other session is using `_E2e`, and that 4261-4266 are free.
- Without the confirmation, each such check is NOT RUN, with the reason, and CI's M-b or M-a
  covers it.
- The local `dotnet-ef` tool works again: a stale user-level cache entry was cleared with the
  owner's approval on 3 December 2026, as the orchestrator relayed. If R-1 still fails at its
  migration stage, the developer reports the failure as it stands. The developer does not repair
  tools, caches or installs.
- Application Control blocks are reported the same way.
- No migration is added. The launcher applies only the existing ones, to `_E2e` only, with the
  elevated connection, as `start-api.ts` does.

**C-7. R-3 names the probes that cannot see a forward on IIS (TL-3 carry).** R-3 sends the W
probes to the Studio entry. There, `vite preview` answers every path outside `/api` and `/media`
itself, and only those two prefixes reach the admin API. So:

- In `implementation.md`, quote R-3's list of failed probes, with each status.
- Name every W-R and W-X probe under `/api` or `/media` that is **not** on that list. The admin
  API answered those with a website-shaped 404. If IIS `Replace` behaves as documented, those
  probes could not detect a forward.
- List the probes outside `/api` and `/media` separately, labelled "answered by Vite, not the
  admin API".
- Name any R-3 failure whose status is 405. If there is none, say so. This measures TL-3's basis
  for `--website-405 accept` (the anonymous 401 before routing) across every admin route, not
  only H-3's two paths.
- The lists are carried to ISO-6b as a finding to plan for. Nothing is fixed here.

**C-8. TL-1 wording.** `deploy/README.md` and the launcher's usage text state all of these:

- the simulation is an end-to-end-class run that resets and owns `DigitalHubContent_E2e` on every
  start;
- it must not run while any end-to-end run is in progress;
- it is **not** the manual-review environment, which stays on `DigitalHubContent_Studio`;
- anything entered in it is lost at the next start or the next end-to-end run.

The developer's runs are its own: the developer starts the simulation only for R-1 to R-8, under
C-6, and stops what it started (R-8). Whether the owner starts it later is the owner's choice.

**C-9. Hand-offs written down.** `implementation.md` and the draft pull-request description carry:

- the TL-2 regeneration rule for `admin-routes.json`;
- that GAP-23 extends or replaces it (4.2);
- F-ISO6-1 and F-ISO6-2 as proposed follow-ups;
- F-ISO4-1 still open;
- the C-7 list.

**C-10. Honesty against GAP-37.**

- Nothing in part 1 says, or implies, that GAP-37, ISO-6, the allow-list or "the build machine on
  the list" is met or "partly met".
- The pull-request title and body close nothing. They say "part 1", and they state the live run
  as open for ISO-6b, Phase D.
- The coverage table keeps the "Moved: ISO-6b" rows exactly as planned.
- R-5 is labelled a stand-in.

**C-11. GAP-23 watch.** GAP-23 (the Wave 3 route list) is ordered after ISO-4, in parallel with
this change. Before c3 and before c6, run `git branch -a` and
`gh pr list --state open --json number,files`.

- If a GAP-23 branch or pull request adds a route-list file, or touches `deploy/` or
  `ExposureRouteListTests.cs`, stop and report to gate 1.
- Today there is none.

**C-12. The rest of the plan stands.**

- **Scope.** Exactly 4.1 and 4.2. `studio/e2e/**`, `website/**` and `api/src/**` are unchanged.
  `env.ts` is imported only. `serve-built.mjs` and `public-forms-proxy.mjs` are run only.
- **Red first (B-6, P-4).** The order is records, c1 (red, with stubs), c2, rebase, c3 (red X-1
  and T-13), c4, c5, c6. Each red test fails on its own assertion, per the 5.0 table. Any other
  state is a stop.
- **Commits (B-4).**
  - Subjects start `ISO-6:` and are imperative.
  - Each body says why.
  - Each commit carries the attribution trailer.
  - Paths are staged exactly (B-5).
- **Release.** .NET runs in Release.
- **Ports and processes.** Ports are 4261-4266, and port 0 in the tests. Stop only your own PIDs.
- **Secrets and addresses.** No secret is printed. No address is written into any template.
- **CI-dependent rows.** Coverage rows that depend on CI stay "Pending CI" until the head's run
  ids are quoted.

## Reviewer's Minors

| Minor | Ruling |
|---|---|
| R2-F1 | Must fold: C-3. Without it c4 cannot be green |
| R2-F2 | Must fold: C-4, and TL-3's basis |
| R2-F3 | Must fold: C-4 |
| R2-F4 | Must fold: C-5.1. Without it the c1 table cannot hold |
| R2-F5 | Fold: the G-3 interface, T-16 W-E and W-X, `--foreign-host-400` in the docs, the cost per run (C-5.2 to C-5.5). Accept as left, with the reading in C-5.6: the revision-log count, the line-number tree, "uncommitted" |

## Correction to ISO-4's gate 1 record

ISO-4's `plan-approval.md` Round 2, "ISO-6", says "no ISO-6 probe POSTs to `/api/v1/public/*` on
the Studio host". With S-5 that premise is now stale. Its conclusion still holds ("this ruling
needs no change in ISO-6"), because:

- S-5 is anonymous;
- S-5 accepts ISO-4's whole anonymous range: 401, or 404 or 405 with no form answer (T-18).

No ISO-4 condition changes. ISO-4's file is not edited by this gate.

## Open items, none blocking part 1

- O-13 (allow-list), D1 (host names) and O-10 (staging) belong to the owner, for ISO-6b.
- O-step 3 is the owner's step, if R-1 reports the `dh_public_forms` login missing.
- ISO-6b's live runs, closing GAP-37 and ISO-6, and the C-7 list.
- After gate 2: the owner's confirmation to push, and the squash-merge.

This approval is a role in the pipeline. It is not the owner's confirmation that `AGENTS.md`
requires, and it is not an owner decision.

Verdict: APPROVED
