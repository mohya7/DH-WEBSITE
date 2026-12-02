# ADM-04-flake: plan review

## Round 1

Reviewer: plan-reviewer, 22 November 2026, against `docs/changes/ADM-04-flake/plan.md`
(round 1) on `change/ADM-04-flake` at base `3b31f96`. I checked the plan against the code at
the base. I changed no file except this one.

### Findings, most severe first

#### Major 1: the waiter release shortens T15's window for a lock that does not serialise, and no mutation run checks it (sections 3.1 part 1, 10, 5.4)

**What is wrong.** At the base, T15 holds the first matching read for 2 s. Any defect that
lets both requests through the lock at once gives the second request's read 2 s to arrive.
It is then the second match, both reads are released together, and T15 goes red with two
200s. Examples of such a defect: `@LockMode = N'Shared'`, a lock owned by another
connection, or a lock released before the reads. Under the plan, a match that comes after
two noted lock calls is held for only `WaiterSettle` (250 ms). With a lock that does not
serialise, both `sp_getapplock` calls return at once, so both are noted. The first read is
then let go after 250 ms. If the second read comes later than that, the requests run one
after the other, give one 200 and one 403, with `Matched` 1, and T15 **passes on broken
code**. The window shrinks from 2000 ms to 250 ms. It is most likely to be missed under the
load this change is about: the ADM-12e run had 151 ms between the two lock requests, and
the holder stalled for seconds.

**Evidence.**
- `UserRoleConcurrencyTests.cs:459-471`. The gate notes a lock call in
  `NonQueryExecutingAsync`, before the command runs, whether or not the lock is granted.
  So "two lock calls noted" does not mean "the second request is waiting".
- T9 (`UserRoleAndReactivationTests.cs`, `A_role_change_waits_for_the_users_lock_and_then_refuses_as_busy`)
  holds the lock as Exclusive from the test. A product that asks for Shared still waits on
  it, so T9 passes. That leaves T15 as the only test that would catch a non-exclusive users
  lock.
- The risk table (section 10) analyses only the reads-before-lock mutation. Section 3.1
  says "No assertion depends on it" only about the settle's effect at green. Nowhere does
  the plan weigh this mutation. P-6: a test must not be weakened.

**What would satisfy me.** Either of these:
1. Release on the waiter only when the waiter really is waiting. For example, use
   `NonQueryExecutedAsync` to count completed lock calls, and release early only while
   fewer than two have completed (at green, the holder's call has completed and the
   waiter's has not). A lock that does not serialise then keeps the 2 s pair window it has
   today. This also gives the "waiter is blocked" signal that the rejected
   `sys.dm_tran_locks` alternative was meant to give, with no extra permission. Add it to
   3.2 if you choose otherwise.
2. Or show that the window is not shortened.

In both cases, add a second temporary mutation to section 10 and the coverage table, never
committed: `@LockMode = N'Shared'` in `UserAccessStore.UsersLockSql`. Run it at commit 2:
class filter, 3 runs. Expect T15 red with two 200s, `Matched` 2 and `released: pair`.
Restore with `git diff --exit-code -- src`, exit 0.

#### Minor 1: the guard can still give a new red when the second lock call comes late (sections 3.1 part 2, 10)

The guard requires `ReleaseReason == "waiter"` whenever `SecondLockCallAt < HeldAt + GateCap`.
Under the fix, a second lock call that comes after the match schedules the release for
`WaiterSettle` later. Say the second lock call comes between `HeldAt + 1.75 s` and
`HeldAt + 2 s`. The cap then fires first, the reason is `cap`, the guard's condition holds,
and T15 goes red with no fault. Section 10's row ("The guard applies only when the second
lock call came before the cap; otherwise the cap was the right release") misses this
250 ms band. It is rare, but this change exists to remove a timing red.

**To satisfy:** make the condition `SecondLockCallAt + WaiterSettle` comfortably before
`HeldAt + GateCap`, with a stated margin for timer jitter. Or define the expected reason
from which release was scheduled first. Then correct the risk row.

#### Minor 2: how the release reason is recorded, and the scheduled release's lifetime, are not specified (sections 3.1 parts 1 and 2, 4)

- `Release()` is `Disarm()` (line 431). The gate's own post-hold `Disarm()` (line 455) and
  the test's `finally` `Disarm()` (lines 86, 106) use the same path. As written, nothing
  tells `manual` apart from `cap`, or stops a later `Disarm()` from overwriting the reason
  that counts.
- The release on the second lock call is "scheduled" from `NonQueryExecutingAsync`.
  Suppose it reads `_released` when it fires, rather than the instance it was armed with.
  A late timer could then complete a later arm's completion source: the next warm-up, or
  T16's manual hold.

**To satisfy:** say in 3.1 that:
- the reason and `ReleasedAt` are set once, under `_sync`, by whichever release completes
  the completion source first;
- `Release()` gets its own path, which sets `manual`;
- the scheduled release captures its own arm, either the completion source instance or an
  arm generation, and does nothing if the gate has been re-armed.

#### Minor 3: the margin against the observed failure is not stated, and the reproduction delay is below the observed stall (sections 2.4, 3.1, 5.3)

From 2.1:
- The holder held the lock for at least 5.19 s.
- By the plan's own estimate, about 4.5 s of that was real work.
- After the fix, the waiter would have waited about 0.25 + 4.5 s = 4.75 s against 5 s.

So the ADM-12e run would pass by only a few hundred milliseconds. Section 5.3 shows the fix
with a 3.5 s delay, which is clearly below the observed stall. The plan does say that a
stall over about 4.7 s still gives 503 (sections 9 and 10). But the outcome paragraph and
the "gone after it" criterion read as if the observed failure is cured with room to spare.

**To satisfy:** state the margin against the observed figure in 2.4 or 3.1, and say in
5.3 why 3.5 s was chosen. No new run is needed. A row at the observed 4.5 s would itself
be marginal.

#### Minor 4: the 20-run loop is not exact (section 5.4)

- `> run-$i.log` writes into `api/` in the worktree. That contradicts "(Logs in the
  session scratchpad, not the worktree.)", and section 5.4's `git status --porcelain`
  check would then list the logs.
