// Example Cloudflare Worker using R2 for storage
// This is a reference; deploy via Wrangler or Cloudflare dashboard.

addEventListener('fetch', event => {
  event.respondWith(handle(event.request))
})

async function handle(req) {
  const url = new URL(req.url);
  try {
    if (url.pathname === '/api/health') {
      return new Response(JSON.stringify({ status: 'ok' }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }

    if (req.method === 'POST' && url.pathname === '/api/submit') {
      const body = await req.json();
      const id = crypto.randomUUID();
      if (body.imageBase64) {
        const b64 = body.imageBase64.replace(/^data:\w+\/(\w+);base64,/, '');
        const bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
        await R2_BUCKET.put(`images/${id}`, bytes);
      }
      const meta = { id, createdAt: new Date().toISOString(), form: body };
      await R2_BUCKET.put(`submissions/${id}.json`, JSON.stringify(meta));
      return new Response(JSON.stringify({ ok: true, id }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }

    if (req.method === 'GET' && url.pathname === '/api/submissions') {
      // R2 listObjects not available in Workers binding; use R2.list if available in your runtime or maintain an index
      return new Response(JSON.stringify({ ok: false, error: 'listing not implemented in this example' }), { status: 501, headers: { 'Content-Type': 'application/json' } });
    }

    return new Response('Not found', { status: 404 });
  } catch (e) {
    return new Response(JSON.stringify({ ok: false, error: String(e) }), { status: 500, headers: { 'Content-Type': 'application/json' } });
  }
}
