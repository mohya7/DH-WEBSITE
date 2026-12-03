/*
 * npm run check:output — runs after `next build` as part of `npm run build`.
 *
 * Checks the static export in out/ and prints the route report:
 *   - every route in the manifest has its page, and there are no other pages
 *     besides the error pages, so nothing outside the published content exists
 *   - no ?v= cache-busting query string on any of the site's own URLs, in any
 *     page or stylesheet; scripts and stylesheets carry no query string at all,
 *     because the framework hashes their file names. External links are not
 *     assets and are left alone (a YouTube watch?v= link is content)
 *   - every image and framework asset an HTML page references is in out/, and
 *     images come from the build output, never another host
 *   - no source, fixture, or prepared-content file is in out/
 *   - the ported design is in out/design/<hash>/, one folder only, byte for
 *     byte the same as website/design/; every /design/ URL a page loads exists;
 *     and no ported script imports anything with ?v=
 *   - no page contains Next's client runtime (its scripts, payload, or boundary
 *     markers), and no runtime file (_next/, .txt payloads) is left in out/
 *   - every page's static HTML holds its head tags and its content: charset,
 *     viewport, one <h1>, each section that renders (listing sections with
 *     nothing to list render nothing), and a blog post's image; nothing waits
 *     for JavaScript
 *   - every page loads exactly its design set: its preconnects, stylesheets, and
 *     module preloads each in the set's order (React places preconnects first
 *     and module preloads after the stylesheets), and its scripts in order and
 *     position, with nothing from another set
 *   - out/web.config is the file generated from this content's redirects and
 *     container id; the consent script and stylesheet are in out/behaviors/
 *     only when the site settings name a container
 *   - reports, without failing, every redirect whose target has no page in
 *     out/ (ADM-07; the API's RedirectTargets applies the same rule)
 *   - out/sitemap.xml, out/robots.txt, and out/llms.txt match the content
 *   - every page has one JSON-LD script, and it matches the structured data
 *   - Next's _not-found export is not in the output
 *   - every external script (an http://, https:// or protocol-relative //
 *     src, as a browser parses it) carries integrity="sha384-..." and
 *     crossorigin (GAP-11, GAP-11c); an inline SVG <script> whose href or
 *     xlink:href is external is always reported, since SVG scripts do not
 *     support integrity (GAP-11d). Before
 *     SRI_BLOCKING_FROM it is reported as a warning only; from that date a
 *     problem fails the build
 *   - every external <link rel=stylesheet> (rel token, any case) carries a
 *     sha384 integrity and crossorigin (GAP-11b), except the exact URLs in
 *     SRI_EXEMPT_STYLESHEETS (the Poppins Google Fonts CSS). Before
 *     STYLESHEET_SRI_BLOCKING_FROM it is a warning only; from then it fails
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "parse5";
import type { AnyContentItem, BuildContent, Redirect } from "../src/content/build-content";
import type { Manifest } from "../src/content/prepared";
import { sectionRenders } from "@digitalhub/blocks/select";
import type { PageKind } from "@digitalhub/blocks/context";
import { blockData } from "../src/content/block-data";
import { createSite, type Site } from "../src/content/site";
import { runtimeTracesIn } from "../src/build/strip-runtime";
import { designFileList, designHash } from "../src/design/folder";
import { designSets, SRI_EXEMPT_STYLESHEETS, type DesignSetName, type ScriptSlot } from "../src/design/sets";
import { parseRichText } from "@digitalhub/blocks/richtext/document";
import { behaviorUrl, consentStyleUrl } from "../src/design/behaviors";
import { tagManagerId } from "../src/content/tag-manager";
import { readPublicFormsApi } from "../src/iis/public-forms-api";
import { renderWebConfig } from "../src/iis/web-config";
import { jsonLdBodies } from "../src/seo/csp";
import { renderLlms, renderRobots, renderSitemap } from "../src/seo/files";
import { graphProblems, jsonLdText, structuredData } from "../src/seo/jsonld";
import { readSiteUrl } from "../src/seo/site-url";

export interface OutputReport {
  pages: { route: string; file: string; pageType: string }[];
  errorPages: string[];
  assets: number;
  images: number;
  problems: string[];
}

function walk(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });
}

export function htmlFileFor(route: string): string {
  return route === "/" ? "index.html" : `${route.slice(1)}.html`;
}

const errorFiles = ["404.html", "500.html"];
const staticFiles = ["privacy-careers.html"];

/** A URL served by this site: no scheme and not protocol-relative. */
function isOwnUrl(url: string): boolean {
  return !/^[a-z][a-z0-9+.-]*:/i.test(url) && !url.startsWith("//");
}