- The "before (at `3b31f96`)" 20 runs give no way to get the base build once commits
  exist. For example: run them before commit 1, or in a detached checkout.

**To satisfy:** give the exact redirect to an absolute scratchpad path, and say when or
where the base loop runs.

#### Minor 5: an inference is shown as a fact (section 2.1)

The table names 14.605 as the holder's ("B demotes A") lock request. The quoted lock lines
do not name a request. Pairing them by the 5.035 s wait is a fair inference, so label it as
one. The failed T15 took 12 s in all (`[12 s]`, `test-report.md:126`), against about 2.5 s
when healthy. That is further evidence of the machine stall in 2.4, and 2.4 could cite it.

### Checked and found sound

- **Fit.** The follow-up's text is quoted correctly: `delivery-approval.md:48` and lines
  325-331, "Make the two-admins demotion test robust to a slow users lock ... Decide whether
  the test or the lock timeout is at fault. Needs an owner request before it runs." The
  owner's request is quoted as relayed, and the plan says it has not seen it at its source.
  The `grep` for "flak\|users_busy" in the refinement plan, the audit and
  `deferred-items.md` returns nothing (exit 1), as claimed. The G3-1 exit line is quoted
  word for word (`refinement-plan-2026-10-28.md:225`).
- **Root cause, as far as the gate goes.** `ReaderExecutingAsync` (lines 433-457) releases
  only at a second match or at the cap. At green, the waiter is held in `sp_getapplock`, so
  no second match can come, and the hold is always the full 2 s. ADM-04's own trace
  (`docs/changes/ADM-04/plan.md`, "T15, traced", step 4) says the same. The CI timeline in
  `ADM-04/implementation.md:255` (49.886/49.892 lock, 49.896 match, 51.980 answer) shows
  2 s of hold plus about 90 ms of work.
- **Test versus timeout.** `UsersLockSql` is `@LockTimeout = 5000`
  (`UserAccessStore.cs:33-34`). Only `UserAccessStore` takes `digitalhub:admins` in
  `api/src`. The `SqlServer` collection has `DisableParallelization = true`
  (`ApiFactory.cs:13`). The only hosted service is `IdentitySeeder` (`Program.cs:83`). The
  waiter begins its transaction and takes the lock first (lines 50-52), so it holds no
  rows the holder needs. Leaving the timeout alone, and asking the owner nothing, is
  right: P-7, and the evidence does not justify a product change.
- **The reads-before-lock mutation is unaffected.** The reads come before either request's
  `sp_getapplock`, so the lock-call count is 0 when the pair release fires. The plan's
  reasoning in section 10 is correct, and it re-runs the mutation.
