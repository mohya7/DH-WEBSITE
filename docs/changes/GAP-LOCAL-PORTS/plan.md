# GAP-LOCAL-PORTS: configurable local test ports and a local fallback for RUNNER_TEMP

## 1. Item

- Id: GAP-LOCAL-PORTS. No register id in `docs/quality/refinement-plan-2026-10-28.md` fits. A search of the plan for port, RUNNER_TEMP and EADDRINUSE finds nothing, and no GAP row covers making local runs work. The owner requested this change outside the register.
- Track: G1. The Waves 1 to 3 checklist applies where it is relevant: the change edits a pinned security script and adds no gate.
- Done when (the owner's request of 2 Dec 2026, "yes start the ports change", answering this recommendation):
  1. `website/test/screenshot-parity-browser.test.ts` no longer hard-codes its ports, so `npm test` passes when another process holds 4284. The ports stay in 42xx, and an environment variable can set them.
  2. `check:csp` defaults to 42xx ports and stays configurable.
  3. `.github/security/run-npm-audit.sh` falls back to a temp directory when `RUNNER_TEMP` is unset, and CI behaves exactly as before.

## 2. Current state

Worktree `D:\work\DigitalHub\dh-platform-claude-local-ports`, base `77d1654`.

- `website/test/screenshot-parity-browser.test.ts:189-190` passes `baselinePort: 4284, candidatePort: 4285` to `compareSites`. Two fixtures put the port into page script: line 78 has `location.port==="4284"` and line 80 has `location.port!=="4284"`. The fixture files are written in `beforeAll` (around line 160-175). CI runs this file in the "Chromium regression tests" step (`.github/workflows/ci.yml:417-421`) and sets no port variable. During GAP-FAST-URI the test failed twice with EADDRINUSE.
- `website/tools/screenshot-parity/compare.mjs:18` already exports `portFromEnv(name, fallback, env)`, which accepts ports from 1024 to 65535 and is tested in `website/test/screenshot-parity.test.ts:229-233`. `compareSites` takes `options.baselinePort` and `options.candidatePort` (lines 48-49) and passes them to `startServer` (lines 62-63).
- `website/scripts/check-csp.ts:31-32` reads `port("CSP_CHECK_PORT", 4380)` and `port("CSP_CHECK_DEBUG_PORT", 4381)`. Its header comment (lines 10-13) calls these defaults "Cursor's". No workflow runs `check:csp`: a grep of `.github/workflows` for `check:csp` and `CSP_CHECK` finds nothing.
- The last two lines of `.github/security/run-npm-audit.sh` write and read `"$RUNNER_TEMP/audit.json"`, and the gate is run as `node ../.github/security/gate.mjs npm "$RUNNER_TEMP/audit.json" "$app"`. When `RUNNER_TEMP` is unset, that path becomes `/audit.json`. Git Bash maps it to `C:\Program Files\Git\audit.json`. On Ubuntu, a non-root user cannot write there, `|| true` swallows the error, and the gate then fails because the file is missing. CI runs the script at `.github/workflows/security.yml:103`, on a GitHub runner, where `RUNNER_TEMP` is always set. The script is pinned against `.github/security/run-npm-audit.expected.sh` (comment at security.yml lines 18-20), so both files must change in the same commit. The `.github/security` tests run as `node --test .github/security/gate.test.mjs` (security.yml:81). `website/package.json` has a `typecheck` script (`tsc --noEmit`).

Hard-coded ports found in the website/ and studio/ test and check scripts:

| Location | Port | Configurable | CI sets | Decision |
| --- | --- | --- | --- | --- |
| `website/tools/screenshot-parity/compare.mjs:48-49`, `proof.mjs:45-46` | 4390/4391 | `SCREENSHOT_PORT`, `SCREENSHOT_CANDIDATE_PORT` | 4392/4393 (ci.yml:430-431) | Out of scope: already configurable. Changing the default is a later follow-up |
| `website/tools/section-compare/run.mjs:42`, `server.mjs:33` | 4190 | `SECTION_COMPARE_PORT` | 4390 (ci.yml:356) | Out of scope, for the same reason |
| `website/playwright.config.ts:2`, `website/tools/serve-built.mjs:6` | 4177 | `WEBSITE_TEST_PORT` | not set | Out of scope: CI relies on the 4177 default, so changing it would change CI |
| `studio/test/previewData.test.ts`, `studio/test/siteUrl.test.ts` | 4380, 4374, 4280 | n/a | n/a | Out of scope: these are only strings in assertions, and no socket is bound |
| `website/test/config.test.ts`, `sources.test.ts` | 5097 | n/a | n/a | Out of scope: these are URL strings, and nothing is bound |

Coordinator constraint: GAP-11b is in progress and edits `website/scripts/check-output.ts`, `website/src/design/*`, `website/test/design.test.ts`, `website/test/output.test.ts` and `docs/deferred-items.md`. This change touches none of those files. A grep for `\b4[0-9]{3}\b` in the three named script and test files found no ports, so nothing has to wait for GAP-11b.

## 3. Design

1. **Browser test: probe for a free pair of ports in the 42xx range.**
   - Add a new helper, `website/test/free-ports.ts`, that exports `findFreePortPair(env = process.env, candidates = range(4284, 4299))`. The `candidates` list exists so the helper's own tests never touch 4284-4299. If `SCREENSHOT_TEST_PORT` and `SCREENSHOT_TEST_CANDIDATE_PORT` are both set, it returns them through `portFromEnv` and does not probe. It throws if they are equal, or if only one of them is set.
   - Otherwise it tries the candidate ports in order (by default 4284 up to 4299). For each port, it opens a `net` server on 127.0.0.1, closes it, and keeps the first two ports that bind. If fewer than two bind, it throws `No two free ports in 4284-4299`.
   - In the browser test, `beforeAll` calls the helper. The fixture files get a placeholder, `__BASELINE_PORT__`, in their script, which is replaced with the probed baseline port when the files are written. `compareSites` receives the probed pair.
   - When nothing holds 4284 and 4285, as on a CI runner, the probe returns 4284 and 4285, so CI behaves exactly as today.
   - Race: another process could take a port between the probe and the server starting. That would still be EADDRINUSE, but only in that narrow window. The test-only helper accepts this; the environment override remains for full control.
2. **check-csp:** the defaults become 4282 for the site and 4283 for the browser's debug port, both in the 42xx range and outside the probe's 4284-4299. The header comment is rewritten without "Cursor's" and says the 4380 and 4381 defaults are retired. The variable names stay the same.
3. **run-npm-audit.sh:**

   ```sh
   if [ -n "${RUNNER_TEMP:-}" ]; then
     out_dir=$RUNNER_TEMP
   else
     out_dir=$(mktemp -d) || { echo "::error title=npm audit ($app)::mktemp -d failed"; exit 1; }
     trap 'rm -rf "$out_dir"' EXIT
   fi
   ```

   Both audit lines use `"$out_dir/audit.json"`. The `trap` is set only on the fallback path, so the `RUNNER_TEMP` folder is never removed. In CI the file is written to and read from exactly the same path as today. The same edit goes into `run-npm-audit.expected.sh`.

Rejected alternatives:
- **Keep only an environment variable with the 4284 default** (round 0). With 4284 held, `npm test` still fails, so it does not meet the owner's intent (plan-review finding 1).
- **Listen on port 0 inside `compareSites`.** It would mean changing `compare.mjs` and `server.mjs`, which the report runs share. It would also leave the 42xx range, against the agents' port rule.
- **Retry `compareSites` on EADDRINUSE.** This hides the failure and makes the test's cost harder to predict.
- **Change the 4390, 4177 and 4190 defaults.** CI depends on some of them, and it would widen the topic (B-8).
- **Write audit.json into the app folder.** It would leave untracked files in the worktree.

## 4. Scope

Files to create or change:
- `website/test/free-ports.ts` (new): `findFreePortPair`.
- `website/test/free-ports.test.ts` (new): the helper's tests.
- `website/test/screenshot-parity-browser.test.ts`: uses the helper, and the placeholder replaces the literal 4284 in the fixtures.
- `website/scripts/check-csp.ts`: defaults 4282 and 4283, and the header comment.
- `.github/security/run-npm-audit.sh` and `.github/security/run-npm-audit.expected.sh`: the fallback with `trap`, kept identical to each other.
- `.github/security/gate.test.mjs`: the new tests described below.
- `docs/changes/GAP-LOCAL-PORTS/*`: the change records.

Out of scope:
- `website/tools/screenshot-parity/*.mjs` is not changed.
- Every row marked out of scope in the table in section 2. These become a later follow-up: "move the remaining default ports into 42xx".
- All GAP-11b files.
- Workflows. No workflow file is edited, so `security.expected.yml` stays unchanged.

## 5. Test plan

Tests written first, each shown failing before the fix:

- **`website/test/free-ports.test.ts`** (run from `website/`). These tests never bind any port in 4284-4299, because Vitest runs them in parallel with `screenshot-parity-browser.test.ts`. Each test gets its ports from the OS by listening on port 0 on 127.0.0.1, which gives an ephemeral port (49152 and up on Windows, 32768 and up on Ubuntu). It passes those ports to the helper through `candidates`, and closes every listener in `finally`.
  - "skips a held port": the test holds port P, and takes two more OS ports Q and R, closing their listeners. It then asserts that `findFreePortPair({}, [P, Q, R])` returns `[Q, R]`. It fails today because the module does not exist.
  - "uses the variables when both are set": `findFreePortPair({ SCREENSHOT_TEST_PORT: "4290", SCREENSHOT_TEST_CANDIDATE_PORT: "4291" })` returns `[4290, 4291]` without binding anything.
  - "rejects equal ports or a single variable": both cases throw, without binding anything.
  - "throws when the range is full": the test holds two OS ports, P and Q, and `findFreePortPair({}, [P, Q])` throws `/No two free ports/`.
  - "defaults to 4284-4299": asserts the exported default candidate list without binding anything.
- **`.github/security/gate.test.mjs`, "run-npm-audit.sh falls back to a temp folder when RUNNER_TEMP is unset"** (run from the repo root)
  - Setup: the test builds a temp tree `<tmp>/website` and `<tmp>/.github/security/gate.mjs`. The stub gate records its argument `process.argv[3]` and `fs.existsSync` of that path into `<tmp>/gate-call.json`, then exits 0. A stub `npm` script goes first on PATH: it prints an empty line for `config get omit` and `{}` for `audit ... --json`.
  - Run: `spawnSync("sh", [<repo>/.github/security/run-npm-audit.sh, "website"], { cwd: <tmp>/website, env })`. Here `env` is a copy of `process.env` with `RUNNER_TEMP` deleted and PATH prefixed. This removes `RUNNER_TEMP` even inside the Security job, where the runner sets it.
  - Assertions:
    - the exit status is 0;
    - `gate-call.json` records a path that is not `/audit.json`, ends in `audit.json`, and existed when the gate ran;
    - after the run, that path's folder no longer exists, which proves the `trap` ran.
  - Red today on both Git Bash and Ubuntu: the recorded path is exactly `/audit.json`, which is deterministic on both. The developer shows the red run on Git Bash locally; the Ubuntu red run is the Security job on the first commit, which contains only the test.
- **Same file, "run-npm-audit.sh uses RUNNER_TEMP when set and leaves it in place"**
  - Same stubs, with `RUNNER_TEMP` set to a temp folder.
  - Assertions: the recorded path is `<RUNNER_TEMP>/audit.json`, it existed when the gate ran, and the file and folder still exist afterwards.
  - Green both before and after; it guards CI behaviour.

Proof by running:
- **The `npm test` proof:** the tester starts a listener on 4284 (`node -e "require('net').createServer().listen(4284,'127.0.0.1')"`) and stops only that listener afterwards. With no port variables set, from `website/`:
  - Before the change, `npm test` fails with EADDRINUSE in `screenshot-parity-browser.test.ts`.
  - After the change, `npm test` passes. The browser test uses the probed pair 4285 and 4286. The run's log, or a temporary `console.info` of the pair that is removed before commit, shows those ports.
  - Repeat the run with the variables set to 4290 and 4291; it passes with the override.
- From `website/`: `npm run build`, then `npm run check:csp` with no variables set. The output must show port 4282.

Suites and checks afterwards (no .NET code changes, so the Release-build rule does not come into play):
- From the repo root: `node --test .github/security/gate.test.mjs`.
- From the repo root: `diff .github/security/run-npm-audit.sh .github/security/run-npm-audit.expected.sh`, which must print nothing.
- From `website/`: `npm test`, `npx vitest run test/screenshot-parity-browser.test.ts`, `npm run lint` and `npm run typecheck`.
- From `website/`, with `RUNNER_TEMP` unset: `bash ../.github/security/run-npm-audit.sh website`. It must complete, create no `/audit.json`, and leave no temp folder behind.
- From `studio/`, with `RUNNER_TEMP` unset: `bash ../.github/security/run-npm-audit.sh studio`, with the same result.
- On the pull request, CI, Security and Workflow lint must be green. The "Chromium regression tests" step must still report 30 tests. End-to-end and API tests run in CI only, because the local end-to-end harness is broken.
- Track checklist for G1 Waves 1 to 3: no new gate, so no `*_BLOCKING_FROM` date or canary. Action pins are unchanged. The pinned golden copy is updated in the same commit. Baselines are not touched.

## 6. Security impact

The change edits a pinned security script. In CI it behaves the same as before, because `RUNNER_TEMP` is always set on GitHub runners and the new `trap` applies only to the fallback path. Locally, the JSON goes into a private folder created by mktemp, which is removed on exit. The probe helper is test-only and binds only to 127.0.0.1. No routes, policies, data, logins, secrets or dependencies change.

## 7. Migrations

None.

## 8. Rollback

Revert the pull request.

## 9. Owner decisions needed

None. The ports used (4284-4299 for the probe, 4282 and 4283 for check:csp) are in the 42xx range that the owner set for agents. The check:csp defaults 4380 and 4381 are retired.

## 10. Risks

- A fixture script might still compare against a literal port. The held-4284 run catches this, because the cases at lines 78 and 80 would then fail.
- In CI the probe might pick ports other than 4284 and 4285. This is harmless, because the fixtures use the placeholder. The 30-test report check in CI still applies.
- The helper tests bind ephemeral OS ports, outside 42xx, for a moment and only on 127.0.0.1. This is the only way to hold a port without colliding with the browser test or another agent's 42xx use. The OS gives out each such port only once at a time, so no other process can be holding it.
- The race between the probe and the bind could happen. It is only a narrow window, and setting the environment variables removes it.
- The script and its golden copy might drift apart, which fails the Security job. The `diff` step and the Security job catch this.
- The `trap` could remove `RUNNER_TEMP`. The "uses RUNNER_TEMP" test asserts that the folder survives.
- The stub-npm test might behave differently in Git Bash on Windows and on Ubuntu. It runs both locally and in the Security job on Ubuntu, and both runs are recorded.

## 11. Coverage table

| Item | Source | Status | Evidence |
| --- | --- | --- | --- |
| `npm test` passes with 4284 held; the browser test ports are probed in 42xx and can be set by the environment | Owner request (1); plan-review R1 finding 1 | Planned | |
| check:csp has 42xx defaults (4282, 4283), outside the probe range, and stays configurable | Owner request (2) | Planned | |
| check:csp's old defaults 4380 and 4381 are retired, and the comment says so | Plan-review R1 finding 5 | Planned | |
| free-ports.test.ts binds nothing in 4284-4299 | Plan-review R2 | Planned | |
| run-npm-audit.sh falls back to a mktemp folder when RUNNER_TEMP is unset, and removes it | Owner request (3); plan-review R1 finding 3 | Planned | |
| CI behaviour is unchanged (RUNNER_TEMP path byte-identical, 4284 and 4285 on a free runner) | Owner request (3), coordinator | Planned | |
| Survey of non-42xx ports and the scope decision | Coordinator | Planned | |
| No GAP-11b file is touched | Coordinator | Planned | |

## 12. Revision log

- **Round 0:** first plan. The coordinator's constraint on the GAP-11b files is addressed in sections 2 and 4.
- **Round 1** (plan-review.md, CHANGES NEEDED):
  - **Finding 1 (Major).** I took option (b). A test-only helper probes 4284-4299 for a free pair, so `npm test` passes with 4284 held. Environment variables still override the probe. On a free CI runner the probe returns 4284 and 4285, so CI is unchanged. The fixture scripts use a placeholder. Rejected alternatives now cover the env-only design, port 0 and retry. Done-when 1 keeps the owner's wording.
  - **Finding 2.** The red test's assertion is now concrete: the stub gate records its path, and the test asserts it is not `/audit.json`, which is deterministic on Git Bash and Ubuntu. `RUNNER_TEMP` is deleted from a copied env passed to `spawnSync`. The red run is shown locally on Git Bash and in the Security job on Ubuntu.
  - **Finding 3.** `trap 'rm -rf "$out_dir"' EXIT` is set on the fallback path only. A test asserts the fallback folder is removed and `RUNNER_TEMP` survives.
  - **Finding 4.** Section 5 names `npm run typecheck` and the folder for every command.
  - **Finding 5.** The coverage table and section 9 record that the 4380 and 4381 defaults are retired.
- **Round 2** (plan-review.md, CHANGES NEEDED; the owner allowed this round: "Yes, one more round"):
  - **Major.** The helper now takes a `candidates` list. Its tests bind only ephemeral ports from the OS (`listen(0)` on 127.0.0.1), pass them in through `candidates`, and never touch 4284-4299. The same applies to the "range full" test. A "defaults to 4284-4299" test checks the default list without binding.
  - **Minor (check:csp).** The defaults move to 4282 and 4283, outside the probe range.
  - **Minor (proof).** The `npm test` proof now names the expected probed pair (4285 and 4286 with 4284 held), how it is shown, and an override run.