const cacheBuster = /[?&]v=/;

/** Every URL in src, href, and srcset attributes, and in CSS url() and @import. */
function referencedUrls(text: string, kind: "html" | "css"): string[] {
  const urls: string[] = [];
  if (kind === "html") {
    for (const match of text.matchAll(/\b(?:src|href|srcset)="([^"]*)"/gi)) {
      urls.push(...match[1].split(",").map((entry) => entry.trim().split(/\s+/)[0]).filter(Boolean));
    }
  }
  for (const match of text.matchAll(/url\(\s*['"]?([^'")\s]+)|@import\s+['"]([^'"]+)['"]/g)) {
    urls.push(match[1] ?? match[2]);
  }
  return urls;
}
const forbiddenNames = [/^content\.json$/, /^manifest\.json$/, /^package(-lock)?\.json$/, /\.tsx?$/, /^tsconfig/, /^next\.config/];

export function checkOutput(outDir: string, manifest: Manifest, options: { designDir?: string; content?: BuildContent } = {}): OutputReport {
  const problems: string[] = [];
  if (!fs.existsSync(outDir)) {
    return { pages: [], errorPages: [], assets: 0, images: 0, problems: [`${outDir} does not exist. Run next build first.`] };
  }

  const files = walk(outDir).map((file) => path.relative(outDir, file).split(path.sep).join("/"));
  const fileSet = new Set(files);

  // Pages: exactly the manifest's routes, plus the error pages.
  const expected = new Map(manifest.routes.map((route) => [htmlFileFor(route.path), route]));
  const pages: OutputReport["pages"] = [];
  for (const [file, route] of expected) {
    if (!fileSet.has(file)) problems.push(`Route ${route.path} has no ${file}.`);
    else pages.push({ route: route.path, file, pageType: route.pageType });
  }
  const errorPages = errorFiles.filter((file) => fileSet.has(file));
  for (const file of ["404.html", "500.html"]) {
    if (!fileSet.has(file)) problems.push(`${file} is missing.`);
  }
  for (const file of files) {
    if (file === "_not-found.html" || file.startsWith("_not-found/") || file.includes("/_not-found")) {
      problems.push(`${file} is Next's not-found export and must not be in the output.`);
    }
  }
  for (const file of files.filter((name) => name.endsWith(".html"))) {
    if (file === "_not-found.html" || file.startsWith("_not-found/")) continue;
    if (!expected.has(file) && !errorFiles.includes(file) && !staticFiles.includes(file)) problems.push(`${file} is not a route of the published content.`);
  }

  // No trace of Next's client runtime: the site ships static HTML plus the ported scripts.
  for (const file of files) {
    if (file.startsWith("_next/")) problems.push(`${file} is part of Next's client runtime and should not be in the output.`);
    else if (file.endsWith(".txt") && file !== "robots.txt" && file !== "llms.txt") problems.push(`${file} is a client-navigation payload and should not be in the output.`);
    else if (file.endsWith(".html")) {
      const traces = runtimeTracesIn(fs.readFileSync(path.join(outDir, file), "utf8"));
      if (traces.length > 0) problems.push(`${file} still contains Next's client runtime: ${traces.join(", ")}.`);
    }
  }

  // Every page's content is in its static HTML.
  if (options.content) {
    const site = createSite(options.content);
    const items = new Map<string, { item: AnyContentItem | null; kind: PageKind }>(
      site.routes.map((route) => [htmlFileFor(route.path), { item: route.item, kind: route.pageType }]),
    );
    items.set("404.html", { item: site.errorPage("404"), kind: "error" });
    items.set("500.html", { item: site.errorPage("500"), kind: "error" });
    for (const [file, { item, kind }] of items) {
      if (fileSet.has(file)) problems.push(...checkStaticPage(file, fs.readFileSync(path.join(outDir, file), "utf8"), item, expectedSections(site, item, kind)));
    }
  }

  // Nothing that is not meant to be served.
  for (const file of files) {
    const base = path.posix.basename(file);
    if (file.startsWith("fixtures/") || file.startsWith(".content/") || forbiddenNames.some((pattern) => pattern.test(base))) {
      problems.push(`${file} should not be in the build output.`);
    }
  }

  // No ?v= on the site's own URLs, and every referenced asset exists.
  let assets = 0;
  let images = 0;
  for (const file of files) {
    const extension = path.posix.extname(file);
    if (extension !== ".html" && extension !== ".css") continue;
    const text = fs.readFileSync(path.join(outDir, file), "utf8");
    for (const url of referencedUrls(text, extension === ".html" ? "html" : "css")) {
      if (isOwnUrl(url) && cacheBuster.test(url)) problems.push(`${file} references ${url} with a ?v= query string.`);
    }
    if (extension !== ".html") continue;

    for (const match of text.matchAll(/<(?:script|link)\b[^>]*?\b(?:src|href)="([^"]+)"/g)) {
      const url = match[1];
      if (!url.startsWith("/_next/") && !url.startsWith("/design/") && !url.startsWith("/behaviors/")) continue;
      if (url.includes("?")) problems.push(`${file} loads ${url} with a query string.`);
      else if (!fileSet.has(url.slice(1))) problems.push(`${file} loads ${url}, which is not in the output.`);
      else assets += 1;
    }

    for (const match of text.matchAll(/<img\b[^>]*>/g)) {
      const tag = match[0];
      const src = /\bsrc="([^"]+)"/.exec(tag)?.[1];
      const width = /\bwidth="(\d+)"/.exec(tag)?.[1];
      const height = /\bheight="(\d+)"/.exec(tag)?.[1];
      if (!src) problems.push(`${file} has an <img> with no src.`);
      if (!width || !height) problems.push(`${file} has an <img> without explicit width and height: ${tag}`);
      const srcset = /\bsrcSet="([^"]+)"/i.exec(tag)?.[1] ?? "";
      const urls = [src, ...srcset.split(",").map((entry) => entry.trim().split(/\s+/)[0])].filter(Boolean) as string[];
      for (const url of urls) {
        if (!url.startsWith("/media/") && !url.startsWith("/_next/static/") && url !== "/assets/digital-hub-logo.png") problems.push(`${file} has an image that is not served from the build output: ${url}`);
        else if (!fileSet.has(url.slice(1))) problems.push(`${file} uses ${url}, which is not in the output.`);
      }
      images += 1;
    }
  }

  if (options.designDir) {
    problems.push(...checkDesignOutput(outDir, files, options.designDir));
    for (const file of [...expected.keys(), "404.html", "500.html"].filter((name) => fileSet.has(name))) {
      problems.push(...checkDesignLoading(file, fs.readFileSync(path.join(outDir, file), "utf8")));
    }
  }

  return { pages, errorPages, assets, images, problems };
}

