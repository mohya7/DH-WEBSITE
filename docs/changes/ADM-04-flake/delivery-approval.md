# ADM-04-flake: delivery approval (gate 2)

Tech lead, gate 2, 22 November 2026, against `plan.md` round 2, `plan-approval.md`
(`Verdict: APPROVED`, conditions 1 to 8), `implementation.md` round 1 and `test-report.md`
round 1 (`Verdict: APPROVED`, one Minor). Head `b66dfff` on `change/ADM-04-flake`; the code
is `50ee299`. I am not the owner. This approval moves the change to the owner. It is not the
owner's confirmation that `AGENTS.md` requires before the push, and it decides nothing for
the owner (P-7). I changed no file except this one.

## Decision

Approved for the owner. The diff is the approved plan and nothing else. The red commit comes
before the fix. The tester's evidence is real, and I re-ran the class suite myself. The four
deviations do not weaken anything. Tester Minor 1 is not a defect in this delivery, so it
does not go back to the developer. It goes to a recorded follow-up, and the owner decides
whether it also needs a register entry (see "Where Minor 1 goes").

## What I verified myself

| Check | Command | Result |
| --- | --- | --- |
| Base has not moved | `git fetch`; `git merge-base HEAD origin/rebuild/dotnet-platform` | `3b31f96bfca8...`, which is still the tip of `origin/rebuild/dotnet-platform` (ADM-12e, #81) |
| Merges cleanly | `git merge-tree --write-tree origin/rebuild/dotnet-platform HEAD` | exit 0, tree `5c16570`, no conflict |
| Scope | `git diff --stat origin/rebuild/dotnet-platform...HEAD` | `UserRoleConcurrencyTests.cs` (294 lines) and four `docs/changes/ADM-04-flake/` files; `5 files changed, 1761 insertions(+), 18 deletions(-)` |
| Nothing outside the scope | `git diff --exit-code origin/rebuild/dotnet-platform...HEAD -- api/src studio website .github` | exit 0, no output |
| No other branch touches these files | `git diff --name-only` of every remote branch against the base, filtered for `UserRoleConcurrencyTests` or `UserAccessStore` | Only `change/ADM-04` (merged as `bf87bc3`), `change/ADM-04-wip`, `change/ADM-04-red-t17` and `diag/ADM-04-t17-red`, from 12 to 19 November. All are superseded, as at gate 1 |
| Diff matches the plan | Read the whole diff of `UserRoleConcurrencyTests.cs` | `Complete(reason)` under `_sync`, so only the call that completes the arm records the reason. The cap path records `cap` only for its own generation, and is never reclassified (condition 2). `NonQueryExecutedAsync` counts only while armed (condition 1). `TryReleaseForWaiter` needs one read held, two lock calls started and exactly one returned, and 250 ms since the second started. The settle timer is bound to its generation, and `Disarm` also bumps the generation. The guard is `SecondLockCallAt + WaiterSettle + GuardMargin <= HeldAt + GateCap`. `GateCap`, `LockTimeoutMilliseconds` and the line 59 assertion are unchanged, and no `Assert` is removed or changed (P-6) |
| Failing test first (P-4, B-6 order) | `git log --format='%h %s%n%b' origin/rebuild/dotnet-platform..HEAD` | `ada215e` (guard, red) comes before `50ee299` (fix), then `b66dfff` (records). This is not a security fix, but the order is kept |
| B-4 | Same log | All four subjects start with `ADM-04-flake:` and are imperative. Each code commit's body says why. All four end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` |
| Mutation C's 403 explained | `UserAccessStore.cs`, `ChangeRoleAsync` | Step 7 (line 80) reads the acting admin fresh with `EnsureActorAsync`, inside the lock. So with the lock moved after the target read, the second request still gets 403. The tester's reading is right |
| Database free before my run | `tasklist /FI "IMAGENAME eq testhost.exe"` | PID 3644 was running: `dh-platform-claude-log-forging-test`'s API tests, started 14:13:43, using CPU (111.9 s to 120.4 s in 20 s). I did not stop it. I waited until no testhost was left (14:16:44), and checked again before each run |
| Build | `dotnet build DigitalHub.slnx -c Release` (in `api/`) | exit 0, `0 Error(s)` |
| Class suite, 3 runs at `b66dfff` | `dotnet test tests/DigitalHub.Api.Tests/DigitalHub.Api.Tests.csproj -c Release --no-build --filter "FullyQualifiedName~UserRoleConcurrencyTests" --logger "console;verbosity=detailed"`, logs in my scratchpad (`techlead-adm04-flake\run-1..3.log`) | Exits `0 0 0`, `Total tests: 2, Passed: 2` each time. T15 `released: waiter, held 364 ms` / `418 ms` / `507 ms`, answered 200 and 403. T16 `released: manual`, then 403 |
| Worktree clean apart from the records | `git status --porcelain` | Only `?? docs/changes/ADM-04-flake/test-report.md` (and now this file) |

I did not re-run the full API suite, the Public API suite or the mutations. The tester ran
them on a detached checkout, with exit codes and output on disk (checks 1 to 7). The class
suite I ran is the fastest suite that covers the change.

## The developer's deviations, and the tester's view of each

| # | Deviation | Tester | My judgement |
| --- | --- | --- | --- |
| 1 | The base full API suite failed 9 tests once on unmodified code (`SchemaFormatTests` 401s, `ListPagingTests` page count, `BuildContentTests` 500), then passed 602 of 602 | Accepted. Not caused by this change | **Agree.** At that point `git diff --exit-code 3b31f96 -- api` exited 0, and none of the 9 touches users, roles or the gate. The developer and the tester both got 602 of 602 at the fix. Shared-database interference is plausible: today I found another agent's API suite on `DigitalHubContent_Test` (PID 3644). It is still not established, and it was reported, not hidden |
| 2 | Red run 2 at `ada215e` hit the real 503 with no injected delay, so it never reached the guard | Accepted. It is the base behaviour and the flake itself; the tester's 3 red runs all failed at the guard | **Agree.** Red is red at the base. The guard is shown red at the guard in 5 of 6 runs (developer 1 and 3, tester 1 to 3). This run also gives the evidence plan 2.4 lacked: 4.47 s of the holder's own work after a 2 s `cap` release |
| 3 | A2 (3.5 s delay at the fix) passed 5 of 6, not 3 of 3 | Reproduced 5 of 6. The gate released by `waiter` every time; the 503s came from 1.3 s and 3.9 s of the holder's own work. Recorded as Minor 1 | **Agree.** The gate's half of A2 holds in all 12 runs. The plan's claim that A2 is deterministic rested on about 0.1 s of holder work, and that is not true on this machine. The tester's extra mutation D (settle timer never fires: red 3 of 3 at the guard, `cap`, about 2 s) shows that condition 2 does what I meant it to do |
| 4 | Mutation C (reads before the lock) gave 200 and 403, not two 200s; T15 failed at its `Matched == 1` assertion | Accepted. The plan's prediction was wrong, and the protection is kept | **Agree,** checked in the code (table above). T15 is red 3 of 3, with `Matched 2`, `released: pair`, and no lock call before the release |
| - | Placement: `WaiterSettle` is declared in commit 1, because the commit 1 guard uses it | Not raised | **Agree.** Without it, commit 1 does not compile. The gate does not use it until commit 2 |

The tester's observation (the unconditional `Disarm()` after a hold would disarm a newer arm)
is base behaviour, and it cannot happen in the current tests. It is not a finding, and I
record no follow-up for it.

## Where Minor 1 goes

Tester Minor 1: on this machine the lock holder's own work sometimes stalls for 3 to 4 s.
That leaves a thin local margin, and A2 is not deterministic.

**It does not go back to the developer.** The delivered code does what the plan says, and
the plan states this residual (sections 2.4, 9 and 10). The fix makes things strictly
better. Fix run 1 had 4.03 s of holder work and passed with about 0.7 s to spare; the base's
2 s hold would have turned that run into a 503. Nothing in the test could absorb a stall
longer than about 4.75 s without weakening it or changing the 5 s timeout. A weaker test is
P-6, and a timeout change needs the owner (P-7).

**It becomes a recorded follow-up, ADM-04-stall** (proposed id): "Find where the users-lock
holder loses 3 to 4 s on the local machine". The cause is not established. The tester's
20-run probe caught no stall, and CI has never shown one. The new timeline lines (`released:`
and `sp_getapplock returned`) now show whether a failure is the gate or the holder. The
follow-up needs an owner request before it runs, like ADM-04-flake did. If the stall turns
out to be in the product, the 5 s timeout question goes to the owner as plan section 9 says.

**A D-NNN entry is for the owner to decide, and it does not hold up this pull request.** The
G3 checklist says that a Minor that is not fixed becomes a D-NNN entry. The register
(`docs/deferred-items.md`, lines 3-4) says that an entry exists only once the owner has
decided it. Only the owner can write that decision, so I do not. I also do not think the
entry is needed. This pull request waives no rule and leaves no defect in the product. The
Minor is about a slow local machine whose cause is unknown, and the precedent for a test
flake of this kind is a follow-up (ADM-12e to ADM-04-flake). If the owner wants an entry,
it is added the way GAP-11c's were: after the owner's words, at the merge or in its own
change. Until the owner decides, the Governance box for `docs/deferred-items.md` stays
open.

## Open items before the merge

1. **Commit the records.** `test-report.md` and this file are not committed. They go on
   `change/ADM-04-flake` as their own records commit, staged by exact path (B-5), with the
   `ADM-04-flake:` prefix and the attribution trailer, before the push.
2. **The owner's confirmation** to push the branch and open the pull request. No agent
   merges.
3. **CI on the final head.** All of these must be green, with run ids quoted:
   - `api`: "Integration tests (Release)", with T15's TRX StdOut showing `released: waiter`,
     and "Public API integration tests (Release)";
   - `studio`, which is the end-to-end evidence (local e2e is NOT RUN, because the local
     harness is broken);
   - `website`, `section-compare`, `screenshot-parity` and `website-browser`;
   - `security.yml`, including gitleaks, which was NOT RUN locally because it is not
     installed;
   - `workflow-lint.yml`.
4. **Owner's call on Minor 1:** follow-up only, or a D-NNN entry as well.
5. **A re-run after the merge:** CI, Security and Workflow lint on `rebuild/dotnet-platform`.

## Definition of Done: which boxes can be ticked

| Box | Now | Why |
| --- | --- | --- |
| Requirement and acceptance criteria stated and met | Yes | Plan section 1 criteria. Root cause shown (red at the guard, `cap`, about 2 s); flake gone within the stated headroom; Shared and reads-before-lock mutations red; nothing weakened |
| Code follows the engineering standards | Yes | One test file. Shared state is read under `_sync`, and the comments describe the code |
| No new prohibited constructs | Yes | Test-only; no data access or config read outside its layer |
| Every new or changed route has a guard | Yes (N/A) | No route changes |
| Tests exist for the changed behaviour; coverage; security regression test | Yes | The guard in T15 is the regression test. Not a security fix |
| PR checks green on the final head | **Open** | Nothing is pushed |
| Independent code review run, findings fixed or accepted | Yes | Plan review (two rounds), the tester's diff review (check 8), and my own diff read. Findings are listed under "Review findings accepted" |
| Reviewed by someone other than the author, or the approver's review recorded | Yes | Tester and tech lead are separate agents from the developer, and this file records the approver's review. The owner's own review of the pull request is still to come |
| Rollback understood | Yes | Revert the pull request; test-only |
| Deployment note | Yes | Nothing deploys before Phase D. The owner squash-merges, and CI, Security and Workflow lint run again after the merge |
| Governance: `docs/deferred-items.md` | **Open** | Open until the owner decides on Minor 1 (above) |

## Draft pull request description

Title: ADM-04-flake: Let the demotion race gate go once the second request waits on the lock

```markdown
## What and why

Closes follow-up **ADM-04-flake** (recorded in `docs/changes/ADM-12e/delivery-approval.md`):
"Make the two-admins demotion test robust to a slow users lock ... Decide whether the test or
the lock timeout is at fault."

The fault is in the test, not in the lock. When the code was correct, T15's gate
(`UserRoleConcurrencyTests.Two_admins_demoting_each_other_at_once_leave_one_admin`) held the
first request's roles read for its full 2 s cap on every run. It was waiting for a second
read that could not come, because the second request is blocked in `sp_getapplock`. So the
test used 2 s of the waiter's 5 s lock budget itself, and on a loaded machine T15 turned
into 503 `users_busy`.

The gate now lets the held read go 250 ms after the second users-lock call has started, as
long as that call has not returned and the first one's has: this shows the second request is
waiting on the lock. A lock that does not serialise returns both calls at once, so it keeps
the full 2 s window, and T15 still fails on it. T15 gains a guard: when the second lock call
started early enough to tell, the read must have been released by the waiter, not the cap.

## Scope and boundaries

- Changed: `api/tests/DigitalHub.Api.Tests/UserRoleConcurrencyTests.cs` only, and the
  records in `docs/changes/ADM-04-flake/`.
- Not touched: all of `api/src`, including `UserAccessStore.cs` (the 5 s lock timeout and the
  503 `users_busy` answer are unchanged), T9, T16's logic, `RedirectConcurrencyTests.cs` (it
  has the same always-full-cap pattern but has not failed; noted in plan section 10),
  error-pages files, `studio/`, `website/`, workflows, lockfiles and migrations.
- Commits: `ada215e` adds the guard and is red; `50ee299` is the fix; then the records.

## Security impact

None. The change is test-only: no route, policy, data, login, secret, configuration,
workflow or dependency changes. T15 still fails on a users lock that does not serialise
(mutation: `@LockMode = N'Shared'`, red 3 of 3 for both the developer and the tester), so
ADM-04's race protection is still proved. The tests still run as the restricted application
login against `DigitalHubContent_Test`.

## Tests and evidence

All runs were local, in Release, on `DigitalHubContent_Test`, with a testhost check before
each run. Details are in `docs/changes/ADM-04-flake/implementation.md` and `test-report.md`.

- Red first, at `ada215e`, class filter: tester exits `1 1 1`, all at the guard:
  `Expected the held read to be let go by the waiter, not 'cap': held 2012 ms ... at the release 2 started, 1 finished.`
- Fix, at `50ee299`, class filter: tester 22 of 22 exit 0; developer 20 of 20 and 1. Every
  run reads `released: waiter`, held 0.37 to 0.63 s. Tech lead, at `b66dfff`: exits `0 0 0`,
  `Passed: 2`, `released: waiter, held 364 / 418 / 507 ms`.
- The flake reproduced and gone, with a 3.5 s delay inside the lock:
  - at the base behaviour: 503, 3 of 3;
  - at the fix: 5 of 6 pass for both the developer and the tester. Every run released by
    `waiter`. The one 503 in each set came from the holder's own extra 1.3 s or 3.9 s (see
    "Review findings accepted").
- With a 5.5 s delay at the fix: 503, 3 of 3, as designed. The limit is now the product's own
  timeout.
- Mutations at the fix:
  - Shared lock: red 3 of 3, two 200s, `Matched 2`, `released: pair`;
  - reads before the lock: red 3 of 3 at `Matched == 1`;
  - settle timer disabled (tester): red 3 of 3 at the guard, `cap`.
- Full API suite at `50ee299`: `Passed: 602, Total: 602` (tester once, developer twice),
  equal to the base count.
- Public API suite: `Passed: 102, Total: 102`.
- Security:
  - `npm audit --audit-level=high`: website 0 high (1 moderate), Studio 0;
  - audit gates: website, Studio and .NET each report 0 new;
  - Semgrep: 1 known finding, 0 new;
  - gitleaks: NOT RUN locally (not installed), covered by `security.yml`.
- End-to-end locally: NOT RUN, because the local harness is broken. CI job `studio` covers it.
- CI on this head: <run ids to be quoted>. Job `api` must show T15's TRX StdOut with
  `released: waiter`.

## Owner decisions

- The owner's request to run this follow-up: "run change admin-04-flake" (22 November 2026,
  relayed by the coordinating agent as the owner's exact words).
- No exception or behaviour change is asked for. The lock timeout does not change.
- Open for the owner: whether tester Minor 1 (below) also needs a `docs/deferred-items.md`
  entry, or only the follow-up.

## Definition of Done

- [x] Requirement and acceptance criteria are stated and met (criteria that only a deploy can prove are named as such)
- [x] Code follows the engineering standards (layout, naming, size, error handling, no prohibited patterns)
- [x] No new prohibited constructs in touched code (untyped values, data access outside its layer, config reads outside the config module, direct network calls outside the API client)
- [x] Every new or changed route has a guard and, when it carries a record id, a record scope (no route changes)
- [x] Tests exist for the behaviour changed; changed-line coverage meets the gate; every security fix has a regression test (the T15 guard; not a security fix)
- [ ] PR checks are green on the final head (run IDs quoted)
- [x] Independent code review was run and its findings are fixed or explicitly accepted below
- [x] Reviewed by someone other than the author, or the approver's review is recorded and the AI governance rules were followed
- [x] Rollback is understood (normally: revert this PR; schema or data changes state their own rollback)
- [x] Deployment note: nothing deploys before Phase D. The owner squash-merges into rebuild/dotnet-platform, and CI, Security and Workflow lint run again after the merge.

## Review findings accepted

- Tester Minor 1: the lock holder's own work sometimes stalls for 3 to 4 s on the local
  machine, so the local margin is thin, and the 3.5 s delay check passed 5 of 6.
  - Not a defect in this change. The gate released correctly in every run.
  - The fix makes things strictly better: a 4.03 s stall that would have been a 503 before
    now passes.
  - A stall over about 4.75 s still gives 503, which is the product's designed answer.
  - Recorded as follow-up ADM-04-stall. The cause is not established, and CI has never
    shown it.
- Plan review round 2, Minors 1 and 2: settled at gate 1 (conditions 1 and 2) and
  implemented. A cap release is never relabelled `waiter`, so the guard catches a broken
  settle timer (tester's mutation D).
- Plan deviations, all reported: a one-off unrelated base suite failure, then 602 of 602;
  one red run that hit the real 503; the 3.5 s delay check passing 5 of 6; the
  reads-before-lock mutation failing at `Matched` rather than with two 200s. Each is judged
  in `docs/changes/ADM-04-flake/delivery-approval.md`.

## Governance

- [x] `AGENTS.md` coverage table or phase document updated (not needed: no phase item changes; records in `docs/changes/ADM-04-flake/`)
- [ ] `docs/deferred-items.md` updated for any exception (no exception is taken; open for the owner's call on Minor 1)
- [x] Documentation updated (the test's coupling comment and gate summary)

## Follow-ups (not in this pull request)

- **ADM-04-stall**: find where the users-lock holder loses 3 to 4 s on the local machine.
  The timeline's `released:` and `sp_getapplock returned` lines now show it. Needs an owner
  request before it runs.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
```

Verdict: APPROVED
