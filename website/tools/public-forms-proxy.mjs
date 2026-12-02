/*
 * The test server's model of the generated web.config's one proxy rule (ISO-5,
 * plan 3.3). serve-built.mjs uses it, so the browser tests reach the public forms
 * API through the rule the build wrote, not through a copy of it.
 *
 * - Each <action ... url="..."> is classified. Site-relative: it starts with one
 *   "/" or is exactly {R:1}.html, with no scheme and no {...} but {R:1}. Anything
 *   else is an outbound target. There must be exactly one, in a type="Rewrite"
 *   rule, and no type="Proxy" anywhere, or the server refuses to start.
 * - The rule's pattern is tested against the raw request path: no leading slash,
 *   no decoding. A match is forwarded with {R:1} and the raw query string.
 * - Only a loopback target (127.0.0.1, [::1], localhost) is contacted. For any
 *   other target a match gets a 502 and nothing is contacted. A target on the
 *   server's own port is refused at startup.
 * - If the upstream refuses, resets or does not answer within 15 seconds, the
 *   request gets 502 text/plain "public forms API unavailable" and the server
 *   keeps serving.
 * - Hop-by-hop headers are dropped both ways. Host is kept, as ARR does with
 *   preserveHostHeader, and the connection address is appended to
 *   X-Forwarded-For, as ARR does. Bodies are streamed and the status is kept.
 */
import http from 'node:http';

const hopByHop = ['connection', 'keep-alive', 'proxy-authenticate', 'proxy-authorization', 'te', 'trailer', 'transfer-encoding', 'upgrade'];
const unavailable = 'public forms API unavailable';

function unescapeXml(value) {
  return value.replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
}

function attribute(tag, name) {
  const found = new RegExp(`\\b${name}="([^"]*)"`).exec(tag);
  return found ? unescapeXml(found[1]) : null;
}

export function isSiteRelative(url) {
  if (/\{(?!R:1\})[^}]*\}/.test(url)) return false;
  if (url === '{R:1}.html') return true;
  return url.startsWith('/') && !url.startsWith('//');
}

export function outboundRule(xml) {
  if (/type="Proxy"/i.test(xml)) throw new Error('web.config has a type="Proxy" action; the only proxy must be the public forms Rewrite rule.');
  const outbound = [];
  for (const block of xml.match(/<rule\b[^>]*>[\s\S]*?<\/rule>/g) ?? []) {
    for (const action of block.match(/<action\b[^>]*>/g) ?? []) {
      const url = attribute(action, 'url');
      if (url === null || isSiteRelative(url)) continue;
      outbound.push({ block, action, url });
    }
  }
  if (outbound.length === 0) throw new Error('web.config has no outbound target; expected exactly one, the public forms API rule.');
  if (outbound.length > 1) throw new Error(`web.config has ${outbound.length} outbound targets; expected exactly one, the public forms API rule.`);
  const [{ block, action, url }] = outbound;
  if (attribute(action, 'type') !== 'Rewrite') throw new Error('web.config\'s outbound target is not in a type="Rewrite" rule.');
  let parsed;
  try {
    parsed = new URL(url.replace('{R:1}', 'x'));
  } catch {
    parsed = null;
  }
  if (!parsed || (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') || /[{}]/.test(url.replace('{R:1}', '')) || !/^https?:\/\/[^/{}]+\//i.test(url)) {
    throw new Error('web.config\'s outbound target is not an absolute http(s) URL.');
  }
  const ruleTag = /<rule\b[^>]*>/.exec(block)[0];
  const match = /<match\b[^>]*>/.exec(block)?.[0];
  const pattern = match ? attribute(match, 'url') : null;
  if (!pattern) throw new Error('web.config\'s outbound rule has no match pattern.');
  return { name: attribute(ruleTag, 'name') ?? '', pattern, ignoreCase: attribute(match, 'ignoreCase') !== 'false', target: url };
}

export function forwardTarget(rule, rawUrl) {
  if (!rawUrl.startsWith('/')) return null;
  const query = rawUrl.indexOf('?');
  const rawPath = (query === -1 ? rawUrl : rawUrl.slice(0, query)).slice(1);
  const found = new RegExp(rule.pattern, rule.ignoreCase ? 'i' : '').exec(rawPath);
  if (!found) return null;
  return rule.target.replace('{R:1}', found[1] ?? '') + (query === -1 ? '' : rawUrl.slice(query));
}

export function isLoopbackTarget(target) {
  let host;
  try {
    host = new URL(target.replace('{R:1}', 'x')).hostname;
  } catch {
    return false;
  }
  return host === '127.0.0.1' || host === '[::1]' || host === 'localhost';
}

function portOf(url) {
  return Number(url.port || (url.protocol === 'https:' ? 443 : 80));
}

/** Drops hop-by-hop headers, including any the Connection header names. */
function endToEnd(headers) {
  const named = String(headers.connection ?? '').split(',').map((name) => name.trim().toLowerCase()).filter(Boolean);
  const drop = new Set([...hopByHop, ...named]);
  const kept = {};
  for (const [name, value] of Object.entries(headers)) {
    if (!drop.has(name.toLowerCase()) && value !== undefined) kept[name] = value;
  }
  return kept;
}

function fail(response) {
  if (response.headersSent) {
    response.destroy();
    return;
  }
  response.writeHead(502, { 'Content-Type': 'text/plain; charset=utf-8' });
  response.end(unavailable);
}

export function createPublicFormsProxy({ xml, ownPort, timeoutMs = 15_000 }) {
  const rule = outboundRule(xml);
  const loopback = isLoopbackTarget(rule.target);
  const upstream = new URL(rule.target.replace('{R:1}', 'x'));
  if (loopback && portOf(upstream) === Number(ownPort)) {
    throw new Error(`web.config's public forms API target ${upstream.origin} is this server itself (port ${ownPort}).`);
  }
  return (request, response) => {
    const target = forwardTarget(rule, request.url ?? '');
    if (target === null) return false;
    if (!loopback) {
      // A non-loopback target is never contacted from the test server.
      request.resume();
      fail(response);
      return true;
    }
    // The path and query are sent as matched, not re-encoded by URL parsing.
    const path = target.slice(target.indexOf('/', target.indexOf('://') + 3));
    const headers = endToEnd(request.headers);
    const address = request.socket.remoteAddress ?? '';
    headers['x-forwarded-for'] = headers['x-forwarded-for'] ? `${headers['x-forwarded-for']}, ${address}` : address;
    const outgoing = http.request(
      { hostname: upstream.hostname.replace(/^\[|\]$/g, ''), port: portOf(upstream), method: request.method, path, headers, agent: false },
      (answer) => {
        response.writeHead(answer.statusCode ?? 502, endToEnd(answer.headers));
        answer.pipe(response);
        answer.on('error', () => response.destroy());
      },
    );
    outgoing.setTimeout(timeoutMs, () => outgoing.destroy(new Error('timeout')));
    outgoing.on('error', () => fail(response));
    response.on('close', () => {
      if (!response.writableFinished) outgoing.destroy();
    });
    request.pipe(outgoing);
    return true;
  };
}
