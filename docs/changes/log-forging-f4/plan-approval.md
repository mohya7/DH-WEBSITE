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

Verdict: APPROVED
