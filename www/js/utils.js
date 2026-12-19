// utils.js — Shared functions used across all pages
// Used by: post.js, writeup.js, github.js

const SITE_ROOT = new URL('../', document.currentScript ? document.currentScript.src : location.href).href;
const siteUrl = path => SITE_ROOT + path;
function updateMetaTags({ title, description, image, url, type }) {
  document.title = title;

  const setAttr = (id, attr, value) => {
    const el = document.getElementById(id);
    if (el && value) el.setAttribute(attr, value);
  };

  setAttr('meta-description', 'content', description);
  setAttr('meta-canonical', 'href', url);
  setAttr('meta-og-type', 'content', type || 'article');
  setAttr('meta-og-title', 'content', title);
  setAttr('meta-og-description', 'content', description);
  setAttr('meta-og-url', 'content', url);
  setAttr('meta-twitter-title', 'content', title);
  setAttr('meta-twitter-description', 'content', description);

  if (image) {
    const absoluteImage = new URL(image, window.location.href).href;
    setAttr('meta-og-image', 'content', absoluteImage);
  }
}

function escapeHtml(text) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function copyCode(btn) {
  const code = btn.closest('.code-block').querySelector('code');
  navigator.clipboard.writeText(code.textContent);
  btn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#00ffb3" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg>`;
  setTimeout(() => {
    btn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`;
  }, 2000);
}

function buildCodeBlock(lang, code) {
  const lines  = code.trimEnd().split('\n').length;
  const gutter = lines >= 3
    ? `<div class="code-gutter" aria-hidden="true">${Array.from({ length: lines }, (_, i) => i + 1).join('\n')}</div>`
    : '';
  return `
    <div class="code-block${gutter ? ' has-gutter' : ''}">
      <div class="code-header">
        <span class="code-dots" aria-hidden="true"><i></i><i></i><i></i></span>
        <span class="code-lang">${lang || 'bash'}</span>
        <button class="code-copy-btn" onclick="copyCode(this)">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="9" y="9" width="13" height="13" rx="2"/>
            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
          </svg>
        </button>
      </div>
      <div class="code-body">${gutter}<pre><code>${escapeHtml(code.trimEnd())}</code></pre></div>
    </div>`;
}

function parseCodeBlocks(text) {
  const blocks = [];
  const result = text.replace(/```(\w*)\n([\s\S]*?)```/g, (match, lang, code) => {
    const i = blocks.length;
    blocks.push(buildCodeBlock(lang, code));
    return `CODEBLOCK_${i}_END`;
  });
  return { text: result, blocks };
}

function restoreCodeBlocks(html, blocks) {
  blocks.forEach((block, i) => {
    html = html.replace(`<p>CODEBLOCK_${i}_END</p>`, block);
    html = html.replace(`CODEBLOCK_${i}_END`, block);
  });
  return html;
}

// imgClass: 'post-img' for posts (cyan hacker filter)
function renderMarkdown(md, imgClass) {
  if (!md) return '<p>No content available.</p>';
  imgClass = imgClass || 'writeup-img';

  const { text, blocks } = parseCodeBlocks(md);
  let html = text;

  // GitHub-style callouts
  const CALLOUT_ICONS = { note: 'i', tip: '>', important: '!', warning: '!', caution: 'x' };
  html = html.replace(/^> \[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\][ \t]*\r?\n((?:>.*(?:\r?\n|$))*)/gim, (_, type, body) => {
    const kind = type.toLowerCase();
    const content = body.split(/\r?\n/).map(l => l.replace(/^>\s?/, '')).filter(Boolean).join(' ');
    return `<div class="callout callout-${kind}"><div class="callout-title"><span class="callout-icon">${CALLOUT_ICONS[kind]}</span>${kind}</div><div class="callout-body">${content}</div></div>\n`;
  });

  // Tables
  html = html.replace(/^\|(.+)\|\r?\n\|[-| :]+\|\r?\n((?:\|.+\|\r?\n?)+)/gm, (_, headerRow, bodyRows) => {
    const headers = headerRow.split('|').map(c => c.trim()).filter(Boolean);
    let t = '<table class="markdown-table"><thead><tr>';
    headers.forEach(h => { t += `<th>${h}</th>`; });
    t += '</tr></thead><tbody>';
    bodyRows.trim().split('\n').forEach(row => {
      const cells = row.split('|').map(c => c.trim()).filter(Boolean);
      t += '<tr>';
      cells.forEach(c => { t += `<td>${c}</td>`; });
      t += '</tr>';
    });
    t += '</tbody></table>';
    return t;
  });

  html = html
    .replace(/^# (.+)$/gm,    '<h1>$1</h1>')
    .replace(/^## (.+)$/gm,   '<h2>$1</h2>')
    .replace(/^### (.+)$/gm,  '<h3>$1</h3>')
    .replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>')
    .replace(/\*(.+?)\*/g,    '<em>$1</em>')
    .replace(/`([^`]+)`/g,    '<code>$1</code>')
    .replace(/^> (.+)$/gm,    '<blockquote>$1</blockquote>')
    .replace(/^---$/gm,        '<hr>')
    .replace(/!\[([^\]]*)\]\(([^)]+)\)/g, `<img src="$2" alt="$1" class="${imgClass}" loading="lazy">`)
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g,  '<a href="$2" target="_blank" rel="noopener">$1</a>')
    .replace(/^\d+\. (.+)$/gm, '<li data-ol>$1</li>')
    .replace(/^- (.+)$/gm,    '<li>$1</li>')
    .replace(/(?:^<li data-ol>.*<\/li>\n?)+/gm, m => `<ol>${m.trim()}</ol>`)
    .replace(/(?:^<li>.*<\/li>\n?)+/gm,         m => `<ul>${m.trim()}</ul>`)
    .replace(/ data-ol(?=>)/g, '')
    .replace(/\n\n/g,          '</p><p>')
    .replace(/\n/g,            ' ');

  if (!html.startsWith('<')) html = '<p>' + html + '</p>';
  return restoreCodeBlocks(html, blocks);
}