const decode = (text: string) =>
  text.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&#39;/g, "'").replace(/&amp;/g, "&");

/** How many sections of an item render: listing sections with nothing to list render nothing. */
export function expectedSections(site: Site, item: AnyContentItem | null, kind: PageKind): number {
  if (!item) return 0;
  if (item.collection === "vacancies") return 2;
  if (item.collection === "blog-posts") {
    const related = parseRichText(item.fields.body)?.relatedItems ?? [];
    return 2 + (related.some((ref) => ref.id !== item.id && site.resolve(ref as never)) ? 1 : 0);
  }
  const ctx = blockData(site, { kind, slug: item.slug });
  return item.sections.filter((section) => sectionRenders(section, { ...ctx, Image: () => null, Link: () => null })).length
    + (item.sections.some((section) => headingSections.has(section.type)) ? 0 : 1)
    + (kind === "page" && item.slug === "apply" ? 1 : 0);
}

/** The <section> elements directly inside <main>. */
export function mainSections(html: string): number {
  const start = html.indexOf("<main");
  const end = html.indexOf("</main>");
  if (start === -1 || end === -1) return 0;
  let depth = 0;
  let count = 0;
  for (const match of html.slice(start, end).matchAll(/<(\/?)section\b/g)) {
    if (match[1]) depth -= 1;
    else {
      if (depth === 0) count += 1;
      depth += 1;
    }
  }
  return count;
}

const headingSections = new Set(["hero", "hub_hero", "service_hero"]);

/**
 * A page's head tags and content, as static HTML, with no JavaScript run: one
 * <h1> (the hero's, or the item's title on a page without a hero), each section
 * that renders as a <section> in <main>, and a blog post's image.
 */
