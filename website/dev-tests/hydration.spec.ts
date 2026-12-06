/*
 * T2 (website-dev-hydration): the page under `npm run dev` behaves as out/
 * ships it. Run by `npm run test:dev` (playwright.dev.config.ts) in two
 * projects, "dev" and "built", with the same assertions.
 */
import { expect, test, type Page } from "@playwright/test";

/*
 * The only console errors and failed requests allowed: two 404s on every load,
 * on the old site, in the shipped out/ and under next dev alike (plan section
 * 2.4). /undefined comes from the locked design/js/webgl-fluid-lib.js:1495
 * (`new Image().src = undefined`); /favicon.ico is the browser's own request,
 * and the old site has no favicon. This is a ceiling: either may be absent.
 */
const allowed404 = new Set(["/undefined", "/favicon.ico"]);

const runtimeErrors = /Hydration failed|Encountered a script tag|didn't match|hydrated but some attributes/;

const pages = [
  { path: "/", bodyClasses: [] as string[], subpage: false },
  { path: "/about", bodyClasses: ["page-about"], subpage: false },
  { path: "/services/ai-automation", bodyClasses: ["page-service"], subpage: false },
  { path: "/cases/national-portal", bodyClasses: ["page-case"], subpage: true },
  { path: "/careers/apply", bodyClasses: ["page-hub", "page-careers"], subpage: false },
  { path: "/contact", bodyClasses: ["page-hub", "page-contact"], subpage: false },
];

interface Watch {
  console: { type: string; text: string; url: string }[];
  pageErrors: string[];
  nextRequests: string[];
  failed: string[];
}

function watch(page: Page): Watch {
  const seen: Watch = { console: [], pageErrors: [], nextRequests: [], failed: [] };
  page.on("console", (message) => seen.console.push({ type: message.type(), text: message.text(), url: message.location().url ?? "" }));
  page.on("pageerror", (error) => seen.pageErrors.push(error.message));
  page.on("request", (request) => {
    if (new URL(request.url()).pathname.startsWith("/_next/")) seen.nextRequests.push(request.url());
  });
  page.on("response", (response) => {
    if (response.status() >= 400) seen.failed.push(`${response.status()} ${response.url()}`);
  });
  return seen;
}

const allowedUrl = (url: string, origin: string) => {
  try {
    const parsed = new URL(url);
    return parsed.origin === origin && allowed404.has(parsed.pathname);
  } catch {
    return false;
  }
};

for (const { path, bodyClasses, subpage } of pages) {
  test(`${path}: no hydration, no runtime, and the page's classes as out/ ships them`, async ({ page, baseURL }) => {
    const origin = new URL(baseURL!).origin;
    const seen = watch(page);
    await page.goto(path, { waitUntil: "load" });
    await page.waitForLoadState("networkidle");
    // Hydration errors arrive after load under next dev; give them time to show.
    await page.waitForTimeout(2_000);

    // Soft assertions: a failing page reports every check that fails, not only the first.
    const runtime = seen.console.filter((message) => runtimeErrors.test(message.text)).map((message) => message.text.slice(0, 120));
    expect.soft(runtime, "hydration or script-tag messages").toEqual([]);
    expect.soft(seen.pageErrors.map((message) => message.slice(0, 120)), "page errors").toEqual([]);
    expect.soft(seen.nextRequests.length, "requests to /_next/").toBe(0);
    const badErrors = seen.console.filter((message) => message.type === "error" && !(/^Failed to load resource: the server responded with a status of 404/.test(message.text) && allowedUrl(message.url, origin)));
    expect.soft(badErrors.map((message) => `${message.text.slice(0, 120)} @ ${message.url}`), "console errors outside the allow-list").toEqual([]);
    // Both checks require 404 for the two allowed paths: a 500 /favicon.ico fails here on its own (plan-approval C-12).
    expect.soft(seen.failed.filter((line) => !(line.startsWith("404 ") && allowedUrl(line.slice(line.indexOf(" ") + 1), origin))), "4xx/5xx outside the allow-list").toEqual([]);

    const mainClass = await page.locator("main").first().getAttribute("data-body-class");
    expect.soft((mainClass ?? "").split(/\s+/).filter(Boolean), "the page's data-body-class").toEqual(bodyClasses);
    const body = await page.evaluate(() => document.body.className.split(/\s+/));
    for (const name of bodyClasses) expect.soft(body, "<body> classes").toContain(name);
    // On / the intro script adds nav-shown when the intro ends; wait for it, as for any script's work.
    await expect.poll(() => page.evaluate(() => document.documentElement.classList.contains("nav-shown")), { message: "<html> has nav-shown", timeout: 15_000 }).toBe(true);
    const html = await page.evaluate(() => document.documentElement.className.split(/\s+/));
    if (subpage) expect.soft(html, "<html> classes").toContain("subpage");
  });
}

test("/: the design scripts' work survives, as in out/", async ({ page }) => {
  const seen = watch(page);
  await page.goto("/", { waitUntil: "load" });
  await page.waitForLoadState("networkidle");

  const state = () =>
    page.evaluate(() => {
      const h1 = document.querySelector("h1");
      const canvases = ["heroSandCanvas", "heroFluidCanvas"].map((id) => document.getElementById(id) as HTMLCanvasElement | null);
      return {
        dhIntro: document.documentElement.hasAttribute("data-dh-intro"),
        h1Ready: h1?.classList.contains("ready") ?? false,
        h1AriaHidden: h1?.querySelectorAll("span[aria-hidden]").length ?? 0,
        canvases: canvases.map((canvas) => (canvas ? `${canvas.width}x${canvas.height}` : "missing")),
        canvasesGrown: canvases.every((canvas) => canvas !== null && canvas.width > 300 && canvas.height > 150),
        pinSpacer: document.querySelector(".pin-spacer #servicesPin") !== null,
      };
    });
  // The scripts set these during the intro; wait up to 15 s for all of them, then assert each by name.
  let final = await state();
  for (const end = Date.now() + 15_000; Date.now() < end && !(final.dhIntro && final.h1Ready && final.h1AriaHidden >= 2 && final.canvasesGrown && final.pinSpacer); ) {
    await page.waitForTimeout(250);
    final = await state();
  }
  expect.soft(final.dhIntro, `data-dh-intro ${JSON.stringify(final)}`).toBe(true);
  expect.soft(final.h1Ready, `h1 ready ${JSON.stringify(final)}`).toBe(true);
  expect.soft(final.h1AriaHidden, `h1 aria-hidden spans ${JSON.stringify(final)}`).toBeGreaterThanOrEqual(2);
  expect.soft(final.canvasesGrown, `hero canvases ${JSON.stringify(final)}`).toBe(true);
  expect.soft(final.pinSpacer, `pin-spacer ${JSON.stringify(final)}`).toBe(true);

  const scripts = await page.evaluate(() => [...document.querySelectorAll("script[src]")].map((script) => script.getAttribute("src") ?? ""));
  expect.soft(scripts.filter((src) => src.startsWith("/_next/")).length, "/_next/ scripts in the DOM").toBe(0);
  expect.soft(scripts.filter((src) => src.startsWith("/design/")).length, "design scripts in the DOM").toBeGreaterThan(0);
  const counts = new Map<string, number>();
  for (const src of scripts) counts.set(src, (counts.get(src) ?? 0) + 1);
  expect.soft([...counts].filter(([src, count]) => count !== 1 && !src.startsWith("/_next/")), "design scripts in the DOM more than once").toEqual([]);
  expect.soft(seen.pageErrors.map((message) => message.slice(0, 120)), "page errors").toEqual([]);
});