// ═══════════════════════════════════════════════════════════════
// PAGINATION — numbered pages shared by posts, repos and writeups
// ═══════════════════════════════════════════════════════════════
function buildPagination(container, currentPage, totalPages, onChange) {
  if (!container) return;
  if (totalPages <= 1) { container.innerHTML = ''; return; }

  const pageNumbers = () => {
    const pages = new Set([1, totalPages, currentPage, currentPage - 1, currentPage + 1]);
    return [...pages].filter(p => p >= 1 && p <= totalPages).sort((a, b) => a - b);
  };

  let html = `<button class="page-btn" data-page="${currentPage - 1}" ${currentPage === 1 ? 'disabled' : ''}>‹</button>`;
  let prev = 0;
  pageNumbers().forEach(p => {
    if (p - prev > 1) html += `<span class="page-ellipsis">···</span>`;
    html += `<button class="page-btn ${p === currentPage ? 'active' : ''}" data-page="${p}">${p}</button>`;
    prev = p;
  });
  html += `<button class="page-btn" data-page="${currentPage + 1}" ${currentPage === totalPages ? 'disabled' : ''}>›</button>`;

  container.innerHTML = html;
  container.querySelectorAll('.page-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const page = parseInt(btn.dataset.page, 10);
      if (!btn.disabled && page >= 1 && page <= totalPages && page !== currentPage) onChange(page);
    });
  });
}

// ═══════════════════════════════════════════════════════════════
// TOC TREE — marks the last nested item so CSS draws └─ instead of ├─
// ═══════════════════════════════════════════════════════════════
function markTocTreeEnds(sidebar) {
  if (!sidebar) return;
  const items = Array.from(sidebar.querySelectorAll('.toc-item'));
  items.forEach((item, i) => {
    const nested = item.classList.contains('toc-l2') || item.classList.contains('toc-l3');
    if (!nested) return;
    const next = items[i + 1];
    const nextNested = next && (next.classList.contains('toc-l2') || next.classList.contains('toc-l3'));
    if (!nextNested) item.classList.add('toc-last');
  });
}

// ═══════════════════════════════════════════════════════════════
// TOC SCROLL SPY — highlights the section under the header while scrolling
// ═══════════════════════════════════════════════════════════════
function initTocSpy(sidebar, headings) {
  const links = [...sidebar.querySelectorAll('.toc-link')];
  const list  = sidebar.querySelector('.toc-list');
  if (!links.length) return;
  let current = -1, ticking = false;

  function update() {
    ticking = false;
    const line = 130;
    let idx = 0;
    for (let i = 0; i < headings.length; i++) {
      if (headings[i].getBoundingClientRect().top - line <= 0) idx = i; else break;
    }
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) idx = headings.length - 1;
    if (idx === current) return;
    current = idx;
    links.forEach((l, i) => {
      l.classList.toggle('active', i === idx);
      l.parentElement.classList.toggle('is-past', i < idx);
      l.parentElement.classList.toggle('is-active', i === idx);
    });
    const mid = li => li.offsetTop + li.offsetHeight / 2;
    sidebar.style.setProperty('--toc-start', `${mid(links[0].parentElement)}px`);
    sidebar.style.setProperty('--toc-fill',  `${mid(links[idx].parentElement)}px`);
    if (list) {
      const li = links[idx].parentElement;
      const top = li.offsetTop - list.clientHeight / 2 + li.offsetHeight / 2;
      list.scrollTo({ top, behavior: 'smooth' });
    }
  }
  sidebar.addEventListener('click', e => {
    const a = e.target.closest('.toc-link');
    if (!a) return;
    const target = document.getElementById(decodeURIComponent(a.hash.slice(1)));
    if (!target) return;
    e.preventDefault();
    history.replaceState(null, '', a.hash);
    scrollToSection(target);
  });
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  update();
}

// ═══════════════════════════════════════════════════════════════
// READING PROGRESS — top bar + TOC % on posts and writeups
// ═══════════════════════════════════════════════════════════════
function initReadingProgress() {
  const bar      = document.getElementById('reading-progress');
  const tocHead  = document.querySelector('.toc-header');
  const pctLabel = document.querySelector('.toc-progress-pct');
  if (!bar && !tocHead) return;

  function update() {
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const max  = document.documentElement.scrollHeight - window.innerHeight;
    const pct  = max > 0 ? Math.min(100, Math.max(0, (scrollTop / max) * 100)) : 0;
    if (bar)      bar.style.width = pct + '%';
    if (tocHead)  tocHead.style.setProperty('--toc-progress', pct + '%');
    if (pctLabel) pctLabel.textContent = Math.round(pct) + '%';
  }
  update();
  window.addEventListener('scroll', update, { passive: true });
}

// ═══════════════════════════════════════════════════════════════
// TYPING PROMPT — the `$ ...` line under the header types itself out
// ═══════════════════════════════════════════════════════════════
const PROMPT_SETS = {
  home: [
    '$ ls -la posts/',
    '$ nmap -sV -p 1-1024 target',
    '$ cat /etc/shadow',
    '$ msfvenom -p windows/meterpreter/reverse_tcp LHOST=192.168.1.10 LPORT=4444 -f exe -o ch4rum.exe',
    '$ python3 exploit.py --target 192.168.1.1',
    '$ grep -r "password" /var/www/',
    '$ xxd -l 64 malware.exe',
    '$ hashcat -m 0 hash.txt rockyou.txt',
    '$ whoami && id',
    '$ nc -lvnp 4444',
    '$ python -c "print(hex(0x133d - 0x12a7))"'
  ],
  writeups: ['$ ls -la writeups/', '$ grep -r "flag" writeups/', '$ cat solution.md', '$ ./exploit.py'],
  github:   ['$ ls -la github/', '$ git log --oneline', '$ git clone https://github.com/ch4rum/tools'],
  whoami:   ['$ whoami', '$ id', '$ cat ~/about.txt', '$ tail ~/.bash_history']
};