export function checkStaticPage(file: string, html: string, item: AnyContentItem | null, sections = item?.sections.length ?? 0): string[] {
  const problems: string[] = [];
  const head = html.slice(html.indexOf("<head"), html.indexOf("</head>"));
  if (!/<meta charSet="utf-8"\/?>/i.test(head)) problems.push(`${file} has no charset in its <head>.`);
  if (!/<meta name="viewport" content="width=device-width, initial-scale=1"\/?>/.test(head)) problems.push(`${file} has no viewport in its <head>.`);
  if (!item) return problems;

  const h1s = [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/g)].map((match) => decode(match[1].replace(/<[^>]+>/g, "")));
  const inHero = item.sections.some((section) => headingSections.has(section.type));
  if (h1s.length !== 1) problems.push(`${file} should have one <h1>; it has ${h1s.length}.`);
  else if (!inHero && h1s[0] !== item.title) problems.push(`${file} should have the <h1> "${item.title}"; it has "${h1s[0]}".`);
  const found = mainSections(html);
  if (found !== sections) problems.push(`${file} renders ${found} sections in <main>, expected ${sections}.`);
  const imageId = (item.fields as { imageId?: string | null }).imageId;
  if (item.collection === "blog-posts" && imageId && !/<img\b[^>]*\bsrc="\/media\//.test(html)) problems.push(`${file} does not render its image.`);
  return problems;
}

/** What a built page loads from its design set, grouped the way it can be compared. */
export function pageLoads(html: string): { set: string | undefined; lists: Record<string, string[]> } {
  const head = html.slice(html.indexOf("<head"), html.indexOf("</head>"));
  const body = html.slice(html.indexOf("<body"));
  const local = (url: string) => url.replace(/^\/design\/[0-9a-f]+\//, "").replace(/&amp;/g, "&");
  const lists: Record<string, string[]> = { preconnect: [], stylesheet: [], modulepreload: [], "before-main": [], hero: [], "body-end": [] };
  for (const tag of head.match(/<link\b[^>]*>/g) ?? []) {
    const rel = /\brel="([^"]*)"/.exec(tag)?.[1] ?? "";
    const href = /\bhref="([^"]*)"/.exec(tag)?.[1] ?? "";
    if (href.startsWith("/_next/") || !(rel in lists)) continue;
    lists[rel].push(`${local(href)}${rel === "preconnect" && /\bcrossorigin/.test(tag) ? " crossorigin" : ""}`);
  }
  const mainStart = body.indexOf("<main");
  const mainEnd = body.indexOf("</main>");
  for (const match of body.matchAll(/<script\b([^>]*)\bsrc="([^"]+)"([^>]*)>/g)) {
    const src = match[2];
    if (src.startsWith("/_next/")) continue;
    const attrs = match[1] + match[3];
    const where = match.index! < mainStart ? "before-main" : mainEnd === -1 || match.index! < mainEnd ? "hero" : "body-end";
    const flags = [/type="module"/.test(attrs) ? " module" : "", /\basync\b/.test(attrs) ? " async" : "", /\bdefer\b/.test(attrs) ? " defer" : ""].join("");
    lists[where].push(local(src) + flags);
  }
  return { set: /data-design-set="([^"]+)"/.exec(body)?.[1], lists };
}

export function expectedLoads(name: DesignSetName): Record<string, string[]> {
  const set = designSets[name];
  const scripts = (slot: ScriptSlot) => ((set.scripts as Partial<Record<ScriptSlot, { src: string; module?: true }[]>>)[slot] ?? []).map((script) => script.src + (script.module ? " module" : ""));
  return {
    preconnect: set.head.flatMap((item) => (item.rel === "preconnect" ? [`${item.href}${item.crossOrigin ? " crossorigin" : ""}`] : [])),
    stylesheet: set.head.flatMap((item) => (item.rel === "stylesheet" ? [item.href] : [])),
    modulepreload: set.head.flatMap((item) => (item.rel === "modulepreload" ? [item.href] : [])),
    "before-main": [...scripts("body-start"), ...scripts("after-nav")],
    hero: scripts("hero"),
    "body-end": scripts("body-end"),
  };
}

