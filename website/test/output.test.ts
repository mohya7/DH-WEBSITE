import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { checkOutput, checkScriptIntegrity, checkStaticPage, expectedSections, htmlFileFor, integrityOutcome, SRI_BLOCKING_FROM } from "../scripts/check-output";
import { createSite } from "../src/content/site";
import { snapshotContent } from "./helpers";
import type { Manifest } from "../src/content/prepared";
import { tempDir } from "./helpers";

const manifest = {
  routes: [
    { path: "/", pageType: "home", collection: "pages", slug: "home" },
    { path: "/services/ai", pageType: "service", collection: "services", slug: "ai" },
  ],
} as unknown as Manifest;

const page = (body = "") =>
  `<html><head><meta charSet="utf-8"/><meta name="viewport" content="width=device-width, initial-scale=1"/><link rel="stylesheet" href="/design/abc123/css/tv.css"/></head><body>${body}</body></html>`;

function build(files: Record<string, string>): string {
  const out = tempDir("out");
  const all: Record<string, string> = {
    "index.html": page(),
    "services/ai.html": page('<img src="/media/x.webp" width="10" height="10" srcSet="/media/x-w640.webp 640w, /media/x.webp 900w"/>'),
    "404.html": page(),
    "500.html": page(),
    "design/abc123/css/tv.css": "",
    "media/x.webp": "x",
    "media/x-w640.webp": "x",
    ...files,
  };
  for (const [name, text] of Object.entries(all)) {
    fs.mkdirSync(path.dirname(path.join(out, name)), { recursive: true });
    fs.writeFileSync(path.join(out, name), text);
  }
  return out;
}

