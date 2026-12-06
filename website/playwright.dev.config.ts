/*
 * npm run test:dev — website-dev-hydration's local browser check (T2).
 *
 * Runs dev-tests/hydration.spec.ts twice: against `npm run dev` (project "dev")
 * and against out/ from `npm run build`, served statically (project "built").
 * The same assertions prove both sides: no hydration or script-tag errors, no
 * /_next/ request, and the design scripts' work on the page as out/ ships it.
 *
 * It is local only, not part of `npm run test:browser` or CI: it needs `next
 * dev`. It needs a prior `npm run build`.
 *
 * The browser context is fixed because the state checks depend on it:
 * installed Chrome, 1440x900 (#servicesPin switches at max-width 991px), and
 * reduced motion OFF, because js/hero-fluid.js returns early under
 * prefers-reduced-motion: reduce or pointer: coarse, leaving the canvases at
 * their 300x150 default. Do not copy playwright.config.ts's reducedMotion.
 */
import fs from "node:fs";
import path from "node:path";
import { defineConfig } from "@playwright/test";

const devPort = Number(process.env.WEBSITE_DEV_PORT ?? 4234);
const builtPort = Number(process.env.WEBSITE_BUILT_PORT ?? 4237);
const devURL = `http://127.0.0.1:${devPort}`;
const builtURL = `http://127.0.0.1:${builtPort}`;

if (!fs.existsSync(path.join(process.cwd(), "out", "index.html"))) {
  throw new Error("npm run test:dev needs out/ from `npm run build` first: out/index.html is missing.");
}

export default defineConfig({
  testDir: "./dev-tests",
  workers: 1,
  timeout: 120_000,
  use: {
    browserName: "chromium",
    channel: "chrome",
    viewport: { width: 1440, height: 900 },
    hasTouch: false,
    isMobile: false,
    contextOptions: { reducedMotion: "no-preference" },
  },
  projects: [
    { name: "dev", use: { baseURL: devURL } },
    { name: "built", use: { baseURL: builtURL } },
  ],
  webServer: [
    {
      // -H 127.0.0.1 as the owner ran it: plain `next dev` on 0.0.0.0 refuses the 127.0.0.1 origin its
      // HMR socket (403), and then never hydrates, which would hide the errors this test exists to catch.
      command: `npm run dev -- -p ${devPort} -H 127.0.0.1`,
      url: devURL,
      reuseExistingServer: false,
      timeout: 180_000,
      // Piped so the "Website dev preview: ..." line, with next dev's internal port, is in the output.
      stdout: "pipe",
      env: { CONTENT_SOURCE: "snapshot", PUBLIC_SITE_URL: devURL },
    },
    {
      command: "node tools/serve-built.mjs",
      url: builtURL,
      reuseExistingServer: false,
      env: { WEBSITE_TEST_PORT: String(builtPort) },
    },
  ],
});
