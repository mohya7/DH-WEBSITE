import type { IncomingMessage, ServerResponse } from "node:http";

/** The one rule in web.config whose action sends a request off the site. */
export interface OutboundRule {
  /** The rule's name attribute. */
  name: string;
  /** The rule's match pattern, as written in web.config. */
  pattern: string;
  /** The match is case-insensitive unless ignoreCase="false". */
  ignoreCase: boolean;
  /** The action's url, with {R:1} still in it. */
  target: string;
}

/** A site-relative action url: it starts with one "/", or is exactly {R:1}.html, with no scheme and no {...} but {R:1}. */
export declare function isSiteRelative(url: string): boolean;

/** The one outbound rule in a web.config. Throws, naming the reason, unless there is exactly one, in a type="Rewrite" rule, and no type="Proxy". */
export declare function outboundRule(xml: string): OutboundRule;

/** The upstream URL for a raw request target (path and query, not decoded), or null when the rule does not match. */
export declare function forwardTarget(rule: OutboundRule, rawUrl: string): string | null;

/** Whether a target's host is 127.0.0.1, [::1] or localhost. */
export declare function isLoopbackTarget(target: string): boolean;

export interface PublicFormsProxyOptions {
  /** The web.config text, read once at startup. */
  xml: string;
  /** The port the test server itself listens on, so the rule cannot point back at it. */
  ownPort: number;
  /** How long to wait for the public API to answer, in milliseconds. Default 15,000. */
  timeoutMs?: number;
}

/** A request handler that forwards matching requests and returns true, or returns false for the server to serve files. Throws at startup on a bad config. */
export declare function createPublicFormsProxy(options: PublicFormsProxyOptions): (request: IncomingMessage, response: ServerResponse) => boolean;