function promptLinesForPage() {
  const page = location.pathname.split('/').pop() || 'index.html';
  const id   = new URLSearchParams(location.search).get('id');

  if (page === 'post.html' && id && typeof POSTS !== 'undefined') {
    const p = POSTS.find(x => x.id === id);
    return [p ? `$ cat posts/${p.category}/${p.id}.md` : `$ cat posts/${id}.md`];
  }
  if (page === 'writeup.html' && id && typeof WRITEUPS !== 'undefined') {
    const w = WRITEUPS.find(x => x.id === id);
    if (!w) return [`$ cat writeups/${id}.md`];
    return [w.locked ? `$ gpg -d writeups/${w.category}/${w.id}.md.gpg` : `$ cat writeups/${w.category}/${w.id}.md`];
  }
  if (page === 'writeup.html') return PROMPT_SETS.writeups;
  if (page === 'github.html')  return PROMPT_SETS.github;
  if (page === 'whoami.html')  return PROMPT_SETS.whoami;
  if (document.querySelector('main.nf')) return ['$ cd ' + location.pathname, '$ find / -name "' + (page || 'page') + '" 2>/dev/null', '$ cd ~ && ls'];
  return PROMPT_SETS.home;
}

function initTypingPrompt() {
  const el = document.getElementById('prompt-text');
  if (!el) return;
  const lines = promptLinesForPage();

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    el.textContent = lines[0];
    return;
  }

  let line = 0, chars = 0, deleting = false;
  (function tick() {
    const full = lines[line];
    if (!deleting) {
      chars++;
      el.textContent = full.slice(0, chars);
      if (chars < full.length) return setTimeout(tick, 28 + Math.random() * 40);
      if (lines.length === 1) return;
      deleting = true;
      return setTimeout(tick, 2400);
    }
    chars = Math.max(0, chars - 2);
    el.textContent = full.slice(0, chars);
    if (chars > 0) return setTimeout(tick, 14);
    deleting = false;
    line = (line + 1) % lines.length;
    setTimeout(tick, 350);
  })();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initTypingPrompt);
} else {
  initTypingPrompt();
}

// ═══════════════════════════════════════════════════════════════
// SCROLL REVEAL — elements fade in as they enter the viewport
// ═══════════════════════════════════════════════════════════════
function initReveal(elements, stagger = 0.07, maxSteps = 6) {
  if (!('IntersectionObserver' in window)) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const io = new IntersectionObserver(entries => {
    let step = 0;
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      io.unobserve(el);
      el.style.setProperty('--d', `${Math.min(step++, maxSteps) * stagger}s`);
      el.classList.add('is-visible');

      let finished = false;
      const done = () => {
        if (finished) return;
        finished = true;
        el.style.animation = 'none';
        el.classList.remove('reveal', 'is-visible');
        el.style.removeProperty('--d');
      };
      el.addEventListener('transitionend', function onEnd(ev) {
        if (ev.propertyName !== 'opacity') return;
        el.removeEventListener('transitionend', onEnd);
        done();
      });
      setTimeout(done, 1600);
    });
  }, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });

  Array.from(elements).forEach(el => {
    el.classList.add('reveal');
    io.observe(el);
  });
}

// ═══════════════════════════════════════════════════════════════
// SKULL — ASCII skull in the DevTools console
// ═══════════════════════════════════════════════════════════════
const SKULL_ART = [
  '      ______',
  '   .-"      "-.',
  '  /            \\',
  ' |              |',
  ' |,  .-.  .-.  ,|',
  ' | )(__/  \\__)( |',
  ' |/     /\\     \\|',
  ' (_     ^^     _)',
  '  \\__|IIIIII|__/',
  '   | \\IIIIII/ |',
  '   \\          /',
  "    `--------`"
].join('\n');

(function printConsoleBanner() {
  console.log(`%c${SKULL_ART}\n\n H4ckL0g · Offensive Security & Malware Research\n https://github.com/ch4rum/H4ckL0g`,
    'color:#00ffb3;font-family:monospace;font-size:11px;line-height:1.25;');
  console.log('%cCurious? The source is right there. Don\'t use it on systems you don\'t own.', 'color:#9aa0a6;font-size:11px;');
})();