export function checkDesignLoading(file: string, html: string): string[] {
  const { set, lists } = pageLoads(html);
  if (!set || !(set in designSets)) return [`${file} does not name its design set.`];
  const expected = expectedLoads(set as DesignSetName);
  if (/\bid="contactForm"/.test(html)) expected["body-end"].unshift(behaviorUrl("contact"));
  if (/\bid="cookieBanner"/.test(html)) expected["body-end"].unshift(behaviorUrl("consent"));
  const problems: string[] = [];
  for (const [kind, want] of Object.entries(expected)) {
    if (lists[kind].join("\n") !== want.join("\n")) {
      problems.push(`${file} (${set}) ${kind}: loads [${lists[kind].join(", ")}], expected [${want.join(", ")}].`);
    }
  }
  return problems;
}

/**
 * The first day the "external script without integrity" check fails the build
 * (GAP-11). Before it, the check reports each problem as a warning and passes,
 * as the G1 rule asks of a new gate: seven days of reporting first.
 */
export const SRI_BLOCKING_FROM = "2026-11-26";

/**
 * The first day the "external stylesheet without integrity" check fails the build
 * (GAP-11b): a new gate, so its own seven days of reporting from the expected merge date.
 */
export const STYLESHEET_SRI_BLOCKING_FROM = "2026-12-11";

type ParsedNode = {
  tagName?: string;
  namespaceURI?: string;
  attrs?: { name: string; value: string; namespace?: string; prefix?: string }[];
  childNodes?: ParsedNode[];
  content?: ParsedNode;
};

const SVG_NS = "http://www.w3.org/2000/svg";
const XLINK_NS = "http://www.w3.org/1999/xlink";

type ScriptElement = { svg: boolean; attrs: Map<string, string>; href?: string };

/**
 * Every <script> element, in document order, as a browser's HTML parser reads it (parse5, the WHATWG
 * tokenizer; GAP-11c). The walk uses an explicit stack, so depth is bounded only by the heap (GAP-11d).
 * For an SVG script, href is the URL the browser loads: a plain href, else xlink:href (SVG 2).
 */
function scriptElements(html: string): ScriptElement[] {
  const found: ScriptElement[] = [];
  const stack: ParsedNode[] = [parse(html) as unknown as ParsedNode];
  while (stack.length > 0) {
    const node = stack.pop()!;
    if (node.tagName === "script") {
      // parse5 lower-cases names, decodes character references, and already drops a duplicate attribute after the first.
      const attrs = new Map<string, string>();
      for (const attr of node.attrs ?? []) if (!attrs.has(attr.name)) attrs.set(attr.name, attr.value);
      const svg = node.namespaceURI === SVG_NS;
      let href: string | undefined;
      if (svg) {
        const list = node.attrs ?? [];
        href = (list.find((attr) => attr.name === "href" && !attr.namespace) ?? list.find((attr) => attr.name === "href" && attr.namespace === XLINK_NS))?.value;
      }
      found.push({ svg, attrs, href });
    }
    // Children before content was the old visit order; push in reverse so they pop in document order.
    if (node.content) stack.push(node.content);
    const children = node.childNodes ?? [];
    for (let i = children.length - 1; i >= 0; i--) stack.push(children[i]);
  }
  return found;
}

/**
 * Every HTML <link> element's attributes, in document order, read the same way as scriptElements
 * (parse5, explicit stack, template content included). SVG has no <link>, so only HTML-namespace links count.
 */
function linkElements(html: string): Map<string, string>[] {
  const found: Map<string, string>[] = [];
  const stack: ParsedNode[] = [parse(html) as unknown as ParsedNode];
  while (stack.length > 0) {
    const node = stack.pop()!;
    if (node.tagName === "link" && node.namespaceURI !== SVG_NS) {
      const attrs = new Map<string, string>();
      for (const attr of node.attrs ?? []) if (!attrs.has(attr.name)) attrs.set(attr.name, attr.value);
      found.push(attrs);
    }
    if (node.content) stack.push(node.content);
    const children = node.childNodes ?? [];
    for (let i = children.length - 1; i >= 0; i--) stack.push(children[i]);
  }
  return found;
}

/**
 * A sha384 digest is 48 bytes: exactly 64 base64 characters, no padding. The value is a
 * whitespace-separated list; one full sha384 is enough (a stronger junk hash makes the browser refuse).
 */
function hasSha384(integrity: string | undefined): boolean {
  return (integrity ?? "").split(/[\t\n\f\r ]+/).some((token) => /^sha384-[A-Za-z0-9+/]{64}$/.test(token));
}

