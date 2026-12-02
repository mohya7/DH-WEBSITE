# ADM-04-flake: test report

## Round 1

Tester, 22 November 2026. Commit tested: **`b66dfff`** (head of `change/ADM-04-flake`;
the code is `50ee299`, and `git diff --exit-code 50ee299 b66dfff -- api` exits 0). Red
commit: `ada215e`. Base: `3b31f96` (`git rev-parse origin/rebuild/dotnet-platform`, and the
merge base with the head). I did not build this change.

Where: a detached checkout of my own,
`git -C D:\work\DigitalHub\dh-platform worktree add --detach D:\work\DigitalHub\dh-platform-claude-adm-04-flake-test b66dfff`,
moved to `ada215e` and `50ee299` with `git checkout --detach`. All .NET runs in Release, on
`DigitalHubContent_Test` only. Before every test run, `tasklist /FI "IMAGENAME eq testhost.exe"`
was checked by the loop script; no other testhost was running at any check (the script's
`waits.txt` was never written). I wrote nothing to `DigitalHubContent`, touched nothing in
DH-WEBSITE-main, started no server, and used no port. Logs are in my session scratchpad,
in a folder of my own, not the developer's:
`C:\Users\alimo\AppData\Local\Temp\claude\ba51dc03186fecbb\1d828f8c-ce7f-4119-958b-f9f10068b9ba\scratchpad\tester-adm04-flake\`
(`red\`, `fix\`, `fix2\`, `B\`, `A2\`, `D\`, `probe\`, the full-suite and audit logs).

Class filter, below = `dotnet test tests/DigitalHub.Api.Tests/DigitalHub.Api.Tests.csproj -c Release --no-build --filter "FullyQualifiedName~UserRoleConcurrencyTests" --logger "console;verbosity=detailed"`, from `api/`.

**Session restart.** My session restarted after the diagnostic probe (check 9) had finished
all 20 runs, with the probe edit still applied. Before anything else I ran `git status`
(`modified: api/tests/DigitalHub.Api.Tests/UserRoleConcurrencyTests.cs`) and
`git diff --exit-code -- api` (exit 1, `40 insertions`, the probe), restored with
`git checkout -- api/tests/DigitalHub.Api.Tests/UserRoleConcurrencyTests.cs`, and proved it:
`git diff --exit-code -- api` exit 0, `git status --porcelain` empty, and
`git diff --exit-code b66dfff -- api` exit 0. I then rebuilt at the clean head
(`0 Warning(s)`, `0 Error(s)`) before the full suites and the second fix loop. Every result
below comes from logs on disk, which I read again after the restart.

### Checks

#### 1. Red first: `ada215e` fails at the guard

`git checkout --detach ada215e`; `dotnet build DigitalHub.slnx -c Release`: `0 Error(s)`.
Class filter 3 times (`red\`): exits `1 1 1`.

| Run | T15 | Release | Answers | T16 |
| --- | --- | --- | --- | --- |
| 1 | Failed at the guard | `released: cap, held 2012 ms` | 200, 403 | Passed, `released: manual, held 59 ms` |
| 2 | Failed at the guard | `released: cap, held 2008 ms` | 200, 403 | Passed, `manual, held 64 ms` |
| 3 | Failed at the guard | `released: cap, held 2014 ms` | 200, 403 | Passed, `manual, held 58 ms` |

Run 1, as printed:

```
Expected the held read to be let go by the waiter, not 'cap': held 2012 ms; lock calls started at 11:11:19.098, 11:11:19.247; at the release 2 started, 1 finished.
11:11:19.098 users lock requested (sp_getapplock)
11:11:19.106 users lock granted or refused (sp_getapplock returned)
11:11:19.117 matched [@userId=774d4e94-...]: SELECT ... [AspNetUserRoles] ...
11:11:19.247 users lock requested (sp_getapplock)
11:11:21.129 released: cap, held 2012 ms
11:11:21.327 answered: A demotes B: 200
11:11:21.372 answered: B demotes A: 403
Matched 1; gate cap 2000 ms.
```

The reason is the one plan 5.1 gives: every earlier T15 assertion passed (one 200, one 403,
one admin left, `Matched 1`), and only the guard failed, with `cap`, a 2 s hold, and the
counts at the release `2 started, 1 finished` (condition 1).

#### 2. Green: `50ee299` passes, and the fix loop

`git checkout --detach 50ee299`; build `13 Warning(s)`, `0 Error(s)` (existing
`ContentImport` warnings). Class filter 12 times (`fix\`), then, after the restart and a
clean rebuild, 10 more (`fix2\`). Exits: `12 0` and `10 0`, so **22 of 22 exit 0**. Each
run, its release reason and hold, and the holder's time from the release to its answer:

| Batch, run | T15 | Release reason, hold | Release to holder's 200 | T16 |
| --- | --- | --- | --- | --- |
| fix 1 | Passed [8 s] | waiter, 402 ms | **4.026 s** | manual, 51 ms |
| fix 2 | Passed [4 s] | waiter, 380 ms | 0.147 s | manual, 66 ms |
| fix 3 | Passed [4 s] | waiter, 377 ms | 0.158 s | manual, 63 ms |
| fix 4 | Passed [3 s] | waiter, 387 ms | 0.175 s | manual, 58 ms |
| fix 5 | Passed [3 s] | waiter, 391 ms | 0.110 s | manual, 59 ms |
| fix 6 | Passed [3 s] | waiter, 380 ms | 0.138 s | manual, 51 ms |
| fix 7 | Passed [5 s] | waiter, 480 ms | 0.342 s | manual, 59 ms |
| fix 8 | Passed [4 s] | waiter, 446 ms | 0.246 s | manual, 55 ms |
| fix 9 | Passed [8 s] | waiter, 500 ms | **3.034 s** | manual, 38 ms |
| fix 10 | Passed [7 s] | waiter, 471 ms | 0.224 s | manual, 55 ms |
| fix 11 | Passed [5 s] | waiter, 472 ms | 0.207 s | manual, 67 ms |
| fix 12 | Passed [6 s] | waiter, 467 ms | 0.258 s | manual, 63 ms |
| fix2 1 | Passed [7 s] | waiter, 411 ms | 0.229 s | manual |
| fix2 2 | Passed [5 s] | waiter, 390 ms | 0.167 s | manual |
| fix2 3 | Passed [6 s] | waiter, 444 ms | 0.299 s | manual |
| fix2 4 | Passed [4 s] | waiter, 402 ms | 0.152 s | manual |
| fix2 5 | Passed [5 s] | waiter, 403 ms | 0.217 s | manual |
| fix2 6 | Passed [3 s] | waiter, 388 ms | 0.185 s | manual |
| fix2 7 | Passed [5 s] | waiter, 440 ms | 0.272 s | manual |
| fix2 8 | Passed [4 s] | waiter, 419 ms | 0.185 s | manual |
| fix2 9 | Passed [4 s] | waiter, 395 ms | 0.154 s | manual |
| fix2 10 | Passed [4 s] | waiter, 406 ms | 0.168 s | manual |

(`fix2` T16 holds: 50 to 65 ms, all `manual`.) Every run released by `waiter`, held 377 ms
to 500 ms, and every answer pair was 200 and 403. **No `cap` release occurred** in any green
run, so the condition 2 residual did not show.

Fix run 1 is the case this change is for. The holder spent 4.03 s of its own work after the
release:

```
11:12:13.332 users lock requested (sp_getapplock)
11:12:13.334 users lock granted or refused (sp_getapplock returned)
11:12:13.343 matched [...]
11:12:13.487 users lock requested (sp_getapplock)
11:12:13.746 released: waiter, held 402 ms
11:12:17.772 answered: B demotes A: 200
11:12:17.841 answered: A demotes B: 403
```

The waiter waited about 4.3 s (13.487 to the holder's commit just before 17.772), against
5 s. At the base the 2 s hold would have come on top of that, and the run would have been a
503. So the fix turned a real 503 into a pass here, with about 0.7 s to spare. See Minor 1.

#### 3. Mutation B, Shared lock, at `50ee299` (never committed)

Edit: in `api/src/DigitalHub.Api/Content/UserAccessStore.cs`, `@LockMode = N'Exclusive'` to
`@LockMode = N'Shared'`. `git diff --stat`: `UserAccessStore.cs | 2 +-` (that one line).
Build `0 Error(s)`. Class filter 3 times (`B\`): exits `1 1 1`.

| Run | Failure | Lock and release lines | `Matched` |
| --- | --- | --- | --- |
| 1 | `Expected exactly one 200: 200 {...} \| 200 {...}` | 57.094 requested, 57.104 returned, 57.118 matched, 57.243 requested, **57.245 returned**, 57.247 matched, `released: pair, held 129 ms`; both 200 at 57.487 | 2 |
| 2 | the same | 04.639, 04.642 returned, 04.654 matched, 04.801, **04.803 returned**, 04.805 matched, `released: pair, held 151 ms`; both 200 | 2 |
| 3 | the same | 13.035, 13.037 returned, 13.050 matched, 13.193, **13.196 returned**, 13.199 matched, `released: pair, held 150 ms`; both 200 | 2 |

The second lock call returned 2 to 3 ms after it started, so the waiter release never fired
and the pair window held. T16 passed in all three (`Matched 1`). Condition 6: no Shared run
was green.

Restored with `git checkout -- api/src/DigitalHub.Api/Content/UserAccessStore.cs`;
`git diff --exit-code -- api` **exit 0**; `git status --porcelain` empty (exit 0); rebuilt.

#### 4. Mutation A2, 3.5 s delay inside the lock, at `50ee299` (never committed)

Edit, in `UserRoleConcurrencyTests.cs`: `private const int SlowHolderMs = 3500;` after
`LockTimeoutMilliseconds`, and `await Task.Delay(SlowHolderMs);` after the `Disarm()` in
`ReaderExecutingAsync`, before `return result;` (`git diff --stat`: `2 ++`, checked in the
diff to be in `ReaderExecutingAsync`). Build `0 Error(s)`. Class filter 6 times (`A2\`):
exits `0 0 1 0 0 0`, so **5 of 6 pass, and 2 of the first 3**, as the developer found.

| Run | T15 | Second lock call | Release | Answers |
| --- | --- | --- | --- | --- |
| 1 | Passed | 00.248 | 00.501 `waiter, held 371 ms` | 04.204 200, 04.233 403 |
| 2 | Passed | 14.699 | 14.953 `waiter, held 436 ms` | 18.647 200, 18.691 403 |
| 3 | **Failed**: `A role change failed on the server: 200 {...} \| 503 {..."code":"users_busy"}` | 32.642 | 32.909 `waiter, held 466 ms` | **37.671 503**, 40.346 200 |
| 4 | Passed | 53.035 | 53.293 `waiter, held 428 ms` | 57.001 200, 57.041 403 |
| 5 | Passed | 09.542 | 09.801 `waiter, held 486 ms` | 13.745 200, 13.813 403 |
| 6 | Passed | 24.634 | 24.892 `waiter, held 406 ms` | 28.611 200, 28.665 403 |

In run 3 the gate let go 267 ms after the waiter's lock call started, as designed. The
waiter gave up 5.029 s after its lock request (the 5 s timeout). The holder answered
7.437 s after the release: 3.5 s injected and **about 3.9 s of its own work**. In the passing
runs that work was 0.2 s to 0.4 s. The 503 body is the RFC 7807 shape with no internals:
`{"type":"https://tools.ietf.org/html/rfc7807","title":"Another change to the users is in progress. Try again.","status":503,"code":"users_busy"}`.

Restored with `git checkout -- api/tests/DigitalHub.Api.Tests/UserRoleConcurrencyTests.cs`;
`git diff --exit-code -- api` **exit 0**; `git status --porcelain` empty (exit 0); rebuilt.

#### 5. Beyond the plan, mutation D: the settle timer never fires (never committed)

Why: condition 2 keeps the cap path as `cap` so that the guard catches a fix whose settle
timer is broken. This checks that claim. Edit: `_ = SettleAsync(delay, generation);` in
`StartSettleTimer` commented out (diff: that one line). Build `0 Error(s)`. Class filter 3
times (`D\`): exits `1 1 1`, each T15 failed at the guard:
`Expected the held read to be let go by the waiter, not 'cap': held 2004 ms` (then
`2016 ms`, `2009 ms`), answers 200 and 403, T16 passed with `manual`. So the guard catches a
fix that falls back to the full cap. Restored; `git diff --exit-code -- api` **exit 0**;
`git status --porcelain` empty.

#### 6. Full API suite, at `50ee299`

After the clean rebuild (`0 Warning(s)`, `0 Error(s)`), testhost check empty:
`dotnet test tests/DigitalHub.Api.Tests/DigitalHub.Api.Tests.csproj -c Release --no-build`,
exit **0**:

```
Passed!  - Failed:     0, Passed:   602, Skipped:     0, Total:   602, Duration: 2 m 38 s - DigitalHub.Api.Tests.dll (net10.0)
```

602 equals the base count.

#### 7. Public API suite, at `50ee299`

Testhost check empty.
`dotnet test tests/DigitalHub.PublicApi.Tests/DigitalHub.PublicApi.Tests.csproj -c Release --no-build`,
exit **0**:

```
Passed!  - Failed:     0, Passed:   102, Skipped:     0, Total:   102, Duration: 11 s - DigitalHub.PublicApi.Tests.dll (net10.0)
```

#### 8. Scope (repo root, test checkout)

| Command | Exit | Output |
| --- | --- | --- |
| `git diff --stat 3b31f96...HEAD` (at `b66dfff`) | 0 | `UserRoleConcurrencyTests.cs \| 294`, `implementation.md \| 378`, `plan-approval.md \| 114`, `plan-review.md \| 284`, `plan.md \| 709`; `5 files changed, 1761 insertions(+), 18 deletions(-)` |
| `git diff --name-only 3b31f96 HEAD` | 0 | `api/tests/DigitalHub.Api.Tests/UserRoleConcurrencyTests.cs` and the four `docs/changes/ADM-04-flake/` files only |
| `git diff --exit-code 3b31f96 HEAD -- api/src studio website .github` | 0 | no output |
| `git show --stat` of `ada215e`, `50ee299` | 0 | each touches only `UserRoleConcurrencyTests.cs` (+205/-13, +72/-6); `b66dfff` only `implementation.md` |

Commit subjects carry `ADM-04-flake:`, imperative; bodies say why; each ends with
`Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` (B-4). No error-pages file,
lockfile, migration or workflow changes. The developer's worktree `git status --porcelain`
was empty before I wrote this file.

I also read the diff for weakening (P-6). No `Assert` is removed or changed. `GateCap` (2 s),
`LockTimeoutMilliseconds` (5000) and the `GateCap * 2 <= LockTimeout` assertion are
unchanged. There is no retry, skip or accepted 503. The guard is skipped only when the second
lock call starts later than 1 s after the match, or when nothing matched; in that case the
`Matched == 1` assertion before it already fails.

#### 9. Beyond the plan: diagnostic probe for the holder's stalls (never committed)

Why: in checks 2 and 4 the holder sometimes spent 3 s to 4 s of its own work, where the
plan assumes about 0.1 s. A temporary edit traced every command while T15 was armed (start,
end, EF duration, connection, thread). It also traced any synchronous command, and ran a
50 ms heartbeat that logs whenever it wakes more than 200 ms late. Class filter 20 times
(`probe\`): `20 0`, all `released: waiter`. No run had a slow holder (0.1 s to 0.3 s), no
heartbeat was late, and no synchronous command ran. **Inconclusive**: the stall did not
recur under the probe, so its cause is still not established. The probe was restored and
proved as described under "Session restart" above.

#### 10. Security

| Check | Command | Exit | Output |
| --- | --- | --- | --- |
| npm audit, website, full tree | `npm audit --audit-level=high` in `website/` (after `npm ci`, exit 0) | 0 | `1 moderate severity vulnerability`; nothing at high or above |
| Audit gate, website | `RUNNER_TEMP=<scratchpad>/rt-web sh ../.github/security/run-npm-audit.sh website` | 0 | `website: 0 finding(s) at the gate's level; 0 known, 0 new.` |
| npm audit, Studio, full tree | `npm audit --audit-level=high` in `studio/` (after `npm ci`, exit 0) | 0 | `found 0 vulnerabilities` |
| Audit gate, Studio | `RUNNER_TEMP=<scratchpad>/rt-studio sh ../.github/security/run-npm-audit.sh studio` | 0 | `studio: 0 finding(s) at the gate's level; 0 known, 0 new.` |
| .NET audit | `RUNNER_TEMP=<scratchpad>/rt-dn sh ../.github/security/run-dotnet-audit.sh` in `api/` | 0 | `dotnet: 0 finding(s) at the gate's level; 0 known, 0 new.` |
| Semgrep 1.180.0 | `RUNNER_TEMP=<scratchpad>/rt-sg sh .github/security/run-semgrep.sh` (repo root) | 0 | `semgrep: 1 finding(s) at the gate's level; 1 known, 0 new.` (the known `AuditRollbackTests.cs:78`). No result in `UserRoleConcurrencyTests.cs`. One `Fixpoint timeout` warning on it at line 70 (taint analysis, severity `warn`), which is not a gate failure |
| gitleaks | not installed (`which gitleaks` finds nothing) | — | **NOT RUN**. Covered by the `security.yml` gitleaks job on the pull request |
| Secrets in the diff | `git diff 3b31f96 b66dfff \| grep -i -E "password\s*=\|secret\|connectionstring\|apikey\|token\s*=\|BEGIN (RSA\|PRIVATE)\|Server=\|User Id="` | 0 | only `CancellationToken cancellationToken = default` and two prose lines in the plan; no secret. My logs carry test user GUIDs and generated `@digitalhub.test` emails only; test passphrases are not printed |
| Routes: role matrix, host checks, unknown fields, body cap | — | — | **N/A**: no route, policy, DTO or middleware changes (`api/src` diff exit 0) |
| Login or permission change | — | — | **N/A**: none. The tests still run as the restricted application login on `DigitalHubContent_Test`. The race protection is still proved by mutation B (Shared lock, red 3 of 3) |
| Error shape | A2 run 3, the 503 body | — | RFC 7807, `code` `users_busy`, no internals |

