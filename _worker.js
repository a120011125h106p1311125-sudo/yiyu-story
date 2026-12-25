/* Cloudflare Pages advanced-mode worker: 雲端存檔 API (Workers KV)
   存檔碼只存 SHA-256 雜湊作 key，明文不落庫。兩遊戲共用：game=yiyu|prism 前綴隔離。
   POST /api/save {game, code, data, updatedAt, baseUpdatedAt, force}
   GET  /api/save?game=yiyu&code=xxxx  -> {data, updatedAt} | 404
   其餘路徑交還靜態資產。 */
const GAMES = { yiyu: 1, prism: 1 };
const MAX_DATA = 900 * 1024;
function cors() {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  };
}
function json(obj, status) {
  return new Response(JSON.stringify(obj), {
    status: status || 200,
    headers: Object.assign({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }, cors()),
  });
}
async function hashCode(game, code) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(game + ':' + code));
  return game + ':' + [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}
function validCode(c) { return typeof c === 'string' && c.length >= 6 && c.length <= 64; }

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== '/api/save') return env.ASSETS.fetch(request);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors() });
    if (!env.SAVES) return json({ error: 'kv-not-bound' }, 503);
    try {
      if (request.method === 'GET') {
        const game = url.searchParams.get('game') || '';
        const code = url.searchParams.get('code') || '';
        if (!GAMES[game] || !validCode(code)) return json({ error: 'bad-request' }, 400);
        const raw = await env.SAVES.get(await hashCode(game, code));
        if (!raw) return json({ error: 'not-found' }, 404);
        const rec = JSON.parse(raw);
        return json({ data: rec.data, updatedAt: rec.updatedAt });
      }
      if (request.method === 'POST') {
        const body = await request.json().catch(() => null);
        if (!body || !GAMES[body.game] || !validCode(body.code) ||
            typeof body.data !== 'string' || body.data.length > MAX_DATA ||
            typeof body.updatedAt !== 'number')
          return json({ error: 'bad-request' }, 400);
        const key = await hashCode(body.game, body.code);
        const existingRaw = await env.SAVES.get(key);
        if (existingRaw && !body.force) {
          const existing = JSON.parse(existingRaw);
          const base = typeof body.baseUpdatedAt === 'number' ? body.baseUpdatedAt : 0;
          if (existing.updatedAt > base && existing.data !== body.data)
            return json({ error: 'conflict', serverUpdatedAt: existing.updatedAt }, 409);
        }
        await env.SAVES.put(key, JSON.stringify({ data: body.data, updatedAt: body.updatedAt, ver: 1 }));
        return json({ ok: true, updatedAt: body.updatedAt });
      }
      return json({ error: 'method-not-allowed' }, 405);
    } catch (e) {
      return json({ error: 'server-error' }, 500);
    }
  },
};
