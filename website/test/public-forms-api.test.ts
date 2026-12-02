/*
 * ISO-5 W-3: PUBLIC_FORMS_API_URL, the public forms API address the generated
 * web.config proxies /api/v1/public/<word> to. Required, with no default; an
 * absolute http(s) origin only, and never the website's own origin.
 */
import { describe, expect, it } from "vitest";
import { readPublicFormsApi } from "../src/iis/public-forms-api";
import { WebConfigError, renderWebConfig } from "../src/iis/web-config";

const site = "https://digitalhub.com.eg";

describe("PUBLIC_FORMS_API_URL", () => {
  it("is refused when unset, blank, not an http(s) origin, or the website's own origin", () => {
    const refused: Record<string, string | undefined>[] = [
      { PUBLIC_SITE_URL: site },
      { PUBLIC_SITE_URL: site, PUBLIC_FORMS_API_URL: "" },
      { PUBLIC_SITE_URL: site, PUBLIC_FORMS_API_URL: "   " },
      { PUBLIC_SITE_URL: site, PUBLIC_FORMS_API_URL: "ftp://x" },
      { PUBLIC_SITE_URL: site, PUBLIC_FORMS_API_URL: "http://x/api" },
      { PUBLIC_SITE_URL: site, PUBLIC_FORMS_API_URL: "http://u:p@x" },
      { PUBLIC_SITE_URL: site, PUBLIC_FORMS_API_URL: "http://x/?a=1" },
      { PUBLIC_SITE_URL: site, PUBLIC_FORMS_API_URL: "http://x/#a" },
      { PUBLIC_SITE_URL: site, PUBLIC_FORMS_API_URL: site },
      { PUBLIC_SITE_URL: site, PUBLIC_FORMS_API_URL: `${site}/` },
    ];
    for (const env of refused) {
      expect(() => readPublicFormsApi(env), JSON.stringify(env)).toThrow(WebConfigError);
    }
    expect(() => readPublicFormsApi({ PUBLIC_SITE_URL: site })).toThrow(/PUBLIC_FORMS_API_URL/);
  });

  it("accepts an absolute http(s) origin and returns it without a trailing slash", () => {
    expect(readPublicFormsApi({ PUBLIC_SITE_URL: site, PUBLIC_FORMS_API_URL: "http://127.0.0.1:5098" })).toBe("http://127.0.0.1:5098");
    expect(readPublicFormsApi({ PUBLIC_SITE_URL: site, PUBLIC_FORMS_API_URL: " https://forms.test.invalid/ " })).toBe("https://forms.test.invalid");
  });

  it("is checked again by the web.config renderer", () => {
    for (const value of ["", "ftp://x", "http://x/api", "http://u:p@x", "http://x/?a=1", "http://x/#a", "//x", "not a url"]) {
      expect(() => renderWebConfig([], { publicFormsApi: value }), value).toThrow(WebConfigError);
    }
    // A caller that leaves the address out, as every caller did before ISO-5.
    const missing = {} as Parameters<typeof renderWebConfig>[1];
    expect(() => renderWebConfig([], missing)).toThrow(WebConfigError);
  });
});