// ═══════════════════════════════════════════════════════════════
// HEX INDEX — fixed 0x01, 0x02… serial per card (oldest = 0x01)
// ═══════════════════════════════════════════════════════════════
const MONTHS3 = ['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];

function parseDate(str) {
  const m = /^([A-Za-z]{3})[A-Za-z]*\.?\s+(\d{1,2}),?\s+(\d{4})/.exec((str || '').trim());
  if (!m) return 0;
  const mon = MONTHS3.indexOf(m[1].toLowerCase());
  return mon < 0 ? 0 : new Date(+m[3], mon, +m[2]).getTime();
}

function hexIndex(n) {
  return '0x' + n.toString(16).toUpperCase().padStart(2, '0');
}

function buildSerials(list) {
  const order = list.map((it, i) => ({ id: it.id, t: parseDate(it.date), i }));
  order.sort((a, b) => (a.t - b.t) || (b.i - a.i));
  return new Map(order.map((o, n) => [o.id, n + 1]));
}

// ═══════════════════════════════════════════════════════════════
// COMMAND PALETTE — Ctrl+K / "/" search over posts, writeups and repos
// ═══════════════════════════════════════════════════════════════
const Palette = (() => {
  let root, input, list, status, filters, preview, items = [], selected = 0, dataReady = null;
  let kind = 'all', lastKey = '', previewKey = '', shown = 10;
  const PAGE = 10;
  const KINDS = ['all', 'post', 'writeup', 'repo'];
  const KIND_TONES = { all: 'var(--neon-cyan)', post: '#f0e040', writeup: 'var(--neon-green)', repo: 'var(--neon-purple)' };

  function loadScript(src) {
    return new Promise(resolve => {
      const s = document.createElement('script');
      s.src = src;
      s.onload = s.onerror = () => resolve();
      document.head.appendChild(s);
    });
  }

  function ensureData() {
    if (dataReady) return dataReady;
    const jobs = [];
    if (typeof POSTS    === 'undefined') jobs.push(loadScript(siteUrl('js/posts.js')));
    if (typeof WRITEUPS === 'undefined') jobs.push(loadScript(siteUrl('js/writeups.js')));
    if (typeof REPOS    === 'undefined') jobs.push(loadScript(siteUrl('js/githubs.js')));
    dataReady = Promise.all(jobs);
    return dataReady;
  }

  const toTime = parseDate;

  function corpus() {
    const out = [];
    if (typeof POSTS !== 'undefined') POSTS.forEach(p => out.push({
      kind: 'post', title: p.title, sub: `${p.category} · ${p.date}`, time: toTime(p.date), tone: categoryTone(p.category),
      img: p.image, type: `Post · ${p.category}`, meta: [p.date, p.reading].filter(Boolean).join(' · '),
      text: p.excerpt || '', tags: p.tags || [],
      hay: [p.title, p.category, p.excerpt || ''].join(' ').toLowerCase(),
      go: () => { location.href = siteUrl(`post.html?id=${p.id}`); }
    }));
    if (typeof WRITEUPS !== 'undefined') WRITEUPS.forEach(w => out.push({
      kind: 'writeup', title: w.title, locked: !!w.locked, time: toTime(w.date), tone: difficultyTone(w.difficulty),
      sub: `${w.platform || w.category} · ${w.difficulty || ''}${w.os ? ' · ' + w.os : ''}${w.date ? ' · ' + w.date : ''}`,
      img: w.image, type: `Writeup · ${w.platform || w.category}`,
      meta: [w.difficulty, w.os].filter(Boolean).join(' · '),
      text: w.excerpt || '', tags: w.tags || [],
      hay: [w.title, w.category, w.platform || '', w.os || '', w.difficulty || '', (w.tags || []).join(' ')].join(' ').toLowerCase(),
      go: () => { location.href = siteUrl(`writeup.html?id=${w.id}`); }
    }));
    if (typeof REPOS !== 'undefined') REPOS.forEach(r => out.push({
      kind: 'repo', title: r.name, time: toTime(r.date), tone: categoryTone(r.category),
      sub: `${r.category}${r.lang ? ' · ' + r.lang : ''}${r.date ? ' · ' + r.date : ''}`,
      img: '', glyph: (r.lang || '?').slice(0, 2),   // same glyph as the Code_Git cards
      type: `Repo · ${r.category}`, meta: [r.lang, r.date].filter(Boolean).join(' · '),
      text: r.desc || '', tags: [r.lang].filter(Boolean),
      hay: [r.name, r.desc || '', r.category, r.lang || ''].join(' ').toLowerCase(),
      go: async () => {
        if (typeof window.openModal === 'function' && window.loadRepoFromMarkdown) {
          close();
          window.openModal(r, await window.loadRepoFromMarkdown(r));
        } else {
          location.href = siteUrl(`github.html?repo=${encodeURIComponent(r.id)}`);
        }
      }
    }));
    return out;
  }

  function search(q) {
    q = q.trim().toLowerCase();
    if (!q) return [];
    const words = q.split(/\s+/);
    return corpus()
      .filter(it => kind === 'all' || it.kind === kind)
      .filter(it => words.every(w => it.hay.includes(w)))
      .map(it => ({ it, score: it.title.toLowerCase().includes(q) ? 0 : 1 }))
      .sort((a, b) => a.score - b.score || b.it.time - a.it.time)
      .map(x => x.it);
  }

  function renderPreview() {
    const it = items[selected];
    root.classList.toggle('has-preview', !!it);
    if (!it) { previewKey = ''; preview.innerHTML = ''; return; }
    const key = it.kind + '|' + it.title;
    if (key === previewKey) return;
    previewKey = key;
    const src = it.img ? escapeHtml(new URL(it.img, SITE_ROOT).href) : '';
    const tags = it.tags.filter(Boolean).slice(0, 8);
    preview.style.setProperty('--tone', KIND_TONES[it.kind]);
    preview.dataset.kind = it.kind;
    preview.innerHTML = `
      <div class="cmdk-pv-hero">
        ${src ? `<div class="cmdk-pv-bg" style="background-image:url('${src}')"></div>` : `<div class="cmdk-pv-bg cmdk-pv-bg-tone"></div>`}
        <div class="cmdk-pv-img">${src ? `<img src="${src}" alt=""/>` : `<span class="cmdk-pv-glyph">${escapeHtml(it.glyph || '</>')}</span>`}</div>
      </div>
      <div class="cmdk-pv-body">
        <span class="cmdk-pv-badge cmdk-${it.kind}">${it.kind}</span>
        <span class="cmdk-pv-type">${escapeHtml(it.type)}</span>
        <h3 class="cmdk-pv-title">${escapeHtml(it.title)}${it.locked ? ' <span class="cmdk-lock">🔒</span>' : ''}</h3>
        ${it.meta ? `<span class="cmdk-pv-meta">${escapeHtml(it.meta)}</span>` : ''}
        ${it.text ? `<p class="cmdk-pv-text">${escapeHtml(it.text)}</p>
        <button type="button" class="cmdk-pv-more">Read more</button>` : ''}
        ${tags.length ? `<div class="cmdk-pv-tags-label">Tags</div>
        <div class="cmdk-pv-tags">${tags.map(t => `<span>${escapeHtml(t)}</span>`).join('')}</div>` : ''}
      </div>
      <button type="button" class="cmdk-pv-go">Open <span>→</span></button>`;
    const body = preview.querySelector('.cmdk-pv-body');
    const edges = () => {
      body.style.setProperty('--ft', body.scrollTop > 2 ? '32px' : '0px');
      body.style.setProperty('--fb', body.scrollTop + body.clientHeight < body.scrollHeight - 2 ? '32px' : '0px');
    };
    body.addEventListener('scroll', edges, { passive: true });
    requestAnimationFrame(edges);
    const text = preview.querySelector('.cmdk-pv-text');
    const more = preview.querySelector('.cmdk-pv-more');
    if (text && more) {
      requestAnimationFrame(() => { if (text.scrollHeight <= text.clientHeight + 1) more.remove(); edges(); });
      more.addEventListener('click', () => {
        text.classList.toggle('is-open');
        more.textContent = text.classList.contains('is-open') ? 'Read less' : 'Read more';
        edges();
      });
    }
  }

  function render() {
    const q = input.value;
    const all = search(q);
    items = all.slice(0, shown);
    selected = Math.min(selected, Math.max(0, items.length - 1));
    status.textContent = q.trim() ? `${all.length} match${all.length === 1 ? '' : 'es'}` : '';
    const sel = items[selected];
    root.querySelector('.cmdk-box').style.setProperty('--tone', KIND_TONES[sel ? sel.kind : kind]);
    const counts = corpus().reduce((c, it) => (c[it.kind]++, c.all++, c), { all: 0, post: 0, writeup: 0, repo: 0 });
    filters.innerHTML = KINDS.map(k =>
      `<button type="button" class="cmdk-filter cmdk-f-${k}${k === kind ? ' is-on' : ''}" data-kind="${k}">${k}<span>${counts[k]}</span></button>`
    ).join('');
    root.classList.toggle('has-query', !!q.trim());
    renderPreview();
    if (!q.trim()) { list.innerHTML = ''; lastKey = ''; return; }
    if (!items.length) {
      let elsewhere = 0;
      if (kind !== 'all') { const k = kind; kind = 'all'; elsewhere = search(q).length; kind = k; }
      list.innerHTML = `
        <li class="cmdk-empty">
          <span class="cmdk-empty-code">0 matches</span>
          <span class="cmdk-empty-cmd">grep: no match for "<b>${escapeHtml(q.trim())}</b>"</span>
          <span class="cmdk-empty-hint">${elsewhere
            ? `${elsewhere} result${elsewhere === 1 ? '' : 's'} in <button type="button" class="cmdk-empty-all">all</button>`
            : 'try fewer words, a tag (<i>htb</i>, <i>kernel</i>, <i>osint</i>) or a platform'}</span>
        </li>`;
      lastKey = '';
      return;
    }
    const key = kind + '|' + items.map(it => it.kind + it.title).join('|');
    const fresh = key !== lastKey;
    lastKey = key;
    list.classList.toggle('cmdk-fresh', fresh);
    list.innerHTML = items.map((it, i) => `
      <li class="cmdk-item k-${it.kind}${i === selected ? ' is-sel' : ''}" data-i="${i}" role="option" aria-selected="${i === selected}" style="--i:${Math.min(i, 10)}">
        <span class="cmdk-kind cmdk-${it.kind}">${it.kind}</span>
        <span class="cmdk-title">${escapeHtml(it.title)}${it.locked ? ' <span class="cmdk-lock">🔒</span>' : ''}</span>
        <span class="cmdk-sub">${escapeHtml(it.sub)}</span>
        <span class="cmdk-enter" aria-hidden="true">↵</span>
      </li>`).join('') + `
      <li class="cmdk-more-row">
        <span>Showing ${items.length} out of ${all.length.toLocaleString('en-US')} result${all.length === 1 ? '' : 's'}</span>
        ${all.length > items.length
          ? `<button type="button" class="cmdk-more">Show ${Math.min(PAGE, all.length - items.length)} more</button>` : ''}
      </li>`;
  }

  function move(d) {
    if (!items.length) return;
    selected = (selected + d + items.length) % items.length;
    render();
    const el = list.querySelector('.is-sel');
    if (el) el.scrollIntoView({ block: 'nearest' });
  }

  function build() {
    root = document.createElement('div');
    root.className = 'cmdk';
    root.innerHTML = `
      <div class="cmdk-backdrop"></div>
      <div class="cmdk-stage">
      <div class="cmdk-box" role="dialog" aria-modal="true" aria-label="Search">
        <div class="cmdk-bar">
          <span class="cmdk-dots"><i></i><i></i><i></i></span>
          <span class="cmdk-path">ch4rum@h4ckl0g: ~/search</span>
          <span class="cmdk-status"></span>
        </div>
        <label class="cmdk-prompt">
          <span class="cmdk-ps1">$ grep -ri</span>
          <input class="cmdk-input" type="text" autocomplete="off" spellcheck="false" placeholder="kernel, htb, osint..."/>
        </label>
        <ul class="cmdk-list" role="listbox"></ul>
        <div class="cmdk-foot">
          <span><kbd>↑</kbd><kbd>↓</kbd> navigate</span>
          <span><kbd>esc</kbd> close</span>
          <span class="cmdk-sep">|</span>
          <span class="cmdk-filters"></span>
        </div>
      </div>
      <aside class="cmdk-preview" aria-live="polite"></aside>
      </div>`;
    document.body.appendChild(root);
    input  = root.querySelector('.cmdk-input');
    list   = root.querySelector('.cmdk-list');
    status = root.querySelector('.cmdk-status');
    filters = root.querySelector('.cmdk-filters');
    preview = root.querySelector('.cmdk-preview');

    preview.addEventListener('mousedown', e => e.preventDefault());
    preview.addEventListener('click', e => {
      if (e.target.closest('.cmdk-pv-go') && items[selected]) items[selected].go();
    });

    filters.addEventListener('mousedown', e => e.preventDefault());
    filters.addEventListener('click', e => {
      const b = e.target.closest('.cmdk-filter');
      if (!b) return;
      kind = b.dataset.kind; selected = 0; shown = PAGE; render(); input.focus();
    });

    root.querySelector('.cmdk-backdrop').addEventListener('click', close);
    root.querySelector('.cmdk-stage').addEventListener('click', e => { if (e.target === e.currentTarget) close(); });
    input.addEventListener('input', () => { selected = 0; shown = PAGE; render(); });
    input.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown') { e.preventDefault(); move(1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
      else if (e.key === 'Enter' && items[selected]) { e.preventDefault(); items[selected].go(); }
      else if (e.key === 'Escape') { e.preventDefault(); close(); }
      else if (e.key === 'Tab') {
        e.preventDefault();
        kind = KINDS[(KINDS.indexOf(kind) + (e.shiftKey ? KINDS.length - 1 : 1)) % KINDS.length];
        selected = 0; shown = PAGE; render();
      }
    });
    let mx = -1, my = -1;
    list.addEventListener('mousemove', e => {
      if (e.clientX === mx && e.clientY === my) return;
      mx = e.clientX; my = e.clientY;
      const li = e.target.closest('.cmdk-item');
      if (li && +li.dataset.i !== selected) { selected = +li.dataset.i; render(); }
    });
    list.addEventListener('mousedown', e => { if (e.target.closest('.cmdk-more, .cmdk-empty-all')) e.preventDefault(); });
    list.addEventListener('click', e => {
      if (e.target.closest('.cmdk-empty-all')) { kind = 'all'; selected = 0; shown = PAGE; render(); return; }
      if (e.target.closest('.cmdk-more')) {
        const first = shown;
        shown += PAGE;
        selected = first;
        render();
        list.querySelector('.is-sel')?.scrollIntoView({ block: 'nearest' });
        return;
      }
      const li = e.target.closest('.cmdk-item');
      if (li) items[+li.dataset.i].go();
    });
  }

  function open(q = '') {
    if (!root) build();
    root.classList.add('open');
    document.documentElement.style.overflow = 'hidden';
    input.value = q;
    selected = 0;
    shown = PAGE;
    kind = 'all';
    lastKey = '';
    previewKey = '';
    input.focus();
    ensureData().then(render);
  }

  function close() {
    if (!root) return;
    root.classList.remove('open');
    document.documentElement.style.overflow = '';
  }

  document.addEventListener('keydown', e => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName) || document.activeElement?.isContentEditable;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      root && root.classList.contains('open') ? close() : open();
    } else if (e.key === '/' && !typing) {
      e.preventDefault();
      open();
    }
  });

  return { open, close };
})();


