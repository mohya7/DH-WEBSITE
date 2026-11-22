# ADM-04-flake: plan approval (gate 1)

Tech lead, gate 1, 22 November 2026, against `plan.md` round 2 and `plan-review.md`
round 2 (`Verdict: APPROVED`, two Minors), on `change/ADM-04-flake` at `3b31f96`. I am not
the owner. This approval moves the change to the developer. It is not the owner's
confirmation that `AGENTS.md` requires before the push, and it decides nothing for the
owner (P-7). I changed no file except this one.

## Decision

Approved, with the conditions below. Both of the reviewer's Minors are settled here as
conditions, so the developer has one reading of the plan to follow.

## What I checked myself

| Check | Command or source | Result |
| --- | --- | --- |
| Base | `git rev-parse origin/rebuild/dotnet-platform HEAD` after `git fetch` | Both `3b31f96b...`. The branch has no commit yet; `git status --short` shows only `docs/changes/ADM-04-flake/` |
| The follow-up exists and waits for an owner request | `docs/changes/ADM-12e/delivery-approval.md:48` and "Follow-ups" (lines 325-331) | Quoted correctly in plan section 1: "Decide whether the test or the lock timeout is at fault. Needs an owner request before it runs." |
| Root cause in the gate | `UserRoleConcurrencyTests.cs`, `ReaderExecutingAsync` | In default mode the held read is released only when `_held >= 2` or at `Task.Delay(cap)`. At green the waiter is inside `sp_getapplock`, so no second read can come, and the 2 s cap is spent every run. Plan 2.3 is right |
| Lock and timeout | `UserAccessStore.cs:33-34`, `TakeUsersLockAsync` (lines 205-210) | `@LockMode = N'Exclusive'`, `@LockTimeout = 5000`, result through an output parameter, so a timeout returns normally and `NonQueryExecutedAsync` will see it |
| Gate state after disarm | `Disarm()` sets `_ids = null`; `NonQueryExecutingAsync` records only while `_ids is not null` | Confirms the reviewer's round 2 Minor 1 (see condition 1) |
| Tests cannot run beside T15 | `ApiFactory.cs:13` | `DisableParallelization = true` |
| Conflicts with open work | `gh pr list --state open`; `git diff --name-only` of every remote branch against the base, filtered for `UserRoleConcurrency` or `UserAccessStore` | Open PRs: #82 GAP-05 (`ci.yml`, `website/`, `docs/deferred-items.md`, its own records) and #60 diag (do not merge). Neither touches this file. The only branches touching it are `change/ADM-04` (merged as `bf87bc3`), `change/ADM-04-wip`, `change/ADM-04-red-t17` and `diag/ADM-04-t17-red`, all from 12-19 November, all superseded by the merge. No conflict |

## Reasons

- **Right change.** The fault is the test's own 2 s hold inside a 5 s lock budget. The
  fix stays in one test file, keeps `GateCap`, `LockTimeoutMilliseconds`, the line 59
  assertion and every existing T15 and T16 assertion, and adds a guard. Nothing is
  weakened, retried, skipped or accepted as 503 (P-6). Leaving the product's 5 s timeout
  alone is right: changing it would be a behaviour change for the owner (P-7), and the
  evidence (about 0.1 s of real work) does not support asking.
- **T15 keeps its power.** The round 2 design releases early only while exactly one of two
  started lock calls has returned, so a lock that does not serialise keeps the 2 s pair
  window. Mutations 5.3 B (Shared) and 5.3 C (reads before the lock) are planned, at
  commit 2, 3 runs each.
- **Honest about what it buys.** The plan says plainly that the ADM-12e run would have
  passed by only about 0.25 s, and that a longer stall still gives the product's designed
  503. I accept that: it removes the test's own share of the failure, and the new
  timeline lines make the next failure, if any, diagnosable.