- **The guard fails today, every run.** At the base, the reason is always `cap`, and both
  lock calls come before the match (CI 49.886/49.892 vs 49.896), so the guard's condition
  holds and it is red every time. All of T15's earlier assertions pass. The guard is
  named, it is committed before the fix (commit 1, P-4, B-6), and it is red locally,
  deterministically.
- **The 5.3 reproduction.** A delay after the hold, inside the lock, at commit 1 gives
  2000 + 3500 + work > 5000, which is the ADM-12e 503 at T15's first assertion. At
  commit 2 it gives about 3850, so a pass. The 5500 row marks the new boundary. The delay
  is never committed, and is restored and checked with `git diff --exit-code` and
  `git status --porcelain`.
- **Gates.** No assertion, constant or guard is relaxed. `GateCap`, `LockTimeoutMilliseconds`
  and the assertion on line 59 stay as they are. There is no retry, skip or accepted 503.
  T16's manual mode is left alone.
- **Scope (B-8).** One file, `api/tests/DigitalHub.Api.Tests/UserRoleConcurrencyTests.cs`,
  last changed at `bf87bc3` (ADM-04). No error-pages file, nothing in `api/src`, `studio`,
  `website` or workflows. The scope check uses `git diff --exit-code ... -- api/src studio website .github`.
  `RedirectConcurrencyTests.RedirectReadGate` (lines 264-287, the same full-cap pattern) is
  recorded as an observation, not fixed here. That is correct.
