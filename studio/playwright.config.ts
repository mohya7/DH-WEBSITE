import { defineConfig } from "@playwright/test";
import { e2eApiOrigin, e2eEnv, e2ePublicApiPort, e2eStudioOrigin, e2eStudioPort, e2eWebsiteOrigin } from "./e2e/env";

const env = e2eEnv();

export default defineConfig({
  testDir: "./e2e",
  testMatch: "**/*.spec.ts",
  fullyParallel: false,
  workers: 1,
  timeout: 90_000,
  expect: { timeout: 15_000 },
  reporter: [["list"]],
  use: {
    baseURL: e2eStudioOrigin,
    trace: "retain-on-failure",
  },
  globalSetup: "./e2e/global-setup.ts",
  webServer: [
    {
      command: 'node studio/e2e/start-api.ts',
      url: `${e2eApiOrigin}/health`,
      reuseExistingServer: false,
      timeout: 240_000,
      stdout: "pipe",
      stderr: "pipe",
      cwd: env.repoRoot,
      env: env.apiEnv,
    },
    /* ISO-5: the public forms API, then the built website that proxies to it. Playwright
       starts these one at a time, so the admin API above has already reset, migrated
       and granted DigitalHubContent_E2e and built the public API. The public API answers
       404 on every path but its two POST routes, so readiness is its port. */
    {
      command: "node studio/e2e/start-public-api.ts",
      port: Number(e2ePublicApiPort),
      reuseExistingServer: false,
      timeout: 120_000,
      stdout: "pipe",
      stderr: "pipe",
      cwd: env.repoRoot,
    },
    {
      command: "node studio/e2e/start-website.ts",
      url: e2eWebsiteOrigin,
      reuseExistingServer: false,
      timeout: 60_000,
      cwd: env.repoRoot,
    },
    {
      command: `npx vite --host 127.0.0.1 --port ${e2eStudioPort} --strictPort`,
      url: e2eStudioOrigin,
      reuseExistingServer: false,
      timeout: 60_000,
      cwd: env.studioRoot,
      env: env.studioEnv,
    },
  ],
});
