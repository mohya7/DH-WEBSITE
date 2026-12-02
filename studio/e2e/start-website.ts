/*
 * ISO-5: serves the built website for the form tests, through the one proxy rule in
 * its own out/web.config (website/tools/serve-built.mjs and public-forms-proxy.mjs).
 *
 * The harness does not build the website: that would overwrite website/out on every
 * run. It refuses to start unless out/web.config has exactly one outbound target and
 * that target is this run's public forms API, so the form tests cannot pass against
 * anything else.
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { outboundRule } from "../../website/tools/public-forms-proxy.mjs";
import { e2ePublicApiOrigin, e2eWebsitePort } from "./env.ts";

const websiteRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "website");
const build = `cd website && CONTENT_SOURCE=snapshot PUBLIC_SITE_URL=https://digitalhub.com.eg PUBLIC_FORMS_API_URL=${e2ePublicApiOrigin} npm run build`;

function startWebsite() {
  const configFile = path.join(websiteRoot, "out", "web.config");
  if (!fs.existsSync(configFile)) {
    throw new Error(`website/out/web.config is missing. Build the website first: ${build}`);
  }
  let target: string;
  try {
    target = outboundRule(fs.readFileSync(configFile, "utf8")).target;
  } catch (error) {
    throw new Error(`website/out/web.config is not usable for the form tests (${(error as Error).message}). Rebuild it: ${build}`);
  }
  const expected = `${e2ePublicApiOrigin}/api/v1/public/{R:1}`;
  if (target !== expected) {
    throw new Error(`website/out/web.config proxies the forms to ${target}, not to this run's public forms API (${expected}). Rebuild it: ${build}`);
  }

  const env: NodeJS.ProcessEnv = { WEBSITE_TEST_PORT: e2eWebsitePort };
  if (process.env.SystemRoot) env.SystemRoot = process.env.SystemRoot;
  const server = spawn(process.execPath, ["tools/serve-built.mjs"], { cwd: websiteRoot, env, stdio: "inherit" });
  server.on("error", () => {
    console.error("Could not start the E2E website.");
    process.exitCode = 1;
  });
  server.on("exit", (code) => { process.exitCode = code ?? 1; });
  for (const signal of ["SIGINT", "SIGTERM"] as const) {
    process.on(signal, () => server.kill(signal));
  }
}

try {
  startWebsite();
} catch (error) {
  console.error(`E2E website: ${(error as Error).message}`);
  process.exitCode = 1;
}
