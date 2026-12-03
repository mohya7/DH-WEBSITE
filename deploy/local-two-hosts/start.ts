/*
 * ISO-6 local two-host simulation (plan 3.3): two entry points that stand for two
 * servers, on one machine, with no hosts-file or IIS change.
 *
 *   node deploy/local-two-hosts/start.ts --reset-e2e [--no-build]
 *
 *   4261  website server (website/tools/serve-built.mjs), host digitalhub.localhost
 *   4262  allow-list gate stand-in, list OFF, in front of 4264: the Studio entry, host studio.localhost
 *   4263  public forms API, Production, dh_public_forms, AllowedHosts=digitalhub.localhost
 *   4264  vite preview of the built Studio, /api and /media passed to 4265
 *   4265  admin API, AllowedHosts=studio.localhost
 *
 * It is an end-to-end-class run: it drops and recreates DigitalHubContent_E2e on
 * every start and owns it while it runs (see launcherUsage in sim-env.ts and
 * deploy/README.md). Every process binds to 127.0.0.1. It prints stage names only,
 * never a connection string or a password; each child's output goes to
 * artifacts/two-hosts/logs/. It stops its own children on Ctrl+C or SIGTERM and
 * never stops anything else.
 */
import { execFileSync, execSync, spawn, type ChildProcess } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import path from "node:path";
import { e2eAdminEmail, e2eCatalog, e2eEnv, publicApiProject } from "../../studio/e2e/env.ts";
import { outboundRule } from "../../website/tools/public-forms-proxy.mjs";
import { e2eResetSql, parseLauncherArgs, ports, simulationEnv, studioOrigin, websiteOrigin } from "./sim-env.ts";

type E2e = ReturnType<typeof e2eEnv>;

/** A failure whose message holds no value and may be printed. */
class LauncherError extends Error {}

let stage = "arguments";
const children: Array<{ name: string; child: ChildProcess }> = [];
let stopping = false;

function stopChildren() {
  stopping = true;
  for (const { child } of children.reverse()) {
    if (child.pid === undefined || child.exitCode !== null) continue;
    try {
      // dotnet run and npx start grandchildren: stop the whole tree this launcher started.
      if (process.platform === "win32") execFileSync("taskkill", ["/PID", String(child.pid), "/T", "/F"], { stdio: "ignore" });
      else child.kill("SIGTERM");
    } catch {
      // Already gone.
    }
  }
}

function portAnswers(port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = net.connect(port, "127.0.0.1");
    socket.once("connect", () => { socket.destroy(); resolve(true); });
    socket.once("error", () => resolve(false));
  });
}

