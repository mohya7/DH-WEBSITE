import { execFileSync } from "node:child_process";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const e2eCatalog = "DigitalHubContent_E2e";
export const productionCatalog = "DigitalHubContent";
export const e2eAdminEmail = "e2e-admin@digitalhub.test";
export const e2eEditorEmail = "e2e-editor@digitalhub.test";
export const e2ePassword = "E2e-Only-Passw0rd!";
/* Ports: these defaults, unless the running agent sets its own range. */
export const e2eApiPort = process.env.DH_E2E_API_PORT ?? "5099";
export const e2eStudioPort = process.env.DH_E2E_STUDIO_PORT ?? "5174";
export const e2eApiOrigin = `http://127.0.0.1:${e2eApiPort}`;
export const e2eStudioOrigin = `http://127.0.0.1:${e2eStudioPort}`;
/* The website address the e2e Studio links to (VITE_PUBLIC_SITE_URL, Phase C 9.2).
   No website needs to run: tests compare links with it and never follow them.
   DH_E2E_SITE_URL overrides it. Otherwise it is built from the Studio port this
   harness already allocated. There is no hard-coded address. */
export function e2eSiteAddress(configured: string | undefined, studioPort: string): string {
  const url = configured?.trim();
  if (url) return url;
  if (!/^[1-9][0-9]*$/.test(studioPort)) {
    throw new Error("Set DH_E2E_SITE_URL to the website address for this end-to-end run. DH_E2E_STUDIO_PORT is not a port, so the address cannot be derived from it.");
  }
  return `http://127.0.0.1:${studioPort}`;
}

export const e2eSiteUrl = e2eSiteAddress(process.env.DH_E2E_SITE_URL, e2eStudioPort);

/* ISO-5: the public forms API and the built website it is reached through. The
   website build's PUBLIC_FORMS_API_URL must be e2ePublicApiOrigin (start-website.ts
   checks it). */
export const e2ePublicApiPort = process.env.DH_E2E_PUBLIC_API_PORT ?? "5098";
export const e2eWebsitePort = process.env.DH_E2E_WEBSITE_PORT ?? "5175";
export const e2ePublicApiOrigin = `http://127.0.0.1:${e2ePublicApiPort}`;
export const e2eWebsiteOrigin = `http://127.0.0.1:${e2eWebsitePort}`;

const studioRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const repoRoot = path.resolve(studioRoot, "..");
const adminApiProject = path.join(repoRoot, "api", "src", "DigitalHub.Api", "DigitalHub.Api.csproj");
export const publicApiProject = path.join(repoRoot, "api", "src", "DigitalHub.PublicApi", "DigitalHub.PublicApi.csproj");
export const e2eArtifactsPath = path.join(repoRoot, "artifacts", "e2e");

/**
 * The public forms API's connection for the end-to-end run (ISO-5, ISO-3 hand-off):
 * ConnectionStrings__PublicForms in CI, otherwise ConnectionStrings:PublicForms from
 * the user-secrets store e2eEnv already reads. It is rewritten to DigitalHubContent_E2e,
 * and refused unless it signs in as the dh_public_forms SQL login: no Windows or
 * directory sign-in, no other login, no other database. Errors never carry the value.
 */
export function publicFormsConnectionString(raw: string | undefined): string {
  const value = raw?.trim() ?? "";
  if (!value) throw new Error("ConnectionStrings:PublicForms is not configured (the dh_public_forms login).");
  if (/(?:^|;)\s*integrated\s+security\s*=\s*(?:true|yes|sspi)\s*(?:;|$)/i.test(value)
    || /(?:^|;)\s*trusted_connection\s*=/i.test(value)
    || /(?:^|;)\s*authentication\s*=/i.test(value)) {
    throw new Error("The public forms API must sign in as the dh_public_forms SQL login, not with Windows or directory authentication.");
  }
  // Exactly one user key, in any of SqlClient's spellings, naming dh_public_forms.
  const users = [...value.matchAll(/(?:^|;)\s*(?:user\s+id|uid|user)\s*=\s*([^;]*)/gi)].map((match) => match[1].trim().toLowerCase());
  if (users.length !== 1 || users[0] !== "dh_public_forms") {
    throw new Error("The public forms API must sign in as the dh_public_forms SQL login.");
  }
  const connectionString = toE2eCatalog(value);
  assertSafeCatalog(catalogOf(connectionString));
  return connectionString;
}