// ═══════════════════════════════════════════════════════════════
// HEADER SEARCH — the header box: page results, or opens Ctrl+K
// ═══════════════════════════════════════════════════════════════
function initSearch() {
  const headerInner = document.querySelector('.header-inner');
  if (!headerInner) return;

  let searchData = [];
  const isWriteupsPage = !!document.querySelector('.wu-orbit-wrap') || !!document.getElementById('section-writeups');
  const isGithubPage   = !!document.getElementById('repo-filter-bar') && !!document.querySelector('.repo-list');
  const isHomePage     = !!document.getElementById('post-filter-bar') && !isWriteupsPage;

  if (isWriteupsPage && typeof WRITEUPS !== 'undefined') {
    searchData = WRITEUPS.map(w => ({
      title: w.title, img: w.image, meta: w.platform || w.category,
      href: w.locked ? null : `writeup.html?id=${w.id}`
    }));
  } else if (isGithubPage && typeof REPOS !== 'undefined') {
    searchData = REPOS.map(r => ({
      title: r.name, img: null, meta: r.category + ' · ' + (r.lang||''),
      href: null,
      repo: r
    }));
  } else if (isHomePage && typeof POSTS !== 'undefined') {
    searchData = POSTS.map(p => ({
      title: p.title, img: p.image, meta: p.category + ' · ' + p.date,
      href: `post.html?id=${p.id}`
    }));
  }

  const nav = headerInner.querySelector('nav');
  const right = document.createElement('div');
  right.className = 'header-right';

  right.innerHTML = `
    <div class="site-search-wrap">
      <span class="site-search-icon"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg></span>
      <input type="text" class="site-search-input" placeholder="Search..." autocomplete="off" spellcheck="false"/>
      <kbd class="site-search-kbd" title="Search everything (Ctrl+K)">Ctrl K</kbd>
    </div>
    <div class="site-search-results" id="site-search-results"></div>`;

  headerInner.removeChild(nav);
  right.prepend(nav);
  headerInner.appendChild(right);

  const input   = right.querySelector('.site-search-input');
  right.querySelector('.site-search-kbd').addEventListener('click', () => Palette.open());
  right.querySelector('.site-search-wrap').addEventListener('click', () => {
    if (window.matchMedia('(max-width: 600px)').matches) Palette.open();
  });
  const results = right.querySelector('#site-search-results');

  function doSearch(q) {
    q = q.trim().toLowerCase();
    if (!q) { results.classList.remove('open'); return; }
    const matched = searchData.filter(d => d.title.toLowerCase().includes(q)).slice(0, 7);
    if (matched.length === 0) {
      results.innerHTML = `<div class="search-no-results">No results for "${escapeHtml(q)}"</div>`;
    } else {
      results.innerHTML = matched.map(d => `
        <div class="search-result-item" data-href="${d.href || ''}" data-repo="${d.repo ? JSON.stringify(d.repo).replace(/"/g, '&quot;') : ''}">
          ${d.img ? `<img class="search-result-thumb" src="${d.img}" alt="" loading="lazy"/>` : `<div class="search-result-thumb" style="background:var(--surface2);display:flex;align-items:center;justify-content:center;font-size:1rem">📁</div>`}
          <div class="search-result-info">
            <div class="search-result-title">${escapeHtml(d.title)}</div>
            <div class="search-result-meta">${escapeHtml(d.meta)}</div>
          </div>
        </div>`).join('');
    }
    results.classList.add('open');
    
    results.querySelectorAll('.search-result-item').forEach(el => {
      el.addEventListener('click', async () => {
        const href = el.dataset.href;
        if (href) {
          window.location.href = href;
        } else if (el.dataset.repo) {
          const repo = JSON.parse(el.dataset.repo);
          const repoData = await window.loadRepoFromMarkdown(repo);
          if (typeof window.openModal === 'function') {
            window.openModal(repo, repoData);
          }
        }
        results.classList.remove('open');
        input.value = '';
      });
    });
  }
  if (!searchData.length) {
    input.placeholder = 'Search all...';
    input.addEventListener('input', () => { const q = input.value; input.value = ''; Palette.open(q); });
    input.addEventListener('mousedown', e => { e.preventDefault(); Palette.open(); });
    return;
  }

  input.addEventListener('input', e => doSearch(e.target.value));
  input.addEventListener('keydown', e => { if (e.key === 'Escape') { results.classList.remove('open'); input.blur(); }});
  document.addEventListener('click', e => { if (!right.contains(e.target)) results.classList.remove('open'); });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initSearch);
} else {
  initSearch();
}

