/* Cloudflare Worker. Serves the built site and passes shopping requests on to WooCommerce,
   because lorvett.com does not accept them directly from another website. */
const STORE = 'https://lorvett.com';
const ALLOWED = [
  ['GET', /^\/wp-json\/wc\/store\/v1\/products$/],
  ['GET', /^\/wp-json\/wc\/store\/v1\/products\/reviews$/],
  ['GET', /^\/wp-json\/wc\/store\/v1\/cart$/],
  ['POST', /^\/wp-json\/wc\/store\/v1\/cart\/(add-item|update-customer)$/],
  ['POST', /^\/wp-json\/wc\/store\/v1\/checkout$/]
];

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/wp-json/')) return env.ASSETS.fetch(request);
    if (!ALLOWED.some(([method, path]) => method === request.method && path.test(url.pathname))) {
      return Response.json({ message: 'Not found' }, { status: 404 });
    }
    const origin = request.headers.get('Origin');
    if (request.method === 'POST' && origin !== url.origin) return Response.json({ message: 'Not allowed' }, { status: 403 });

    const headers = new Headers({ 'Content-Type': 'application/json' });
    const token = request.headers.get('Cart-Token');
    if (token) headers.set('Cart-Token', token);
    const res = await fetch(STORE + url.pathname + url.search, {
      method: request.method, headers, body: request.method === 'POST' ? await request.text() : undefined
    });
    const out = new Headers({ 'Content-Type': 'application/json', 'Cache-Control': url.pathname.endsWith('/reviews') && res.ok ? 'public, max-age=300' : 'no-store' });
    if (res.headers.get('Cart-Token')) out.set('Cart-Token', res.headers.get('Cart-Token'));
    return new Response(res.body, { status: res.status, headers: out });
  }
};