/** ConnectionStrings__PublicForms in CI; otherwise ConnectionStrings:PublicForms from the user-secrets store. */
export function readPublicFormsSetting(env: NodeJS.ProcessEnv): string | undefined {
  return env.ConnectionStrings__PublicForms?.trim() || userSecret(adminApiProject, "ConnectionStrings:PublicForms");
}

/** What the public API process may inherit from the harness: the system and .NET locations, nothing else. */
const inherited = [
  "PATH", "Path", "PATHEXT", "HOME", "USERPROFILE", "TEMP", "TMP", "SystemRoot", "windir", "SystemDrive", "ComSpec",
  "ProgramData", "ProgramFiles", "APPDATA", "LOCALAPPDATA", "DOTNET_ROOT", "DOTNET_CLI_HOME", "NUGET_PACKAGES",
];

/**
 * The public API's whole environment (ISO-5, plan 3.4): an allow-list from the
 * parent plus the harness's own settings. It runs as Production, so the required
 * AllowedHosts and ForwardedHeaders:KnownProxies (DeploymentSettings) are used for
 * real; 127.0.0.1 is this harness's loopback address, not a production value. The
 * parent's Auth settings, admin connection strings, AllowedHosts and proxies never
 * reach it.
 */
export function publicApiProcessEnv(parent: NodeJS.ProcessEnv): Record<string, string> {
  const env: Record<string, string> = {};
  const copied = new Set<string>();
  for (const name of inherited) {
    // Windows reads process.env without regard to case: copy PATH or Path once.
    const value = parent[name];
    if (value !== undefined && !copied.has(name.toLowerCase())) {
      env[name] = value;
      copied.add(name.toLowerCase());
    }
  }
  Object.assign(env, {
    ASPNETCORE_ENVIRONMENT: "Production",
    ASPNETCORE_URLS: e2ePublicApiOrigin,
    ConnectionStrings__PublicForms: publicFormsConnectionString(readPublicFormsSetting(parent)),
    AllowedHosts: "127.0.0.1",
    ForwardedHeaders__KnownProxies__0: "127.0.0.1",
    Contact__PermitLimit: "1000",
    Email__Host: "",
    UseArtifactsOutput: "true",
    ArtifactsPath: e2eArtifactsPath,
  });
  assertPublicApiEnv(env);
  return env;
}

/** The final check: no Auth setting and no connection string but PublicForms, in any spelling .NET reads. */
export function assertPublicApiEnv(env: Record<string, string | undefined>): void {
  for (const key of Object.keys(env)) {
    if (key === "ConnectionStrings__PublicForms") continue;
    if (/^(ASPNETCORE_|DOTNET_)?(Auth|ConnectionStrings)(__|:)/i.test(key)) {
      throw new Error("The public forms API environment holds an Auth setting or another connection string (ADR 0001).");
    }
  }
}

/**
 * The end-to-end configuration.
 *
 * The restricted connection comes from ConnectionStrings__Content when it is set
 * in the environment (CI), otherwise from the API's user-secrets (the local
 * machine). The administrator connection, used to reset the database, grant the
 * login, and apply migrations, comes from ConnectionStrings__ContentAdmin when it
 * is set, using SQL authentication; otherwise it is the restricted connection
 * with Windows authentication, as locally. Both are rewritten to
 * DigitalHubContent_E2e, and nothing else is accepted.
 */