// ═══════════════════════════════════════════════════════════════
// RELATED CAROUSEL — "you might also like" strip, auto-advancing
// items: [{ href, img, label, tone, title, date }]
// ═══════════════════════════════════════════════════════════════
function renderRelatedCarousel(parent, items, heading = 'You might also like') {
  if (!parent || !items.length) return;
  const INTERVAL = 5000;
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const section = document.createElement('section');
  section.className = 'related';
  section.setAttribute('aria-label', heading);
  section.innerHTML = `
    <div class="related-head">
      <span class="related-title">${escapeHtml(heading)}</span>
      <span class="related-line"></span>
      <div class="related-nav">
        <button type="button" class="related-btn" data-dir="-1" aria-label="Previous">‹</button>
        <button type="button" class="related-btn" data-dir="1"  aria-label="Next">›</button>
      </div>
    </div>
    <div class="related-viewport">
      <ul class="related-track">
        ${items.map(it => `
          <li class="related-slide">
            <a class="related-card" href="${it.href}" style="--tone:${it.tone}">
              <span class="related-thumb"><img src="${it.img}" alt="" loading="lazy"/></span>
              <span class="related-body">
                <span class="related-chip">${escapeHtml(it.label)}</span>
                <span class="related-name">${escapeHtml(it.title)}</span>
                <span class="related-date">${escapeHtml(it.date || '')}</span>
              </span>
            </a>
          </li>`).join('')}
      </ul>
    </div>`;
  parent.appendChild(section);

  const track  = section.querySelector('.related-track');
  const slides = track.children.length;
  let index = 0, handle = null, paused = false;

  const perView = () => window.innerWidth >= 900 ? 3 : window.innerWidth >= 600 ? 2 : 1;
  const maxIndex = () => Math.max(0, slides - perView());

  function go(i) {
    const max = maxIndex();
    index = i > max ? 0 : i < 0 ? max : i;
    [...track.children].forEach((li, n) => li.classList.toggle('is-in', n >= index && n < index + perView()));
    track.style.transform = `translateX(-${index * (100 / perView())}%)`;
    restartTimer();
  }

  function restartTimer() {
    clearTimeout(handle);
    if (still || paused || maxIndex() === 0) return;
    handle = setTimeout(() => go(index + 1), INTERVAL);
  }

  function setPaused(p) { paused = p; restartTimer(); }

  section.querySelector('.related-nav').addEventListener('click', e => {
    const b = e.target.closest('.related-btn');
    if (b) go(index + Number(b.dataset.dir));
  });
  section.addEventListener('mouseenter', () => setPaused(true));
  section.addEventListener('mouseleave', () => setPaused(false));
  section.addEventListener('focusin',    () => setPaused(true));
  section.addEventListener('focusout',   () => setPaused(false));
  document.addEventListener('visibilitychange', () => setPaused(document.hidden));
  window.addEventListener('resize', () => go(Math.min(index, maxIndex())));

  section.querySelector('.related-nav').hidden = maxIndex() === 0;
  go(0);
}

