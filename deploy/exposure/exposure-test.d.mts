/** The HTTP methods the exposure test knows how to send. */
export type RouteMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

/** One admin route, as in deploy/exposure/admin-routes.json. */
export interface Route {
  method: RouteMethod;
  /** The route template with no leading "/", for example api/v1/pages/{id:guid}. */
  template: string;
}

/** An entry point's origin, as visitors use it. */
export interface Origin {
  /** The origin as given. */
  url: string;
  protocol: "http:" | "https:";
  /** The host name: sent as SNI for https. */
  hostname: string;
  /** The port, the scheme's default when the URL has none. */
  port: number;
  /** The Host header value: the host name, with the port when it is not the scheme's default. */
  host: string;
}

/** Where to connect instead of resolving the host name, as curl --connect-to does. */
export interface Connect {
  host: string;
  port: number;
}

export interface ExposureOptions {
  website: Origin;
  studio: Origin;
  websiteConnect: Connect | null;
  studioConnect: Connect | null;
  studioExpect: "answer" | "blocked";
  layout: "separate" | "shared";
  website405: "strict" | "accept";
  foreignHost400: "refuse" | "accept";
  /** Addresses that must give no HTTP answer at all. */
  closed: Origin[];
  /** The route list's path, as given (or the default beside the script). */
  routesPath: string;
  routes: Route[];
  /** Per probe, in milliseconds. */
  timeoutMs: number;
}

/** One probe and its verdict. */
export interface ProbeResult {
  /** W-R, W-X, F-1 to F-4, W-H, W-E, S-1 to S-5, S-E, B or C. */
  group: string;
  method: string;
  /** The raw path, as sent. */
  path: string;
  /** The Host header sent, or null when none was sent (W-E, S-E). */
  host: string | null;
  /** The status, or null when there was no HTTP answer. */
  status: number | null;
  contentType: string;
  /** The start of the body (at most 64 KiB is kept). */
  body: string;
  verdict: "pass" | "fail" | "recorded";
  reason: string;
}

export interface ExposureResult {
  ok: boolean;
  probes: ProbeResult[];
  /** Recorded, not judged: one "residual m-4: ..." line in answer mode. */
  residuals: string[];
  /** The lines the command prints. */
  output: string[];
}

/** Reads and checks the options and the route list. Throws a usage error (exit 2) before anything is sent. */
export declare function parseArgs(argv: readonly string[]): ExposureOptions;

/** Sends every probe and judges it. Sends no credential, follows no redirect. */
export declare function runExposure(options: ExposureOptions): Promise<ExposureResult>;

/** The request path for a route template: "/" plus the template, with {x:guid} as the zero GUID, {x:int} as 1, any other parameter as x. */
export declare function fillTemplate(template: string): string;
