import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import type { Redirect } from "../src/content/build-content";
import {
  WebConfigError,
  contentSecurityPolicy,
  homeContentSecurityPolicy,
  renderWebConfig,
  tagManagerContentSecurityPolicy,
  tagManagerHomeContentSecurityPolicy,
  type WebConfigOptions,
} from "../src/iis/web-config";
import { snapshotContent } from "./helpers";

const redirect = (fromPath: string, toPath: string, statusCode = 301): Redirect => ({ fromPath, toPath, statusCode });

/** The public forms API address every render is given; the build requires one (ISO-5). */
const publicFormsApi = "http://127.0.0.1:5098";

function render(redirects: readonly Redirect[], options: Partial<WebConfigOptions> = {}): string {
  return renderWebConfig(redirects, { publicFormsApi, ...options });
}

/**
 * ISO-5 plan 3.3: an action url is site-relative when it starts with one "/" or is
 * exactly {R:1}.html, and has no scheme, no leading "//" and no {...} but {R:1}.
 * Anything else is an outbound target.
 */
function siteRelative(url: string): boolean {
  if (/\{(?!R:1\})[^}]*\}/.test(url)) return false;
  if (url === "{R:1}.html") return true;
  return url.startsWith("/") && !url.startsWith("//");
}

function actionUrls(xml: string): string[] {
  return [...xml.matchAll(/<action\b[^>]*\burl="([^"]*)"/g)].map((match) => match[1]);
}

function rule(xml: string, name: string): string {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const found = xml.match(new RegExp(`<rule name="${escaped}"[\\s\\S]*?</rule>`));
  if (!found) throw new Error(`no rule named ${name}`);
  return found[0];
}