/** A sentinel origin no real site has: a src that resolves to it is the site's own. */
const OWN_BASE = "https://own.invalid/";

/** True when the browser would load src from another host over http(s); an unparsable src fails closed. */
function isExternalSrc(src: string): boolean {
  let url: URL;
  try {
    url = new URL(src, OWN_BASE);
  } catch {
    return true;
  }
  return (url.protocol === "http:" || url.protocol === "https:") && url.origin !== new URL(OWN_BASE).origin;
}

/** Every external <script src> must carry a sha384 integrity and crossorigin (GAP-11). */
export function checkScriptIntegrity(file: string, html: string): string[] {
  const problems: string[] = [];
  for (const { svg, attrs, href } of scriptElements(html)) {
    if (svg) {
      // SVG <script> does not implement SRI, so integrity there would be false assurance.
      if (href !== undefined && isExternalSrc(href)) problems.push(`${file}: external SVG script cannot carry integrity: ${href}`);
      continue;
    }
    const src = attrs.get("src");
    if (src === undefined || !isExternalSrc(src)) continue;
    const hashed = hasSha384(attrs.get("integrity"));
    const cors = attrs.has("crossorigin");
    if (!hashed || !cors) problems.push(`${file}: external script without integrity: ${src}`);
  }
  return problems;
}

/** True when href is exactly one of SRI_EXEMPT_STYLESHEETS, after URL normalisation. */
function isExemptStylesheet(href: string): boolean {
  let url: string;
  try {
    url = new URL(href, OWN_BASE).href;
  } catch {
    return false;
  }
  return SRI_EXEMPT_STYLESHEETS.some((exempt) => new URL(exempt).href === url);
}

/** Every external <link rel=stylesheet> must carry a sha384 integrity and crossorigin, unless exempt by exact URL (GAP-11b). */
export function checkStylesheetIntegrity(file: string, html: string): string[] {
  const problems: string[] = [];
  for (const attrs of linkElements(html)) {
    const rel = (attrs.get("rel") ?? "").toLowerCase().split(/[\t\n\f\r ]+/);
    if (!rel.includes("stylesheet")) continue;
    const href = attrs.get("href");
    if (href === undefined || !isExternalSrc(href) || isExemptStylesheet(href)) continue;
    if (!hasSha384(attrs.get("integrity")) || !attrs.has("crossorigin")) problems.push(`${file}: external stylesheet without integrity: ${href}`);
  }
  return problems;
}

/** Warn before SRI_BLOCKING_FROM, fail on and after it. Dates are YYYY-MM-DD, so they compare as strings. */
export function integrityOutcome(problems: string[], today: string, blockingFrom = SRI_BLOCKING_FROM): { mode: "warn" | "fail"; warnings: string[]; failures: string[]; exitCode: 0 | 1 } {
  if (today < blockingFrom) return { mode: "warn", warnings: problems, failures: [], exitCode: 0 };
  return { mode: "fail", warnings: [], failures: problems, exitCode: problems.length > 0 ? 1 : 0 };
}

