# ADM-04-flake: implementation

Developer, 22 November 2026. Plan: `docs/changes/ADM-04-flake/plan.md` round 2, at
`c7cc18f`. Review: `plan-review.md` round 2, `Verdict: APPROVED`. Gate 1:
`plan-approval.md`, `Verdict: APPROVED`, developer conditions 1 to 8. Worktree
`D:\work\DigitalHub\dh-platform-claude-adm-04-flake`, branch `change/ADM-04-flake`, base
`3b31f96` (`git rev-parse origin/rebuild/dotnet-platform` gives
`3b31f96bfca89ddbc3cdcecec5be94e56a8bf9db`; the branch tracks nothing). I pushed nothing.

This is round 1. There is no `test-report.md` or `delivery-approval.md` yet, so there are
no findings to answer.

Logs are in my session scratchpad, never in the worktree:
`C:\Users\alimo\AppData\Local\Temp\claude\ba51dc03186fecbb\1d828f8c-ce7f-4119-958b-f9f10068b9ba\scratchpad\adm04-flake\`
(`base\`, `red\`, `A1\`, `fix\`, `green\`, `A2\`, `A2-extra\`, `A3\`, `B\`, `C\`, and the
full-suite logs). The loop script there (`loop.sh`) runs `tasklist /FI "IMAGENAME eq testhost.exe"`
before every run, and stops if a testhost is running. None was running at any check.

## 1. Commits

| Order | SHA | Subject | Files |
| --- | --- | --- | --- |
| 0 | `c7cc18f` | `ADM-04-flake: Plan` (architect, reviewer, gate 1) | `docs/changes/ADM-04-flake/plan*.md` |
| 1 (red) | `ada215e` | `ADM-04-flake: Fail the demotion race test when its gate holds until the cap` | `api/tests/DigitalHub.Api.Tests/UserRoleConcurrencyTests.cs` (+205, -13) |
| 2 (fix) | `50ee299` | `ADM-04-flake: Let the demotion race gate go once the second request waits on the lock` | `api/tests/DigitalHub.Api.Tests/UserRoleConcurrencyTests.cs` (+72, -6) |
| 3 (records) | this commit | `ADM-04-flake: Record the implementation and its evidence` | `docs/changes/ADM-04-flake/implementation.md` |

Each code commit was staged with `git add -- api/tests/DigitalHub.Api.Tests/UserRoleConcurrencyTests.cs`
(B-5). Each has the `ADM-04-flake:` prefix, an imperative subject, a body that says why, and
the trailer `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` (B-4). The 20-run
base loop ran before commit 1 (condition 4).

## 2. What changed, mapped to plan section 4

`api/tests/DigitalHub.Api.Tests/UserRoleConcurrencyTests.cs` only.

**Commit 1 `ada215e` (records and the guard; when the gate releases is unchanged):**
- `UserRolesReadGate`:
  - `_generation`, incremented by `Arm` and by `Disarm` (plan 3.1 part 2);
  - `Complete(reason)` under `_sync`: `TrySetResult()` on the arm's completion source, and
    only when that call completes it, records `ReleaseReason`, `ReleasedAt` and the
    started and finished lock-call counts at that moment. The two-match path calls
    `Complete("pair")`; a held read whose cap ran out calls `Complete("cap")` (only when
    the generation is still its own) before the existing `Disarm()`; `Disarm()` calls
    `Complete("disarmed")`, which cannot overwrite a recorded reason;
  - `Release()` on its own path: `Complete("manual")`, then `Disarm()`;
  - `NonQueryExecutedAsync` (new override), with the same `sp_getapplock` and
    `digitalhub:admins` filter (moved into `IsUsersLockCall`), counted only while armed;
    `SecondLockCallAt` noted when the second call starts;
  - `HeldAt` (the first held read), `ReleasedAt`, `ReleaseReason`, `SecondLockCallAt`,
    `LockCallsStarted`, `LockCallsFinished`, `LockCallsStartedAtRelease`,
    `LockCallsFinishedAtRelease`, `LockCallsReturned`, all read under `_sync`.
- `WriteTimeline` adds `HH:mm:ss.fff users lock granted or refused (sp_getapplock returned)`
  for each returned call, and `HH:mm:ss.fff released: <reason>, held <n> ms` (plan 3.1
  part 4). `Now()` now uses a `Stamp(DateTime)` helper with the same format.
- `GuardMargin` (750 ms), and T15's guard after all its existing assertions: when
  `SecondLockCallAt + WaiterSettle + GuardMargin <= HeldAt + GateCap`, `ReleaseReason` must be
  `waiter`. The message gives the reason, the hold, both lock-call start times and the
  counts at the release (plan 3.1 part 3).
- **Note, a placement choice inside the plan:** plan 4 lists `WaiterSettle` under commit 2,
  but the guard of commit 1 (plan 3.1 part 3) uses it in its condition. So the constant
  `WaiterSettle` (250 ms) is declared in commit 1, used there only by the guard; commit 2
  makes the gate use it. Nothing else moved between the commits.

**Commit 2 `50ee299` (the fix):**
- `TryReleaseForWaiter()` under `_sync`: not in manual mode, while armed, exactly one read
  held, two lock calls started and exactly one returned, and `WaiterSettle` passed since
  the second started, then `Complete("waiter")`. Called when a read matches (and does not
  make a pair), when a lock call returns, and when the settle timer fires (plan 3.1 part 1).
- `StartSettleTimer` / `SettleAsync`: started when the second lock call starts, and again
  when the read matches for whatever is left of the settle. It captures the arm generation
  and does nothing after a re-arm or disarm. If `Task.Delay` wakes early it waits out the
  rest before checking.
- The coupling comment (old lines 31-37) is rewritten as plan 3.1 part 5 says. The gate's
  own summary line for default mode, and the `ReleaseReason` doc, now name `waiter` too,
  so the comments describe the code.
- `GateCap` (2 s), `LockTimeoutMilliseconds` (5000), the line 59 assertion, and every T15
  and T16 assertion, input and constant are unchanged.

Not touched (condition 3): `api/src` (including `UserAccessStore.cs`), T9, `RedirectConcurrencyTests.cs`,
every error-pages file, `studio/`, `website/`, `.github/`, lockfiles, migrations.

**Removed lines are not assertions.** `git diff 3b31f96 50ee299 -- api/tests | grep "^-"`
lists 18 lines: the old coupling comment, the old gate summary lines, the two timeline
`AddRange` lines (now on `gate.`), `Now()`, `Release() => Disarm()`, two
`_released.TrySetResult()` (now `Complete`), the `GateMatch` line (now with `now`), the
`Task.WhenAny` line (now kept as `first`), and the inline lock filter (now
`IsUsersLockCall`). No `Assert` is removed or changed (P-6).

## 3. Commands and evidence

All commands from `D:\work\DigitalHub\dh-platform-claude-adm-04-flake\api` unless stated.
Class filter = `dotnet test tests/DigitalHub.Api.Tests/DigitalHub.Api.Tests.csproj -c Release --no-build --filter "FullyQualifiedName~UserRoleConcurrencyTests" --logger "console;verbosity=detailed"`.
Every run on `DigitalHubContent_Test` (`ApiFactory.ToTestCatalog`), Release.

### 3.1 Base, before commit 1

| Command | Exit | Output |
| --- | --- | --- |
| `git diff --exit-code 3b31f96 -- api` (repo root) | 0 | no output |
| `tasklist /FI "IMAGENAME eq testhost.exe"` | 0 | `INFO: No tasks are running which match the specified criteria.` |
| `dotnet build DigitalHub.slnx -c Release` | 0 | `13 Warning(s)`, `0 Error(s)` (existing warnings in `tools/DigitalHub.ContentImport`) |
| Class filter, 1 probe run (`base\probe-1.log`, not counted) | 0 | `Passed: 2` |
| **Base loop**, class filter 20 times (`base\run-1..20.log`) | — | `20 0` (`sort \| uniq -c` of the exit codes) |
| `npm ci` in `website/` | 0 | installed; `allow-scripts` warnings only |
| Full API suite, run 1 (`base-full-api.log`) | **1** | `Failed!  - Failed: 9, Passed: 593, Skipped: 0, Total: 602, Duration: 3 m 33 s` |
| Full API suite, run 2 (`base-full-api-2.log`), same code | 0 | `Passed!  - Failed: 0, Passed: 602, Skipped: 0, Total: 602, Duration: 2 m 55 s` |

**Reported as found: the base full suite failed once, on unmodified base code.** The 9
failures were `SchemaFormatTests.Publishing_refuses_an_id_the_website_would_refuse` (3
cases: `create pages ...: Unauthorized ... 401`, `Expected: OK, Actual: Unauthorized`),
`ListPagingTests.Audit_list_returns_page_two` (`Expected: 3, Actual: 4`), and 5
`BuildContentTests` (`InternalServerError ... "code":"internal_error"`). None is in this
change's area, and the code was the base (`git diff --exit-code 3b31f96 -- api`, exit 0).
The testhost check before the run was empty. Afterwards no other test process was
running, so I could not tell whether another agent used `DigitalHubContent_Test` during
the run; the symptoms (an extra audit row, sessions answering 401) fit shared-database
interference, but the cause is **not established**. I changed nothing, and ran the base
suite again: 602 of 602. During that second run a watcher polled every 3 s for
`testhost`/`vstest` processes from any other worktree and saw none. **Base count: 602.**

Base loop, T15 race (first `sent:` to last `answered:`), from the logs: 2.178 s to 2.686 s,
mean 2.309 s. T15's reported duration, which includes user creation and sign-in: 5 s to
10 s.

### 3.2 Commit 1, red (plan 5.1)

`dotnet build DigitalHub.slnx -c Release`: exit 0, `0 Error(s)`. Class filter 3 times
(`red\run-1..3.log`): `3 1` (3 of 3 exit 1). T16 passed in all 3 with `released: manual`.

| Run | T15 failed at | Release |
| --- | --- | --- |
| 1 | the guard | `released: cap, held 2007 ms` |
| 2 | **the first assertion**: `503 ... "code":"users_busy"` (see below) | `released: cap, held 2010 ms` |
| 3 | the guard | `released: cap, held 2006 ms` |

Run 1, the guard's message and its timeline:

```
Expected the held read to be let go by the waiter, not 'cap': held 2007 ms; lock calls started at 10:43:29.911, 10:43:30.119; at the release 2 started, 1 finished.
10:43:29.872 sent: A demotes B
10:43:29.874 sent: B demotes A
10:43:29.911 users lock requested (sp_getapplock)
10:43:29.915 users lock granted or refused (sp_getapplock returned)
10:43:29.934 matched [@userId=2f0d1f4a-...]: SELECT ... [AspNetUserRoles] ...
10:43:30.119 users lock requested (sp_getapplock)
10:43:31.941 released: cap, held 2007 ms
10:43:32.172 answered: B demotes A: 200
10:43:32.209 answered: A demotes B: 403
Matched 1; gate cap 2000 ms.
```

In runs 1 and 3 every earlier T15 assertion passed and only the guard failed: both lock
calls started and only the holder's returned before the release, as plan 5.1 expects.

**Reported as found: run 2 was the ADM-12e flake itself, with no artificial delay.** Its
failure was `A role change failed on the server: 503 {..."code":"users_busy"} | 200 {...}`:

```
10:43:40.033 users lock requested (sp_getapplock)
10:43:40.036 users lock granted or refused (sp_getapplock returned)
10:43:40.047 matched [...]
10:43:40.246 users lock requested (sp_getapplock)
10:43:42.057 released: cap, held 2010 ms
10:43:45.270 answered: A demotes B: 503
10:43:46.526 answered: B demotes A: 200
```

Plan 5.1 expected the guard to fail in all 3 runs. In run 2, T15 failed at its first
assertion, so it never reached the guard. It is still red at the base behaviour, and it
is the failure this change is about. It also gives the evidence plan 2.4 could not find.
The holder answered **4.47 s after its read was released** (42.057 to 46.526). So the time
went to the holder's own work inside the lock after the hold, not to the gate (2.0 s).
With commit 2's release the waiter would have waited about 0.25 s + 4.47 s, against 5 s:
the thin margin plan 2.4 states.

**Condition 1, as read:** the counts are those at the release (`2 started, 1 finished`).
The waiter's `sp_getapplock` returns after the disarm, so it gets no "granted or refused"
line and is not counted. That is the design (counted only while armed), not a fault.

### 3.3 Mutation A1, at commit 1 (plan 5.3 A)

The edit, never committed: `await Task.Delay(SlowHolderMs);` after the `Disarm()` in
`ReaderExecutingAsync`, before `return result;`, with `private const int SlowHolderMs = 3500;`
(`git diff --stat`: `UserRoleConcurrencyTests.cs | 3 +++`). Build exit 0. Class filter
3 times (`A1\`): `3 1`.

| Run | T15 | Lock, release and answer lines |
| --- | --- | --- |
| 1 | Failed: `A role change failed on the server: 503 {..."users_busy"} \| 200` | 16.808 requested, 16.818 returned, 17.069 requested, 18.843 `released: cap, held 2008 ms`, 22.093 `A demotes B: 503`, 22.608 `B demotes A: 200` |
| 2 | Failed: `503 ... users_busy \| 200` | 37.135, 37.138 returned, 37.285, 39.160 `released: cap, held 2010 ms`, 42.329 `A demotes B: 503`, 42.921 `B demotes A: 200` |
| 3 | Failed: `200 \| 503 ... users_busy` | 56.153, 56.166 returned, 56.329, 58.190 `released: cap, held 2007 ms`, 01.372 `B demotes A: 503`, 02.357 `A demotes B: 200` |

As expected: 3 of 3, the ADM-12e failure. Restored with `git checkout -- api/tests/DigitalHub.Api.Tests/UserRoleConcurrencyTests.cs`;
`git diff --exit-code -- tests src` exit 0; `git status --porcelain` empty.

### 3.4 Commit 2, green (plan 5.4)

`dotnet build DigitalHub.slnx -c Release`: exit 0, `0 Error(s)`. Class filter once
(`green\run-1.log`): exit 0, `Total tests: 2, Passed: 2`.

```
10:47:10.220 sent: A demotes B
10:47:10.223 sent: B demotes A
10:47:10.252 users lock requested (sp_getapplock)
10:47:10.259 users lock granted or refused (sp_getapplock returned)
10:47:10.276 matched [@userId=cfa43a21-...]: SELECT ... [AspNetUserRoles] ...
10:47:10.468 users lock requested (sp_getapplock)
10:47:10.722 released: waiter, held 446 ms
10:47:10.919 answered: B demotes A: 200
10:47:10.974 answered: A demotes B: 403
Matched 1; gate cap 2000 ms.
```

T16 in the same run: `warm-up: 2 authenticated requests, Matched 0`, the match,
`B deactivated in the database while held`, `released: manual, held 48 ms`,
`answered: B changes X to hr: 403`, `Matched 1`.

The hold is the time from the match to 250 ms after the **second lock call** started.
Here the second call started 192 ms after the match, so the hold was 446 ms, and the
release came 254 ms after the second call. Plan 5.4's "about 250" is the settle; on this
machine the hold is 0.37 s to 0.63 s (fix loop below).

**Fix loop**, class filter 20 times at `50ee299` (`fix\run-1..20.log`): `20 0`. All 20 T15
timelines read `released: waiter`, held 372 ms to 630 ms. T15 race 0.574 s to 3.666 s,
mean 0.961 s (base: 2.178 s to 2.686 s, mean 2.309 s), so about 1.35 s faster on average,
1.6 s at the median. Two runs had a slow holder and still passed: run 11, race 3.666 s, and
run 19, race 2.562 s. As plan 5.4 says, equal counts are not evidence of the fix; the
evidence is 3.2 and 3.5.

### 3.5 Mutations at commit 2 (plan 5.3)

Each edit applied, built (exit 0, `0 Error(s)`), run 3 times, restored with
`git checkout -- <file>`, and checked with `git diff --exit-code -- tests src` (exit 0)
and `git status --porcelain` (empty), then rebuilt.

**A2, 3500 ms delay (`A2\`): `2 0`, `1 1`. Plan expected 3 of 3 pass. Reported as found.**

| Run | T15 | Lines |
| --- | --- | --- |
| 1 | **Failed**: `503 ... users_busy \| 200` | 20.877 requested, 20.880 returned, 21.067 requested, 21.320 `released: waiter, held 429 ms`, 26.106 `A demotes B: 503`, 26.147 `B demotes A: 200` |
| 2 | Passed | 44.097, 44.101 returned, 44.369, 44.633 `released: waiter, held 514 ms`, 48.922 `B demotes A: 200`, 49.202 `A demotes B: 403` |
| 3 | Passed | 05.936, 05.940 returned, 06.197, 06.451 `released: waiter, held 496 ms`, 10.142 `A demotes B: 200`, 10.188 `B demotes A: 403` |

In run 1 the gate did what it should: `released: waiter`, 253 ms after the waiter's lock
call started. The holder then took 4.83 s to answer (21.320 to 26.147): the 3.5 s delay
and **about 1.33 s of its own work**. Plan 5.3 assumed about 0.1 s for that work, which
gives a 1.15 s margin. So the waiter's 5 s ran out (21.067 to 26.106, 5.04 s). This is the
residual plan section 10 names: a holder slower than about 4.75 s in all, which here is
3.5 s injected plus 1.3 s of machine stall. It is not a release by the cap, and not a
fault in the gate's logic. I did not change the gate or the delay.

**Extra, beyond the plan:** three more A2 runs, to see whether run 1 was the machine
(`A2-extra\`): `3 0`, all `released: waiter` (held 444, 436, 451 ms), holder answered
3.65 s to 3.75 s after the release. A2 stands at **5 of 6 pass**. Restored and checked the
same way.

**A3, 5500 ms delay (`A3\`): `3 1`, as expected.** All three are 503 `users_busy` after
`released: waiter` (held 473, 485, 389 ms). For example, run 1: 35.080 requested, 35.336
`released: waiter`, 40.127 `A demotes B: 503`, 41.196 `B demotes A: 200`. The limit is now
the product's own 5 s timeout.

**B, Shared lock (`B\`): `3 1`, as expected (condition 6: no Shared run was green).**
Edit: `@LockMode = N'Exclusive'` to `@LockMode = N'Shared'` in
`src/DigitalHub.Api/Content/UserAccessStore.cs` (`git diff` showed that one line).

| Run | Failure | Lines |
| --- | --- | --- |
| 1 | `Expected exactly one 200: 200 {...} \| 200 {...}` | 08.811 requested, 08.819 returned, 08.834 matched, 08.986 requested, **08.988 returned**, 08.990 matched, 08.990 `released: pair, held 156 ms`, both `200`, `Matched 2` |
| 2 | the same | 17.661, 17.664 returned, 17.677 matched, 17.845, **17.848 returned**, 17.850 matched, `released: pair, held 174 ms`, both `200`, `Matched 2` |
| 3 | the same | 27.780, 27.782 returned, 27.794 matched, 27.947, **27.949 returned**, 27.951 matched, `released: pair, held 156 ms`, both `200`, `Matched 2` |

The second lock call returned 2-3 ms after it started, so the waiter condition never held
and the pair window stayed. Restored with `git checkout -- src/DigitalHub.Api/Content/UserAccessStore.cs`;
`git diff --exit-code -- src` exit 0; `git diff --exit-code -- tests src` exit 0;
`git status --porcelain` empty.

**C, reads before the lock (`C\`): `3 1`, red 3 of 3.** Edit: in `ChangeRoleAsync`,
`if (!await TakeUsersLockAsync(cancellationToken)) return Busy();` moved from step 3 to
after step 4's `GetRolesAsync` line (`git diff` showed -2/+2 lines).

| Run | Failure | Lines |
| --- | --- | --- |
| 1 | `Expected exactly one held [AspNetUserRoles] read, got 2. A read before the lock matches too.` | 18.270 matched, 18.487 matched, 18.487 `released: pair, held 217 ms`, `200`, `403`, `Matched 2`; no lock line before the release |
| 2 | the same | 29.912 matched, 30.119 matched, `released: pair, held 208 ms`, `200`, `403`, `Matched 2` |
| 3 | the same | 40.960 matched, 41.206 matched, `released: pair, held 246 ms`, `200`, `403`, `Matched 2` |

**Reported as found, a different failure from the one the plan expected.** Plan 5.3 C
expected "two 200s". The runs gave one 200 and one 403. The lock, taken after the target
read, still keeps the two writes apart, and the later checks inside it refuse one of
them. T15 fails at its `Matched` assertion, which ADM-04 wrote for this mutation ("A read
before the lock matches too"). `Matched 2`, `released: pair`, and no lock call before the
pair release are as the plan expected. Restored; `git diff --exit-code -- src` exit 0;
`git status --porcelain` empty.

After the last mutation: `dotnet build DigitalHub.slnx -c Release` exit 0 at `50ee299`,
`git diff --exit-code -- .` (in `api/`) exit 0.

### 3.6 Full suites at `50ee299`

| Command | Exit | Output |
| --- | --- | --- |
| Full API suite, run 1 (`fix-full-api-1.log`) | 0 | `Passed!  - Failed: 0, Passed: 602, Skipped: 0, Total: 602, Duration: 2 m 45 s` |
| Full API suite, run 2 (`fix-full-api-2.log`) | 0 | `Passed!  - Failed: 0, Passed: 602, Skipped: 0, Total: 602, Duration: 2 m 52 s` |
| `dotnet test tests/DigitalHub.PublicApi.Tests/DigitalHub.PublicApi.Tests.csproj -c Release --no-build` | 0 | `Passed!  - Failed: 0, Passed: 102, Skipped: 0, Total: 102, Duration: 12 s` |

API count 602, equal to the base count (3.1). The testhost check before each run was empty.

### 3.7 Scope and cleanliness (repo root)

| Command | Exit | Output |
| --- | --- | --- |
| `git diff --stat origin/rebuild/dotnet-platform...HEAD` (before this commit) | 0 | `UserRoleConcurrencyTests.cs \| 294`, `plan-approval.md \| 114`, `plan-review.md \| 284`, `plan.md \| 709`; `4 files changed, 1383 insertions(+), 18 deletions(-)` |
| `git diff --exit-code origin/rebuild/dotnet-platform...HEAD -- api/src studio website .github` | 0 | no output |
| `git status --porcelain` | 0 | empty (no log file) |
| `grep -n -i "flak\|users_busy" docs/quality/refinement-plan-2026-10-28.md docs/quality/admin-audit-2026-10-28.md docs/deferred-items.md` | 1 | no output |

### 3.8 Not run

- **End-to-end locally: NOT RUN** (condition 7). The local e2e harness is broken (the
  coordinator's report), and no product or e2e file changes. CI job `studio` ("Studio —
  typecheck, build, end-to-end") is the e2e evidence, after the owner confirms the push.
- **CI: NOT RUN.** Nothing is pushed. Job `api` ("Integration tests (Release)", T15's TRX
  StdOut with `released: waiter`, and "Public API integration tests (Release)"), `website`,
  `studio`, `section-compare`, `screenshot-parity`, `website-browser`, `security.yml` and
  `workflow-lint.yml`, on the pull request.
- Vitest, Playwright and the website and Studio builds: not run. No file under `studio/`
  or `website/` changes. CI jobs `website` and `studio` cover them.

## 4. Risks (condition 2, and what the runs showed)

- **The cap can win a due waiter release under a thread-pool stall** (condition 2). The cap
  path stays `Complete("cap")`; it is never reclassified as `waiter`. If the pool is starved
  for more than about 750 ms, the cap's callback can run before the settle timer's, and
  the guard goes red with `ReleaseReason` `cap`, a hold of about 2000 ms, and counts
  `2 started, 1 finished`. The guard's message (reason, hold, both lock-call times,
  counts) makes that case recognisable. **It did not occur** in any run at commit 2: 20
  fix-loop runs, 1 green run, 2 full suites, and every A2, A3, B and C run recorded the
  release reason I expected (`waiter`, or `pair` for B and C).
- **A slow holder still gives 503** (plan section 10, last risk but one). It happened once
  in A2 (3.5). With the 3.5 s injected delay, the holder's own work on this machine was
  1.33 s in one run, against the 0.1 s assumed. Under a natural stall the margin is the
  0.25 s plan 2.4 states, and red run 2 (3.2) shows such a stall (4.47 s of the holder's
  own work) occurring at the base. The new timeline lines show which case a failure is.
- **Shared-database interference with the full suite** (3.1): an unexplained 9-failure run
  on the base, gone on the rerun. Not caused by this change. The tester should run the
  testhost check, and rerun once on such a failure before reporting it against the change.

## 5. Coverage table (plan section 11)

| Item | Source | Status | Evidence |
| --- | --- | --- | --- |
| The root cause is named, with evidence | Follow-up ADM-04-flake; task | Done | Plan 2.3; commit 1 red, runs 1 and 3, `released: cap, held 2007 ms` / `2006 ms` while the second lock call is unfinished; red run 2 reproduced the 503 at the base with the holder spending 4.47 s after the release (3.2) |
| Test or lock timeout decided, with the reason; no lock change | Follow-up; task; P-7 | Done | The test; `git diff --exit-code origin/rebuild/dotnet-platform...HEAD -- api/src ...` exit 0 (3.7) |
| The margin against the observed failure is stated (about 0.25 s) | Plan review round 1, Minor 3 | Done | Plan 2.4; confirmed by red run 2: 0.25 + 4.47 s against 5 s (3.2) |
| The guard is committed and red before the fix, every run | P-4; G3 checklist | Done, with a deviation | `ada215e` before `50ee299`; 3 of 3 exit 1. Runs 1 and 3 failed at the guard with `cap`; run 2 failed earlier, at the first assertion, with the natural 503 (3.2) |
| The flake reproduced with a 3.5 s delay at commit 1 (503 `users_busy`) and gone at commit 2; 5.5 s still red at commit 2 | Task; G3-1 exit line | Partly met | A1 3 of 3 503 (3.3). A2 2 of 3 pass in the planned runs: one 503 after a correct `waiter` release, from 1.33 s of the holder's own work; 3 of 3 pass in 3 extra runs, 5 of 6 in all (3.5). A3 3 of 3 503 (3.5) |
| A Shared users lock turns T15 red at commit 2 (two 200s, `Matched 2`, `released: pair`) | Plan review round 1, Major 1; P-6 | Done | B 3 of 3: `Expected exactly one 200`, `Matched 2`, `released: pair`, second call returned in 2-3 ms (3.5) |
| Reads before the lock turn T15 red at commit 2 | ADM-04 T15 design | Done, with a deviation | C 3 of 3 red, `Matched 2`, `released: pair`, no lock call before it; the outcome was 200 and 403, not two 200s, so T15 failed at its `Matched` assertion (3.5) |
| One release per arm; a late timer cannot release a later arm; `manual` recorded for T16 | Plan review round 1, Minor 2 | Done | `Complete(reason)` with `TrySetResult` and a generation-checked timer (2); T16 `released: manual` in every run (3.2, 3.4); every release line in every run shows one reason |
| T16 unchanged and green | ADM-04 T16 | Done | No T16 line changed (2); passed in every class run, including red and every mutation |
| No assertion weakened, no retry, no skip, no 503 accepted | P-6 | Done | Removed lines are not assertions (2); `GateCap`, `LockTimeoutMilliseconds` and line 59 unchanged |
| Class filter run 20 times before commit 1 and 20 times at commit 2, counted, logs outside the worktree | Task; plan review round 1, Minor 4 | Done | Base `20 0`, fix `20 0`, all fix runs `released: waiter`; race mean 2.309 s to 0.961 s (3.1, 3.4); logs in the scratchpad; `git status --porcelain` empty (3.7) |
| Full API and Public API suites pass in Release, the API count equal to the base | G-2 | Done | API 602 of 602 twice; Public API 102 of 102; base 602 (base run 1 failed with 9 unrelated failures, rerun 602 of 602; 3.1, 3.6) |
| CI `api` green, with T15's timeline showing `released: waiter`; other jobs green, e2e in `studio` | CI | NOT RUN | Needs the push the owner confirms; jobs listed in 3.8 |
| Only `UserRoleConcurrencyTests.cs` and `docs/changes/ADM-04-flake/*` changed; no `api/src`, error-pages, `studio`, `website` or workflow file | Task; B-8 | Done | `git diff --stat` and `git diff --exit-code ... -- api/src studio website .github` exit 0 (3.7) |

## 6. For the tester

- Red at `ada215e`, fix at `50ee299`. A red run can show either the guard (`cap`) or, on a
  slow run, the base's own 503: both are the base behaviour (3.2).
- A hold of 0.37 s to 0.63 s at green is expected. It runs from the match to 250 ms after
  the second lock call started, and that call starts 0.15 s to 0.4 s after the match here.
- A2 can fail on this machine when the holder's own work exceeds about 1.15 s (3.5). Its
  release line still reads `waiter`. A3, B and C are red by design.
- The base full suite once failed with 9 unrelated failures and passed on the rerun (3.1).

Status: READY FOR TEST