describe("web.config", () => {
  it("rewrites a clean URL to its html file only when that file exists, and serves / as index.html", () => {
    const xml = render([]);
    const clean = rule(xml, "Clean URLs");
    expect(clean).toContain('stopProcessing="true"');
    expect(clean).toContain('<match url="^(.+?)/?$" ignoreCase="false" />');
    expect(clean).toContain('<add input="{REQUEST_FILENAME}" matchType="IsFile" negate="true" />');
    expect(clean).toContain('<add input="{DOCUMENT_ROOT}/{R:1}.html" matchType="IsFile" />');
    expect(clean).toContain('<action type="Rewrite" url="{R:1}.html" />');
    expect(xml).toContain('<add value="index.html" />');
    expect(xml).not.toMatch(/<action type="Rewrite" url="[^"]*index\.html"/);
  });

  it("writes every redirect as a 301, ahead of the clean-URL rewrite, and ignores a stored 302", () => {
    const xml = render([
      redirect("/services/old-name", "/services/ai", 302),
      redirect("/a.b", "/about"),
      redirect("/old&gone", "/new&next"),
    ]);
    const first = rule(xml, "Redirect /a.b");
    expect(first).toContain('<match url="^a\\.b/?$" ignoreCase="false" />');
    expect(first).toContain('<action type="Redirect" url="/about" redirectType="Permanent" appendQueryString="false" />');
    expect(xml).not.toContain("302");
    expect(xml).not.toContain('redirectType="Found"');
    expect(xml.indexOf("Redirect /a.b")).toBeLessThan(xml.indexOf("Redirect /old&amp;gone"));
    expect(xml.indexOf("Redirect /old&amp;gone")).toBeLessThan(xml.indexOf('name="Clean URLs"'));
    const escaped = rule(xml, "Redirect /old&amp;gone");
    expect(escaped).toContain('<match url="^old&amp;gone/?$"');
    expect(escaped).toContain('url="/new&amp;next"');
    expect(rule(xml, "Redirect /services/old-name")).toContain('url="/services/ai"');
  });

  it("treats a trailing slash on the stored path as the same redirect", () => {
    const xml = render([redirect("/old/", "/new")]);
    expect(rule(xml, "Redirect /old/")).toContain('<match url="^old/?$"');
  });

  it("refuses a path that is not a same-site path, and a duplicate source", () => {
    expect(() => render([redirect("old", "/new")])).toThrow(WebConfigError);
    expect(() => render([redirect("/../secret", "/new")])).toThrow(/cannot be written/);
    expect(() => render([redirect("//evil.example", "/new")])).toThrow(/cannot be written/);
    expect(() => render([redirect("/old?x=1", "/new")])).toThrow(/cannot be written/);
    expect(() => render([redirect("/old", "/new"), redirect("/old/", "/other")])).toThrow(/Two redirects start at/);
  });

  it("returns the custom 404 and 500 pages with the status that triggered them", () => {
    const xml = render([]);
    expect(xml).toContain('<httpErrors errorMode="Custom" existingResponse="Replace">');
    expect(xml).toContain('<error statusCode="404" path="/404.html" responseMode="ExecuteURL" />');
    expect(xml).toContain('<error statusCode="500" path="/500.html" responseMode="ExecuteURL" />');
    expect(xml).not.toContain('responseMode="Redirect"');
    expect(xml).not.toContain('responseMode="File"');
  });

  it("sends the security headers, with the content security policy in report-only mode", () => {
    const xml = render([]);
    expect(xml).toContain(`name="Content-Security-Policy-Report-Only" value="${contentSecurityPolicy}"`);
    expect(xml).not.toContain('name="Content-Security-Policy"');
    const directive = (policy: string, name: string) => policy.split("; ").find((part) => part.startsWith(`${name} `)) ?? "";
    expect(directive(contentSecurityPolicy, "script-src")).toBe(
      "script-src 'self' https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/gsap.min.js https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/ScrollTrigger.min.js https://cdn.jsdelivr.net/gh/studio-freight/lenis@1.0.23/bundled/lenis.min.js",
    );
    expect(directive(contentSecurityPolicy, "style-src")).toBe(
      "style-src 'self' https://fonts.googleapis.com https://cdn.jsdelivr.net/npm/@tabler/icons-webfont@2.44.0/tabler-icons.min.css",
    );
    expect(directive(contentSecurityPolicy, "style-src")).not.toContain("unsafe-inline");
    expect(directive(contentSecurityPolicy, "font-src")).toBe(
      "font-src 'self' https://fonts.gstatic.com https://cdn.jsdelivr.net/npm/@tabler/icons-webfont@2.44.0/",
    );
    for (const name of ["script-src", "style-src", "font-src"]) {
      expect(directive(contentSecurityPolicy, name)).not.toMatch(/https:\/\/cdn\.jsdelivr\.net(?:\s|;|$)/);
    }
    expect(directive(contentSecurityPolicy, "style-src-attr")).toBe("style-src-attr 'unsafe-inline'");
    expect(directive(homeContentSecurityPolicy, "style-src")).toContain("'unsafe-inline'");
    expect(directive(homeContentSecurityPolicy, "style-src-attr")).toBe("style-src-attr 'unsafe-inline'");
    expect(xml).toContain(`<location path="index.html">`);
    expect(xml).toContain(`value="${homeContentSecurityPolicy}"`);
    expect(rule(xml, "Home page inline style elements")).toContain(`value="${homeContentSecurityPolicy}"`);
    expect(xml).toContain('<preCondition name="IsHome">');
    expect(xml).toContain('<add input="{URL}" pattern="^/$" />');
    expect(xml).toContain('name="Strict-Transport-Security" value="max-age=31536000"');
    expect(xml).not.toContain("includeSubDomains");
    expect(xml).toContain('name="X-Content-Type-Options" value="nosniff"');
    expect(xml).toContain('name="Referrer-Policy" value="strict-origin-when-cross-origin"');
    expect(xml).toContain('name="X-Frame-Options" value="DENY"');
  });

  it("adds the Tag Manager and GA4 hosts only when a container id is set", () => {
    const directive = (policy: string, name: string) => policy.split("; ").find((part) => part.startsWith(`${name} `)) ?? "";
    expect(render([], { tagManager: false })).toBe(render([]));
    for (const policy of [contentSecurityPolicy, homeContentSecurityPolicy]) {
      expect(policy).not.toMatch(/googletagmanager|google-analytics|\*\.google\.com/);
      expect(directive(policy, "img-src")).toBe("img-src 'self' data:");
      expect(directive(policy, "connect-src")).toBe("connect-src 'self'");
      expect(directive(policy, "frame-src")).toBe("frame-src 'none'");
    }
    const xml = render([], { tagManager: true });
    expect(xml).toContain(`name="Content-Security-Policy-Report-Only" value="${tagManagerContentSecurityPolicy}"`);
    expect(rule(xml, "Home page inline style elements")).toContain(`value="${tagManagerHomeContentSecurityPolicy}"`);
    expect(xml).not.toContain(`value="${contentSecurityPolicy}"`);
    for (const policy of [tagManagerContentSecurityPolicy, tagManagerHomeContentSecurityPolicy]) {
      expect(directive(policy, "script-src")).toMatch(/ https:\/\/www\.googletagmanager\.com$/);
      expect(directive(policy, "img-src")).toBe("img-src 'self' data: https://www.googletagmanager.com https://*.google-analytics.com");
      expect(directive(policy, "connect-src")).toBe("connect-src 'self' https://www.googletagmanager.com https://*.google-analytics.com https://*.google.com");
      expect(directive(policy, "frame-src")).toBe("frame-src https://www.googletagmanager.com");
    }
    expect(directive(tagManagerHomeContentSecurityPolicy, "style-src")).toContain("'unsafe-inline'");
    expect(directive(tagManagerContentSecurityPolicy, "style-src")).not.toContain("'unsafe-inline'");
  });

  it("caches the design folder and media for a year, and keeps HTML short", () => {
    const xml = render([]);
    expect(xml).toContain('name="Cache-Control" value="public, max-age=0, must-revalidate"');
    for (const folder of ["design", "media"]) {
      const location = xml.slice(xml.indexOf(`<location path="${folder}">`), xml.indexOf("</location>", xml.indexOf(`<location path="${folder}">`)));
      expect(location).toContain('name="Cache-Control" value="public, max-age=31536000, immutable"');
    }
  });

  it("declares the webp MIME type, removing any mapping the server already has", () => {
    const xml = render([]);
    const block = xml.slice(xml.indexOf("<staticContent>"), xml.indexOf("</staticContent>"));
    expect(block.indexOf('<remove fileExtension=".webp" />')).toBeLessThan(block.indexOf('<mimeMap fileExtension=".webp" mimeType="image/webp" />'));
    expect(block).toContain('<mimeMap fileExtension=".xml" mimeType="application/xml" />');
    expect(block).toContain('<mimeMap fileExtension=".txt" mimeType="text/plain; charset=utf-8" />');
  });

  /*
   * ISO-5 W-1. It replaces "does not route to the API or the hiring system": the owner
   * asked that "the website's web.config proxies /api/v1/public/* to the public API and
   * nothing else" (22 November 2026). Every pattern the old test refused is still
   * refused, type="Proxy" included. Its url="...\/api" check becomes stricter: exactly
   * one outbound target, and every other action site-relative.
   */
  it("proxies /api/v1/public/* to the public forms API, and nothing else", () => {
    const xml = render([redirect("/old", "/new")]);
    const urls = actionUrls(xml);
    expect(urls.filter((url) => !siteRelative(url))).toEqual(["http://127.0.0.1:5098/api/v1/public/{R:1}"]);
    expect(urls.filter(siteRelative)).toHaveLength(urls.length - 1);

    const rules = [...xml.matchAll(/<rule name="[^"]*"[\s\S]*?<\/rule>/g)].map((match) => match[0]);
    const first = rules[0];
    expect(first).toBe(rule(xml, "Public forms API"));
    expect(first).toContain('<rule name="Public forms API" stopProcessing="true">');
    expect(first).toContain('<match url="^api/v1/public/([a-z]+)$" ignoreCase="false" />');
    expect(first).toContain('<action type="Rewrite" url="http://127.0.0.1:5098/api/v1/public/{R:1}" appendQueryString="true" />');
    expect(rules.slice(1).every((other) => !other.includes("127.0.0.1"))).toBe(true);

    expect(xml).not.toMatch(/type="Proxy"|<proxy|reverseProxy|applicationRequestRouting/i);
    expect(xml).not.toContain("hiring");

    const pattern = new RegExp(/<match url="([^"]*)"/.exec(first)?.[1] ?? "(?!)");
    for (const raw of ["api/v1/public/contact", "api/v1/public/apply"]) expect(pattern.test(raw), raw).toBe(true);
    for (const raw of [
      "api/v1/auth/login",
      "api/v1/settings",
      "api/v1/build/content",
      "health",
      "API/v1/public/contact",
      "api/v1/publicx",
      "api/v1/public/",
      "api/v1/public/contact/",
      "api/v1/public/..%2F..%2Fauth%2Flogin",
      "api/v1/public/../../auth/login",
      "api/v1/public/%2e%2e/x",
      "api/v1/public/contact%3Fx",
      "api/v1/public/contact%23x",
      "api/v1/public/%252e%252e",
      "api/v1/public/a%5Cb",
      "api/v1/public/a\\b",
    ]) {
      expect(pattern.test(raw), raw).toBe(false);
    }
  });

  it("the public forms path passes the API's answers through, refuses double escaping, and lets the API answer the CV limit", () => {
    const xml = render([]);
    const start = xml.indexOf('<location path="api/v1/public">');
    expect(start).toBeGreaterThan(-1);
    const block = xml.slice(start, xml.indexOf("</location>", start));
    expect(block).toContain('<requestFiltering allowDoubleEscaping="false">');
    expect(block).toContain('<httpErrors existingResponse="PassThrough" />');
    for (const name of ["X-Content-Type-Options", "Referrer-Policy", "X-Frame-Options", "Cache-Control"]) {
      expect(block).toContain(`<remove name="${name}" />`);
    }
    expect([...block.matchAll(/<add name="([^"]*)" value="([^"]*)" \/>/g)].map((match) => `${match[1]}: ${match[2]}`)).toEqual(["Cache-Control: no-store"]);

    // The API answers its own 413 page for a CV body over CvFile.BodyLimit; IIS must let that body through.
    const cvFile = fs.readFileSync(path.resolve("..", "api", "src", "DigitalHub.Forms", "CvFile.cs"), "utf8");
    expect(cvFile).toContain("public const int MaxBytes = 5 * 1024 * 1024;");
    expect(cvFile).toContain("public const long BodyLimit = MaxBytes + 64 * 1024;");
    const bodyLimit = 5 * 1024 * 1024 + 64 * 1024;
    expect(bodyLimit).toBe(5308416);
    const limit = Number(/maxAllowedContentLength="(\d+)"/.exec(block)?.[1]);
    expect(limit).toBeGreaterThan(bodyLimit);
    expect(limit).toBeLessThanOrEqual(2 * bodyLimit);

    // The rest of the site keeps its own error pages.
    expect(xml).toContain('<httpErrors errorMode="Custom" existingResponse="Replace">');
  });

  it("serves a path that is both a page and a folder, without redirecting to the folder", () => {
    const xml = render([]);
    const site = {
      files: new Set(["blogs.html", "blogs/post.html", "careers.html", "cases.html", "partners.html", "services/ai.html", "design/hash/a.css", "media/abc.webp", "index.html", "404.html"]),
      dirs: new Set(["blogs", "careers", "cases", "partners", "services", "design", "media"]),
    };
    for (const path of ["blogs", "careers", "cases", "partners"]) {
      expect(outcome(xml, site, path)).toEqual({ kind: "rewrite", url: `${path}.html` });
      expect(outcome(xml, site, `${path}/`)).toEqual({ kind: "rewrite", url: `${path}.html` });
    }
    expect(outcome(xml, site, "blogs/post")).toEqual({ kind: "rewrite", url: "blogs/post.html" });
    expect(outcome(xml, site, "services")).toEqual({ kind: "status", status: 404 });
    expect(outcome(xml, site, "services/")).toEqual({ kind: "status", status: 404 });
    expect(outcome(xml, site, "design")).toEqual({ kind: "status", status: 404 });
    expect(outcome(xml, site, "media")).toEqual({ kind: "status", status: 404 });
    expect(outcome(xml, site, "services/ai")).toEqual({ kind: "rewrite", url: "services/ai.html" });
    expect(outcome(xml, site, "design/hash/a.css")).toEqual({ kind: "file", url: "design/hash/a.css" });
    expect(outcome(xml, site, "media/abc.webp")).toEqual({ kind: "file", url: "media/abc.webp" });
    expect(outcome(xml, site, "")).toEqual({ kind: "file", url: "index.html" });
    expect(rule(xml, "Clean URLs")).not.toContain("IsDirectory");
    expect(rule(xml, "Clean URLs")).not.toContain("Redirect");
  });

  it("builds a config with no redirect rules when the table is empty, as in the snapshot", () => {
    const xml = render(snapshotContent().redirects);
    expect(snapshotContent().redirects).toEqual([]);
    expect(xml).not.toContain("Redirect /");
    expect(xml).toContain('name="Clean URLs"');
    expect(xml.startsWith('<?xml version="1.0" encoding="utf-8"?>')).toBe(true);
  });
});

