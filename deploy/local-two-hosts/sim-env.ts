/*
 * ISO-6 local two-host simulation: the process environments, the end-to-end
 * catalog reset and the launcher's arguments. c1 stub: the red tests in
 * studio/test/exposure.test.ts import these names; the implementation follows
 * in c2.
 */

export interface SimulationEnv {
  /** The admin API's environment (Studio host). */
  admin: Record<string, string>;
  /** The public forms API's environment (website host). */
  public: Record<string, string>;
  /** The Studio build's and vite preview's environment. */
  studio: Record<string, string>;
}

export interface LauncherOptions {
  resetE2e: true;
  build: boolean;
}

export function simulationEnv(_parent: NodeJS.ProcessEnv): SimulationEnv {
  return {} as SimulationEnv;
}

export function e2eResetSql(_catalog: string): string {
  return "";
}

export function parseLauncherArgs(_argv: readonly string[]): LauncherOptions {
  return {} as LauncherOptions;
}