describe("build output checks", () => {
  it("map routes to their exported files", () => {
    expect(htmlFileFor("/")).toBe("index.html");
    expect(htmlFileFor("/services/ai")).toBe("services/ai.html");
  });

  it("rejects Next's _not-found export", () => {
    const problems = checkOutput(
      build({
        "index.html": page("<h1>Home</h1>"),
        "_not-found.html": page(),
      }),
      manifest,
    ).problems.join("\n");
    expect(problems).toMatch(/_not-found\.html is Next's not-found export/);
  });

  it("pass a complete output", () => {
    const report = checkOutput(build({}), manifest);
    expect(report.problems).toEqual([]);
    expect(report.pages.map((entry) => entry.route)).toEqual(["/", "/services/ai"]);
    expect(report.images).toBe(1);
  });

  it("catch a ?v= query string on the site's own URLs, in pages and stylesheets", () => {
    const report = checkOutput(
      build({
        "index.html": page('<link rel="stylesheet" href="css/about-page.css?v=12"/><img src="/media/x.webp?v=2" width="1" height="1"/>'),
        "design/abc123/css/site.css": ".a{background:url(/media/x.webp?v=3)}@import \"/fonts.css?a=1&v=4\";",
      }),
      manifest,
    );
    const problems = report.problems.join("\n");
    expect(problems).toMatch(/index\.html references css\/about-page\.css\?v=12/);
    expect(problems).toMatch(/index\.html references \/media\/x\.webp\?v=2/);
    expect(problems).toMatch(/site\.css references \/media\/x\.webp\?v=3/);
    expect(problems).toMatch(/site\.css references \/fonts\.css\?a=1&v=4/);
  });

  it("leave external links alone: a YouTube watch?v= link is content, not an asset", () => {
    const report = checkOutput(build({ "index.html": page('<a href="https://www.youtube.com/watch?v=abc">Video</a>') }), manifest);
    expect(report.problems).toEqual([]);
  });

  it("catch an image from another host", () => {
    const report = checkOutput(build({ "index.html": page('<img src="https://cdn.example.com/x.webp" width="1" height="1"/>') }), manifest);
    expect(report.problems.join("\n")).toMatch(/not served from the build output/);
  });

  it("catch a script loaded with a query string instead of a hashed name", () => {
    const report = checkOutput(build({ "index.html": page('<script src="/design/abc123/js/a.js?dpl=1"></script>') }), manifest);
    expect(report.problems.join("\n")).toMatch(/with a query string/);
  });

  it("catch a missing route and a page that is not a route", () => {
    const out = build({ "blogs/draft-post.html": page() });
    fs.rmSync(path.join(out, "services/ai.html"));
    const problems = checkOutput(out, manifest).problems.join("\n");
    expect(problems).toMatch(/Route \/services\/ai has no services\/ai\.html/);
    expect(problems).toMatch(/blogs\/draft-post\.html is not a route of the published content/);
  });

  it("catch an image file that was not copied, and an image without dimensions", () => {
    const out = build({ "index.html": page('<img src="/media/y.webp" alt=""/>') });
    const problems = checkOutput(out, manifest).problems.join("\n");
    expect(problems).toMatch(/uses \/media\/y\.webp, which is not in the output/);
    expect(problems).toMatch(/without explicit width and height/);
  });

  it("catch fixtures and prepared content in the output", () => {
    const problems = checkOutput(build({ "fixtures/snapshot/content.json": "{}", "manifest.json": "{}" }), manifest).problems.join("\n");
    expect(problems).toMatch(/fixtures\/snapshot\/content\.json should not be in the build output/);
    expect(problems).toMatch(/manifest\.json should not be in the build output/);
  });

  it("fail on any trace of Next's client runtime: its scripts, payload, boundary markers, files", () => {
    const problems = checkOutput(
      build({
        "index.html": page('<script src="/_next/static/chunks/a.js" async=""></script>'),
        "404.html": page("<script>self.__next_f.push([1,\"x\"])</script>"),
        "500.html": page("<!--$--><!--/$-->"),
        "about.txt": "0:{}",
        "_next/static/chunks/a.js": "",
      }),
      manifest,
    ).problems.join("\n");
    expect(problems).toMatch(/index\.html still contains Next's client runtime: a \/_next\/ URL/);
    expect(problems).toMatch(/404\.html still contains Next's client runtime: the __next_f payload/);
    expect(problems).toMatch(/500\.html still contains Next's client runtime: a React boundary marker/);
    expect(problems).toMatch(/about\.txt is a client-navigation payload/);
    expect(problems).toMatch(/_next\/static\/chunks\/a\.js is part of Next's client runtime/);
  });
});

describe("static page content", () => {
  const content = snapshotContent();
  const post = content.collections["blog-posts"][0];
  const service = content.collections.services[0];
  const head = '<head><meta charSet="utf-8"/><meta name="viewport" content="width=device-width, initial-scale=1"/></head>';

  it("passes a page with one h1 and a <section> in <main> for each section that renders", () => {
    // Nested sections count once: only <main>'s own children are sections of the page.
    const sections = service.sections.map((section) => `<section class="${section.type}"><div><section></section></div></section>`).join("");
    expect(checkStaticPage("s.html", `<html>${head}<body><main><h1>Any hero heading</h1>${sections}</main></body></html>`, service)).toEqual([]);
    expect(checkStaticPage("s.html", `<html>${head}<body><main><h1>x</h1><section></section></main></body></html>`, service, 1)).toEqual([]);
  });

  it("catches a missing or second h1, a wrong title without a hero, missing sections, a missing image, and missing head tags", () => {
    const problems = checkStaticPage("b.html", `<html><head></head><body><main><h1>Wrong</h1><h1>Two</h1><section></section></main></body></html>`, post).join("\n");
    expect(problems).toMatch(/no charset/);
    expect(problems).toMatch(/no viewport/);
    expect(problems).toMatch(/should have one <h1>; it has 2/);
    expect(problems).toMatch(/renders 1 sections in <main>, expected 0/);
    expect(problems).toMatch(/does not render its image/);
    expect(checkStaticPage("b.html", `<html>${head}<body><main><h1>Wrong</h1></main></body></html>`, post).join("\n")).toMatch(/should have the <h1> /);
  });

  it("expects only the sections that render: an empty listing section renders nothing", () => {
    const site = createSite(content);
    const cases = site.routes.find((route) => route.path === "/cases")!;
    expect(expectedSections(site, cases.item, "page")).toBe(cases.item!.sections.length);
    const empty = createSite({ ...content, collections: { ...content.collections, "case-studies": [] } });
    const emptyCases = empty.routes.find((route) => route.path === "/cases")!;
    expect(expectedSections(empty, emptyCases.item, "page")).toBe(emptyCases.item!.sections.filter((section) => section.type !== "case_cards").length);
  });
});

describe("external script integrity check (GAP-11)", () => {
  const sri = 'integrity="sha384-g4NTh/Iv5PPU4xPyhEWqPcwtNXOvdaDI8LLnyYfyNZOjKJeYQyjzQ9X5275eBjpt" crossorigin="anonymous"';
  const cases = [
    { name: "https", src: "https://cdn.example/x.js" },
    { name: "http", src: "http://cdn.example/x.js" },
    { name: "protocol-relative", src: "//cdn.example/x.js" },
  ];

  for (const { name, src } of cases) {
    it(`rejects a bare ${name} external script and accepts it with integrity and crossorigin`, () => {
      expect(checkScriptIntegrity("index.html", page(`<script src="${src}"></script>`))).toEqual([
        `index.html: external script without integrity: ${src}`,
      ]);
      expect(checkScriptIntegrity("index.html", page(`<script src="${src}" ${sri}></script>`))).toEqual([]);
    });
  }

  it("rejects integrity without crossorigin, and an integrity that is not sha384", () => {
    const noCors = page('<script src="https://cdn.example/x.js" integrity="sha384-g4NTh/Iv5PPU4xPyhEWqPcwtNXOvdaDI8LLnyYfyNZOjKJeYQyjzQ9X5275eBjpt"></script>');
    const sha256 = page('<script src="https://cdn.example/x.js" integrity="sha256-abc" crossorigin="anonymous"></script>');
    expect(checkScriptIntegrity("a.html", noCors)).toEqual(["a.html: external script without integrity: https://cdn.example/x.js"]);
    expect(checkScriptIntegrity("a.html", sha256)).toEqual(["a.html: external script without integrity: https://cdn.example/x.js"]);
  });

  it("leaves the site's own scripts alone", () => {
    expect(checkScriptIntegrity("index.html", page('<script src="/design/abc123/js/main.js"></script><script src="/behaviors/consent.1.js"></script>'))).toEqual([]);
  });

  it("warns and exits 0 before SRI_BLOCKING_FROM, fails with exit 1 on and after it", () => {
    expect(SRI_BLOCKING_FROM).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    const problems = checkScriptIntegrity("index.html", page('<script src="//cdn.example/x.js"></script>'));
    expect(problems).toHaveLength(1);
    const before = integrityOutcome(problems, "2026-11-25", "2026-11-26");
    expect(before).toEqual({ mode: "warn", warnings: problems, failures: [], exitCode: 0 });
    const on = integrityOutcome(problems, "2026-11-26", "2026-11-26");
    expect(on).toEqual({ mode: "fail", warnings: [], failures: problems, exitCode: 1 });
    expect(integrityOutcome(problems, "2027-01-01", "2026-11-26").exitCode).toBe(1);
    expect(integrityOutcome([], "2027-01-01", "2026-11-26").exitCode).toBe(0);
  });
});

describe("external script integrity check, round 2 (GAP-11)", () => {
  const full = "sha384-g4NTh/Iv5PPU4xPyhEWqPcwtNXOvdaDI8LLnyYfyNZOjKJeYQyjzQ9X5275eBjpt";
  const bad = (tag: string, src = "https://cdn.example/x.js") =>
    expect(checkScriptIntegrity("a.html", page(tag)), tag).toEqual([`a.html: external script without integrity: ${src}`]);
  const good = (tag: string) => expect(checkScriptIntegrity("a.html", page(tag)), tag).toEqual([]);

  it("matches script tags and attributes in any case", () => {
    bad('<SCRIPT SRC="https://cdn.example/x.js"></SCRIPT>');
    bad('<Script src="https://cdn.example/x.js"></Script>');
    bad('<script src="HTTPS://cdn.example/x.js"></script>', "HTTPS://cdn.example/x.js");
    good(`<SCRIPT SRC="https://cdn.example/x.js" INTEGRITY="${full}" CROSSORIGIN="anonymous"></SCRIPT>`);
  });

  it("reads single-quoted and unquoted src", () => {
    bad("<script src='https://cdn.example/x.js'></script>");
    bad("<script src=https://cdn.example/x.js></script>");
    bad("<script src=//cdn.example/x.js></script>", "//cdn.example/x.js");
    good(`<script src='https://cdn.example/x.js' integrity='${full}' crossorigin='anonymous'></script>`);
    good(`<script src=https://cdn.example/x.js integrity=${full} crossorigin=anonymous></script>`);
  });

  it("requires a full-length sha384 value", () => {
    bad('<script src="https://cdn.example/x.js" integrity="sha384-abc" crossorigin="anonymous"></script>');
    bad(`<script src="https://cdn.example/x.js" integrity="${full.slice(0, -1)}" crossorigin="anonymous"></script>`);
  });

  it("counts crossorigin only as an attribute name", () => {
    bad(`<script src="https://cdn.example/x.js?crossorigin" integrity="${full}"></script>`, "https://cdn.example/x.js?crossorigin");
    bad(`<script src="https://cdn.example/x.js" data-note="crossorigin" integrity="${full}"></script>`);
    bad(`<script src="https://cdn.example/x.js" data-crossorigin="anonymous" integrity="${full}"></script>`);
    good(`<script src="https://cdn.example/x.js" integrity="${full}" crossorigin></script>`);
  });
});

describe("external script integrity check, parsed (GAP-11c)", () => {
  const full = "sha384-g4NTh/Iv5PPU4xPyhEWqPcwtNXOvdaDI8LLnyYfyNZOjKJeYQyjzQ9X5275eBjpt";
  const bad = (tag: string, src = "https://cdn.example/x.js") =>
    expect(checkScriptIntegrity("a.html", page(tag)), tag).toEqual([`a.html: external script without integrity: ${src}`]);
  const good = (tag: string) => expect(checkScriptIntegrity("a.html", page(tag)), tag).toEqual([]);

  it("sees a src after a quoted '>' in another attribute", () => {
    bad('<script data-x="a>b" src="https://cdn.example/x.js"></script>');
  });

  it("trims whitespace around src as the browser does", () => {
    bad('<script src=" https://cdn.example/x.js"></script>', " https://cdn.example/x.js");
    bad('<script src="\n\thttps://cdn.example/x.js"></script>', "\n\thttps://cdn.example/x.js");
    expect(checkScriptIntegrity("a.html", page('<script src="\n\thttps://cdn.example/x.js"></script>'))).toEqual([
      "a.html: external script without integrity: \n\thttps://cdn.example/x.js",
    ]);
  });

  it("treats a backslash like a slash, as the browser does", () => {
    bad('<script src="\\\\cdn.example/x.js"></script>', "\\\\cdn.example/x.js");
    good('<script src="\\cdn.example/x.js"></script>');
  });

  it("decodes character references in src", () => {
    bad('<script src="https:&#x2F;&#x2F;cdn.example/x.js"></script>');
    bad('<script src="&#104;ttps://cdn.example/x.js"></script>');
  });

  it("accepts an integrity list when one token is a full sha384", () => {
    good(`<script src="https://cdn.example/x.js" integrity="${full} sha512-abc" crossorigin="anonymous"></script>`);
    good(`<script src="https://cdn.example/x.js" integrity="sha512-abc ${full}" crossorigin="anonymous"></script>`);
    bad('<script src="https://cdn.example/x.js" integrity="sha256-abc sha512-abc" crossorigin="anonymous"></script>');
  });

  it("still skips an empty or whitespace-only src", () => {
    good('<script src=""></script>');
    good("<script src></script>");
    good('<script src="   "></script>');
    good('<script src="\n\t"></script>');
  });
});

describe("external script integrity check, SVG and depth (GAP-11d)", () => {
  const full = "sha384-g4NTh/Iv5PPU4xPyhEWqPcwtNXOvdaDI8LLnyYfyNZOjKJeYQyjzQ9X5275eBjpt";
  const svgProblem = (url: string) => `a.html: external SVG script cannot carry integrity: ${url}`;
  const check = (body: string) => checkScriptIntegrity("a.html", page(body));

  it("flags an inline SVG script href to another host", () => {
    expect(check('<svg><script href="https://evil.example/x.js"></script></svg>')).toEqual([svgProblem("https://evil.example/x.js")]);
  });

  it("flags an inline SVG script xlink:href", () => {
    expect(check('<svg xmlns:xlink="http://www.w3.org/1999/xlink"><script xlink:href="//evil.example/x.js"></script></svg>')).toEqual([
      svgProblem("//evil.example/x.js"),
    ]);
  });

  it("flags an SVG script even when it carries integrity and crossorigin", () => {
    expect(check(`<svg><script href="https://evil.example/x.js" integrity="${full}" crossorigin="anonymous"></script></svg>`)).toEqual([
      svgProblem("https://evil.example/x.js"),
    ]);
  });

  it("prefers href over xlink:href, as SVG 2 does", () => {
    expect(check('<svg><script href="/local.js" xlink:href="https://evil.example/x.js"></script></svg>')).toEqual([]);
    expect(check('<svg><script href="https://evil.example/x.js" xlink:href="/local.js"></script></svg>')).toEqual([
      svgProblem("https://evil.example/x.js"),
    ]);
  });

  it("ignores SVG scripts that are inline or same-origin", () => {
    expect(check("<svg><script>alert(1)</script></svg>")).toEqual([]);
    expect(check('<svg><script href="/design/abc/x.js"></script></svg>')).toEqual([]);
  });

  it("ignores href on an HTML script", () => {
    expect(check('<script href="https://evil.example/x.js"></script>')).toEqual([]);
  });

  it("survives 5000 and 20000 levels of nesting", () => {
    for (const n of [5000, 20000]) {
      const started = Date.now();
      expect(check("<div>".repeat(n) + '<script src="https://evil.example/x.js"></script>'), `${n} levels`).toEqual([
        "a.html: external script without integrity: https://evil.example/x.js",
      ]);
      console.log(`GAP-11d depth ${n}: ${Date.now() - started} ms`);
    }
  }, 60_000);

  it("reports problems in document order", () => {
    expect(check('<template><script src="https://one.example/x.js"></script></template><script src="https://two.example/x.js"></script>')).toEqual([
      "a.html: external script without integrity: https://one.example/x.js",
      "a.html: external script without integrity: https://two.example/x.js",
    ]);
  });
});

describe("external stylesheet integrity check (GAP-11b)", async () => {
  const mod = (await import("../scripts/check-output")) as unknown as {
    checkStylesheetIntegrity: (file: string, html: string) => string[];
    STYLESHEET_SRI_BLOCKING_FROM: string;
  };
  const check = (html: string) => (typeof mod.checkStylesheetIntegrity === "function" ? mod.checkStylesheetIntegrity("a.html", html) : ["checkStylesheetIntegrity is not exported"]);
  const full = "sha384-mY6asDzXlnHeimHHXw8cavPeArhEcAfnCibDFiaDPex3Fudo+edh/hnT7siZz8bg";
  const bad = (tag: string, href = "https://cdn.example/x.css") => expect(check(page(tag)), tag).toEqual([`a.html: external stylesheet without integrity: ${href}`]);
  const good = (tag: string) => expect(check(page(tag)), tag).toEqual([]);
  const poppins = "https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700;800&display=swap";

  it("rejects bare external stylesheets and accepts them with sha384 and crossorigin", () => {
    for (const href of ["https://cdn.example/x.css", "http://cdn.example/x.css", "//cdn.example/x.css"]) {
      bad(`<link rel="stylesheet" href="${href}">`, href);
      good(`<link rel="stylesheet" href="${href}" integrity="${full}" crossorigin="anonymous">`);
    }
    bad(`<link rel="stylesheet" href="https://cdn.example/x.css" integrity="${full}">`);
    bad('<link rel="stylesheet" href="https://cdn.example/x.css" integrity="sha256-abc" crossorigin="anonymous">');
    bad(`<link rel="stylesheet" href="https://cdn.example/x.css" integrity="${full.slice(0, -1)}" crossorigin="anonymous">`);
    good(`<link rel="stylesheet" href="https://cdn.example/x.css" integrity="sha512-abc ${full}" crossorigin="anonymous">`);
  });

  it("parses links as a browser does", () => {
    bad('<LINK REL="Stylesheet" HREF="https://cdn.example/x.css">');
    bad('<link rel="alternate stylesheet" href="https://cdn.example/x.css">');
    bad("<link rel='stylesheet' href='https://cdn.example/x.css'>");
    bad("<link rel=stylesheet href=https://cdn.example/x.css>");
    bad('<link data-x="a>b" rel="stylesheet" href="https://cdn.example/x.css">');
    bad('<link rel="stylesheet" href=" https://cdn.example/x.css">', " https://cdn.example/x.css");
    bad('<link rel="stylesheet" href="\\\\cdn.example/x.css">', "\\\\cdn.example/x.css");
    good('<link rel="stylesheet" href="\\cdn.example/x.css">');
    bad('<link rel="stylesheet" href="https:&#x2F;&#x2F;cdn.example/x.css">');
    bad(`<link rel="stylesheet" href="https://cdn.example/x.css?crossorigin" integrity="${full}">`, "https://cdn.example/x.css?crossorigin");
    bad(`<link rel="stylesheet" href="https://cdn.example/x.css" data-crossorigin="anonymous" integrity="${full}">`);
  });

  it("exempts exactly the Poppins URL and nothing near it", () => {
    good(`<link rel="stylesheet" href="${poppins.replace("&", "&amp;")}">`);
    for (const href of [
      "https://fonts.googleapis.com/css2?family=Roboto&display=swap",
      poppins.replace("https:", "http:"),
      "https://fonts.googleapis.com/css?family=Poppins",
      poppins.replace("fonts.googleapis.com", "evil.example"),
    ]) bad(`<link rel="stylesheet" href="${href.replace("&", "&amp;")}">`, href);
  });

  it("leaves other rels and the site's own stylesheets alone", () => {
    good('<link rel="preconnect" href="https://cdn.example"><link rel="icon" href="https://cdn.example/i.png">');
    good('<link rel="stylesheet" href="/design/abc/css/shared.css"><link rel="stylesheet" href="/behaviors/consent.1.css"><link rel="stylesheet" href="">');
  });

  it("has its own blocking date, separate from the script gate", () => {
    expect(mod.STYLESHEET_SRI_BLOCKING_FROM).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(mod.STYLESHEET_SRI_BLOCKING_FROM >= "2026-12-10").toBe(true);
    expect(SRI_BLOCKING_FROM).toBe("2026-11-26");
    const problems = check(page('<link rel="stylesheet" href="https://cdn.example/x.css">'));
    const date = mod.STYLESHEET_SRI_BLOCKING_FROM;
    const prev = new Date(Date.parse(date) - 86400000).toISOString().slice(0, 10);
    expect(integrityOutcome(problems, prev, date).exitCode).toBe(0);
    expect(integrityOutcome(problems, date, date).exitCode).toBe(1);
  });
});