- **Order.** Track G3, slot 2, as a follow-up of the ADM-04 blocker (batch G3-1). Slot 1
  holds GAP-05 (#82, G1); slot 2 has nothing open. Wave 0 is behind us on the base, and
  ISO-4/ISO-5 ordering does not apply. One topic (B-8).
- **Failing test first.** Commit 1 adds the guard and the records, red every run at the
  base behaviour (5.1); commit 2 is the fix. Not a security fix, but B-6's order is kept.
- **Risk.** Test-only; rollback is a revert. The temporary `api/src` edits are restored and
  checked with `git diff --exit-code`.

## Owner decisions

None is needed: no exception, no behaviour change, no timeout change.

The owner's request that lets the follow-up run is "run change admin-04-flake", relayed by
the coordinating agent on 22 November 2026 as the owner's exact words. Neither the
architect nor I have seen it at its source, and the words say "admin-04-flake" where the
follow-up's id is ADM-04-flake; I read them as that follow-up, as the coordinator states.
The pipeline still stops after gate 2 for the owner's own confirmation before any push.

## Conditions for the developer

1. **Finished lock calls are counted only while armed (reviewer Minor 1).** Follow plan
   3.1 part 1 as written: started and finished lock calls are recorded only while the gate
   is armed, as today's `LockCalls`. The release decision depends only on the counts while
   armed. So in 5.1 and 5.4, read the expectation as: the guard's message reports the
   counts as they stood at the release (2 started, 1 finished at green and at the commit 1
   red); `LockCallsFinished` read after the race may be 1; and the waiter's return gets no
   "granted or refused" line, because it returns after the disarm. Say this in
   `implementation.md`. Do not report a 1 as a fault, and do not extend counting past the
   disarm.
2. **Do not reclassify a cap release as `waiter` (reviewer Minor 2).** I do not take the
   reviewer's first option. If the cap path called `TryReleaseForWaiter()` first, a release
   held for the full 2 s would be recorded as `waiter`, and the guard could no longer catch
   a fix whose settle timer never fires: the hold would be back to the full cap, and the
   guard would still pass. That would weaken the regression test (P-6). Keep the cap path
   as `Complete("cap")`. Record the residual instead, in `implementation.md` under risks:
   if the thread pool is starved for more than about 750 ms, the cap can win the race with
   a due waiter release, and the guard goes red with reason `cap` and a hold of about
   2000 ms. The guard's message (reason, hold, both lock-call times, counts) makes that case
   recognisable. If it occurs in any run, report it as found.
3. **Scope.** Only `api/tests/DigitalHub.Api.Tests/UserRoleConcurrencyTests.cs` and
   `docs/changes/ADM-04-flake/*` are committed. No error-pages file (`ErrorPagePublishTests.cs`
   or the error-pages store and screen), nothing in `api/src`, `studio`, `website` or
   `.github`. Every temporary edit in 5.3 is restored and checked as the plan says.
4. **Order of commits.** Run the 20-run base loop before commit 1, behind
   `git diff --exit-code 3b31f96 -- api` (exit 0). Commit 1 is the guard and the records,
   shown red 3 of 3 with reason `cap`; commit 2 is the fix. Subjects as in 5.2, bodies say
   why, and each ends with the attribution trailer (B-4).
5. **Database.** Before every run, `tasklist /FI "IMAGENAME eq testhost.exe"`. If another
   agent's testhost is running, wait; never stop it. Only `DigitalHubContent_Test`,
   Release only.
6. **Shared-lock mutation.** If any of the three 5.3 B runs is green, report it as found,
   as the reviewer's caveat says, and stop; do not explain it away or adjust the gate.
7. **End-to-end.** Local e2e is NOT RUN (the local harness is broken). Write it so in
   `implementation.md`, with CI job `studio` as the evidence to come.
8. **Evidence.** Quote every command with its exit code and the relevant lines (P-8). Logs
   stay in the session scratchpad, never in the worktree.

## Reviewer Minors accepted

| Minor | Settled how |
| --- | --- |
| Round 2, Minor 1: `LockCallsFinished` is counted only while armed, but 5.1 expects 2 at the assertion | Condition 1: the design (counted while armed) stands; the expectation is read as the counts at the release |
| Round 2, Minor 2: a heavy stall can let the cap fire before the waiter release | Condition 2: accepted as a stated residual risk, not fixed by reclassifying the cap path, because that would hide a broken settle timer |

Round 1's Major and five Minors are closed by plan round 2, as the reviewer checked.

## Open for gate 2

- CI on the final head (`api` with T15's TRX timeline showing `released: waiter`, `studio`
  for e2e, and the other jobs) is the e2e evidence and can only be checked after the owner
  confirms the push.

Verdict: APPROVED
