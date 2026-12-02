/*
 * ISO-5: starts the public forms API for the end-to-end run, after start-api.ts has
 * reset, migrated and granted DigitalHubContent_E2e and built this project.
 *
 * It runs no SQL and holds no elevated connection. The process gets only the
 * allow-listed environment of publicApiProcessEnv: Production, the dh_public_forms
 * connection to DigitalHubContent_E2e, AllowedHosts and KnownProxies of 127.0.0.1,
 * and no Auth setting. Nothing is printed: errors name the stage only.
 */
import { spawn } from "node:child_process";
import path from "node:path";
import { publicApiProcessEnv, publicApiProject } from "./env.ts";

let stage = "public API environment";
function startPublicApi() {
  const env = publicApiProcessEnv(process.env);
  stage = "public API start";
  // The project folder is the content root, so its appsettings.json is the one read.
  const api = spawn("dotnet", ["run", "--project", publicApiProject, "-c", "Release", "--no-build", "--no-launch-profile"], {
    cwd: path.dirname(publicApiProject),
    env,
    stdio: "inherit",
  });
  api.on("error", () => {
    console.error("Could not start the E2E public forms API.");
    process.exitCode = 1;
  });
  api.on("exit", (code) => { process.exitCode = code ?? 1; });
  for (const signal of ["SIGINT", "SIGTERM"] as const) {
    process.on(signal, () => api.kill(signal));
  }
}

try {
  startPublicApi();
} catch {
  // The environment holds a connection string; never print the error.
  console.error(`E2E ${stage} failed; the public forms API was not started.`);
  process.exitCode = 1;
}