async function waitForPort(name: string, port: number, child: ChildProcess, limitMs = 180_000) {
  const until = Date.now() + limitMs;
  while (Date.now() < until) {
    if (child.exitCode !== null) throw new LauncherError(`${name} exited before listening; see artifacts/two-hosts/logs`);
    if (await portAnswers(port)) return;
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new LauncherError(`${name} did not listen on ${port}; see artifacts/two-hosts/logs`);
}

function run(command: string, args: string[], options: { cwd: string; env: Record<string, string> }) {
  execFileSync(command, args, { cwd: options.cwd, env: options.env, stdio: "pipe" });
}

/** npm run build: npm is a .cmd script on Windows, so it goes through the shell, as fixed text. */
function npmBuild(options: { cwd: string; env: Record<string, string> }) {
  execSync("npm run build", { cwd: options.cwd, env: options.env, stdio: "pipe" });
}

function start(name: string, command: string, args: string[], options: { cwd: string; env: Record<string, string>; logs: string }) {
  const log = fs.openSync(path.join(options.logs, `${name}.log`), "w");
  const child = spawn(command, args, { cwd: options.cwd, env: options.env, stdio: ["ignore", log, log] });
  child.on("error", () => { if (!stopping) console.error(`two-host simulation: ${name} could not start.`); });
  child.on("exit", (code) => {
    if (!stopping) {
      console.error(`two-host simulation: ${name} stopped (exit ${code ?? "signal"}); stopping the rest.`);
      stopChildren();
      process.exitCode = 1;
    }
  });
  children.push({ name, child });
  return child;
}

/** SQL as the administrator, as studio/e2e/start-api.ts runs it: the password, if any, through SQLCMDPASSWORD only. */
function runSql(e2e: E2e, database: string, sql: string) {
  const auth = e2e.sqlAdmin === null ? ["-E"] : ["-U", e2e.sqlAdmin.user];
  const env = e2e.sqlAdmin === null ? process.env : { ...process.env, SQLCMDPASSWORD: e2e.sqlAdmin.password };
  execFileSync("sqlcmd", ["-S", e2e.server, "-d", database, ...auth, "-C", "-I", "-b", "-Q", sql], { stdio: "pipe", env });
}

const escapeSql = (value: string) => value.replaceAll("'", "''");
const escapeIdent = (value: string) => value.replaceAll("]", "]]");

async function main() {
  let options;
  try {
    options = parseLauncherArgs(process.argv.slice(2));
  } catch (error) {
    console.error((error as Error).message);
    process.exitCode = 2;
    return;
  }

  stage = "ports";
  for (const port of [ports.website, ports.studio, ports.publicApi, ports.studioPreview, ports.adminApi]) {
    if (await portAnswers(port)) throw new LauncherError(`port ${port} is in use; nothing was reset or started`);
  }

  stage = "settings";
  const env = simulationEnv(process.env);
  const e2e = e2eEnv();
  const logs = path.join(env.admin.ArtifactsPath, "logs");
  fs.mkdirSync(logs, { recursive: true });
  const apiRoot = path.join(e2e.repoRoot, "api");
  const websiteRoot = path.join(e2e.repoRoot, "website");
  const studioRoot = path.join(e2e.repoRoot, "studio");
  const publicFormsTarget = `http://127.0.0.1:${ports.publicApi}`;

  if (options.build) {
    stage = "admin API Release build";
    run("dotnet", ["build", e2e.apiProject, "-c", "Release"], { cwd: apiRoot, env: env.admin });
    stage = "public API Release build";
    run("dotnet", ["build", publicApiProject, "-c", "Release"], { cwd: apiRoot, env: env.admin });
    stage = "website build";
    npmBuild({
      cwd: websiteRoot,
      env: { ...env.studio, CONTENT_SOURCE: "snapshot", PUBLIC_SITE_URL: "https://digitalhub.com.eg", PUBLIC_FORMS_API_URL: publicFormsTarget },
    });
    stage = "Studio build";
    npmBuild({ cwd: studioRoot, env: env.studio });
  }

  stage = "website web.config check";
  const target = outboundRule(fs.readFileSync(path.join(websiteRoot, "out", "web.config"), "utf8")).target;
  if (target !== `${publicFormsTarget}/api/v1/public/{R:1}`) throw new LauncherError("website/out/web.config does not forward the forms to this simulation's public API; build without --no-build");

  /* The reset: the same statements, in the same order, as studio/e2e/start-api.ts.
     e2eResetSql refuses any catalog but DigitalHubContent_E2e (L-3). */
  stage = "database reset";
  runSql(e2e, "master", e2eResetSql(e2eCatalog));
  stage = "dotnet tool restore";
  run("dotnet", ["tool", "restore"], { cwd: apiRoot, env: env.admin });
  stage = "Release migrations";
  run("dotnet", ["tool", "run", "dotnet-ef", "--", "database", "update", "--no-build", "--configuration", "Release", "--project", e2e.apiProject, "--connection", e2e.elevatedConnectionString], { cwd: apiRoot, env: env.admin });
  stage = "application grants";
  runSql(e2e, e2eCatalog, `
IF NOT EXISTS (SELECT 1 FROM sys.database_principals WHERE name = N'${escapeSql(e2e.loginName)}')
    CREATE USER [${escapeIdent(e2e.loginName)}] FOR LOGIN [${escapeIdent(e2e.loginName)}];
IF NOT EXISTS (
    SELECT 1
    FROM sys.database_role_members rm
    JOIN sys.database_principals r ON rm.role_principal_id = r.principal_id
    JOIN sys.database_principals m ON rm.member_principal_id = m.principal_id
    WHERE r.name = N'db_datareader' AND m.name = N'${escapeSql(e2e.loginName)}')
    ALTER ROLE db_datareader ADD MEMBER [${escapeIdent(e2e.loginName)}];
IF NOT EXISTS (
    SELECT 1
    FROM sys.database_role_members rm
    JOIN sys.database_principals r ON rm.role_principal_id = r.principal_id
    JOIN sys.database_principals m ON rm.member_principal_id = m.principal_id
    WHERE r.name = N'db_datawriter' AND m.name = N'${escapeSql(e2e.loginName)}')
    ALTER ROLE db_datawriter ADD MEMBER [${escapeIdent(e2e.loginName)}];
DENY UPDATE, DELETE ON dbo.audit_log TO [${escapeIdent(e2e.loginName)}];
`);
  stage = "public forms grants";
  runSql(e2e, e2eCatalog, `
IF NOT EXISTS (SELECT 1 FROM sys.database_principals WHERE name = N'dh_public_forms')
    CREATE USER [dh_public_forms] FOR LOGIN [dh_public_forms];
IF NOT EXISTS (
    SELECT 1
    FROM sys.database_role_members rm
    JOIN sys.database_principals r ON rm.role_principal_id = r.principal_id
    JOIN sys.database_principals m ON rm.member_principal_id = m.principal_id
    WHERE r.name = N'dh_public_forms_role' AND m.name = N'dh_public_forms')
    ALTER ROLE [dh_public_forms_role] ADD MEMBER [dh_public_forms];
`);

  for (const signal of ["SIGINT", "SIGTERM"] as const) {
    process.on(signal, () => { stopChildren(); process.exit(0); });
  }

  stage = "admin API start";
  const admin = start("admin-api", "dotnet", ["run", "--project", e2e.apiProject, "-c", "Release", "--no-build", "--no-launch-profile"], { cwd: path.dirname(e2e.apiProject), env: env.admin, logs });
  await waitForPort("the admin API", ports.adminApi, admin);
  stage = "public API start";
  const publicApi = start("public-api", "dotnet", ["run", "--project", publicApiProject, "-c", "Release", "--no-build", "--no-launch-profile"], { cwd: path.dirname(publicApiProject), env: env.public, logs });
  await waitForPort("the public forms API", ports.publicApi, publicApi);
  stage = "website server start";
  const websiteEnv: Record<string, string> = { WEBSITE_TEST_PORT: String(ports.website) };
  if (process.env.SystemRoot) websiteEnv.SystemRoot = process.env.SystemRoot;
  const website = start("website", process.execPath, ["tools/serve-built.mjs"], { cwd: websiteRoot, env: websiteEnv, logs });
  await waitForPort("the website server", ports.website, website);
  stage = "Studio preview start";
  const preview = start("studio-preview", process.execPath, [path.join(studioRoot, "node_modules", "vite", "bin", "vite.js"), "preview", "--host", "127.0.0.1", "--port", String(ports.studioPreview), "--strictPort"], { cwd: studioRoot, env: env.studio, logs });
  await waitForPort("vite preview", ports.studioPreview, preview);
  stage = "allow-list gate start";
  const gate = start("allow-list-gate", process.execPath, [path.join(e2e.repoRoot, "deploy", "local-two-hosts", "allow-list-gate.mjs"), "--listen", String(ports.studio), "--target", String(ports.studioPreview), "--allow", "off"], { cwd: e2e.repoRoot, env: { ...(process.env.SystemRoot ? { SystemRoot: process.env.SystemRoot } : {}) }, logs });
  await waitForPort("the allow-list gate", ports.studio, gate);

  console.log("two-host simulation ready (DigitalHubContent_E2e, reset at this start):");
  console.log(`  website: ${websiteOrigin}`);
  console.log(`  Studio:  ${studioOrigin}`);
  console.log(`  sign in as ${e2eAdminEmail} (the end-to-end test account)`);
  console.log("  Ctrl+C stops every process this launcher started.");
}

main().catch((error: unknown) => {
  // Child-process errors can contain connection strings; name the stage only, plus the launcher's own messages.
  const detail = error instanceof LauncherError ? `: ${error.message}` : "";
  console.error(`two-host simulation: ${stage} failed${detail}; nothing more was started.`);
  stopChildren();
  process.exitCode = 1;
});