- **Commands.** They run in Release, `dotnet build DigitalHub.slnx -c Release` (`api/DigitalHub.slnx`
  exists), against `DigitalHubContent_Test` only (`ApiFactory.ToTestCatalog`). There is a
  testhost check before each run, with no stopping another agent's process. Local e2e is
  marked NOT RUN, with CI job `studio` as the evidence. The job and step names match
  `.github/workflows/ci.yml` ("Integration tests (Release)", "Public API integration tests
  (Release)", `api-test-report`).
- **CI history.** `gh run list --workflow CI --limit 40` gives 35 success and 4 cancelled,
  with no failure, as claimed.
- **Security, migrations, rollback.** There is no route, policy, secret, dependency or
  migration. Rollback is a revert of one test file, and it is specific.
- **Owner decisions.** None is needed, and none is assumed.

Round 1 outcome: CHANGES NEEDED (Major 1). Superseded by round 2 below.

## Round 2

Reviewer: plan-reviewer, 22 November 2026, against `plan.md` round 2, which answers round 1
in section 12. The base is still `3b31f96`. I changed no file except this one.

### Findings, most severe first

#### Minor 1: "counted only while armed" contradicts what 5.1 expects of the finished count (sections 3.1 part 1, 5.1)

Section 3.1 part 1 counts finished lock calls "only while armed". At commit 1, the held
read reaches the cap, and the gate disarms (`_ids = null`, as at line 455 today) before
the holder commits. So the waiter's `sp_getapplock` returns after the disarm, and it is not
counted. At commit 2 the same happens after a `waiter` release. Yet 5.1 expects that "by
the time the assertion runs, both calls have finished (`LockCallsStarted` 2,
`LockCallsFinished` 2)". Under the stated rule, the property reads 1, and the waiter gets
no "granted or refused" line in the timeline.

This does not change when the gate releases, because the release only looks at the counts
while armed. It is still an expectation the developer cannot meet as written.

**To satisfy:** either
- count finished calls for the whole arm generation, not only until the disarm; or
- correct 5.1 (and the 5.4 timeline expectation if needed) to say that the counts are as
  they stood at the release, and that the waiter's return is not recorded after the
  disarm.

#### Minor 2: the guard still has a residual red if timer callbacks are late by more than 750 ms (sections 3.1 part 3, 10)

Under the guard's condition, the waiter release is due no later than `HeldAt + 1250 ms`,
and the cap fires at `HeldAt + 2000 ms`. Both are thread-pool timer callbacks. If the pool
is starved for more than about 750 ms, both callbacks can become ready together, and the
cap's `Complete("cap")` may run first. The guard is then red with no fault. That kind of
stall happens on the loaded machine this change is about. It is far rarer than the
original 503, and `GuardMargin` is sized for it, so it does not block.

**To satisfy:** one of these:
- have the cap path call `TryReleaseForWaiter()` before `Complete("cap")`, so a waiter
  condition that already holds at the cap is recorded as `waiter`;
- or add the residual to the guard's risk row in section 10.

### Checked and found sound

The coordinator asked for two checks in particular.

- **The early release needs exactly one of the two lock calls to have returned, plus the
  250 ms settle, and the Shared mutation turns T15 red (3.1 part 1, 2.7, 5.3 B).** Sound.
  I traced every order:
  - **CI order** (L1 start, L2 start, L1 returned, match). At the match, 2 started,
    1 finished and 1 held, so the gate arms the timer for the rest of the settle. When it
    fires, the counts are unchanged, because the waiter cannot return while the holder
    holds the lock. The release is `waiter`.
  - **Second call after the match.** The timer starts at L2's start and fires 250 ms
    later. The counts are 2 started and 1 finished, so the release is `waiter`.
  - **Shared mode.** L2 returns within milliseconds, so the counts are 2 started and
    2 finished at every check. The waiter path never fires, and B's read gives `pair`
    inside the 2 s window, as at the base. Round 1's Major 1 is closed.
  - **Under a stall.** The only way the window could shrink is if a call that does not
    wait still took more than 250 ms to return. The plan names this residual in section 10.
  - **The other mechanics.**
    - `sp_getapplock` returns normally with `@result` -1 on a timeout, so
      `NonQueryExecutedAsync` sees it.
    - The existing `NonQueryExecutingAsync` already sees the call made through
      `ExecuteSqlRawAsync` (`UserAccessStore.cs:207`). The CI timeline lines prove it.
    - At green, "0 finished with 2 started at the match" cannot happen, because the
      holder's call must return before its read.
  - **The mutation runs.** Mutation 5.3 B (`@LockMode = N'Shared'` at commit 2, 3 runs,
    restored with `git diff --exit-code -- src`) and mutation C (reads before the lock)
    are both planned, and both are in the coverage table.
  - **A caveat for the developer.** With a Shared lock, the row locks the two writes take
    could in principle serialise or deadlock the two requests. A deadlock gives a 500,
    which still fails T15. If any of the three runs is green, it is reported as found,
    not explained away.
- **The single `Complete(reason)` path and the generation-guarded settle timer (3.1
  part 2).** Sound, and it closes round 1's Minor 2:
  - only the call that completes the completion source records the reason and
    `ReleasedAt`;
  - `Release()` records `manual` on its own path;
  - `Disarm()` with nothing held records `disarmed`, and it cannot overwrite a reason;
  - the timer captures its arm generation, so a late timer cannot release T16's manual
    hold or a warm-up.
  - The commit 1 red (`cap`) and the commit 2 green (`waiter`) show that the right reason
    is recorded.
- **Round 1, Minor 1.** Closed. The guard is now
  `SecondLockCallAt + WaiterSettle + GuardMargin <= HeldAt + GateCap`, with 750 ms of
  margin, and the 250 ms band is gone. The residual is Minor 2 above.
- **Round 1, Minor 3.** Closed. The 0.25 s margin against the ADM-12e run is stated
  plainly, in the outcome and in 2.4. The 3.5 s delay is justified: it is deterministic on
  both sides, while 4.5 s would be marginal.
- **Round 1, Minor 4.** Closed.
  - Logs go to `$LOGDIR` in the scratchpad.
  - The base loop runs before commit 1, behind `git diff --exit-code 3b31f96 -- api`.
  - `git status --porcelain` expects no log file.
- **Round 1, Minor 5.** Closed. 2.1 labels the pairing as an inference and gives its
  reason. 2.4 cites `[12 s]` (`test-report.md:127`).
- **The guard is still red first.** At commit 1 nothing releases by waiter, and L2 starts
  before the match, so the condition holds, the reason is `cap`, and the guard is red every
  run (P-4, B-6).
- **Unchanged since round 1, and still sound.**
  - Scope: one test file, with temporary `api/src` edits checked restored.
  - No error-pages files.
  - No gate, constant or assertion weakened (P-6). `GateCap`, `LockTimeoutMilliseconds` and
    line 59 are unchanged.
  - Commands run in Release against `DigitalHubContent_Test`, with the testhost check
    first.
  - Local e2e is NOT RUN, with CI job `studio` as the evidence.
  - Security, migrations and rollback.
  - No owner decision is needed.

Verdict: APPROVED
