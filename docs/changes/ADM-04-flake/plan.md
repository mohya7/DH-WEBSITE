# ADM-04-flake: plan

Change id: `ADM-04-flake`. Branch: `change/ADM-04-flake`, worktree
`D:\work\DigitalHub\dh-platform-claude-adm-04-flake`, cut from
`origin/rebuild/dotnet-platform` at `3b31f96` (ADM-12e, #81). Architect, 22 November
2026. Round 1, then **round 2**, which answers `plan-review.md` round 1 (1 Major,
5 Minors; section 12).

**Outcome of the investigation.** The fault is in the test, not in the lock. When the
code is correct, T15's gate holds the first request's roles read for its full 2 s cap,
every run. It waits for a second matching read that cannot come, because the second
request is blocked in `sp_getapplock` behind the first. So T15 spends 2 s of the second
request's 5 s lock budget on an artificial wait, and leaves 3 s for real work that
normally takes about 0.1 s. On a loaded machine the first request lost about 4.5 s
inside the lock, more than the 3 s left.

The fix is in `api/tests/DigitalHub.Api.Tests/UserRoleConcurrencyTests.cs` only. The
gate lets the held read go shortly after the second request has **started and not
finished** its users-lock call, which is the sign that it is waiting on the lock. A lock
that does not serialise finishes both calls at once, so it keeps today's 2 s window, and
T15 still catches it (round 2, Major 1). No product file changes, and no owner decision
is needed.

**What the fix buys, stated plainly (round 2, Minor 3).** It gives back the 1.75 s the
test spent on itself: about 4.75 s of headroom for real work, against 3 s today. The
ADM-12e run needed about 4.5 s of real work inside the lock. Under the fix it would have
passed by only about 0.25 s. The fix removes the test's own cause of the failure. It does
not make a 4.5 s machine stall comfortable, and a stall over about 4.75 s still gives
503, which is then the product's designed answer (sections 9 and 10).

## 1. Item

- **Closes:** follow-up **ADM-04-flake**, recorded in
  `docs/changes/ADM-12e/delivery-approval.md:48` and, under "Follow-ups", at lines
  325-331: "Make the two-admins demotion test robust to a slow users lock ... Decide
  whether the test or the lock timeout is at fault. Needs an owner request before it
  runs." The test is ADM-04's T15 (`docs/changes/ADM-04/plan.md:762`).
- **Owner's request:** "run change admin-04-flake". The coordinating agent relayed these
  words to me on 22 November 2026 as the owner's exact words, and relayed them again
  unchanged for round 2. I have not seen them at their source. This is the owner request
  the follow-up waits for. It decides no exception and no behaviour change, and this plan
  needs neither (section 9).
- **Track:** G3, as a follow-up of ADM-04 (batch G3-1, blockers). Section 5.6 applies the
  G3 checklist. The rules that apply:
  - P-4: a failing test first;
  - P-6: never weaken a test;
  - P-7: a change to the lock's behaviour is the owner's decision;
  - P-8: evidence;
  - B-8: one topic.
- **Done when:** the refinement plan and the audit have no text for this item.
  `grep -n -i "flak\|users_busy" docs/quality/refinement-plan-2026-10-28.md docs/quality/admin-audit-2026-10-28.md docs/deferred-items.md`
  returns nothing (exit 1). The nearest text is the G3-1 exit line
  (`refinement-plan-2026-10-28.md:225`): "each blocker reproduced before its fix and
  passing after it". The criteria below come from the follow-up and the task:
  - the root cause is named, with evidence;
  - the decision, test or lock timeout, is made with its reason; a lock change would be
    BLOCKED ON OWNER;
  - the flake reproduces before the fix (deterministically, with an artificial delay)
    and is gone after it, within the headroom stated above;
  - T15 still fails on a lock that does not serialise, and on reads made before the lock;
  - no assertion is weakened, and there is no retry, no skip and no accepted 503 (P-6).

### Required reading

| Document | Present |
| --- | --- |
| `docs/changes/README.md` | Yes |
| `AGENTS.md` (`CLAUDE.md` is its copy) | Yes |
| `ENGINEERING_STANDARDS.md` | Yes |
| `docs/PROJECT_PROFILE.md` | Yes |
| `docs/quality/refinement-plan-2026-10-28.md` | Yes; no entry for this item |
| `docs/quality/admin-audit-2026-10-28.md` | Yes; ADM-04 at line 105, nothing on this flake |
| `docs/adr/0001-split-public-forms-api.md` | Not needed (G2 only) |
| `docs/changes/ADM-12e/test-report.md`, `delivery-approval.md` | Yes (the report and the follow-up) |
| `docs/changes/ADM-04/plan.md` (T15 and T16, lines 740-800), `implementation.md`, `test-report.md` | Yes |
| `docs/changes/ADM-06b-flake/` (the precedent; its format is followed) | Yes |
| `docs/changes/ADM-04-flake/plan-review.md` (round 1) | Yes; answered in section 12 |

## 2. Current state

### 2.1 The failure, as reported

`docs/changes/ADM-12e/test-report.md:125-137`. The full API suite, in Release, on
`DigitalHubContent_Test`, run 1, exit 1:

```
Failed DigitalHub.Api.Tests.UserRoleConcurrencyTests.Two_admins_demoting_each_other_at_once_leave_one_admin [12 s]
  A role change failed on the server: 503 {..."code":"users_busy"} | 200 {...}
  09:07:14.605 users lock requested (sp_getapplock)
  09:07:14.756 users lock requested (sp_getapplock)
  09:07:19.791 answered: A demotes B: 503
  09:07:21.178 answered: B demotes A: 200
Failed!  - Failed:     1, Passed:   601, Skipped:     0, Total:   602, Duration: 2 m 47 s
```

Afterwards the class alone passed (`Passed: 2, Total: 2`), and a second full run passed
(602 of 602, 2 m 34 s). The tester quoted only these timeline lines. The `sent:` and
`matched [...]` lines of the same timeline (`WriteTimeline`, test file lines 232-240)
were not kept, and no log file is left on disk
(`find /d/work/DigitalHub/dh-platform-claude-adm-12e -iname "*.trx"` finds nothing).

What the four lines show:

| Fact | From | Value |
| --- | --- | --- |
| The first lock request | 14.605 | |
| The second lock request | 14.756 | 151 ms later |
| "A demotes B" gave up | 19.791 | 5.035 s after the **second** lock request, which is the 5 s `@LockTimeout` |
| "B demotes A" answered | 21.178 | 6.573 s after the **first** lock request |
| The lock was still held when the waiter gave up | 19.791 - 14.605 | at least 5.19 s |

**Inference, not shown in the log (round 2, Minor 5).** The lock lines do not name their
request. I pair 14.756 with "A demotes B" (the waiter) because its answer came 5.035 s
later, which matches the lock timeout. That leaves 14.605 for "B demotes A" (the holder).
The pairing is an inference, but the conclusion holds either way: the lock was held for
at least 5.19 s, and only the holder can have held it.

### 2.2 The same test, healthy, in CI

`docs/changes/ADM-04/implementation.md:255` (CI job `135212098998`, TRX StdOut):

```
49.871 sent: A demotes B / 49.873 sent: B demotes A
49.886, 49.892 users lock requested (sp_getapplock)
49.896 matched [@userId=dd340600-...]: SELECT [a0].[Name] FROM [AspNetUserRoles] ...
51.980 answered: B demotes A: 200
51.997 answered: A demotes B: 403
Matched 1; gate cap 2000 ms.
```

The holder took 2.094 s from its lock request to its answer: **2.000 s of gate hold, and
about 94 ms of real work**. The two lock requests were 6 ms apart, against 151 ms
locally. From sending to the last answer, the race took about 2.1 s in CI.

### 2.3 Why the gate always holds the full cap when the code is correct

`UserRolesReadGate.ReaderExecutingAsync`, `UserRoleConcurrencyTests.cs:433-457`:

```csharp
if (!_manual && _held >= 2) { _ids = null; _released.TrySetResult(); }
...
await Task.WhenAny(wait, Task.Delay(cap, CancellationToken.None));
Disarm();
```

In default mode the gate lets the held read go only when a **second** read matches, or
at the cap. The ADM-04 plan's trace (`docs/changes/ADM-04/plan.md`, "T15, traced with
the new filter", step 4) says so: "B's request is still waiting for the lock, so it
issues no reader command, and nothing else matches. At the 2 s cap the gate releases A's
read." So when the code is correct, the hold is always exactly the cap. The second match
can come only from broken code: either both reads happen before the lock, or the lock
does not keep the requests apart. In that case the gate releases both reads together,
and both requests write.

The waiter's budget, from `UserAccessStore.cs:33-34` (`@LockTimeout = 5000`):

```
waiter's wait = holder's work before the match   (~5 ms in CI)
              + gate hold                        (2000 ms, every run)
              + holder's work after the hold     (~90 ms in CI)
              must be < 5000 ms
```

The test's own guard, `Assert.True(GateCap.TotalMilliseconds * 2 <= LockTimeoutMilliseconds)`
(line 59), leaves 3 s for real work. In the failing run the holder needed about
6.57 - 2.0 = **4.5 s** of real work inside the lock, so the 3 s of headroom ran out.

### 2.4 Where the 4.5 s went: what is and is not established

Established:

- **Nothing else holds `digitalhub:admins`.** Only `UserAccessStore` takes it
  (`grep -rn "digitalhub:admins" api --include=*.cs` finds `UserAccessStore.cs:34`, and
  otherwise only the tests).
  - T9's holder (`UserRoleAndReactivationTests.cs:359-400`) rolls back and disposes in
    `finally`.
  - T9's class shares the `SqlServer` collection, which is
    `DisableParallelization = true` (`ApiFactory.cs:13`), so T9 cannot run beside T15.
- **The waiter holds no row locks while it waits.** `ChangeRoleAsync` begins its
  transaction and takes the lock first (`UserAccessStore.cs:50-52`), so the waiter
  cannot block the holder.
- **No background job writes the users tables.** The only hosted service is
  `IdentitySeeder` (`Program.cs:83`).
- **The machine was slower than usual.**
  - The two lock requests were 151 ms apart, against 6 ms in CI.
  - The failed T15 took 12 s in all (`[12 s]`, `test-report.md:127`). In CI the race
    itself, from sending to the last answer, took about 2.1 s (2.2).
  - The failing run took 2 m 47 s, against 2 m 34 s for the passing run.
  - More than 20 `dh-platform-claude-*` agent worktrees sit beside `dh-platform` on this
    machine (`ls -d /d/work/DigitalHub/*/`). They share its CPU and its SQL Server.
- **CI has never shown the failure.** `gh run list --workflow CI --limit 40` shows no
  failed CI run: every run is `success`, or `cancelled` on a superseded push, and every
  one runs T15.

Not established: which statement inside the holder lost the 4.5 s. The timeline does not
record it, and the full log is gone. The evidence supports a stall of the machine (CPU,
I/O or the shared local SQL Server). I name this as likely, not proven. Section 3.1,
part 4, adds the release line to the timeline, so a future failure shows whether the time
went to the gate or to the holder's own work.

**The margin against the observed failure (round 2, Minor 3).** With the fix, the waiter
in the ADM-12e run would have waited about 0.25 s (settle) + 4.5 s (the holder's real
work) = about 4.75 s, against 5 s. That would have passed, but by only about 0.25 s.

### 2.5 Is the lock timeout at fault?

No.
- A role change holds the users lock for about 0.1 s of real work (2.2). A 5 s wait is
  fifty times that.
- Under a stall long enough to exceed it, `users_busy` is the designed answer
  (`docs/changes/ADM-04/plan.md:365-370`: "A result below 0 means roll back and answer 503
  `users_busy`"; plan line 1124 gives the Studio's message, "Try again."). T9 pins it
  (`A_role_change_waits_for_the_users_lock_and_then_refuses_as_busy`).
- The one thing that uses up 40% of the budget is the test's own hold.

Raising the timeout would change the product for a test, and it would need the owner
(P-7). It is not needed.

### 2.6 Base

At `3b31f96`, `git log --oneline -1 -- api/tests/DigitalHub.Api.Tests/UserRoleConcurrencyTests.cs api/src/DigitalHub.Api/Content/UserAccessStore.cs`
gives `bf87bc3 ADM-04: Change a user's role and reactivate deactivated users (#58)`.
Both files are as ADM-04 merged them.

`RedirectConcurrencyTests.RedirectReadGate` (`RedirectConcurrencyTests.cs:264-287`) has
the same always-full-cap pattern: a 2 s cap against the 5 s `digitalhub:redirects`
timeout. It has not failed, and it is out of scope (section 10).

### 2.7 What the gate sees of a lock call (round 2, Major 1)

`NonQueryExecutingAsync` (lines 459-471) notes a users-lock call **before** the command
runs, whether or not the lock is then granted. So two noted calls do not mean that the
second request is waiting. EF Core's `DbCommandInterceptor` also has
`NonQueryExecutedAsync`, which runs when the command has returned, so when
`sp_getapplock` has granted the lock or timed out. The fix uses both (3.1).

When the code is correct, the holder's call has returned and the waiter's has not, and
that stays true until the holder commits. When the lock does not serialise (for example
`@LockMode = N'Shared'`), both calls return within milliseconds.

## 3. Design

### 3.1 Approach

Test-only, in `api/tests/DigitalHub.Api.Tests/UserRoleConcurrencyTests.cs`.

**1. Release on a waiting second request (the fix).**

The gate counts users-lock calls **started** (`NonQueryExecutingAsync`, as today) and
**finished** (a new `NonQueryExecutedAsync` override with the same `sp_getapplock` and
`digitalhub:admins` filter, counted only while armed). It notes when the second call
started.

In default mode, the gate lets the held read go by the waiter (reason `waiter`) only when
all of these hold at the same moment:
- exactly one read is held;
- two lock calls have started, and exactly one has finished, so the second is still
  waiting;
- at least `WaiterSettle` (250 ms) has passed since the second call started.

The gate checks this in one private method, `TryReleaseForWaiter()`, under `_sync`, at
three points:
- when a read matches;
- when a lock call finishes;
- when a settle timer fires. The timer is started when the second lock call starts, and
  again when the read matches, set for whatever is left of the settle.

The other releases are unchanged:
- A second matching read (`pair`) releases both reads together, as today.
- The 2 s cap (`cap`) is still the fallback.
- Manual mode (T16) never releases by waiter. Its hold ends only at `Release()` or at
  its 10 s cap.

Why this keeps T15's power against a lock that does not serialise:
- With such a lock, both lock calls return within milliseconds, so before the settle
  ends two have finished.
- The waiter condition is then false at every check, and the held read waits for the
  second read (`pair`) or the cap, with the 2 s window it has today.
- The second read comes milliseconds after its lock call, so both reads are released
  together, both requests write, and T15 is red with two 200s and `Matched` 2.
- 5.3 runs this mutation.

Why 250 ms:
- The settle is not the evidence that the waiter is blocked. The unfinished call is.
- The settle is a short buffer. It also means that a non-serialising call slowed by a
  stall still gets 250 ms to return before the gate could release early.
- The cost is 0.25 s of the 5 s budget (2.4).

What this costs and buys at green: about 0.25 s of hold plus the real work, so about
4.75 s of headroom, against 3 s today. Under the 3.5 s delay of 5.3 the waiter waits
about 3.85 s rather than 5.6 s.

**2. One release per arm (round 2, Minor 2).**

- Each `Arm` increments a generation number and makes a fresh completion source. A
  settle timer captures the generation it was started for. When it fires it does nothing
  if the gate has been re-armed or disarmed since, so a late timer can never release a
  later warm-up or T16's manual hold.
- Every release goes through one private method, `Complete(reason)`, under `_sync`. It
  completes the arm's completion source with `TrySetResult()`. **Only the call that
  actually completes it** records `ReleaseReason`, `ReleasedAt`, and the started and
  finished lock-call counts at that moment. Every later call leaves them as they are.
  - The two-match path calls `Complete("pair")`.
  - The waiter path calls `Complete("waiter")`.
  - A held read whose cap ran out calls `Complete("cap")` before its existing `Disarm()`.
  - `Release()` gets its own path: it calls `Complete("manual")`, then disarms.
  - A `Disarm()` with nothing held (the test's `finally`, the warm-up) calls
    `Complete("disarmed")`. It cannot overwrite a reason already recorded.
- `ReleaseReason`, `HeldAt`, `ReleasedAt`, `SecondLockCallAt`, `LockCallsStarted` and
  `LockCallsFinished` are read under `_sync`, like `Matches` today.

**3. The guard (the regression test).** T15 gains one assertion after its existing ones:

> If the second lock call started at least `WaiterSettle + GuardMargin` before the cap
> would run out (`SecondLockCallAt + WaiterSettle + GuardMargin <= HeldAt + GateCap`),
> the held read was let go by the waiter (`ReleaseReason == "waiter"`).

- `GuardMargin` is 750 ms, for timer and thread-pool jitter. So the guard applies when the
  second lock call starts no later than 1 s after the match (2000 - 250 - 750 = 1000 ms).
  In CI it starts within milliseconds (2.2), and in the ADM-12e run it started 151 ms
  after the first. When it starts later than that, the guard makes no claim, and the cap
  may rightly win (round 2, Minor 1).
- The message names the reason, the hold in milliseconds, both lock-call times and the
  started and finished counts.
- At commit 1 the gate cannot release by waiter, so the reason is `cap`, and the second
  lock call starts within milliseconds of the match. The guard is red every run (5.1).

**4. The timeline.** `WriteTimeline` adds two kinds of line. Each starts with the time,
like the existing lines, so it sorts with them (line 237 sorts on `line[..12]`):
- `HH:mm:ss.fff users lock granted or refused (sp_getapplock returned)`, for each
  finished call;
- `HH:mm:ss.fff released: <reason>, held <n> ms`.

A future failure then shows whether the time went to the gate or to the holder's own
work, which is the evidence 2.4 could not find.

**5. The coupling comment** (lines 31-37) is rewritten. It says:
- the hold now ends shortly after the second request is seen waiting in the lock;
- a lock that lets both requests through keeps the 2 s pair window;
- the cap is the fallback, and it must still stay well under the lock timeout.

`GateCap` (2 s), `LockTimeoutMilliseconds` (5000) and the assertion on line 59 do not
change.

### 3.2 Alternatives rejected

| Alternative | Why not |
| --- | --- |
| Raise the users lock timeout in `UserAccessStore.UsersLockSql` (5 s to, say, 15 s) | This changes product behaviour for a test (P-7). A role change needs about 0.1 s, so 5 s is not the problem (2.5). T9 would wait 15 s. It would need the owner, and the evidence does not justify asking |
| Make the timeout configurable, and set it higher in the test host | Adds a product setting for a test's sake. The test host would also no longer run the product's real 5 s value, which T9 and the coupling comments pin |
| Shorten `GateCap` (for example to 500 ms) | The cap would still be spent in full every run, so this only moves the limit. It also shortens the window in which broken code gives the second read. Under load (151 ms between requests here), T15 could then pass on broken code |
| Release when two lock calls have **started** (round 1's design) | A call is noted before it is granted (2.7). With a lock that does not serialise, both are noted and the first read would go after 250 ms. A second read later than that would serialise, and T15 would pass on broken code (round 2, Major 1) |
| Check through `sys.dm_tran_locks` that the waiter is blocked | Needs `VIEW SERVER STATE` or `VIEW DATABASE STATE`. The restricted application login the test host uses has neither, and the check needs a second connection. An unfinished `sp_getapplock` call (2.7) gives the same signal without any new permission |
| Accept 503 as a pass, or retry T15 on 503 | Weakens the test (P-6). A 503 means the two requests did not both get a decision |
| Fix `RedirectConcurrencyTests` the same way, in this change | It has not failed, and B-8 asks for one topic. It is recorded as an observation (section 10) |

## 4. Scope

### Files to change

`api/tests/DigitalHub.Api.Tests/UserRoleConcurrencyTests.cs`, in two commits.

**Commit 1** (records only; nothing changes when the gate releases):
- the arm generation;
- `Complete(reason)`, with the reasons the base can give: `pair`, `cap`, `manual` and
  `disarmed`;
- `Release()` on its own path;
- `NonQueryExecutedAsync`, with the started and finished counts and `SecondLockCallAt`;
- `HeldAt` and `ReleasedAt`;
- the new timeline lines;
- `GuardMargin`, and T15's guard assertion (3.1, parts 2 to 4).

**Commit 2** (the fix):
- `WaiterSettle`, `TryReleaseForWaiter()` and the settle timer (3.1, part 1);
- the coupling comment (3.1, part 5).

`docs/changes/ADM-04-flake/*`: the pipeline records.

### Files to create

None, apart from the pipeline records.

### Out of scope (left alone on purpose)

- `api/src/DigitalHub.Api/Content/UserAccessStore.cs`. The 5 s lock timeout and its
  comment ("UserRoleConcurrencyTests' gate cap must stay well under this timeout") stay
  as they are, and stay true. The Shared mode in 5.3 is a temporary edit that is never
  committed.
- `api/tests/DigitalHub.Api.Tests/UserRoleAndReactivationTests.cs` (T9) and its
  constants.
- T16's logic and assertions, and T15's existing assertions, inputs and constants.
- `RedirectConcurrencyTests.cs` (the same pattern; section 10).
- Every error-pages file: `ErrorPagePublishTests.cs`, and the error-pages store and
  screen.
- All of `api/src`, `studio/` and `website/`, and every workflow, lockfile and migration.

## 5. Test plan

### 5.0 Before any run

From `D:\work\DigitalHub\dh-platform-claude-adm-04-flake\api`:

```
tasklist /FI "IMAGENAME eq testhost.exe"
```

- No testhost may be running: only one agent at a time may use `DigitalHubContent_Test`.
  If one is running, wait. Never stop it.
- Every run below uses `DigitalHubContent_Test` (`ApiFactory.ToTestCatalog`), never
  `DigitalHubContent`, and runs in Release.

Build after each commit and after each temporary edit:

```
dotnet build DigitalHub.slnx -c Release
```

The class filter below is:

```
dotnet test tests/DigitalHub.Api.Tests/DigitalHub.Api.Tests.csproj -c Release --no-build --filter "FullyQualifiedName~UserRoleConcurrencyTests" --logger "console;verbosity=detailed"
```

`detailed` prints the T15 timeline from `ITestOutputHelper`, so it can be quoted.

Logs go to a directory in the developer's own session scratchpad, given as an absolute
path. In Git Bash, for example:

```
LOGDIR="<absolute path of the developer's session scratchpad>/adm04-flake"
mkdir -p "$LOGDIR/base" "$LOGDIR/fix"
```

Nothing is written inside the worktree (round 2, Minor 4).

### 5.1 Failing test, written first (P-4)

- **Name:** the guard in T15,
  `UserRoleConcurrencyTests.Two_admins_demoting_each_other_at_once_leave_one_admin`:
  "the held read is let go by the waiter, not the cap".
- **File:** `api/tests/DigitalHub.Api.Tests/UserRoleConcurrencyTests.cs`.
- **Asserts:** when `SecondLockCallAt + WaiterSettle + GuardMargin <= HeldAt + GateCap`,
  `ReleaseReason` is `waiter`.
- **Red at commit 1, every run.** The class filter, 3 runs. Expected each time:
  - exit 1;
  - T15 fails at the new assertion, with `ReleaseReason` `cap` and a hold of about
    2000 ms. The timeline shows both lock calls started, and only the holder's returned,
    before the release line. By the time the assertion runs, both calls have finished
    (`LockCallsStarted` 2, `LockCallsFinished` 2), so the message reports the counts as
    they stood at the release;
  - all of T15's earlier assertions pass, which shows the guard fails for the hold and
    nothing else;
  - T16 passes, with reason `manual`.

  Quote one failure message, and the release and lock lines of its timeline.

Commit 1 is not pushed on its own, because a red integration test stops the `api` job.
Its red is local and deterministic.

### 5.2 Commit order

1. `ADM-04-flake: Fail the demotion race test when its gate holds until the cap`. The
   records and the guard; red.
2. `ADM-04-flake: Let the demotion race gate go once the second request waits on the lock`.
   The fix; green.

Each body says why (B-4), and carries the attribution trailer.

### 5.3 Temporary edits: the flake reproduced and gone, and the two mutations

None of these edits is ever committed. After each one, in this order:
1. restore with `git checkout -- <file>`;
2. quote `git diff --exit-code -- tests src` (exit 0) and `git status --porcelain`
   (only `docs/changes/ADM-04-flake/` may show);
3. rebuild before the next row.

For each row, quote the exit code, T15's outcome line, and the timeline's lock, release
and answer lines.

**A. Delay inside the lock (the symptom).** In `UserRolesReadGate.ReaderExecutingAsync`,
after the hold and the existing `Disarm()`, and before `return result;`, add
`await Task.Delay(SlowHolderMs);`. It applies to the held read only, which is the holder's
target roles read, inside the lock. Run the class filter 3 times per row.

| Row | Head | `SlowHolderMs` | Expected wait for the waiter | Expected result, 3 of 3 |
| --- | --- | --- | --- | --- |
| A1 | commit 1 (base behaviour) | 3500 | 2000 + 3500 + work, over 5000 | T15 fails at its first assertion: `A role change failed on the server: 503 ... users_busy`, the ADM-12e failure |
| A2 | commit 2 (the fix) | 3500 | 250 + 3500 + work, about 3850 | T15 passes; the release line reads `released: waiter` |
| A3 | commit 2 (the fix) | 5500 | over 5000 | T15 fails with 503. This is the expected red, shown for the record: the limit is now the product's own timeout, with about 4.75 s of headroom |

Why 3.5 s (round 2, Minor 3):
- It sits well between the two budgets. It fails the base by about 0.6 s (5.59 against
  5 s), and passes the fix by about 1.15 s (3.85 against 5 s). So both outcomes are
  deterministic, not a race.
- A row at the observed 4.5 s would be marginal at commit 2: about 4.75 s against 5 s,
  which turns on jitter. It would prove nothing either way, so it is not run.
- 2.4 states the margin against the observed failure: about 0.25 s.

**B. A lock that does not serialise (round 2, Major 1), at commit 2.** In
`api/src/DigitalHub.Api/Content/UserAccessStore.cs`, `UsersLockSql`, change
`@LockMode = N'Exclusive'` to `@LockMode = N'Shared'`. Run the class filter 3 times.
Expected, 3 of 3:
- exit 1;
- T15 red: two 200s, so "Expected exactly one 200" fails;
- `Matched 2`;
- `released: pair`;
- both lock calls finished within milliseconds of each other in the timeline.

Restore with `git checkout -- src/DigitalHub.Api/Content/UserAccessStore.cs`, and quote
`git diff --exit-code -- src` (exit 0).

**C. Reads before the lock (ADM-04's own mutation), at commit 2.** In
`UserAccessStore.ChangeRoleAsync`, move
`if (!await TakeUsersLockAsync(cancellationToken)) return Busy();` from step 3 to after
step 4's `GetRolesAsync`. Run the class filter 3 times. Expected, 3 of 3:
- T15 red, with two 200s and `Matched 2`;
- `released: pair`, and no lock call started before the pair release.

Restore, and quote `git diff --exit-code -- src` (exit 0).

### 5.4 After commit 2

```
dotnet build DigitalHub.slnx -c Release
dotnet test tests/DigitalHub.Api.Tests/DigitalHub.Api.Tests.csproj -c Release --no-build --filter "FullyQualifiedName~UserRoleConcurrencyTests" --logger "console;verbosity=detailed"
```

Expected:
- Exit 0, and `Passed: 2, Total: 2`.
- The T15 timeline shows, in order: both lock calls started; one returned; the match;
  `released: waiter, held <about 250> ms`; then 200 and 403; then `Matched 1`.
- T16 shows its warm-up `Matched 0`, the match, the deactivation, `released: manual`,
  then 403.

**Repeated runs.** The class filter, 20 times on the base and 20 times on the fix,
counting exit codes (round 2, Minor 4).

- **Base loop, before commit 1.** Run it on the branch while it still has no code
  commit. First prove that the API is as at the base:
  `git diff --exit-code 3b31f96 -- api` gives exit 0, because only
  `docs/changes/ADM-04-flake/` differs. Then run:

  ```
  dotnet build DigitalHub.slnx -c Release
  for i in $(seq 1 20); do dotnet test tests/DigitalHub.Api.Tests/DigitalHub.Api.Tests.csproj -c Release --no-build --filter "FullyQualifiedName~UserRoleConcurrencyTests" --logger "console;verbosity=detailed" > "$LOGDIR/base/run-$i.log" 2>&1; echo $?; done | sort | uniq -c
  ```

- **Fix loop, at commit 2.** The same command, writing to `"$LOGDIR/fix/run-$i.log"`.

Quote the counts, and T15's duration range from the logs. Expected: 20 of 20 exit 0 both
times, with T15 about 1.75 s faster at commit 2. As in ADM-06b-flake, equal counts are
not evidence of the fix, because the base rarely fails. They show that the fix is
stable. The evidence is 5.1 and 5.3.

**Full suites**, in Release, on `DigitalHubContent_Test`:

```
dotnet test tests/DigitalHub.Api.Tests/DigitalHub.Api.Tests.csproj -c Release --no-build
dotnet test tests/DigitalHub.PublicApi.Tests/DigitalHub.PublicApi.Tests.csproj -c Release --no-build
```

Expected:
- 0 failed.
- The API count equals the base count, since no test is added or removed. The developer
  quotes the base count, from the full suite run before commit 1, and the count at
  commit 2.
- Run the API suite twice. Report any failure as found, before anything is changed.

**Scope and cleanliness:**

```
git diff --stat origin/rebuild/dotnet-platform...HEAD
git diff --exit-code origin/rebuild/dotnet-platform...HEAD -- api/src studio website .github
git status --porcelain
```

Expected:
- the stat lists only `UserRoleConcurrencyTests.cs` and `docs/changes/ADM-04-flake/*`;
- the second command exits 0;
- `git status --porcelain` shows no log file.

**End-to-end locally: NOT RUN.** The coordinator reports that the local e2e harness is
broken, and no product or e2e file changes. CI job `studio` ("Studio — typecheck, build,
end-to-end") is the e2e evidence, and it must stay green.

### 5.5 CI evidence on the pull request

- Job `api`, step "Integration tests (Release)": 0 failed. Quote T15's timeline, with
  `released: waiter`, from the TRX StdOut in the `api-test-report` artifact.
- Step "Public API integration tests (Release)": 0 failed.
- `website`, `studio` (e2e), `section-compare`, `screenshot-parity`, `website-browser`,
  `security.yml` and `workflow-lint.yml` are unchanged, and green.
- One green CI run does not prove the fix, because CI never failed (2.4). The proof is
  5.1 and 5.3.

### 5.6 Track checklist (G3, applied as a follow-up of ADM-04)

| Item | How it is met |
| --- | --- |
| The finding, its evidence and its fix | There is no audit entry. The finding is ADM-12e's tester Minor 1, recorded as ADM-04-flake (`delivery-approval.md:48`, 325-331). The cause is in 2.3-2.5 and 2.7; the fix is in 3.1 |
| The regression test is committed, and shown failing before the fix | Commit 1, the T15 guard, is red every run (5.1) and green at commit 2. The symptom is reproduced, and shown gone, with the delay (5.3 A). T15 still catches both broken locks (5.3 B and C) |
| The end-to-end suite gets a test for each Major | Not a Major. No product behaviour changes, so no e2e test is added |
| A Minor that is not fixed becomes a D-NNN entry | It is fixed. `RedirectConcurrencyTests` is an observation, not a finding (section 10) |

## 6. Security impact

None.
- Only a test file changes. No route, policy, data, login, session, secret,
  configuration, workflow or dependency changes.
- In the product, the users lock, its 5 s timeout and the 503 `users_busy` answer do not
  change. T9 still pins them.
- After this change T15 still fails on a users lock that does not serialise (5.3 B).
  That is the race-condition protection of ADM-04, kept.
- The Shared edit to `UserAccessStore.cs` is temporary, local and checked restored. It is
  never committed.
- The tests still run as the restricted application login against
  `DigitalHubContent_Test`.

## 7. Migrations

None.

## 8. Rollback

Revert the pull request. Only the test file changes. A revert brings back the 2 s hold
that is spent every run, and the rare 503 on a slow machine. It also removes the guard.

## 9. Owner decisions needed

None. The fix stays in the test and changes no behaviour, and the lock timeout does not
change, so no product decision is asked for.

If the flake recurs after this change, the timeline's release and lock lines will show
whether the holder alone spent more than about 4.75 s inside the lock. Only then would a
question about the timeout go to the owner, as a new change.

## 10. Risks

| Risk | Effect | Caught by |
| --- | --- | --- |
| A lock that does not serialise is released by waiter, and T15's window shrinks (round 2, Major 1) | T15 could pass on a non-exclusive lock | The waiter release needs exactly one finished lock call (3.1, part 1). With a lock that does not serialise, both calls finish at once, so the 2 s pair window stays. Checked by mutation 5.3 B (Shared), which must be red 3 of 3 with `released: pair`. Residual: the window could shrink only if a call that does not wait still took more than 250 ms to return under a stall. The settle covers that, and 5.3 B checks the normal case |
| Reads before the lock are released early | T15 could pass on code that reads before the lock | Both reads come before either lock call, so the pair release fires while no lock call has started. Checked by mutation 5.3 C |
| The guard gives a new red when the second lock call starts late (round 2, Minor 1) | A red with no fault | The guard applies only when the second call starts at least `WaiterSettle + GuardMargin` (1 s) before the cap would run out. Past that point it makes no claim, so the 250 ms band of round 1 is gone, with 750 ms more for jitter |
| A late settle timer releases a later arm (round 2, Minor 2) | A warm-up or T16's manual hold is let go early | The timer captures its arm generation and does nothing after a re-arm or disarm (3.1, part 2). T16 would fail (403 missing, or X changed) if its hold ended early |
| A later release path overwrites the recorded reason (round 2, Minor 2) | The guard reads the wrong reason | Only the call that completes the completion source records the reason (3.1, part 2). The commit 1 red (`cap`) and the commit 2 green (`waiter`) show that the right reason is recorded |
| The settle is too short, and the waiter's `sp_getapplock` reaches SQL Server after the holder commits | The two requests run one after the other rather than overlapping | The release now needs the waiter's call to be still unfinished, which means it is still waiting in the lock. If the holder has already committed, the call finishes, the condition is false, and the read waits for the cap: slower, but correct |
| The machine stalls more than about 4.75 s inside the lock | T15 still gives 503 | The release and lock lines show that the time was the holder's own. That is the product's designed answer under such a load, and then a question for the owner (section 9), not a test fix |
| A temporary edit is committed by mistake | A slow test, a red test, or a Shared lock on the branch | 5.3 restores each edit and quotes `git diff --exit-code` and `git status --porcelain`. 5.4's scope check runs `git diff --exit-code ... -- api/src` |
| **Observation, out of scope:** `RedirectConcurrencyTests.RedirectReadGate` (lines 264-287) holds its full 2 s cap every run against a 5 s lock, the same pattern | The same flake could appear there on a slow machine | Not fixed here (B-8). The same fix would apply. Whether to raise it as its own change is the owner's or the coordinator's call |

## 11. Coverage table

| Item | Source | Status | Evidence |
| --- | --- | --- | --- |
| The root cause is named, with evidence | Follow-up ADM-04-flake; task | Planned | |
| Test or lock timeout decided, with the reason; no lock change | Follow-up; task; P-7 | Planned | |
| The margin against the observed failure is stated (about 0.25 s) | Plan review round 1, Minor 3 | Planned | |
| The guard is committed and red before the fix, every run | P-4; G3 checklist | Planned | |
| The flake reproduced with a 3.5 s delay at commit 1 (503 `users_busy`) and gone at commit 2; 5.5 s still red at commit 2 | Task; G3-1 exit line | Planned | |
| A Shared users lock turns T15 red at commit 2 (two 200s, `Matched 2`, `released: pair`) | Plan review round 1, Major 1; P-6 | Planned | |
| Reads before the lock turn T15 red at commit 2 | ADM-04 T15 design | Planned | |
| One release per arm; a late timer cannot release a later arm; `manual` recorded for T16 | Plan review round 1, Minor 2 | Planned | |
| T16 unchanged and green | ADM-04 T16 | Planned | |
| No assertion weakened, no retry, no skip, no 503 accepted | P-6 | Planned | |
| Class filter run 20 times before commit 1 and 20 times at commit 2, counted, logs outside the worktree | Task; plan review round 1, Minor 4 | Planned | |
| Full API and Public API suites pass in Release, the API count equal to the base | G-2 | Planned | |
| CI `api` green, with T15's timeline showing `released: waiter`; other jobs green, e2e in `studio` | CI | Planned | |
| Only `UserRoleConcurrencyTests.cs` and `docs/changes/ADM-04-flake/*` changed; no `api/src`, error-pages, `studio`, `website` or workflow file | Task; B-8 | Planned | |

## 12. Revision log

- **Round 1:** there were no review, approval or implementation files to answer.
- **Round 2**, answering `plan-review.md` round 1 (CHANGES NEEDED):
  - **Major 1** (the waiter release shortens T15's window for a lock that does not
    serialise). Accepted, using the reviewer's option 1.
    - The gate now counts finished lock calls through `NonQueryExecutedAsync`. It
      releases early only while exactly one of two started calls has finished, so only
      while the second request is waiting (2.7, 3.1 part 1).
    - A lock that does not serialise keeps the 2 s pair window.
    - Added mutation 5.3 B (`@LockMode = N'Shared'` at commit 2, 3 runs, expected red with
      two 200s, `Matched 2` and `released: pair`, restored with
      `git diff --exit-code -- src` exit 0) to section 10 and the coverage table.
    - The round 1 design is now a rejected alternative in 3.2. The `sys.dm_tran_locks` row
      now names the unfinished call as the signal that replaces it.
  - **Minor 1** (the 250 ms band where the guard could go red). The guard's condition is
    now `SecondLockCallAt + WaiterSettle + GuardMargin <= HeldAt + GateCap`, with
    `GuardMargin` = 750 ms for jitter. It applies only when the second call starts within
    1 s of the match (3.1 part 3). The risk row is corrected.
  - **Minor 2** (how the reason is recorded, and the timer's lifetime). Specified in
    3.1 part 2:
    - one `Complete(reason)` under `_sync`, where only the call that completes the
      completion source records the reason and `ReleasedAt`;
    - `Release()` has its own path and records `manual`;
    - a `Disarm()` with nothing held records `disarmed`, and cannot overwrite a reason;
    - the settle timer captures an arm generation, and does nothing after a re-arm or
      disarm.

    Two risk rows are added.
  - **Minor 3** (the margin against the observed failure). It is stated in the outcome
    paragraph and in 2.4: about 4.75 s against 5 s, so the ADM-12e run would have passed
    by only about 0.25 s. 5.3 says why 3.5 s was chosen: it gives a deterministic result
    on both sides, where 4.5 s would be marginal. No new run is added.
  - **Minor 4** (the loop's exactness). Logs go to `$LOGDIR/base` and `$LOGDIR/fix`, an
    absolute path in the developer's session scratchpad (5.0). The base loop runs before
    commit 1, after `git diff --exit-code 3b31f96 -- api` exits 0 (5.4). The scope check
    now also expects no log file in `git status --porcelain`.
  - **Minor 5** (an inference shown as a fact). The pairing of 14.605 with the holder is
    now labelled an inference, with its reason (2.1). 2.4 cites the `[12 s]` duration of
    the failed T15 against about 2.1 s for the race in CI.
