# log-forging-f4: plan approval (gate 1)

Technical lead, gate 1. Change branch `change/log-forging-f4`, worktree
`D:\work\DigitalHub\dh-platform-claude-log-forging`, cut from
`266b1240023f536958cdfeca6c3e4e51aa37b022`. I read `docs/changes/README.md`, `AGENTS.md`,
`ENGINEERING_STANDARDS.md` (B-4, B-6, B-8, S-3, A-13), the refinement plan (two merge slots,
line 21), `plan.md` (round 3 revision), `plan-review.md` (Rounds 1 and 2), ISO-2
`delivery-approval.md` "F4 weighed", and ISO-5's draft `plan.md` in
`D:\work\DigitalHub\dh-platform-claude-iso-5`. This approval is a pipeline role. It is not the
owner's confirmation and it is not an owner decision.

## Decision

Approved, with the conditions below. The plan is the right change at the right point. It
meets the condition ISO-2 gate 2 set for F4. The reviewer passed it, I checked the Minors
myself, and no owner decision is open.

## Precondition: the review

`plan-review.md` Round 2 ends `Verdict: APPROVED`, with Minors A, B and C and no Blocker or
Major. Revision row 3 of the plan applies all three. I checked B myself (below).

## ISO-2 gate 2's condition for F4

The condition (`ISO-2/delivery-approval.md`, "F4 weighed"): "the F4 fix has merged for both
APIs (escape or strip control characters in logged request values, with a red test that
sends `%0d%0a` and asserts one line)".

| Part of the condition | Where the plan meets it | Met? |
|---|---|---|
| Escape or strip control characters in logged request values | 3.1: `LogValueEscaper`, a Serilog enricher, escapes every string, `char` and `Uri` value in every property of every event, before any sink. It chooses escape, the stricter option, so the operator still sees the bytes | Yes |
| In both APIs | 4.1: one copy in each `Infrastructure` folder. The same `.Enrich.With<LogValueEscaper>()` line goes in both `Program.cs` files. A new T-D1 row keeps the two copies the same | Yes |
| A red test that sends `%0d%0a` | 5.1 T1, row `encoded-path`: `GET /api/v1/x%0d%0aFAKE-LINE-<p8>`, the tester's exact probe, in `PublicLogForgingTests.cs` and `LogForgingTests.cs`. It is committed red in commit 3, before the fix in commit 4 (4.2). C4 and C5 must show it failing | Yes |
| ...and asserts one line | T1 assertion 3 renders the event through the real console template (`LogFormat.ConsoleTemplate`, the reason for the commit-2 move). It asserts one trailing newline and no unsafe character before it. Assertion 4 asserts the escaped `\r\n` text is there, so the test cannot pass if the server never decoded the bytes (R3) | Yes |

F4's "Expected" in `ISO-2/test-report.md` ("one log line, with the control characters
escaped") is met by assertions 3 and 4 together. The plan goes beyond the condition, which
I accept: the `decoded-path` and `method` rows, T3 (MEL scopes, `char`), T5 (the framework
"Request starting" event), and the bidirectional set.

## Order and conflicts

- **Execution order.** This is a security fix that ISO-2 gate 2 made a precondition on ISO-5.
  The owner asked for it to run now: asked "Should I run the F4 log-forging fix now as its
  own change, or will you accept F4 for now so ISO-5 doesn't wait?", the owner answered
  "Run F4 fix now" (22 November 2026, in the Claude Code session). Running it before ISO-5
  keeps the order (ISO-5 before ISO-4). It does not jump a Blocker or Major ahead of an
  earlier wave, because it carries no item of its own from the refinement plan. It is one
  pull request in a slot, one fix (B-8).
