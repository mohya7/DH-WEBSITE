/*
 * The dev preview's HTML step (website-dev-hydration). Used only by
 * scripts/dev-server.ts, which `npm run dev` runs in front of `next dev`.
 * Nothing on the build path imports this file (test/dev-preview.test.ts, T1.7).
 *
 * Each page `next dev` renders goes through the build's own stripRuntime()
 * (src/build/strip-runtime.ts, unchanged), then the dev-only removals below.
 * The browser then gets no React or Next client code, so nothing hydrates and
 * the ported design scripts run in place, on the HTML the build would ship.
 *
 * Fail closed (P-5): if any trace of Next's runtime is left afterwards, the
 * page is refused with a 500 that names the trace, never served to hydrate.
 */
import { runtimeTraces, stripRuntime, type Removal } from "../build/strip-runtime";

/** Runtime shapes only `next dev` renders. Narrow on purpose, like the build's own removals. */
export const devRemovals: Removal[] = [
  {
    name: "_R_ dev bootstrap",
    why: "next dev's inline _R_ script: it sets self.__next_r and __nextHmrInitialVersion for the dev runtime and its HMR client. Both are removed with /_next/, and the preview does not hydrate.",
    pattern: /<script id="_R_">self\.__next_r="[^"<]*";var __nextHmrInitialVersion="[^"<]*";<\/script>/g,
  },
];

/**
 * What must not survive in a preview page: the build's traces, the named dev
 * pieces, and a generic net for any `__next` identifier in any case, which
 * covers runtime shapes no one has seen yet (for example self.__next_x).
 */
export const devRuntimeTraces: { name: string; pattern: RegExp }[] = [
  ...runtimeTraces,
  { name: "the dev bootstrap (__next_r)", pattern: /__next_r\b/ },
  { name: "the HMR version (__nextHmr)", pattern: /__nextHmr/ },
  { name: "a Next global (__NEXT_)", pattern: /__NEXT_/ },
  { name: "the HMR client (webpack-hmr or hmr-client)", pattern: /webpack-hmr|hmr-client/ },
  { name: "a Next identifier (__next, any case)", pattern: /__next/i },
];

export function previewHtml(html: string): { html: string; removed: Record<string, number>; traces: string[] } {
  const stripped = stripRuntime(html);
  const removed = { ...stripped.removed };
  let out = stripped.html;
  for (const removal of devRemovals) {
    removed[removal.name] = (out.match(removal.pattern) ?? []).length;
    out = out.replace(removal.pattern, "");
  }
  const traces = devRuntimeTraces.filter((trace) => trace.pattern.test(out)).map((trace) => trace.name);
  return { html: out, removed, traces };
}

/**
 * The preview server's decision for an HTML response from `next dev`:
 * - 200 or 404 with no trace left: the stripped page, same status.
 * - 200 or 404 with a trace left: 500, plain text naming each trace.
 * - 500 or above: Next's own dev error page, unchanged, so its error overlay
 *   still shows a compile or render error (the one case the runtime is wanted).
 * - Any other status (redirects, 304): unchanged.
 */
export function previewResponse(status: number, html: string): { status: number; body: string; traces: string[] } {
  if (status !== 200 && status !== 404) return { status, body: html, traces: [] };
  const result = previewHtml(html);
  if (result.traces.length === 0) return { status, body: result.html, traces: [] };
  const body =
    "The website dev preview refused this page: Next's client runtime is still in it after stripping, so it would hydrate.\n\n" +
    `Left in the page:\n${result.traces.map((trace) => `- ${trace}`).join("\n")}\n\n` +
    "Add a dev removal for that shape to website/src/dev/preview-html.ts, in a reviewed change.\n";
  return { status: 500, body, traces: result.traces };
}
