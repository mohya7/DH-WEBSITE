/*
 * ISO-6 local two-host simulation (plan 3.3): the process environments, the
 * end-to-end catalog reset and the launcher's arguments. Pure, and unit-tested
 * in studio/test/exposure.test.ts (L-1 to L-4).
 *
 * The connections come from studio/e2e/env.ts, which is imported and not edited:
 * e2eEnv() for the admin API and the elevated connection, publicApiProcessEnv()
 * for the public forms API. Both are rewritten to DigitalHubContent_E2e and
 * checked there; every final catalog is checked again here. The ports and the
 * two AllowedHosts values are this machine's loopback simulation, not deploy
 * values. Errors name the stage only and never carry a value.
 */
import path from "node:path";
import { assertPublicApiEnv, assertSafeCatalog, e2eCatalog, e2eEnv, publicApiProcessEnv } from "../../studio/e2e/env.ts";

export const websiteHost = "digitalhub.localhost";
export const studioHost = "studio.localhost";
export const ports = { website: 4261, studio: 4262, publicApi: 4263, studioPreview: 4264, adminApi: 4265, standIn: 4266 } as const;
export const websiteOrigin = `http://${websiteHost}:${ports.website}`;
export const studioOrigin = `http://${studioHost}:${ports.studio}`;
const loopback = (port: number) => `http://127.0.0.1:${port}`;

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

/** The text the launcher prints, and refuses with, when --reset-e2e is missing (plan 3.3, gate 1 C-8). */
export const launcherUsage = [
  "usage: node deploy/local-two-hosts/start.ts --reset-e2e [--no-build]",
  "",
  "The local two-host simulation is an end-to-end-class run. On every start it",
  "drops and recreates DigitalHubContent_E2e and owns it while it runs.",
  "- Do not start it while any end-to-end run (local Playwright, or an agent's) is in progress.",
  "- It is not the manual-review environment; manual review stays on DigitalHubContent_Studio.",
  "- Anything entered in it is lost at its next start or the next end-to-end run.",
  "--reset-e2e says you have read this. --no-build skips the builds.",
].join("\n");

function catalogOf(connectionString: string): string {
  return /(?:^|;)\s*(?:Database|Initial Catalog)\s*=\s*([^;]+)/i.exec(connectionString)?.[1]?.trim() ?? "";
}

function stage<T>(name: string, work: () => T): T {
  try {
    return work();
  } catch {
    throw new Error(`The two-host simulation could not prepare its settings (stage: ${name}).`);
  }
}

function withoutConnectionStrings(parent: NodeJS.ProcessEnv): Record<string, string> {
  const env: Record<string, string> = {};
  for (const [key, value] of Object.entries(parent)) {
    if (value !== undefined && !/^(ASPNETCORE_|DOTNET_)?ConnectionStrings(__|:)/i.test(key)) env[key] = value;
  }
  return env;
}

/** The three process environments. Throws, naming the stage only, unless every catalog is DigitalHubContent_E2e. */
export function simulationEnv(parent: NodeJS.ProcessEnv): SimulationEnv {
  const e2e = stage("admin API connection", () => e2eEnv());
  const artifactsPath = path.join(e2e.repoRoot, "artifacts", "two-hosts");

  const admin = stage("admin API environment", () => {
    const env: Record<string, string> = {
      ...withoutConnectionStrings(parent),
      ...e2e.apiEnv,
      ASPNETCORE_URLS: loopback(ports.adminApi),
      AllowedHosts: studioHost,
      UseArtifactsOutput: "true",
      ArtifactsPath: artifactsPath,
    };
    assertSafeCatalog(catalogOf(env.ConnectionStrings__Content ?? ""));
    return env;
  });

  const publicApi = stage("public API environment", () => {
    const env: Record<string, string> = {
      ...publicApiProcessEnv(parent),
      ASPNETCORE_URLS: loopback(ports.publicApi),
      AllowedHosts: websiteHost,
      ForwardedHeaders__KnownProxies__0: "127.0.0.1",
      ArtifactsPath: artifactsPath,
    };
    assertPublicApiEnv(env);
    assertSafeCatalog(catalogOf(env.ConnectionStrings__PublicForms ?? ""));
    return env;
  });

  const studio: Record<string, string> = {
    ...withoutConnectionStrings(parent),
    VITE_PUBLIC_SITE_URL: websiteOrigin,
    DH_API_URL: loopback(ports.adminApi),
  };

  return { admin, public: publicApi, studio };
}

/** The drop-and-create batch, as in studio/e2e/start-api.ts. Throws unless the catalog is exactly DigitalHubContent_E2e. */
export function e2eResetSql(catalog: string): string {
  assertSafeCatalog(catalog);
  if (catalog !== e2eCatalog) throw new Error(`The simulation resets ${e2eCatalog} only.`);
  return `
IF DB_ID(N'${e2eCatalog}') IS NOT NULL
BEGIN
    ALTER DATABASE [${e2eCatalog}] SET SINGLE_USER WITH ROLLBACK IMMEDIATE;
    DROP DATABASE [${e2eCatalog}];
END
CREATE DATABASE [${e2eCatalog}];
`;
}

/** The launcher's arguments. Refuses to start without --reset-e2e. */
export function parseLauncherArgs(argv: readonly string[]): LauncherOptions {
  let reset = false;
  let build = true;
  for (const argument of argv) {
    if (argument === "--reset-e2e") reset = true;
    else if (argument === "--no-build") build = false;
    else throw new Error(`unknown option ${argument.replace(/[\u0000-\u001f\u007f-\u009f]/g, "?")}\n\n${launcherUsage}`);
  }
  if (!reset) throw new Error(`--reset-e2e is required: this simulation drops DigitalHubContent_E2e and must not run during an end-to-end run.\n\n${launcherUsage}`);
  return { resetE2e: true, build };
}