/** out/design/<hash>/ is exactly website/design/, byte for byte, under its current hash. */
export function checkDesignOutput(outDir: string, files: string[], designDir: string): string[] {
  const problems: string[] = [];
  const hash = designHash(designDir);
  const folders = [...new Set(files.filter((file) => file.startsWith("design/")).map((file) => file.split("/")[1]))];
  if (folders.length !== 1 || folders[0] !== hash) {
    problems.push(`out/design/ should hold exactly one folder, ${hash}; it holds: ${folders.join(", ") || "nothing"}.`);
  }
  const expected = designFileList(designDir);
  const published = files.filter((file) => file.startsWith(`design/${hash}/`)).map((file) => file.slice(`design/${hash}/`.length)).sort();
  for (const name of expected) {
    const outFile = path.join(outDir, "design", hash, ...name.split("/"));
    if (!fs.existsSync(outFile)) problems.push(`design/${hash}/${name} is missing from the output.`);
    else if (!fs.readFileSync(outFile).equals(fs.readFileSync(path.join(designDir, ...name.split("/"))))) {
      problems.push(`design/${hash}/${name} differs from website/design/${name}.`);
    }
  }
  for (const name of published.filter((file) => !expected.includes(file))) problems.push(`design/${hash}/${name} is not in website/design/.`);
  for (const name of expected.filter((file) => /\.m?js$/.test(file))) {
    const text = fs.readFileSync(path.join(designDir, ...name.split("/")), "utf8");
    if (/\bimport\b[^;]*?["'][^"']*[?&]v=[^"']*["']/.test(text)) problems.push(`design/${name} imports a module with a ?v= query string.`);
  }
  return problems;
}

/** The consent script and stylesheet ship only when the site settings name a container. */
export function checkConsentFiles(outDir: string, tagManager: boolean): string[] {
  const dir = path.join(outDir, "behaviors");
  const present = fs.existsSync(dir) ? fs.readdirSync(dir).filter((name) => name.startsWith("consent.")) : [];
  if (!tagManager) return present.map((name) => `behaviors/${name} is in the build output, but no container id is set.`);
  const expected = [behaviorUrl("consent"), consentStyleUrl()].map((url) => url.replace(/^\/behaviors\//, ""));
  return expected.filter((name) => !present.includes(name)).map((name) => `behaviors/${name} is missing, but a container id is set.`);
}

/**
 * One line per redirect whose target has no page in the build (ADM-07). The target's
 * address is its key, as web-config.ts keys a redirect (trailing slashes removed),
 * and it resolves only when that address's page file was written. The error pages
 * never count, nor do .html spellings, other cases or media. Files are looked up in
 * the walked list, ordinally, so the answer is the same on a case-insensitive file
 * system. A report only: it adds nothing to the problems, so the build does not fail.
 */
export function redirectTargetReport(outDir: string, redirects: readonly Redirect[]): string[] {
  const files = new Set(fs.existsSync(outDir) ? walk(outDir).map((file) => path.relative(outDir, file).split(path.sep).join("/")) : []);
  const lines: string[] = [];
  for (const row of redirects) {
    const key = row.toPath.replace(/\/+$/, "") || "/";
    const file = htmlFileFor(key);
    if (!files.has(file) || errorFiles.includes(file)) lines.push(`Redirect ${row.fromPath} -> ${row.toPath}: no page in the build answers at ${row.toPath}.`);
  }
  return lines;
}

function main(): void {
  const websiteRoot = process.cwd();
  const manifest = JSON.parse(fs.readFileSync(path.join(websiteRoot, ".content", "manifest.json"), "utf8")) as Manifest;
  const content = JSON.parse(fs.readFileSync(path.join(websiteRoot, ".content", "content.json"), "utf8")) as BuildContent;
  const report = checkOutput(path.join(websiteRoot, "out"), manifest, { designDir: path.join(websiteRoot, "design"), content });

  console.log(`\nBuilt from ${manifest.source}, content generated at ${manifest.contentGeneratedAt}`);
  console.log(`${report.pages.length} pages, plus error pages: ${report.errorPages.join(", ")}`);
  for (const page of report.pages) console.log(`  ${page.route.padEnd(40)} ${page.pageType.padEnd(11)} out/${page.file}`);
  console.log(`${report.images} images and ${report.assets} design asset references checked.`);
  console.log(`Static HTML: no page contains Next's client runtime; every page's head tags and content are in its HTML.`);
  console.log(`Loading order: every page loads exactly its design set.`);
  console.log(`Design: out/design/${designHash(path.join(websiteRoot, "design"))}/ matches website/design/ byte for byte (${designFileList(path.join(websiteRoot, "design")).length} files).`);

  const tagManager = tagManagerId(content.settings) !== null;
  const configFile = path.join(websiteRoot, "out", "web.config");
  const html = walk(path.join(websiteRoot, "out"))
    .filter((file) => file.endsWith(".html"))
    .map((file) => ({ path: path.relative(path.join(websiteRoot, "out"), file).split(path.sep).join("/"), html: fs.readFileSync(file, "utf8") }));
  const expectedConfig = renderWebConfig(content.redirects, { tagManager, publicFormsApi: readPublicFormsApi() });
  if (!fs.existsSync(configFile)) report.problems.push("web.config is missing from the build output.");
  else if (fs.readFileSync(configFile, "utf8") !== expectedConfig) report.problems.push("out/web.config does not match the redirects and the container id in the content.");
  else console.log(`web.config: ${content.redirects.length} redirect(s), report-only content security policy${tagManager ? " with Tag Manager hosts" : ""}, custom 404 and 500.`);

  const unresolved = redirectTargetReport(path.join(websiteRoot, "out"), content.redirects);
  if (unresolved.length === 0) console.log(`Redirect targets: all ${content.redirects.length} resolve to a page.`);
  else console.log(`Redirect targets: ${unresolved.length} of ${content.redirects.length} point at no page (reported, not a failure):\n  ${unresolved.join("\n  ")}`);

  report.problems.push(...checkConsentFiles(path.join(websiteRoot, "out"), tagManager));
  console.log(tagManager ? "Consent: the banner script and stylesheet are in out/behaviors/." : "Consent: no container id, so no consent file is in out/behaviors/.");

  const origin = readSiteUrl();
  const site = createSite(content);
  const outDir = path.join(websiteRoot, "out");
  const expectedFiles: [string, string][] = [
    ["sitemap.xml", renderSitemap(site, origin)],
    ["robots.txt", renderRobots(origin)],
    ["llms.txt", renderLlms(site, origin)],
  ];
  for (const [name, expected] of expectedFiles) {
    const file = path.join(outDir, name);
    if (!fs.existsSync(file)) report.problems.push(`${name} is missing from the build output.`);
    else if (fs.readFileSync(file, "utf8") !== expected) report.problems.push(`out/${name} does not match the published content.`);
  }
  const pages = new Map<string, { item: AnyContentItem | null; pageType: "home" | "page" | "service" | "partner" | "case-study" | "blog-post" | "vacancy" | "error"; path: string }>(
    site.routes.map((route) => [htmlFileFor(route.path), { item: route.item, pageType: route.pageType, path: route.path }]),
  );
  pages.set("404.html", { item: site.errorPage("404"), pageType: "error", path: "/404" });
  pages.set("500.html", { item: site.errorPage("500"), pageType: "error", path: "/500" });
  for (const file of html) {
    const page = pages.get(file.path);
    if (!page) continue;
    const bodies = jsonLdBodies(file.html);
    if (bodies.length !== 1) report.problems.push(`${file.path} has ${bodies.length} JSON-LD scripts; expected 1.`);
    else {
      const expected = jsonLdText(structuredData(site, page.item, page.pageType, page.path, origin));
      if (bodies[0] !== expected) report.problems.push(`${file.path} JSON-LD does not match the content.`);
      try {
        const problems = graphProblems(JSON.parse(bodies[0]));
        if (problems.length > 0) report.problems.push(`${file.path} JSON-LD: ${problems.join("; ")}.`);
      } catch {
        report.problems.push(`${file.path} JSON-LD is not valid JSON.`);
      }
    }
  }

  const integrity = integrityOutcome(
    html.flatMap((file) => checkScriptIntegrity(file.path, file.html)),
    new Date().toISOString().slice(0, 10),
  );
  report.problems.push(...integrity.failures);
  if (integrity.warnings.length > 0) {
    console.warn(`Script integrity: ${integrity.warnings.length} external script(s) without integrity (a warning until ${SRI_BLOCKING_FROM}):\n  ${integrity.warnings.join("\n  ")}`);
  } else if (integrity.failures.length === 0) {
    console.log(`Script integrity: every external script carries a sha384 integrity and crossorigin (${integrity.mode === "warn" ? `warning only until ${SRI_BLOCKING_FROM}` : "blocking"}).`);
  }

  const styles = integrityOutcome(
    html.flatMap((file) => checkStylesheetIntegrity(file.path, file.html)),
    new Date().toISOString().slice(0, 10),
    STYLESHEET_SRI_BLOCKING_FROM,
  );
  report.problems.push(...styles.failures);
  if (styles.warnings.length > 0) {
    console.warn(`Stylesheet integrity: ${styles.warnings.length} external stylesheet(s) without integrity (a warning until ${STYLESHEET_SRI_BLOCKING_FROM}):\n  ${styles.warnings.join("\n  ")}`);
  } else if (styles.failures.length === 0) {
    console.log(`Stylesheet integrity: every external stylesheet carries a sha384 integrity and crossorigin, apart from the exact exempt URLs (${styles.mode === "warn" ? `warning only until ${STYLESHEET_SRI_BLOCKING_FROM}` : "blocking"}).`);
  }

  if (report.problems.length > 0) {
    console.error(`\nThe build output failed its checks:\n- ${report.problems.join("\n- ")}\n`);
    process.exit(1);
  }
  console.log("Build output checks passed.");
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
