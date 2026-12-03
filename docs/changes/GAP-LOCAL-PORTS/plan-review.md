# GAP-LOCAL-PORTS plan review

## Round 1

Reviewed `plan.md` at base `77d1654` against ENGINEERING_STANDARDS.md, AGENTS.md, docs/PROJECT_PROFILE.md, the refinement plan and ADR 0001 (not engaged: no site/admin code or API surface changes).

### Findings

1. **Major — Section 1 Done when (1), Section 3 item 1, Section 5 browser test.** The criterion says `npm test` "no longer fails with EADDRINUSE when another process holds 4284", but the design keeps the default at 4284. `website/vitest.config` includes `test/**/*.test.ts`, so `npm test` runs this file, and with 4284 held and no variable set it still fails with EADDRINUSE. The plan's own test even expects that: "Without the variables it must fail with EADDRINUSE". The design does not meet the criterion as written. To satisfy me, either (a) reword criterion 1 to what the design delivers, "the ports can be set through `SCREENSHOT_TEST_PORT`/`SCREENSHOT_TEST_CANDIDATE_PORT`, with 42xx defaults unchanged", and record that this narrows the owner's wording, or (b) change the design so a held default no longer breaks `npm test`, for example a free 42xx pair chosen at runtime. The rejected alternative only considers port 0, not a 42xx probe.

2. **Minor — Section 5, first test.** The test is said to fail today "because the output is redirected to `/audit.json`". On Git Bash, `/audit.json` maps to `C:\Program Files\Git`. On an Ubuntu runner as a non-root user, the write fails, `|| true` swallows the error, and the gate fails on a missing file. The assertion must hold on both platforms and stay red today on both. Name the exact assertion (the stub npm's output path, or the gate's exit code and message) now, not at implementation time. Also say how the test removes `RUNNER_TEMP` when it runs inside the Security job, where it is set: use `env` without it in `spawnSync`.

3. **Minor — Section 3 item 3.** The `mktemp -d` folder is never removed. Add `trap 'rm -rf "$out_dir"' EXIT` for the fallback path only, or state why the folder is left behind. The CI path must stay byte-for-byte the same.

4. **Minor — Section 5 commands.** The package has a `typecheck` script, so name `npm run typecheck` rather than the conditional. Name the folder each command runs in (`website/`) explicitly for the `bash ../.github/security/...` lines.

5. **Minor — Section 9 / Section 10.** 4286 to 4289 are free of known use in the repo. GAP-12 used 4288 for an ad hoc API run, which is harmless. Check:csp's move from 4380 (Cursor's range, now obsolete per the working model) is fine, but record in the coverage table that the old 4380 default is retired, so that nobody depends on it.

### Checked and sound

- Current state verified: browser test lines 78, 80 and 189-190 hard-code 4284/4285. `portFromEnv` exists in compare.mjs. check-csp.ts defaults are 4380/4381 and the comment says "Cursor's". run-npm-audit.sh uses `$RUNNER_TEMP/audit.json` and is identical to its `.expected.sh` copy. Security runs `node --test .github/security/gate.test.mjs`.
- No GAP-11b file is touched, and no workflow file or `security.expected.yml` changes.
- One topic (B-8). The out-of-scope port survey is reasoned, and keeping 4177/4390/4190 leaves CI unchanged.
- P-6: no gate, baseline or test is weakened. The golden copy is updated in the same commit. No new gate, so no `*_BLOCKING_FROM` date or canary is needed.
- Security: no routes, secrets, dependencies or migrations. ADR 0001 isolation is unaffected. No .NET change, so the Release rule does not come into play.
- Rollback by revert is adequate. No owner decision is needed beyond finding 1 if option (a) is chosen and the owner's wording is narrowed. The architect may record that as a scope note.

Verdict: CHANGES NEEDED

## Round 2

Reviewed the revised `plan.md` (revision log round 1). Earlier "Verdict" line above belongs to Round 1.

### Findings

1. **Major — Section 5, `free-ports.test.ts` "skips a held port", and Section 3 item 1.** The test binds 4284 itself, while `screenshot-parity-browser.test.ts` probes and binds 4284 in the same `npm test` run. `website/vitest.config` sets no `fileParallelism` or `pool` limit, so the two files run in parallel workers. If the browser test holds 4284 first, the helper test fails with EADDRINUSE. If the helper test holds it first, the browser test's probe can pass 4284 in the window between the probe closing its server and `startServer` binding. This brings back the very failure the change removes, as a race inside our own suite. To satisfy me, the helper test must not hold a fixed port the browser test uses. For example, it passes a range override taken from a port it bound itself on 127.0.0.1, or it uses a range disjoint from 4284-4299. The "throws when the range is full" case must do the same.

