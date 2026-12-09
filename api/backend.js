import http from 'node:http';
import https from 'node:https';

export const config = {
  api: {
    bodyParser: false,
  },
};

const HOP_BY_HOP_HEADERS = new Set([
  'connection',
  'keep-alive',
  'proxy-authenticate',
  'proxy-authorization',
  'te',
  'trailer',
  'transfer-encoding',
  'upgrade',
  'host',
  'content-length',
]);

const DEFAULT_BACKEND_TARGET = 'https://130.210.27.43';

const readRawBody = async (req) => {
  if (req.readableEnded && req.body !== undefined) {
    if (Buffer.isBuffer(req.body)) return req.body;
    if (typeof req.body === 'string') return Buffer.from(req.body);
    return Buffer.from(JSON.stringify(req.body));
  }

  const chunks = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return Buffer.concat(chunks);
};

const sanitizeSetCookie = (setCookieHeader) => {
  if (!setCookieHeader) return undefined;
  const list = Array.isArray(setCookieHeader)
    ? setCookieHeader
    : [setCookieHeader];
  return list.map((cookie) => cookie.replace(/;\s*Domain=[^;]+/gi, ''));
};

export default async function handler(req, res) {
  const targetOrigin = (
    process.env.BACKEND_PROXY_TARGET ||
    process.env.VITE_BACKEND_PROXY_TARGET ||
    DEFAULT_BACKEND_TARGET
  )
    .trim()
    .replace(/\/+$/, '');

  const parsedUrl = new URL(req.url || '/', 'http://localhost');
  const proxyPath = parsedUrl.searchParams.get('__proxy_path') || '';
  parsedUrl.searchParams.delete('__proxy_path');
  const remainingQuery = parsedUrl.searchParams.toString();

  const targetPath = proxyPath
    ? `/backend/${proxyPath.replace(/^\/+/, '')}`
    : parsedUrl.pathname.startsWith('/backend')
      ? parsedUrl.pathname
      : `/backend${parsedUrl.pathname}`;

  const targetUrl = new URL(
    `${targetOrigin}${targetPath}${remainingQuery ? `?${remainingQuery}` : ''}`,
  );

  const method = (req.method || 'GET').toUpperCase();
  const hasBody = method !== 'GET' && method !== 'HEAD';
  const bodyBuffer = hasBody ? await readRawBody(req) : null;

  const forwardHeaders = {};
  for (const [key, value] of Object.entries(req.headers || {})) {
    const lowerKey = key.toLowerCase();
    if (!HOP_BY_HOP_HEADERS.has(lowerKey) && value !== undefined) {
      forwardHeaders[lowerKey] = value;
    }
  }
  forwardHeaders.host = targetUrl.host;
  if (bodyBuffer && bodyBuffer.length > 0) {
    forwardHeaders['content-length'] = String(bodyBuffer.length);
  }

  const isHttps = targetUrl.protocol === 'https:';
  const transport = isHttps ? https : http;
  const rejectUnauthorized =
    process.env.BACKEND_TLS_REJECT_UNAUTHORIZED === 'true';

  await new Promise((resolve) => {
    const proxyReq = transport.request(
      targetUrl,
      {
        method,
        headers: forwardHeaders,
        ...(isHttps ? { rejectUnauthorized } : {}),
      },
      (proxyRes) => {
        const responseHeaders = {};
        for (const [key, value] of Object.entries(proxyRes.headers || {})) {
          const lowerKey = key.toLowerCase();
          if (
            lowerKey === 'transfer-encoding' ||
            lowerKey === 'connection' ||
            value === undefined
          ) {
            continue;
          }
          if (lowerKey === 'set-cookie') {
            responseHeaders['set-cookie'] = sanitizeSetCookie(value);
          } else {
            responseHeaders[lowerKey] = value;
          }
        }

        res.writeHead(proxyRes.statusCode || 502, responseHeaders);
        proxyRes.pipe(res);
        proxyRes.on('end', resolve);
        proxyRes.on('error', () => {
          res.end();
          resolve();
        });
      },
    );

    proxyReq.setTimeout(30000, () => {
      proxyReq.destroy(new Error('Upstream backend request timed out.'));
    });

    proxyReq.on('error', (err) => {
      if (!res.headersSent) {
        res.statusCode = 502;
        res.setHeader('Content-Type', 'application/json');
        res.end(
          JSON.stringify({
            detail: 'Upstream backend proxy error.',
            error: err?.message || 'Bad Gateway',
          }),
        );
      } else {
        res.end();
      }
      resolve();
    });

    if (bodyBuffer && bodyBuffer.length > 0) {
      proxyReq.write(bodyBuffer);
    }
    proxyReq.end();
  });
}