function pickRelated(list, current, score, limit = 8) {
  return list
    .filter(it => it.id !== current.id)
    .map(it => ({ it, s: score(it), t: parseDate(it.date) }))
    .sort((a, b) => (b.s - a.s) || (b.t - a.t))
    .slice(0, limit)
    .map(x => x.it);
}

const CATEGORY_TONES = {
  malware: 'var(--neon-pink)', hacking: 'var(--neon-green)',
  networks: 'var(--neon-purple)', osint: '#f0e040'
};
const DIFFICULTY_TONES = {
  easy: 'var(--neon-green)', medium: 'var(--neon-orange)',
  hard: 'var(--neon-pink)',  insane: 'var(--neon-purple)'
};
const EXTRA_TONES = ['var(--neon-cyan)', 'var(--neon-orange)', '#4dabf7', '#ff8fab', '#63e6be', '#ffd43b'];
const categoryTone = c => {
  const k = String(c || '').toLowerCase();
  if (CATEGORY_TONES[k]) return CATEGORY_TONES[k];
  let h = 0; for (const ch of k) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return EXTRA_TONES[h % EXTRA_TONES.length];
};
const difficultyTone = d => DIFFICULTY_TONES[String(d || '').toLowerCase()] || 'var(--neon-cyan)';

// ═══════════════════════════════════════════════════════════════
// IMAGE ZOOM — click an article image to see it large
// ═══════════════════════════════════════════════════════════════
const ImageZoom = (() => {
  let box, img, cap;
  function build() {
    box = document.createElement('div');
    box.className = 'zoom';
    box.innerHTML = `
      <button type="button" class="zoom-close" aria-label="Close">×</button>
      <figure class="zoom-figure"><img alt=""/><figcaption></figcaption></figure>`;
    document.body.appendChild(box);
    img = box.querySelector('img');
    cap = box.querySelector('figcaption');
    box.addEventListener('click', close);
  }
  function open(src, alt, filtered) {
    if (!box) build();
    box.classList.toggle('is-post', !!filtered);
    img.src = src;
    img.alt = alt || '';
    cap.textContent = alt || '';
    cap.hidden = !alt;
    box.classList.add('open');
    document.documentElement.style.overflow = 'hidden';
  }
  function close() {
    if (!box || !box.classList.contains('open')) return;
    box.classList.remove('open');
    document.documentElement.style.overflow = '';
  }
  document.addEventListener('click', e => {
    const target = e.target.closest('.post-content img, .readme-box img');
    if (!target || target.closest('a')) return;
    e.preventDefault();
    open(target.currentSrc || target.src, target.alt, target.classList.contains('post-img'));
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  return { open, close };
})();

// ═══════════════════════════════════════════════════════════════
// HEADING ANCHORS — "#" on h2/h3 copies a section link (after buildTOC)
// ═══════════════════════════════════════════════════════════════
function showToast(text) {
  let t = document.querySelector('.toast');
  if (!t) {
    t = document.createElement('div');
    t.className = 'toast';
    t.setAttribute('role', 'status');
    document.body.appendChild(t);
  }
  t.textContent = text;
  t.classList.add('show');
  clearTimeout(showToast._h);
  showToast._h = setTimeout(() => t.classList.remove('show'), 1800);
}

function scrollToSection(target, smooth = true) {
  if (!target) return;
  const pending = [...document.querySelectorAll('img')].filter(img =>
    !img.complete &&
    (img.compareDocumentPosition(target) & Node.DOCUMENT_POSITION_FOLLOWING));
  pending.forEach(img => { img.loading = 'eager'; });
  target.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' });
  if (!pending.length) return;
  Promise.all(pending.map(img => img.decode ? img.decode().catch(() => {}) :
    new Promise(r => { img.addEventListener('load', r, { once: true }); img.addEventListener('error', r, { once: true }); })))
    .then(() => target.scrollIntoView({ behavior: 'auto', block: 'start' }));
}

function addHeadingAnchors(content) {
  if (!content) return;
  content.querySelectorAll('h1[id], h2[id], h3[id]').forEach(h => {
    if (h.querySelector('.h-anchor')) return;
    const a = document.createElement('a');
    a.className = 'h-anchor';
    a.href = `#${h.id}`;
    a.textContent = '#';
    a.setAttribute('aria-label', 'Copy link to this section');
    a.addEventListener('click', e => {
      e.preventDefault();
      const url = `${location.origin}${location.pathname}${location.search}#${h.id}`;
      history.replaceState(null, '', `#${h.id}`);
      scrollToSection(h);
      (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject())
        .then(() => showToast('link copied → #' + h.id))
        .catch(() => showToast('#' + h.id));
    });
    h.appendChild(a);
  });
  if (location.hash) {
    const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (target && content.contains(target)) setTimeout(() => scrollToSection(target, false), 150);
  }
}


// ═══════════════════════════════════════════════════════════════
// BACKGROUND CIRCUITS — faint dot-grid links that glow and fade
// ═══════════════════════════════════════════════════════════════
(function initBackgroundCircuits() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const GRID = 40, HALF = GRID / 2;
  const COLORS = ['0,224,255', '0,224,255', '0,224,255', '0,255,179', '167,139,250'];
  const DIRS = [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];

  const cv = document.createElement('canvas');
  cv.className = 'bg-circuits';
  cv.setAttribute('aria-hidden', 'true');
  const ctx = cv.getContext('2d');
  let w = 0, h = 0, dpr = 1, paths = [], nextSpawn = 0, raf = 0;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = innerWidth; h = innerHeight;
    cv.width = w * dpr; cv.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function spawn(now) {
    const cols = Math.ceil(w / GRID), rows = Math.ceil(h / GRID);
    let i = Math.floor(Math.random() * cols);
    let j = Math.floor((scrollY + Math.random() * h) / GRID);
    const pts = [[i, j]];
    let last = null;
    const steps = 2 + Math.floor(Math.random() * 3);
    for (let s = 0; s < steps; s++) {
      const opts = DIRS.filter(d => !last || d[0] !== -last[0] || d[1] !== -last[1]);
      const d = opts[Math.floor(Math.random() * opts.length)];
      i += d[0]; j += d[1]; last = d;
      if (i < 0 || i > cols) break;
      pts.push([i, j]);
    }
    if (pts.length < 2) return;
    const life = 5000 + Math.random() * 4000;
    paths.push({ pts, born: now, life, rgb: COLORS[Math.floor(Math.random() * COLORS.length)] });
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const max = Math.max(2, Math.round((w * h) / 300000) + 1);
    if (now > nextSpawn && paths.length < max) { spawn(now); nextSpawn = now + 700 + Math.random() * 1500; }

    ctx.clearRect(0, 0, w, h);
    const oy = scrollY;
    paths = paths.filter(p => now - p.born < p.life);
    for (const p of paths) {
      const t = (now - p.born) / p.life;
      const draw = Math.min(1, t / 0.35);
      const fade = t < 0.75 ? 1 : 1 - (t - 0.75) / 0.25;
      const a = fade * fade;
      const segs = p.pts.length - 1, shown = draw * segs;
      const xy = ([i, j]) => [i * GRID + HALF, j * GRID + HALF - oy];

      ctx.lineWidth = 1;
      ctx.strokeStyle = `rgba(${p.rgb},${0.07 * a})`;
      ctx.shadowColor = `rgba(${p.rgb},${0.2 * a})`;
      ctx.shadowBlur = 4;
      ctx.beginPath();
      let [x, y] = xy(p.pts[0]);
      ctx.moveTo(x, y);
      for (let s = 0; s < segs && s < shown; s++) {
        const [x1, y1] = xy(p.pts[s]), [x2, y2] = xy(p.pts[s + 1]);
        const k = Math.min(1, shown - s);
        ctx.lineTo(x1 + (x2 - x1) * k, y1 + (y2 - y1) * k);
      }
      ctx.stroke();

      ctx.shadowBlur = 5;
      ctx.fillStyle = `rgba(${p.rgb},${0.16 * a})`;
      for (let s = 0; s <= Math.floor(shown) && s < p.pts.length; s++) {
        [x, y] = xy(p.pts[s]);
        ctx.beginPath(); ctx.arc(x, y, 1.2, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.shadowBlur = 0;
  }

  function start() { if (!raf) raf = requestAnimationFrame(frame); }
  function stop()  { cancelAnimationFrame(raf); raf = 0; }

  function init() {
    document.body.prepend(cv);
    resize();
    addEventListener('resize', resize, { passive: true });
    document.addEventListener('visibilitychange', () => document.hidden ? stop() : start());
    start();
  }
  if (document.body) init(); else document.addEventListener('DOMContentLoaded', init);
})();