2. **Minor — Section 3 item 1 and item 2.** The probe range 4284-4299 contains check:csp's new defaults 4286 and 4287. Running both at once locally gives the probe a held port, which it skips, so this is harmless. But check:csp could then fail if the probe took 4286 first. Either move check:csp outside the probe range (for example 4280 and 4281, after checking they are free of other agent use) or note the overlap in Risks.

3. **Minor — Section 5 proof run.** "`npm test` ... with 4284 still held; it must pass" will also run the helper test that binds 4284 itself, so under the current design it fails. Fixing finding 1 resolves this. Restate the expected result once the fix is in.

### Round 1 findings, checked

- R1-1 (Major): addressed by the probe design. `server.mjs:58` binds `127.0.0.1`, the same host the probe uses, so a probe that passes means the bind works, apart from the stated race. The Done-when wording is restored to the owner's.
- R1-2: the assertions are concrete (path recorded by a stub gate, folder removed), the test is red on both platforms, and `RUNNER_TEMP` is deleted from the spawned env. Sound.
- R1-3: `trap` is set only on the fallback path, and a test proves `RUNNER_TEMP` survives. Sound.
- R1-4: `npm run typecheck` and the working folders are named. Sound.
- R1-5: the retirement of 4380 and 4381 is in the coverage table. Sound.

### Checked and sound

- `compare.mjs` and `server.mjs` stay unchanged, so the report runs are unaffected.
- The CI step still asserts 30 tests (`ci.yml:421`), and the plan keeps that check.
- New files are test-only. No GAP-11b file, workflow or golden workflow is touched. No gate is weakened. There are no routes, secrets or migrations.

Verdict: CHANGES NEEDED

## Round 3

Reviewed `plan.md` after revision log round 2. The Verdict lines above belong to Rounds 1 and 2. I also checked the whole file for internal consistency, because the architect edited it by script.

### Findings

1. **Minor — Section 3 item 1.** The error text is fixed as `No two free ports in 4284-4299`, but the `candidates` parameter can now be any list, and the helper's own tests pass ephemeral ports. The message would then name a range that was never probed. Have it name the candidates actually tried, for example the first and last port or the list. The test regex `/No two free ports/` still matches.
2. **Minor — Section 5, "skips a held port".** Q and R are closed before the helper probes them, so in principle another process could take one in between. The window is tiny and the ports are ephemeral, so the test is acceptable as written. The developer should simply not "fix" a flake here by widening the assertion.

### Round 2 findings, checked

- R2-1 (Major): resolved. The helper tests bind only OS ports from `listen(0)` on 127.0.0.1 and pass them through `candidates`. The "range full" and "defaults" tests also bind nothing in 4284-4299 (plan lines 83-88), so they cannot collide with the browser test running in parallel.
- R2-2: resolved. check:csp moves to 4282 and 4283, outside the probe range. A repo grep finds no other use of 4282 or 4283 outside this change.
- R2-3: resolved. The proof names the expected pair (4285 and 4286 with 4284 held), how it is shown, and an override run with 4290 and 4291.

### Consistency check

- No stale 4286 or 4287 remains for check:csp. Sections 3, 4, 5 (line 107: "must show port 4282"), 9 and 11 agree on 4282 and 4283.
- 4380 and 4381 appear only as the current state (section 2), as the retired defaults (sections 3, 9 and 11), and in the out-of-scope studio string row, which is correct.
- The rejected alternative "Listen on port 0 inside `compareSites`" does not contradict the helper tests' use of port 0. That alternative concerns the browser test's servers, while the helper tests bind port 0 only to hold a port for a moment (Risks line 138).
- The Done-when wording, the design, the test plan and the coverage table agree. CI stays on 4284 and 4285 on a free runner, the 30-test check stays, and the `RUNNER_TEMP` path is byte-identical.
- Scope is unchanged. No GAP-11b file, workflow or golden workflow is touched. No gate is weakened. There are no routes, secrets or migrations.

Verdict: APPROVED
