/*
 * PUBLIC_FORMS_API_URL: the public forms API origin the generated web.config
 * proxies /api/v1/public/<word> to (ISO-5, ADR 0001 point 6). There is no
 * default: a missing or malformed value stops the build, as PUBLIC_SITE_URL does.
 *
 * Accepted: an absolute http or https origin with a host. Refused: a user or
 * password, a path other than "/", a query, a fragment, and the website's own
 * origin (PUBLIC_SITE_URL), which would send the forms back to the static site.
 * The renderer checks the value again (publicFormsApiOrigin in web-config.ts).
 */
import { WebConfigError, publicFormsApiOrigin } from "./web-config";

export function readPublicFormsApi(env: Record<string, string | undefined> = process.env): string {
  const origin = publicFormsApiOrigin(env.PUBLIC_FORMS_API_URL);
  const site = env.PUBLIC_SITE_URL?.trim();
  if (site) {
    let siteOrigin: string | null = null;
    try {
      siteOrigin = new URL(site).origin;
    } catch {
      siteOrigin = null;
    }
    if (siteOrigin === origin) {
      throw new WebConfigError("PUBLIC_FORMS_API_URL must not be the website's own origin (PUBLIC_SITE_URL). Set it to the public forms API.");
    }
  }
  return origin;
}