#### 11. Not run

- **End-to-end (`studio` `npm run test:e2e`): pending on CI, not a failure.** The local e2e
  harness is broken (the coordinator's brief). No file under `studio/` or `website/`
  changes. CI job `studio` ("Studio — typecheck, build, end-to-end") covers it.
- **Website and Studio `npm test`, `typecheck`, `build`, `design:check`, `compare:sections`,
  browser suites: NOT RUN.** No file under `website/` or `studio/` changes, and the plan
  names none of them. CI jobs `website`, `studio`, `section-compare`, `screenshot-parity` and
  `website-browser` cover them.
- **Mutations A1, A3 and C: not repeated.** The brief asked me to repeat B and A2. I judged C
  from the code and the developer's logs (below).
- **CI: NOT RUN.** Nothing is pushed. After the owner confirms, job `api` must show T15's TRX
  timeline with `released: waiter`.

### The four results that differ from the plan

1. **Base full suite failed 9 on unmodified code, and the rerun passed.** Accepted as not
   caused by this change. At that point `git diff --exit-code 3b31f96 -- api` exited 0. None
   of the 9 (`SchemaFormatTests` 401s, `ListPagingTests` page count, `BuildContentTests` 500)
   touches users, roles or the gate. My full run at the fix is 602 of 602. The developer's
   reading (shared-database interference, not established) fits the evidence, and it was
   reported, not hidden. It is not a finding against this delivery.
2. **One red run hit the real 503 with no injected delay.** Accepted. It is the base
   behaviour, still red, and it is the flake itself. Its timeline (4.47 s of holder work
   after a 2 s `cap` release) supports plan 2.3: the gate's hold plus a holder stall uses up
   the budget. My three red runs all failed at the guard, as plan 5.1 expects.
3. **A2 passed 5 of 6, not 3 of 3.** Reproduced: mine also passed 5 of 6. In every A2 run the
   gate did what the design says (`waiter`, about 255 ms after the second lock call). The
   failing runs (the developer's and mine) came from the holder's own work, 1.3 s and 3.9 s,
   added to the injected 3.5 s. That is beyond the 4.75 s of headroom the plan states, and
   the plan calls the resulting 503 the product's designed answer (section 10). So the
   gate's half of the check passes. The plan's premise that A2 is deterministic does not hold
   on this machine. That premise rested on about 0.1 s of holder work, and the holder here
   sometimes stalls for seconds. Recorded as Minor 1, and not held against the gate's logic.
4. **C failed with 200 and 403 rather than two 200s.** Accepted. With the lock moved after
   the target read, the actor is still read fresh inside the lock (`ChangeRoleAsync` step 7,
   `UserAccessStore.cs`). So the second request sees its actor demoted and gets 403, and the
   plan's "two 200s" was a wrong prediction. T15 still goes red, at the
   `Matched == 1` assertion ("A read before the lock matches too"), which ADM-04 wrote for
   this mutation. `Matched 2` and `released: pair` with no lock call before it are as the
   plan says. The protection the plan claims is kept. Only the predicted failure line
   differs.

### Findings, most severe first

No Blocker. No Major.

**Minor 1: the holder still stalls for seconds on this machine, so the local margin is thin
and A2 is not deterministic.**
- Steps: at `50ee299`, run the class filter repeatedly (check 2), and with the A2 delay
  (check 4).
- Expected (plan 2.2, 5.3): the holder's own work inside the lock is about 0.1 s, so the fix
  leaves about 4.75 s of headroom and A2 passes 3 of 3.
- Actual: the holder's own work was 4.03 s (fix run 1) and 3.03 s (fix run 9) in 22 green
  runs, and about 3.9 s in 1 of 6 A2 runs (1.3 s in the developer's). Fix run 1 passed with
  about 0.7 s to spare. With the base's 2 s hold it would have been a 503, so the fix helps,
  but a slightly longer stall still gives a natural 503. The cause is not established: my
  20-run probe (check 9) caught no stall. The ADM-12e failure and the developer's red run 2
  show the same stall at the base, so the change did not cause it.
- This is the residual that plan sections 9 and 10 name, and that gate 1 accepted. It is not
  a defect in the delivered code. I report it because the G3 checklist asks for every Minor
  that is not fixed to become a D-NNN entry with an expiry. Gate 2 should record it that way
  or as a follow-up, the "holder stall inside the users lock" question that plan section 9
  sends to the owner if the flake recurs. No developer change is required for this round.

**Observation, not a finding:** `ReaderExecutingAsync` still ends with an unconditional
`Disarm()` after the hold, as at the base. A held read from an older arm would therefore
disarm a newer one. It cannot happen today, because each test awaits its requests before it
re-arms, and the change does not make it worse.

### Coverage rows verified (plan section 11)

| Item | Status | Evidence (this round) |
| --- | --- | --- |
| The root cause is named, with evidence | Verified | Check 1: at `ada215e` the hold is the full cap (2008 to 2014 ms) while the second lock call is unfinished (`2 started, 1 finished`). Judged item 2 |
| Test or lock timeout decided; no lock change | Verified | Check 8: `api/src` diff exit 0; `@LockTimeout = 5000` unchanged |
| The margin against the observed failure is stated (about 0.25 s) | Verified, see Minor 1 | Fix run 1 passed with about 0.7 s to spare after 4.03 s of holder work |
| The guard is committed and red before the fix | Verified | Check 1: 3 of 3 exit 1 at the guard, `cap`; check 5: the guard catches a broken settle timer |
| Flake gone at commit 2 under a 3.5 s delay | Partly verified | Check 4: 5 of 6. Every run released by `waiter`; the one 503 came from 3.9 s of holder work (Minor 1) |
| A Shared users lock turns T15 red at commit 2 | Verified | Check 3: 3 of 3, two 200s, `Matched 2`, `released: pair`, restored with `git diff --exit-code -- api` exit 0 |
| Reads before the lock turn T15 red | Verified by reading | Judged item 4; not rerun |
| One release per arm; `manual` recorded for T16 | Verified | Every run in checks 1 to 5 and 9 shows one release line for T15 and `manual` for T16 |
| T16 unchanged and green | Verified | T16 passed in all 54 class runs on `50ee299` (22 green, 3 B, 6 A2, 3 D, 20 probe) and in the 3 red runs |
| No assertion weakened, no retry, no skip, no 503 accepted | Verified | Check 8 |
| Class filter repeated at commit 2 | Verified | Check 2: 22 of 22 exit 0, all `waiter`, held 377 to 500 ms |
| Full API and Public API suites pass in Release, count equal to the base | Verified | Checks 6 and 7: 602 of 602, 102 of 102 |
| CI `api` green with `released: waiter`; e2e in `studio` | Pending on CI | Needs the push the owner confirms |
| Only `UserRoleConcurrencyTests.cs` and `docs/changes/ADM-04-flake/*` changed | Verified | Check 8 |

Track checklist (G3, as a follow-up of ADM-04):

| Item | Result |
| --- | --- |
| The finding, its evidence and its fix | Met: ADM-12e tester Minor 1, recorded as follow-up ADM-04-flake; cause and fix verified (checks 1 to 3, 5) |
| The regression test is committed and shown failing before the fix | Met: `ada215e` red 3 of 3 at the guard; `50ee299` green 22 of 22 |
| An end-to-end test for each Major | N/A: no Major, and no product behaviour change |
| A Minor that is not fixed becomes a D-NNN entry | Open for gate 2: Minor 1 |

Cleanup: after this report, the test worktree is removed with
`git -C D:\work\DigitalHub\dh-platform worktree remove`, pruned, and its folder deleted.

Verdict: APPROVED