export function e2eEnv() {
  const apiProject = path.join(repoRoot, "api", "src", "DigitalHub.Api", "DigitalHub.Api.csproj");
  const restricted = readConnectionString(apiProject);
  const connectionString = toE2eCatalog(restricted);
  assertSafeCatalog(catalogOf(connectionString));
  const admin = process.env.ConnectionStrings__ContentAdmin?.trim();
  const elevatedConnectionString = admin ? toE2eCatalog(admin) : toIntegratedSecurity(connectionString);
  assertSafeCatalog(catalogOf(elevatedConnectionString));
  const mediaRoot = path.join(os.tmpdir(), "dh-platform-media-e2e");
  return {
    repoRoot,
    studioRoot,
    apiProject,
    connectionString,
    elevatedConnectionString,
    /** SQL authentication for the administrator connection, or null for Windows authentication. */
    sqlAdmin: admin
      ? { user: valueOf(elevatedConnectionString, "User ID", "UID") ?? "", password: valueOf(elevatedConnectionString, "Password", "PWD") ?? "" }
      : null,
    mediaRoot,
    loginName: valueOf(restricted, "User ID", "UID") ?? "dh_content_app",
    server: valueOf(connectionString, "Server", "Data Source") ?? "localhost",
    apiEnv: {
      ASPNETCORE_ENVIRONMENT: "Development",
      ASPNETCORE_URLS: e2eApiOrigin,
      ConnectionStrings__Content: connectionString,
      Media__Root: mediaRoot,
      Auth__InitialAdminEmail: e2eAdminEmail,
      Auth__InitialAdminPassword: e2ePassword,
      Auth__InitialEditorEmail: e2eEditorEmail,
      Auth__InitialEditorPassword: e2ePassword,
      /* ISO-4: the admin API answers only its configured host, as in production.
         Every e2e request reaches it as 127.0.0.1 (Playwright through e2eApiOrigin,
         the Studio through Vite's proxy, which keeps the Host). It stays
         Development, for its user-secrets; this overrides appsettings.Development.json. */
      AllowedHosts: "127.0.0.1",
      /* The limiter keys on IP plus email, so every test signing in as the same
         account from 127.0.0.1 shares one budget of 8 per hour. Raised only for
         the e2e API: the production default stays 8 in appsettings.json. */
      Auth__LoginPermitLimit: "1000",
      Database__EnsureCreated: "false",
    },
    studioEnv: {
      DH_API_URL: e2eApiOrigin,
      DH_STUDIO_PORT: e2eStudioPort,
      VITE_PUBLIC_SITE_URL: e2eSiteUrl,
    },
  };
}

export function assertSafeCatalog(catalog: string) {
  if (catalog.localeCompare(productionCatalog, undefined, { sensitivity: "accent" }) === 0) {
    throw new Error("End-to-end runs must never use DigitalHubContent.");
  }

  if (catalog !== e2eCatalog) {
    throw new Error(`End-to-end runs must use ${e2eCatalog}.`);
  }
}

function readConnectionString(apiProject: string) {
  const fromEnvironment = process.env.ConnectionStrings__Content?.trim();
  if (fromEnvironment) {
    return fromEnvironment;
  }

  const fromSecrets = userSecret(apiProject, "ConnectionStrings:Content");
  if (fromSecrets) {
    return fromSecrets;
  }

  throw new Error("ConnectionStrings:Content is not configured.");
}

/** One value from the API's user-secrets store, or undefined. Nothing is printed. */
function userSecret(apiProject: string, key: string): string | undefined {
  const output = execFileSync("dotnet", ["user-secrets", "list", "--project", apiProject], {
    encoding: "utf8",
  });
  for (const line of output.split(/\r?\n/)) {
    const separator = line.indexOf(" = ");
    if (separator === -1) {
      continue;
    }

    if (line.slice(0, separator) === key) {
      return line.slice(separator + 3).trim();
    }
  }

  return undefined;
}

function toE2eCatalog(connectionString: string) {
  const match = connectionString.match(/(Database|Initial Catalog)=([^;]+)/i);
  if (match === null || match.index === undefined) {
    throw new Error("The API connection string must name DigitalHubContent.");
  }

  const catalog = match[2];
  /* Already the end-to-end catalog: the API web server is started with
     ConnectionStrings__Content set to the derived connection (apiEnv below), and
     start-api.ts reads it back from its environment. */
  if (catalog === e2eCatalog) {
    return connectionString;
  }

  if (catalog.localeCompare(productionCatalog, undefined, { sensitivity: "accent" }) !== 0) {
    throw new Error("The API connection string must name DigitalHubContent.");
  }

  const after = match.index + match[0].length;
  if (after < connectionString.length && connectionString[after] === "_") {
    throw new Error("The API connection string must name DigitalHubContent.");
  }

  return connectionString.slice(0, match.index) + `${match[1]}=${e2eCatalog}` + connectionString.slice(after);
}

function toIntegratedSecurity(connectionString: string) {
  const stripped = connectionString
    .replace(/;?(User ID|UID|Password|PWD)=[^;]*/gi, "")
    .replace(/^;|;$/g, "");
  if (/Integrated Security=/i.test(stripped) || /Trusted_Connection=/i.test(stripped)) {
    return stripped;
  }

  return `${stripped};Integrated Security=true`;
}

function catalogOf(connectionString: string) {
  return valueOf(connectionString, "Database", "Initial Catalog") ?? "";
}

function valueOf(connectionString: string, ...keys: string[]) {
  for (const key of keys) {
    const match = connectionString.match(new RegExp(`(?:^|;)${key}=([^;]+)`, "i"));
    if (match?.[1]) {
      return match[1];
    }
  }

  return undefined;
}
