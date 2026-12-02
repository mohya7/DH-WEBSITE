import net from "node:net";
import { portFromEnv } from "../tools/screenshot-parity/compare.mjs";

/** The ports the browser test may use: 4284-4299, inside the agents' 42xx range. */
export const DEFAULT_CANDIDATES: readonly number[] = Array.from({ length: 16 }, (_, i) => 4284 + i);

function isFree(port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.once("error", () => resolve(false));
    server.listen(port, "127.0.0.1", () => server.close(() => resolve(true)));
  });
}

/**
 * A baseline and a candidate port for the screenshot parity browser test.
 * SCREENSHOT_TEST_PORT and SCREENSHOT_TEST_CANDIDATE_PORT, when both are set,
 * are used as they are. Otherwise the first two candidates that bind on
 * 127.0.0.1 are returned. Another process can still take a port between this
 * probe and the server starting; set the variables to rule that out.
 */
export async function findFreePortPair(
  env: Record<string, string | undefined> = process.env,
  candidates: readonly number[] = DEFAULT_CANDIDATES,
): Promise<[number, number]> {
  const hasBaseline = env.SCREENSHOT_TEST_PORT !== undefined;
  const hasCandidate = env.SCREENSHOT_TEST_CANDIDATE_PORT !== undefined;
  if (hasBaseline || hasCandidate) {
    if (!hasBaseline || !hasCandidate) {
      throw new Error("Set both SCREENSHOT_TEST_PORT and SCREENSHOT_TEST_CANDIDATE_PORT, or neither.");
    }
    const baseline = portFromEnv("SCREENSHOT_TEST_PORT", 0, env);
    const candidate = portFromEnv("SCREENSHOT_TEST_CANDIDATE_PORT", 0, env);
    if (baseline === candidate) {
      throw new Error(`SCREENSHOT_TEST_PORT and SCREENSHOT_TEST_CANDIDATE_PORT must differ. Both are ${baseline}.`);
    }
    return [baseline, candidate];
  }
  const free: number[] = [];
  for (const port of candidates) {
    if (await isFree(port)) free.push(port);
    if (free.length === 2) return [free[0], free[1]];
  }
  const tried = candidates.length === 0 ? "(none)" : `${candidates[0]}-${candidates[candidates.length - 1]}`;
  throw new Error(`No two free ports in ${tried}.`);
}