/**
 * What the generated rules do to one request, using the same conditions IIS
 * evaluates. A path that is a directory is not skipped when its .html file exists.
 * A directory with no page becomes a 404, not IIS's directory redirect and 403.
 */
function outcome(
  xml: string,
  site: { files: Set<string>; dirs: Set<string> },
  request: string,
): { kind: "rewrite"; url: string } | { kind: "file"; url: string } | { kind: "status"; status: number } | { kind: "iis-directory" } {
  const path = request.replace(/^\/+/, "");
  const physical = path.endsWith("/") ? path.slice(0, -1) : path;
  const rules = [...xml.matchAll(/<rule name="[^"]*"[\s\S]*?<\/rule>/g)].map((match) => match[0]);
  for (const block of rules) {
    if (block.includes('name="Clean URLs"')) {
      const matched = /^(.+?)\/?$/.exec(path);
      if (!matched) continue;
      const target = matched[1];
      if (block.includes('matchType="IsFile" negate="true"') && site.files.has(physical)) continue;
      if (block.includes('matchType="IsDirectory" negate="true"') && site.dirs.has(physical)) continue;
      if (!site.files.has(`${target}.html`)) continue;
      return { kind: "rewrite", url: `${target}.html` };
    }
    if (block.includes('type="CustomResponse"') && block.includes('statusCode="404"') && block.includes('matchType="IsDirectory"')) {
      if (physical !== "" && site.dirs.has(physical)) return { kind: "status", status: 404 };
    }
  }
  if (path === "" && xml.includes('<add value="index.html" />')) return { kind: "file", url: "index.html" };
  if (site.files.has(physical)) return { kind: "file", url: physical };
  if (site.dirs.has(physical)) return { kind: "iis-directory" };
  return { kind: "status", status: 404 };
}
