// worker/index.js — link previews per page (Discord, WhatsApp, Telegram, X, LinkedIn…)
//
// Social bots do not run JavaScript, so the <meta> tags that utils.js sets in the
// browser never reach them. This Worker runs before the static files only for the
// pages listed in wrangler.jsonc (run_worker_first), reads the same data files the
// site uses (www/js/posts.js, www/js/writeups.js) and writes the right title,
// description and image into the HTML before it is sent:
//
//   /post?id=x      → that post          /writeup?id=x → that writeup (locked = no spoilers)
//   /  /index       → newest post        /writeup      → newest published writeup
//
// The domain is never written in the HTML: pages carry root paths ("/github.html")
// in canonical / og:url, and this Worker turns them into full addresses with the
// domain the page was requested from (social bots and Google need full ones).
//
// Nothing to maintain: add a post or writeup to its data file as usual and its
// link preview works. Every other file is served exactly as before.

const SITE = 'H4ckL0g';

export default {
  async fetch(request, env) {
    const res = await env.ASSETS.fetch(request);
    if (request.method !== 'GET' || res.status !== 200 || !(res.headers.get('content-type') || '').includes('text/html')) return res;

    const url  = new URL(request.url);
    const page = url.pathname.replace(/\.html$/, '').replace(/\/+$/, '') || '/index';
    const id   = url.searchParams.get('id');

    let meta = null;
    try {
      if (page === '/post' && id)          meta = itemMeta(await load(env, url, 'posts.js'), id, 'post', url);
      else if (page === '/writeup' && id)  meta = itemMeta(await load(env, url, 'writeups.js'), id, 'writeup', url);
      else if (page === '/index')          meta = listMeta(await load(env, url, 'posts.js'), url);
      else if (page === '/writeup')        meta = listMeta((await load(env, url, 'writeups.js')).filter(w => !w.locked), url);
    } catch (e) { /* data could not be read: serve the page untouched */ }
    return rewrite(res, meta || {}, url);
  }
};

// ── data files ────────────────────────────────────────────────────
export function parseEntries(text) {
  const src = text.replace(/\/\/[^\n"]*$/gm, '');
  const str = (block, name) => {
    const m = block.match(new RegExp(`\\b${name}\\s*:\\s*"((?:[^"\\\\]|\\\\.)*)"`));
    return m ? m[1].replace(/\\(.)/g, '$1') : '';
  };
  return (src.match(/\{[^{}]*\}/g) || [])
    .map(b => ({
      id: str(b, 'id'), title: str(b, 'title'), excerpt: str(b, 'excerpt'), image: str(b, 'image'),
      category: str(b, 'category'), difficulty: str(b, 'difficulty'), platform: str(b, 'platform'),
      date: str(b, 'date'), locked: /\blocked\s*:\s*true/.test(b)
    }))
    .filter(e => e.id);
}

async function load(env, url, file) {
  const r = await env.ASSETS.fetch(new Request(new URL(`/js/${file}`, url)));
  return r.ok ? parseEntries(await r.text()) : [];
}

const time = d => Date.parse(String(d || '').replace(/^(\w{3})\w*\.?/, '$1')) || 0;
const abs  = (src, url) => { try { return src ? new URL(src, url.origin + '/').href : ''; } catch { return ''; } };

export function itemMeta(list, id, kind, url) {
  const it = list.find(e => e.id === id);
  if (!it) return null;
  const canonical = `${url.origin}/${kind}.html?id=${encodeURIComponent(it.id)}`;
  if (kind === 'writeup' && it.locked) {
    return { title: `🔒 ${it.title} | ${SITE}`, description: `Active machine on ${it.platform || 'HackTheBox'}: the writeup goes public when it retires.`,
             image: abs(it.image, url), url: canonical, type: 'article' };
  }
  const extra = kind === 'writeup' && it.difficulty ? `${it.difficulty} · ` : '';
  return { title: `${it.title} | ${SITE}`, description: `${extra}${it.excerpt}`.slice(0, 300),
           image: abs(it.image, url), url: canonical, type: 'article' };
}

// List pages keep their own title/description; only the image comes from the newest entry.
export function listMeta(list, url) {
  const newest = [...list].filter(e => e.image).sort((a, b) => time(b.date) - time(a.date))[0];
  return newest ? { image: abs(newest.image, url) } : null;
}

// ── HTML rewrite ──────────────────────────────────────────────────
function rewrite(res, m, url) {
  const set = (attr, value) => ({ element(el) { if (value) el.setAttribute(attr, value); } });
  const full = attrName => ({ element(el) {
    const v = el.getAttribute(attrName);
    if (v && v.startsWith('/') && !v.startsWith('//')) el.setAttribute(attrName, url.origin + v);
  } });
  let rw = new HTMLRewriter()
    .on('meta[property="og:url"]', full('content'))
    .on('link[rel="canonical"]', full('href'))
    .on('meta[property="og:image"], meta[name="twitter:image"]', { element(el) { el.remove(); } })
    .on('head', { element(el) {
      if (!m.image) return;
      el.append(`<meta property="og:image" content="${attr(m.image)}"/><meta name="twitter:image" content="${attr(m.image)}"/>`, { html: true });
    } });
  if (m.title) {
    rw = rw
      .on('title', { element(el) { el.setInnerContent(m.title); } })
      .on('meta[property="og:title"], meta[name="twitter:title"]', set('content', m.title));
  }
  if (m.description) rw = rw.on('meta[name="description"], meta[property="og:description"], meta[name="twitter:description"]', set('content', m.description));
  if (m.url)  rw = rw.on('meta[property="og:url"]', set('content', m.url)).on('link[rel="canonical"]', set('href', m.url));
  if (m.type) rw = rw.on('meta[property="og:type"]', set('content', m.type));
  if (m.image) rw = rw.on('meta[name="twitter:card"]', set('content', 'summary_large_image'));
  return rw.transform(res);
}

function attr(s) {
  return String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
