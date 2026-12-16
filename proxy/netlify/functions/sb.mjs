const UPSTREAM = (process.env.SUPABASE_UPSTREAM_URL || '').replace(/\/+$/, '');

const STRIP_REQUEST_HEADERS = new Set([
  'host',
  'connection',
  'content-length',
  'accept-encoding',
  'transfer-encoding',
  'keep-alive',
  'upgrade',
  'proxy-authorization',
  'proxy-connection',
  'te',
  'trailer',
]);

const STRIP_RESPONSE_HEADERS = new Set([
  'content-encoding',
  'content-length',
  'transfer-encoding',
  'connection',
  'keep-alive',
  'set-cookie',
]);

export default async (req) => {
  const url = new URL(req.url);
  let upstreamPath = url.pathname.startsWith('/sb')
    ? url.pathname.slice(3)
    : url.pathname;
  if (!upstreamPath.startsWith('/')) upstreamPath = `/${upstreamPath}`;
  if (!UPSTREAM) {
    return new Response('SUPABASE_UPSTREAM_URL is not configured', { status: 500 });
  }
  const target = `${UPSTREAM}${upstreamPath}${url.search}`;

  const headers = new Headers();
  req.headers.forEach((value, key) => {
    if (!STRIP_REQUEST_HEADERS.has(key.toLowerCase())) headers.set(key, value);
  });
  if (!headers.has('origin')) {
    headers.set('origin', 'https://harleydrink123-cmyk.github.io');
  }

  const init = {
    method: req.method,
    headers,
    redirect: 'manual',
  };
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    init.body = await req.arrayBuffer();
  }

  let upstreamResponse;
  try {
    upstreamResponse = await fetch(target, init);
  } catch (error) {
    return new Response(
      JSON.stringify({
        error: 'upstream_unreachable',
        message: String(error && error.message ? error.message : error),
      }),
      {
        status: 502,
        headers: {
          'content-type': 'application/json; charset=utf-8',
          'access-control-allow-origin':
            req.headers.get('origin') || '*',
        },
      },
    );
  }

  const responseHeaders = new Headers();
  upstreamResponse.headers.forEach((value, key) => {
    if (!STRIP_RESPONSE_HEADERS.has(key.toLowerCase())) {
      responseHeaders.set(key, value);
    }
  });

  const origin = req.headers.get('origin');
  if (!responseHeaders.has('access-control-allow-origin')) {
    responseHeaders.set('access-control-allow-origin', origin || '*');
  }
  if (origin && responseHeaders.get('access-control-allow-origin') === '*') {
    responseHeaders.set('access-control-allow-origin', origin);
  }

  const body =
    req.method === 'HEAD' || upstreamResponse.status === 204
      ? null
      : upstreamResponse.body;
  return new Response(body, {
    status: upstreamResponse.status,
    headers: responseHeaders,
  });
};

export const config = {
  path: '/sb/*',
};