- **ISO-5.** `change/ISO-5` (local only, at `266b124`, no pull request) plans to edit
  `api/src/DigitalHub.PublicApi/Program.cs` lines 48-53 (the `KnownProxies` loop). I read
  those lines on this branch: lines 48-53 are the `knownProxies` list and its `foreach`. F4
  edits only lines 24-26 (one new line after 24, and the constant at 26) and line 137. No
  line overlaps. But the insert after line 24 moves ISO-5's block down by one line, to 49-54.
  ISO-5's plan already provides for this. Its DEP-1 waits for this change to merge, its
  section 5.0 rebases and takes F4's real file list from the squash commit, and its 4.1
  names the shared file. The rule that parallel work changes different files holds, because
  ISO-5 edits that file only after F4 merges. ISO-5's current plan-review verdict is
  `CHANGES NEEDED`, with DEP-1 not met. So ISO-5 cannot get ahead of F4.
- **Other open work.** The only open pull request is #60 (`diag/redirects-e2e`, which touches
  only `studio/e2e/redirects.spec.ts`, marked do-not-merge). I checked every
  `origin/change/*` branch for the files this plan touches. The branches that touch them
  (`ADM-04` #58, `GAP-12` #40, `ISO-1` #71, `ISO-2` #76) are all merged. `ADM-04-red-t17`
  (#65) is closed. `ADM-04-wip` has no pull request. No open branch conflicts.
- **Base moved.** `origin/rebuild/dotnet-platform` is now `aca11b0` (#80).
  `git diff --stat 266b124 origin/rebuild/dotnet-platform` shows 7 files, all under
  `docs/changes/GAP-11c-deferred/` plus `docs/deferred-items.md`. None is in the plan's file
  list, and no test changed, so the 2.5 baselines still hold. See condition 8.

## Finding B, checked myself

I ran this in the worktree, on the records as they stand:

```
LC_ALL=C.UTF-8 grep -cP '[\x{061C}\x{200E}\x{200F}\x{2028}\x{2029}\x{202A}-\x{202E}\x{2066}-\x{2069}]' <file>
  plan.md         0   exit 1
  plan-review.md  0   exit 1
LC_ALL=C grep -cP '[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]' <file>      (C0 and DEL, tab/LF/CR excluded)
  plan.md         0   exit 1
  plan-review.md  0   exit 1
LC_ALL=C.UTF-8 grep -cP '[\x{0080}-\x{009F}]' <file>             (C1)
  plan.md         0   exit 1
  plan-review.md  0   exit 1
positive control: printf 'a\xe2\x80\xaeb\n' | <same bidi class>  1   exit 0
od -An -tx1 plan.md plan-review.md, UTF-8 sequences of the 3.1 set
  (d8 9c, e2 80 8e/8f/a8-ae, e2 81 a6-a9)                        0
```

So the records hold none of the raw characters. Commit 1 can be made as it stands.

## Database writes and this session's safety check

This session's safety check refuses database writes run by an agent. I rule as follows:

- **The change needs no database write.** It has no migration, no seed, no data and no
  schema (plan 6, 7). Nothing in it may write to `DigitalHubContent`, `DigitalHubContent_E2e`
  or `DigitalHubContent_Studio`.
- **The manual probe (C14a, C14b) opens no database connection.** The connection string on
  the command line names `DigitalHubContent_Studio`, with Windows authentication, only so
  the process starts (its fail-closed check). `PublicRouteGate` answers 404, and Kestrel
  answers 400, before any `DbContext` exists. The before-and-after session count is a
  read-only query of `sys.dm_exec_sessions`. If the safety check refuses even that, write
  it NOT RUN with the refusal quoted, and rest the "no connection" point on the code path.
  Do not point the probe at `DigitalHubContent_Test` or at any other database instead.
- **Integration runs.** The new tests use the existing factories on `DigitalHubContent_Test`.
  The public log-forging probes send only 404 requests. But the admin host starts
  `IdentitySeeder`, and the full suites (C9, C10) hold tests that write. So some of C4 to C11
  may be refused here. Build (C1), parity (C2, C12) and the T4 unit tests (part of C8) need
  no database. See conditions 4 and 5.

## Conditions on the developer

1. **Follow the plan exactly.** Use the commit order in 4.2: records, then the pure
   `LogFormat` move, then the red tests, then the fix with T4 and the second parity row, then
   the implementation record. Do not edit `plan.md`. If the plan cannot be followed, stop
   and return to step 1. That includes R2: if T3 or T5 is still red at commit 4, stop. Do not
   move the enricher's registration.
2. **The B check, quoted in `implementation.md`.** After commit 4, and again on the final
   head after commit 5, run these on `git diff <merge-base>...HEAD`, where the merge base is
   `266b124`, or the new base if you rebase. Quote each with its count and exit code:
   - the bidi and separator class above;
   - the C0 and DEL class above (tab, LF and CR excluded);
   - the C1 class above;
   - the positive control that proves the class matches.

   All three diff searches must print `0` and exit 1. Do the same for the new source and
   test files themselves (`git ls-files` limited to the files in 4.1), so a `.cs` file cannot
   carry a raw character that the diff's text form hides. Test inputs are built from C#
   escapes or from hex code points, and expected values are literal escape text. No raw
   character is ever typed (review B).
3. **Red first (B-6, S-3).** Commit 3 comes before commit 4 in `git log`. Quote C4 and C5 as
   the plan says: `Total: 9`, `Failed: 5`, `Passed: 4`, each failure's first assertion line,
   and T5's captured `Path`. Show the T1 `encoded-path` row failing on assertion 3 in both
   suites. That row is the test the ISO-2 condition names.
4. **Never bypass the safety check.** If it refuses a command, stop that command. Quote the
   refusal word for word in `implementation.md`, mark the step NOT RUN with the reason and
   the CI job that covers it, and report it. Do not reword, wrap, split or re-route the
   command to get past the check. Do not change the database the factories use. Do not ask
   another agent to run it for you. Run the commands that need no database (C1, C2, C3, C8's
   T4 and parity filter, C12, C13, C14a and C14b) in any case.
5. **If the red runs are refused.** If C4 or C5 cannot run here, the red evidence the ISO-2
   condition needs must come from CI on the red commit. That needs a push, and only the
   owner confirms a push. Do not push. Record the gap, and the pipeline stops for the owner
   at that point, as ADM-04 did with its red branch (#66). Gate 2 will not approve without
   red evidence from one source or the other, for both APIs.
6. **Commits (B-4).** Each subject is `log-forging-f4: <imperative summary>`, as in 4.2. Each
   body says why, and each commit ends with the attribution trailer. Commit 2 holds the pure
   move and nothing else. C3 shows that only the two literals changed.
7. **Scope.** Change only the files in 4.1, as C13 shows. Change nothing under `website/`,
   `studio/`, `.github/`, `packages/`, the migrations, the lockfiles, `ENGINEERING_STANDARDS.md`
   or ISO-5's records. In `api/src/DigitalHub.PublicApi/Program.cs`, touch only the lines 4.1
   names (after 24, 26, 137). Do not touch the `KnownProxies` block (lines 48-53), which is
   ISO-5's.
8. **Base.** The base has moved to `aca11b0`, a docs-only commit that does not overlap this
   change. You may keep `266b124` while building. Before the push, rebase onto the
   then-current `origin/rebuild/dotnet-platform`. Then re-run C1, C2 and C13 against the new
   merge base, and quote the merge base. If the base by then has changes under `api/`, re-run
   C9 to C11 too, against hashes taken from that base's `push` CI run, quoted by run id.
9. **Processes and ports.** The probe uses port 4291 only. Stop only the process you started.
   Check L0 first, and never stop a `testhost` you did not start.
10. **Secrets.** Never print a connection string or user secret. The probe's connection string
    holds no secret (Windows authentication). Print the server name only.
11. **No push and no pull request** until the owner confirms in their own words. This
    approval is not that confirmation.

## Reviewer Minors I accept

- **Round 2, A** (T5 could be green at the red commit). Applied: T5 builds and disposes its
  own factory and sends the `method` probe, so it is red at commit 3 whatever happens.
- **Round 2, B** (raw characters in the plan). Applied, and I checked it myself (above).
  Condition 2 carries it into the diff.
- **Round 2, C** (`Letter` assertion). Applied: T3 asserts on property values.
- **Round 2, the `referer` row** of T2 has no failure demonstration of its own. I accept it,
  because it shares C15 (b)'s code path.
- **Leftover wording.** The plan's opening paragraph still says "Round 2", while the revision
  log has a round 3 row. I accept it as is.
- **Residuals R4, R5, R11, R12 and R13** (`{Exception}` text, literal backslash text, future
  `AsScalar` types, other Cf characters, and double escaping on a JSON sink). Each is recorded
  with a reason and none splits a line through a value this change controls. I accept the
  risk. R4 rests on reasoning, not a test, and gate 2 will list it as an open residual in
  the pull request body.
- **A-13's "Enforced by" cell** is left for a later change (4.4). I accept that. It goes in
  the pull request's open items.

## Owner decisions

None is needed for this plan. The owner's request is quoted above. Response behaviour does
not change (T1 assertion 1), so no P-7 decision arises. Still open, for after gate 2: the
owner's confirmation to push, and the squash-merge.

Note: Round 1 ended with the verdict APPROVED, for the round 3 plan and commits 1 to 5. Round 2
below supersedes that verdict, after test-report Round 1 sent the change back to the
architect.

## Round 2 (after back-to-architect)

Technical lead, gate 1, again. Branch `change/log-forging-f4`, worktree
`D:\work\DigitalHub\dh-platform-claude-log-forging`, merge base `aca11b0`, head `4d7c652`. The
developer's commits `4c5a0f6`, `51a6eb8`, `2b6d59e`, `26ac209`, `1b7377a` and `4d7c652` stay.
I read these:
- `plan.md` as revised (round 4: 3.5, 4.1.1, 4.2 commits 6 to 9, 5.7, 5.7.1, R4 and R14 to
  R19, revision rows 4);
- `plan-review.md` Round 3;
- `test-report.md` Round 1 (untracked);
- `implementation.md` section 9;
- ISO-2 `delivery-approval.md`, "F4 weighed";
- ISO-5's draft `plan.md` and `plan-review.md`, in `D:\work\DigitalHub\dh-platform-claude-iso-5`.

This approval is a pipeline role. It is not the owner's confirmation and it is not an owner
decision.

### Decision

Approved, with the conditions below. Option B, a `ConsoleLogSink` that writes UTF-8 bytes, is
the right remedy for F1:
- it is scoped to the log sink;
- it can be tested at the byte level on a `MemoryStream`;
- it keeps Arabic readable.

The F2 whole-line pass and the F3 split are sound. The reviewer passed the plan. I take up
all five Minors as conditions, and no owner decision is open.

### Precondition: the review

`plan-review.md` Round 3 ends `Verdict: APPROVED`, with Minors A to E and no Blocker or Major.
The reviewer ran T6's precondition on this machine. On code page 437, S has 35 characters, and
U+25D9, U+266A and U+2190 encode to 0A, 0D and 1B. So T6 can see F1 here.

### What I checked myself

- **The records hold no raw characters.** In `docs/changes/log-forging-f4/`, I ran the
  condition-2 classes and a CR search on `plan.md`, `plan-review.md`, `test-report.md`,
  `implementation.md` and this file (before this edit):
  ```
  LC_ALL=C.UTF-8 grep -cP '[\x{061C}\x{200E}\x{200F}\x{2028}\x{2029}\x{202A}-\x{202E}\x{2066}-\x{2069}]'  0, exit 1 (each file)
  LC_ALL=C grep -caP '[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]'                                              0, exit 1 (each file)
  LC_ALL=C.UTF-8 grep -cP '[\x{0080}-\x{009F}]'                                                       0, exit 1 (each file)
  LC_ALL=C grep -caP '\r'                                                                             0, exit 1 (each file)
  positive controls: printf 'a\xe2\x80\xaeb\n' (bidi class) 1, exit 0; printf 'a\x1bb\n' (C0 class) 1, exit 0
  ```
  I saved `git diff aca11b0...HEAD` to a scratch file and ran the same three classes on it.
  Each printed `0` and exited 1.
- **The red evidence the ISO-2 condition needs already exists.** `test-report.md` Round 1,
  section 1, at `2b6d59e`: both suites printed `Failed: 5, Passed: 4, Total: 9` and exited 1.
  The T1 `encoded-path` row failed on "The console line is split or reordered" (assertion 3).
  The tester ran it locally, and no run was refused.
- **The base has moved again.** `origin/rebuild/dotnet-platform` is now `3b31f96` (ADM-12e,
  #81). `git diff --stat aca11b0 origin/rebuild/dotnet-platform` shows 9 files. Two are under
  `api/`:
  - `api/src/DigitalHub.ContentImport/ContentBundle.cs`;
  - `api/tests/DigitalHub.Api.Tests/ContentBundleTests.cs`.

  Neither is in this plan's file list, so there is no textual conflict. But the admin suite's
  total and its name hash change, so the plan's 617 and its 596-line hash will not hold after
  a rebase. See condition R2-9.
- **Open branches.** `gh pr list --state open` shows two pull requests. Neither conflicts:
  - #82 (`change/GAP-05`) changes `.github/workflows/ci.yml`, `website/` files,
    `docs/deferred-items.md` and its own records. This plan touches none of them.
  - #60 (`diag/redirects-e2e`, do not merge) touches only `studio/e2e/redirects.spec.ts`.
- **ISO-5.** `change/ISO-5` is still at `266b124`, and its records are untracked. Its
  `plan-review.md` now ends `Verdict: APPROVED`, and it has no `plan-approval.md` yet. Its
  DEP-1 says gate 1 approves only after this change merges, and that holds: **ISO-5 waits for
  this change to merge.**
  - The round 4 `Program.cs` edit is the `.WriteTo.Console(...)` line: public line 27 now,
    admin line 38 (`grep -n`).
  - That line is inside the footprint ISO-5's plan already names for F4: public lines 24 to 26
    and 137, shifted down one by the enricher line.
  - The `KnownProxies` block is at public lines 49 to 54 and is not touched. There is no new
    overlap.
- **Order.** This is still the owner-requested fix that ISO-2 gate 2 put before ISO-5. Asked
  "Should I run the F4 log-forging fix now as its own change, or will you accept F4 for now so
  ISO-5 doesn't wait?", the owner answered "Run F4 fix now" (22 November 2026, in the Claude
  Code session). ISO-5 still comes before ISO-4. One fix, one pull request (B-8).

### Question 1: Minors A to E

All five become conditions. None needs the plan back.

| Minor | Becomes | Where |
|---|---|---|
| A. Lone CR kept by the whole-line pass | A test and code | Condition R2-3 (red at commit 7; code and T4 row at commit 8) |
| B. No test holds the sink registration in either `Program.cs` | A test | Condition R2-4 (commit 7, a guard shown able to fail) |
| C. The sink must not close stdout; non-throwing encoder | Code | Condition R2-5 (commits 6 and 8) |
| D. Code page 720 also has an empty S | A note | Condition R2-6, in `implementation.md` |
| E. Stale text in 4.4 and section 6 | A note | Condition R2-6, in `implementation.md`, carried into the PR body at gate 2 |

### Question 2: interactive console colour (R15)

**No owner decision is needed.** I agree with the reviewer, for these reasons:
- No response, header, status, page or log text changes, so P-7's "behaviour change" does
  not arise. The settled design in `CLAUDE.md` covers the website and the Studio, not a
  developer's console.
- Redirected output, under IIS and in CI, never had colour (`applyThemeToRedirectedOutput`
  defaults to false). Only a developer running an API in an interactive window loses it.
- The colours were ESC sequences, and this fix exists to stop the sink writing ESC bytes.
- The owner asked for the F4 fix to run now. Colour is a side effect of the remedy that fix
  needs, not a separate request.

So it is not BLOCKED. Gate 2 must name R15 in the pull request's Open items, so the owner sees
it before the squash-merge, which is the owner's own decision point.

### Question 3: ISO-2 gate 2's F4 condition

The condition: "the F4 fix has merged for both APIs (escape or strip control characters in
logged request values, with a red test that sends `%0d%0a` and asserts one line)".

| Part | Status after round 4 |
|---|---|
| Escape or strip control characters in logged request values, both APIs | Met by `LogValueEscaper` in both copies (commit `26ac209`, unchanged). From commit 8 it is also met at the byte level by `ConsoleLogSink`, so no kept symbol becomes a control byte on any code page |
| A red test that sends `%0d%0a` | Met: T1 `encoded-path` in both suites, committed red at `2b6d59e` before the fix at `26ac209`, and shown red by the tester (above) |
| ...and asserts one line | Met for the rendered text by T1 assertion 3. F1 showed that the rendered text was not the whole story: on code page 437 a different input still split the console line. T6.1 asserts one line **at the byte level**, so after commit 8 "one line" holds for the bytes the operator reads, too |
| Merged | Not yet. It is met only when the owner squash-merges this pull request |

So the plan still meets the condition, and more strictly than before. At `1b7377a` it was met
in its letter but not in its intent (F1). Gate 2 checks that commit 8 turns T6 green in both
suites, locally and in CI on the Linux runner (R18).

### Conditions on the developer (round 2)

Round 1's conditions 1, 2, 4, 5, 6, 7, 9, 10 and 11 still apply, as amended here. Condition 3
is met for commits 3 and 4, and R2-8 carries it forward. R2-9 replaces condition 8.

- **R2-1. Follow the plan, with only the additions below.**
  - Make commits 6 to 9 as 4.2 says, after `4d7c652`. Do not rewrite an earlier commit. Do not
    edit `plan.md`.
  - The tests and code that conditions R2-3 to R2-5 add are the only departures from the plan.
    Gate 1 allows them here.
  - Stop if anything else cannot be followed, and the change returns to step 1. That includes
    T6.1's row-437 precondition failing on this machine or on CI (R18), and T3, T5 or T7
    staying red at commit 8. Do not weaken a test.
- **R2-1a. Records commit.** Before commit 6, commit the round 4 records as they stand, without
  changes:
  - `plan.md` (round 4);
  - `plan-review.md` (Round 3);
  - this file (Round 2);
  - `test-report.md` (Round 1, untracked now).

  Use the subject `log-forging-f4: Record the round 4 plan, its review and approval`. The plan
  then comes before the code it governs in `git log`, as commit 1 did. This commit changes no
  code.
- **R2-2. Raw-character check (round 1 condition 2), on every commit.**
  - **When.** After commit 8, again on the final head after commit 9, and again after the
    rebase (R2-9).
  - **What to run.** The three classes (bidi and separators; C0 and DEL, with tab, LF and CR
    excluded; C1) and the positive controls.
  - **Where.** On `git diff <merge-base>...HEAD`. On each new commit's own diff (`git show
    <sha>`), for the records commit and commits 6 to 9. On every file of 4.1 and 4.1.1 itself
    (`git ls-files` limited to those paths).
  - **Expect.** Every search prints `0` and exits 1. Each positive control prints `1` and exits
    0. Quote each count and exit code in `implementation.md`.
  - **Code-page symbols.** U+25D9, U+266A, U+2190 and the rest are built from code points
    (`(char)0x25D9`) or C# escapes, never typed raw, and are written as `U+XXXX` in the
    records. Run one more search for their UTF-8 sequences,
    `LC_ALL=C grep -caP '\xe2\x97\x99|\xe2\x99\xaa|\xe2\x86\x90'`, on the same diff and files.
    Expect `0`.
  - **Arabic.** The Arabic in T6.2 is built from code points too (`(char)0x0645` and so on).
- **R2-3. Minor A: a lone CR is escaped.** In both copies, `EscapeKeepingLineBreaks` keeps a
  CR only when an LF follows it, and keeps every LF. A lone CR becomes `\r`.
  - **Commit 7 (red).** Add one fact to each `ConsoleLogSinkTests.cs`,
    `A_lone_carriage_return_in_exception_text_is_escaped`.
    - It logs an exception through the sink, with a UTF-8 console encoding. The exception's
      message is `"a" + (char)0x0D + "OVERWRITE"`.
    - It asserts that every 0x0D byte in the output is followed by 0x0A.
    - It asserts that the decoded text contains `a\rOVERWRITE` as escape text.
    - It fails at commit 7, because the pass does not exist yet, and passes at commit 8. Quote
      its failure line in C19 and C20.
  - **Commit 8.** Add two rows to the T4 theory
    `Escape_keeping_line_breaks_escapes_all_but_CR_and_LF`: `000D` alone gives `\r`, and
    `000A` alone is unchanged. The existing `000D 000A` row stays.
- **R2-4. Minor B: a test holds the registration.**
  - **Where.** At commit 7, add a theory to `InfrastructureParityTests.cs`. That file is in the
    public suite, already in 4.1, and its suite is the only one with the repository-root
    locator.
  - **What it asserts.** It has two rows, `admin` and `public`. Each reads that API's
    `Program.cs` and asserts that it contains `ConsoleLogSink.ForConsole(` and
    `.Enrich.With<LogValueEscaper>()`, and does not contain `WriteTo.Console(`.
  - **It is a guard.** It passes at commit 7, because commit 6 already registers the sink.
  - **Show it can fail once, as C12 did.**
    1. Change one `Program.cs` back to
       `.WriteTo.Console(outputTemplate: LogFormat.ConsoleTemplate)`.
    2. Build, run the theory, and quote the failure.
    3. Restore the file, and quote `git status --short` showing it clean.

    Do not commit that edit.
- **R2-5. Minor C: stdout and the encoder.**
  - **Stdout.** The sink never closes or disposes the stream it is given. Either it does not
    implement `IDisposable`, or its `Dispose` only flushes. Its summary says that the stream
    belongs to the caller and that the process's stdout is never closed.
  - **Encoder.** From commit 8, `ForConsole` uses `new UTF8Encoding(false)`. That emits no
    byte-order mark and does not throw on a lone surrogate (it writes U+FFFD). Never use
    `new UTF8Encoding(false, true)` or `Encoding.UTF8`, which has a preamble, in the product.
  - Quote both points in `implementation.md`, with the line numbers in both copies.
- **R2-6. Minors D and E, as notes in `implementation.md`.**
  - **D.** Quote the measured size of S for each T6.1 row at commit 7. Code page 720 is
    expected to have an empty S, like 1252, 1256 and 65001, and to pass at commit 7 as a
    guard. The reviewer measured 437: 35, 850: 32, 864: 32, and 720, 1252 and 1256: 0. Report
    any row that differs. Do not hide it.
  - **E.** Record two corrections. First, 3.5.5 and R4 supersede 4.4's "`{Exception}` slot ...
    is not escaped": every unsafe character is escaped there except a CR LF or LF line break.
    Second, section 6's "Dependencies" leaves out `CodePagesEncodingProvider`. It is in-box
    (`System.Text.Encoding.CodePages.dll` in `Microsoft.NETCore.App` 10.0.12) and only the
    tests use it. Gate 2's PR body will use the corrected text.
- **R2-7. Counts.** R2-3 and R2-4 add tests:
  - one fact per suite (R2-3);
  - two T4 rows, in the public suite (R2-3);
  - two theory rows, in the public suite (R2-4).

  Before running anything, state the expected totals in `implementation.md`: the plan's 148
  and 617, plus these. Reconcile them with every run. C21's `Passed: 21` becomes 22 per suite,
  with the R2-3 fact.
- **R2-8. Red first for round 4 (B-6, S-3).**
  - Commit 7 comes before commit 8 in `git log`.
  - Quote C19 and C20 in full: exit code, totals, each failure's first assertion line, and the
    size of S per code page.
  - Row 437 must fail at commit 7 in both suites.
  - If this session's safety check refuses C19 or C20, round 1 conditions 4 and 5 apply. Quote
    the refusal word for word, mark it NOT RUN, and do not bypass it. Do not push, and stop for
    the owner. The T6 tests open no database, so a refusal is not expected, but the rule
    stands.
- **R2-9. Base (replaces condition 8).** The base is now `3b31f96`, which changed
  `api/src/DigitalHub.ContentImport/ContentBundle.cs` and
  `api/tests/DigitalHub.Api.Tests/ContentBundleTests.cs`.
  - You may build on `aca11b0`.
  - Before the push, rebase onto the then-current `origin/rebuild/dotnet-platform`, and quote
    the new merge base.
  - Because the base changed under `api/`, re-run C1, C2, C13, C9, C10, C11 and R2-2 after the
    rebase.
  - Take the admin and public base totals and name hashes from that base's `push` CI run,
    quoted by run id, in place of 2.5's 596 and 102. Every base test must still run under its
    old name.
- **R2-10. Manual probes (C18, C23, C24).**
  - Use ports 4291 (public) and 4292 (admin) only. Check for an existing listener first.
    Stop only the processes you started.
  - Never print the admin run's throwaway `Auth:*` values.
  - The admin run's `ConnectionStrings:Content` points at `tcp:127.0.0.1,4299`, where nothing
    listens, so no database is opened.
  - Count `DigitalHubContent_Studio` sessions, read-only, before C18 and after C24. The count
    must not change.
  - If Application Control or the safety check refuses a probe, write it NOT RUN with the
    refusal quoted. T6 covers it.
- **R2-11. Databases.** The change still needs no database write: no migration, seed, data or
  schema.
  - Only `dotnet test` touches `DigitalHubContent_Test`, after L0.
  - Never write to `DigitalHubContent`, `DigitalHubContent_E2e` or `DigitalHubContent_Studio`.
  - Never re-point a factory or a probe at another database to get past a refusal.
- **R2-12. Commits (B-4).** Use the subjects 4.2 lists, plus R2-1a's. Each commit has a body
  saying why, and the attribution trailer. Commit 6's body says why the refactor is separate.
  Commit 8 is the only commit that changes behaviour.
- **R2-13. No push and no pull request** until the owner confirms in their own words. This
  approval is not that confirmation.

### Reviewer Minors I accept (round 3)

All five become conditions (R2-3 to R2-6), so none is left as it stands. I also accept these
residuals. Gate 2 must list them in the PR's Open items:
- **R4**, as corrected: a raw CR LF or LF inside an exception message is kept, because the
  sink cannot tell it from a stack-trace line break. A lone CR is no longer kept (R2-3).
- **R14**: a viewer that reads the UTF-8 log as 8-bit Latin-1 with live C1 controls.
- **R15**: no colour on an interactive developer console (question 2).
- **R16**: how Phase D stores and reads the operator log under IIS, a hand-off to the Phase D
  deploy plan.
- **R17**: CA2254 (constant templates) as an analyzer gate for rollout step 4b. All 15 log
  calls use constant templates today.
- **R5, R11, R12, R13** and A-13's "Enforced by" cell, as accepted in Round 1.

### Owner decisions

None is needed for this plan. The owner's request is quoted above. No response changes, so no
P-7 decision arises, and R15 does not need one (question 2). Still open, for after gate 2: the
owner's confirmation to push, and the squash-merge. ISO-5's gate 1 waits for that merge.

Verdict: APPROVED
