// Free Fire UID -> nickname proxy for GitHub Pages. Deploy on Cloudflare Workers (free).
// Worker > Settings > Variables:  UID_API_URL (use {uid} where the ID goes), UID_API_KEY, UID_API_HEADER (e.g. x-api-key),
// ALLOW_ORIGIN (your site, e.g. https://username.github.io). The key stays here, never in the website.
export default {
  async fetch(req, env) {
    const cors = { 'Access-Control-Allow-Origin': env.ALLOW_ORIGIN || '*', 'Content-Type': 'application/json' };
    const out = (c, b) => new Response(JSON.stringify(b), { status: c, headers: cors });
    if (env.ALLOW_ORIGIN && req.headers.get('Origin') && req.headers.get('Origin') !== env.ALLOW_ORIGIN) return out(403, { error: 'forbidden' });
    const uid = new URL(req.url).searchParams.get('uid') || '';
    if (!/^\d{8,12}$/.test(uid)) return out(400, { error: 'bad_uid' });
    if (!env.UID_API_URL) return out(501, { error: 'not_configured' });
    try {
      const key = env.UID_API_KEY || '', h = {};
      if (env.UID_API_HEADER && key) h[env.UID_API_HEADER] = key;
      const r = await fetch(env.UID_API_URL.replace('{uid}', uid).replace('{key}', encodeURIComponent(key)), { headers: h });
      const t = await r.text(); let j = {}; try { j = JSON.parse(t); } catch {}
      const d = j.data || j.result || j;
      const nick = d.nickname || d.nickName || d.Nickname || d.username || d.name || d.playerName;
      if (nick) return out(200, { nickname: String(nick).slice(0, 40), region: String(d.region || d.Region || '').slice(0, 10) });
      if (r.status === 404 || /not.?found/i.test(t)) return out(404, { error: 'not_found' });
      return out(502, { error: 'provider_error' });
    } catch (e) { return out(502, { error: 'provider_error' }); }
  }
};
