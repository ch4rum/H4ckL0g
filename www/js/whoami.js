// whoami.js - Logic for whoami.html
// Depends on: utils.js · whoami-profile.js (PROFILE, IMAGES, PHASES, ICONS…) · posts.js · writeups.js · githubs.js
// Everything except the texts in whoami-profile.js is computed from the blog data.

(function renderWhoami() {
  const root = document.getElementById('whoami');
  if (!root || typeof PROFILE === 'undefined') return;

  const posts    = typeof POSTS    !== 'undefined' ? POSTS    : [];
  const writeups = typeof WRITEUPS !== 'undefined' ? WRITEUPS : [];
  const repos    = typeof REPOS    !== 'undefined' ? REPOS    : [];
  const esc  = s => escapeHtml(String(s ?? ''));
  const list = a => (Array.isArray(a) ? a : []).filter(Boolean);
  const paras = txt => String(txt || '').trim().split(/\n\s*\n/).filter(Boolean)
    .map(p => `<p>${esc(p).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')}</p>`).join(''); // **bold**

  const imgs = typeof IMAGES !== 'undefined' ? IMAGES : {};
  const img  = v => { v = String(v || '').trim(); return (Object.hasOwn(imgs, v) && imgs[v]) || (/^(data:|https?:|\/|\.)|\.(png|jpe?g|webp|gif|svg)$/i.test(v) ? v : ''); };
  const avatar = img(PROFILE.avatar);

  const platformLinks = [
    ...list(PROFILE.platforms),
    ...(PROFILE.htb ? [{ name: 'HackTheBox', url: PROFILE.htb }] : []),
    ...(PROFILE.thm ? [{ name: 'TryHackMe',  url: PROFILE.thm }] : [])
  ].filter(p => p && p.name && p.url);
  const profileOf = name => platformLinks.find(p => p.name.toLowerCase() === String(name).toLowerCase());

  const pwned  = writeups.filter(w => !w.locked);
  const active = writeups.length - pwned.length;
  const byDate = (a, b) => (parseDate(b.date) || 0) - (parseDate(a.date) || 0);

  const TONES = ['var(--neon-cyan)', 'var(--neon-green)', 'var(--neon-purple)', 'var(--neon-orange)', 'var(--neon-pink)'];
  const tone  = i => TONES[i % TONES.length];

  const icon = (name, size = 16) =>
    `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ICONS.link}</svg>`;
  const iconFor = label => {
    const k = String(label).toLowerCase().replace(/[\s_-]+/g, '');
    const key = ICON_ALIAS[k] || k;
    return ICONS[key] ? key : 'link';
  };

  const links = [
    ...platformLinks.map(p => ({ label: p.name, url: p.url })),
    ...list(PROFILE.contact)
  ].filter(l => l.url);

  const head = (eyebrow, title, sub = '') => `
    <div class="wa-head">
      <p class="wa-eyebrow">${esc(eyebrow)}</p>
      <h2 class="wa-title">${esc(title)}</h2>
      ${sub ? `<p class="wa-sub">${esc(sub)}</p>` : ''}
    </div>`;

  const sections = [];
  const add = (id, label, html) => sections.push({ id, html });

  // ═════════ HERO ═════════
  const hero = `
    <section class="wa-hero">
      <div class="wa-hero-text">
        ${PROFILE.status ? `<span class="wa-pill"><i></i>${esc(PROFILE.status)}</span>` : ''}
        <h1 class="wa-name glitch" data-text="${esc(PROFILE.handle)}">${esc(PROFILE.handle)}</h1>
        <p class="wa-role"><span>//</span> ${esc(PROFILE.role)}</p>
        ${PROFILE.intro ? `<p class="wa-intro">${esc(PROFILE.intro)}</p>` : ''}
        <div class="wa-cta">
          <a class="wa-btn" href="#contact">Get in touch ${icon('arrow', 14)}</a>
        </div>
        ${links.length ? `<div class="wa-icons">${links.slice(0, 5).map(l =>
          `<a class="wa-ic-${iconFor(l.label)}" href="${esc(l.url)}" target="_blank" rel="noopener" title="${esc(l.label)}" aria-label="${esc(l.label)}">${icon(iconFor(l.label), 18)}</a>`).join('')}</div>` : ''}
      </div>
      ${avatar ? `
      <div class="wa-avatar" aria-hidden="true">
        <div class="wa-avatar-frame"><img src="${esc(avatar)}" alt="" decoding="async" fetchpriority="high"/></div>
      </div>` : ''}
      <a class="wa-scroll" href="#profile" aria-label="Scroll down"><span></span>scroll</a>
    </section>`;

  // ═════════ STATS STRIP ═════════
  const years = PROFILE.since ? Math.max(1, new Date().getFullYear() - Number(PROFILE.since)) : 0;
  const stats = [
    ...(years ? [[years, '+', 'Years learning', 'in cybersec since ' + PROFILE.since]] : []),
    [pwned.length, '', 'Machines pwned', 'writeups published'],
    [active,       '', 'Active boxes',   'unlocked when they retire'],
    [posts.length, '', 'Research posts', 'malware, hacking, networks…'],
    ...(PROFILE.repos !== '' && PROFILE.repos != null ? [[Number(PROFILE.repos) || 0, '', 'Repositories', 'public on GitHub']] : [])
  ];
  const statsHtml = `
    <div class="wa-stats">
      ${stats.map(([n, suf, k, hint]) => `
        <div class="wa-stat">
          <span class="wa-num" data-count="${n}" data-suffix="${suf}">${n}${suf}</span>
          <span class="wa-key">${esc(k)}</span>
          <span class="wa-hint">${esc(hint)}</span>
        </div>`).join('')}
    </div>`;

  // ═════════ PROFILE ═════════
  const focus = list(PROFILE.focus);
  const daily = list(PROFILE.daily);
  add('profile', 'Profile', `
    ${head('Profile', PROFILE.headline || 'whoami')}
    <div class="wa-profile">
      <div class="wa-prose">${paras(PROFILE.about)}</div>
      <aside class="wa-side">
        ${focus.length ? `
          <div class="wa-card" style="--tone:var(--neon-green)">
            <p class="wa-card-label">Current focus</p>
            <div class="wa-chips">${focus.map(f => `<span class="wa-chip">${esc(f)}</span>`).join('')}</div>
          </div>` : ''}
        ${daily.length ? `
          <div class="wa-card" style="--tone:var(--neon-purple)">
            <p class="wa-card-label">Operating systems</p>
            <ul class="wa-kv">${daily.map(d => `<li><span>${esc(d.name)}</span><em>${esc(d.note)}</em></li>`).join('')}</ul>
          </div>` : ''}
      </aside>
    </div>`);

  // ═════════ CERTIFICATIONS ═════════
  const certs = list(PROFILE.certs).filter(c => c.name);
  if (certs.length) {
    add('certs', 'Certs', `
      ${head('Credentials', 'Certifications')}
      <div class="wa-grid wa-grid-2">${certs.map((c, i) => `
        <article class="wa-card wa-cert" style="--tone:${tone(i + 3)}">
          ${img(c.image)
            ? `<img class="wa-cert-img" src="${esc(img(c.image))}" alt="${esc(c.name)} badge" loading="lazy" decoding="async"/>`
            : `<span class="wa-cert-img wa-cert-ph">${icon('award', 30)}</span>`}
          <div class="wa-cert-body">
            <p class="wa-meta">${[c.issuer, c.date].filter(Boolean).map(esc).join(' · ')}</p>
            <h3>${esc(c.name)}</h3>
            ${c.full ? `<p class="wa-cert-full">${esc(c.full)}</p>` : ''}
            ${c.desc ? `<p class="wa-cert-desc">${esc(c.desc)}</p>` : ''}
            ${list(c.tags).length ? `<div class="wa-chips">${list(c.tags).map(t => `<span class="wa-chip">${esc(t)}</span>`).join('')}</div>` : ''}
            ${c.url ? `<a class="wa-mini-btn" href="${esc(c.url)}" target="_blank" rel="noopener">${icon('link', 13)} Verify</a>` : ''}
          </div>
        </article>`).join('')}
      </div>`);
  }

  // ═════════ CAPABILITIES BY PHASE ═════════
  const tagUse = {};
  writeups.forEach(w => list(w.tags).forEach(t => tagUse[t] = (tagUse[t] || 0) + 1));
  const phaseOf = tag => PHASES.find(p => p.test.test(tag));
  const ordered = [...PHASE_ORDER.map(name => PHASES.find(p => p.title === name)).filter(Boolean),
                   ...PHASES.filter(p => !PHASE_ORDER.includes(p.title))];
  const phases = ordered.map(p => {
    const tags = Object.keys(tagUse).filter(t => phaseOf(t) === p)
      .sort((a, b) => tagUse[b] - tagUse[a] || a.localeCompare(b));
    const boxes = writeups.filter(w => list(w.tags).some(t => phaseOf(t) === p)).length;
    return { ...p, tags, boxes };
  }).filter(p => p.tags.length);

  if (phases.length) {
    add('capabilities', 'Capabilities', `
      ${head('Kill chain', 'Capabilities by phase', 'Built from the techniques used across my writeups. Click one to see the machines where it shows up.')}
      <ol class="wa-phases">${phases.map((p, i) => `
        <li class="wa-phase" style="--tone:${tone(i)}">
          <span class="wa-phase-n">${String(i + 1).padStart(2, '0')}</span>
          <div class="wa-phase-body">
            <p class="wa-meta">${esc(p.tactic)} · ${p.boxes} machine${p.boxes === 1 ? '' : 's'}</p>
            <h3>${esc(p.title)}</h3>
            <p class="wa-phase-desc">${esc(p.desc)}</p>
            <div class="wa-chips">
              ${p.tags.map((t, j) => `<a class="wa-chip wa-chip-link${j >= 10 ? ' wa-chip-extra' : ''}" href="writeup.html?tag=${encodeURIComponent(t)}">${esc(t)}${tagUse[t] > 1 ? `<span>${tagUse[t]}</span>` : ''}</a>`).join('')}
              ${p.tags.length > 10 ? `<button type="button" class="wa-chip wa-chip-more" aria-expanded="false" data-more="+${p.tags.length - 10}">+${p.tags.length - 10}</button>` : ''}
            </div>
          </div>
        </li>`).join('')}
      </ol>`);
  }

  function toolSlug(name) {
    const n = String(name || '').trim().toLowerCase();
    return TOOL_ICON_ALIAS[n] || n.replace(/\+/g, 'plus').replace(/#/g, 'sharp').replace(/\./g, 'dot').replace(/[^a-z0-9]/g, '');
  }
  function loadToolIcons(scope) {
    (scope || document).querySelectorAll('.wa-tool-ic[data-slug]').forEach(el => {
      const url = `https://cdn.jsdelivr.net/npm/simple-icons@13/icons/${el.dataset.slug}.svg`;
      const use = src => { el.style.setProperty('--logo', `url("${src}")`); el.classList.add('has-logo'); };
      const probe = new Image();
      probe.onload  = () => use(url);                                  // 1. simple-icons
      probe.onerror = () => { if (el.dataset.own) use(el.dataset.own); }; // 2. your base64 logo, else 3. two letters
      probe.src = url;
    });
  }

  // ═════════ ARSENAL ═════════
  const repoLangs = [...new Set(repos.map(r => r.lang).filter(Boolean))];
  const itemName  = x => String(typeof x === 'string' ? x : (x && x.name) || '').trim().toLowerCase();
  const groups = list(PROFILE.arsenal).map(g => {
    if (String(g.group || '').trim().toLowerCase() !== 'languages') return g;
    const have = new Set(list(g.items).map(itemName));
    return { ...g, items: [...list(g.items), ...repoLangs.filter(l => !have.has(l.toLowerCase()))] };
  }).filter(g => list(g.items).length);
  if (groups.length) {
    add('arsenal', 'Arsenal', `
      ${head('Tooling', 'Arsenal')}
      <div class="wa-grid wa-grid-3">${groups.map((g, i) => `
        <div class="wa-card wa-tools" style="--tone:${tone(i)}">
          <p class="wa-card-title"><span>&gt;_</span> ${esc(g.group)}<em class="wa-tools-n">${String(list(g.items).length).padStart(2, '0')}</em></p>
          <div class="wa-tool-grid">${list(g.items).map(x => {
            const t     = typeof x === 'string' ? { name: x } : (x || {});
            const name  = String(t.name || '').trim();
            const label = String(t.label || '').trim() || name;
            const own   = img(t.logo);
            return `
            <span class="wa-tool" title="${esc(name)}">
              <i class="wa-tool-ic" data-slug="${esc(toolSlug(name))}"${own ? ` data-own="${esc(own)}"` : ''}><b>${esc(label.slice(0, 2))}</b></i>
              <span class="wa-tool-name">${esc(label)}</span>
            </span>`;
          }).join('')}</div>
        </div>`).join('')}
      </div>`);
  }

  // ═════════ OPERATIONS ═════════
  if (writeups.length) {
    const platforms = {};
    writeups.forEach(w => {
      const k = w.platform || 'Other';
      platforms[k] = platforms[k] || { pwned: 0, active: 0 };
      platforms[k][w.locked ? 'active' : 'pwned']++;
    });
    const DIFFS = ['Easy', 'Medium', 'Hard', 'Insane'];
    const diff = DIFFS.map(d => [d, writeups.filter(w => (w.difficulty || '') === d).length]).filter(([, n]) => n);
    const total = diff.reduce((s, [, n]) => s + n, 0) || 1;
    const latest = [...pwned].sort(byDate).slice(0, 6);
    const profileBtns = platformLinks.map(p =>
      `<a class="wa-btn" href="${esc(p.url)}" target="_blank" rel="noopener">${icon(iconFor(p.name), 15)} ${esc(p.name)} profile</a>`).join('');

    add('operations', 'Operations', `
      ${head('Labs', 'Operations', 'Machines broken and documented end to end. Active ones stay locked until they retire.')}
      <div class="wa-ops-top">
        ${Object.entries(platforms).sort((a, b) => (b[1].pwned + b[1].active) - (a[1].pwned + a[1].active)).map(([name, c], i) => {
          const prof = profileOf(name);
          const tag  = prof ? 'a' : 'div';
          const attr = prof ? ` href="${esc(prof.url)}" target="_blank" rel="noopener"` : '';
          return `
          <${tag} class="wa-card wa-platform" style="--tone:${tone(i + 1)}"${attr}>
            <p class="wa-card-label">${icon(iconFor(name), 13)} ${esc(name)}</p>
            <p class="wa-platform-n">${c.pwned}<small>pwned</small></p>
            <p class="wa-meta">${c.active ? `+ ${c.active} active` : 'all published'}${prof ? ' · profile ↗' : ''}</p>
          </${tag}>`;
        }).join('')}
        <div class="wa-card wa-diff" style="--tone:var(--neon-orange)">
          <p class="wa-card-label">Difficulty</p>
          <div class="wa-diff-bar">${diff.map(([d, n]) => `<span class="d-${d.toLowerCase()}" style="flex:${n}" title="${d}: ${n}"></span>`).join('')}</div>
          <ul class="wa-diff-legend">${diff.map(([d, n]) => `<li class="d-${d.toLowerCase()}"><i></i>${d}<b>${n}</b><em>${Math.round(n / total * 100)}%</em></li>`).join('')}</ul>
        </div>
      </div>
      <p class="wa-list-label">Latest pwned</p>
      <div class="wa-grid wa-grid-3">${latest.map(w => `
        <a class="wa-card wa-box" style="--tone:${difficultyTone(w.difficulty)}" href="writeup.html?id=${encodeURIComponent(w.id)}">
          ${w.image ? `<img src="${esc(w.image)}" alt="" loading="lazy" decoding="async"/>` : ''}
          <div>
            <p class="wa-meta">${esc(w.platform || '')}${w.os ? ` · ${esc(w.os)}` : ''}</p>
            <h3>${esc(String(w.title).replace(/^[^:]+:\s*/, ''))}</h3>
            <p class="wa-box-foot"><span class="d-${esc((w.difficulty || 'medium').toLowerCase())}">${esc(w.difficulty || 'Medium')}</span>${esc(w.date || '')}</p>
          </div>
        </a>`).join('')}
      </div>
      <div class="wa-cta wa-cta-left">
        <a class="wa-btn wa-btn-primary" href="writeup.html">All writeups ${icon('arrow', 14)}</a>
        ${profileBtns}
      </div>`);
  }

  // ═════════ RESEARCH ═════════
  if (posts.length || repos.length) {
    const cats = {};
    posts.filter(p => p.category).forEach(p => (cats[p.category] = cats[p.category] || []).push(p));
    const catCards = Object.entries(cats).sort((a, b) => b[1].length - a[1].length).map(([c, arr]) => {
      const last = [...arr].sort(byDate)[0];
      return `
        <a class="wa-card wa-cat" style="--tone:${categoryTone(c)}" href="index.html?cat=${encodeURIComponent(c)}">
          <p class="wa-cat-name">${esc(c)}<span>${arr.length} post${arr.length === 1 ? '' : 's'}</span></p>
          <p class="wa-cat-last"><span>Latest:</span> ${esc(last.title)}</p>
        </a>`;
    }).join('');
    const lastRepos = [...repos].sort(byDate).slice(0, 3);
    add('research', 'Research', `
      <div class="wa-research">
        <div>
          ${head('Research', 'Malware & tooling', "Internal aspects of malware, evasion and attack techniques that I'm noting down as I learn about them, as well as tools I come across that I find interesting.")}
          <div class="wa-cta wa-cta-left">
            <a class="wa-btn wa-btn-primary" href="index.html">Read the blog ${icon('arrow', 14)}</a>
            <a class="wa-btn" href="github.html">Browse the code</a>
          </div>
        </div>
        <div class="wa-grid wa-grid-2">${catCards}</div>
      </div>
      ${lastRepos.length ? `
        <p class="wa-list-label">Latest repositories</p>
        <div class="wa-grid wa-grid-3">${lastRepos.map(r => `
          <a class="wa-card wa-repo" style="--tone:${categoryTone(r.category)}" href="github.html?repo=${encodeURIComponent(r.id)}">
            <p class="wa-meta">${r.lang ? `<span class="wa-lang">${esc(r.lang)}</span>` : ''}${r.date ? `${esc(r.date)}` : ''}</p>
            <h3>${esc(r.name)}</h3>
            <p class="wa-repo-desc">${esc(r.desc || '')}</p>
          </a>`).join('')}
        </div>` : ''}`);
  }

  // ═════════ CONTACT ═════════
  const discord = links.find(l => /discord/i.test(l.label));
  add('contact', 'Contact', `
    <div class="wa-contact">
      ${head('Contact', 'Let’s talk hacking', 'Questions about a writeup, a technique or a tool? Want to learn together? Come say hi.')}
      ${discord ? `
        <div class="wa-copy">
          <code>${esc(discord.url.replace(/^https?:\/\//, ''))}</code>
          <button type="button" data-copy="${esc(discord.url)}">${icon('copy', 13)} Copy</button>
        </div>` : ''}
    </div>`);

  // ═════════ ASSEMBLE ═════════
  root.innerHTML = `
    ${hero}
    ${statsHtml}
    ${sections.map(s => `<section class="wa-section" id="${s.id}">${s.html}</section>`).join('')}`;
  loadToolIcons(root);
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const nums = root.querySelectorAll('.wa-num[data-count]');
  if (!reduced && 'IntersectionObserver' in window) {
    nums.forEach(n => n.textContent = '0' + n.dataset.suffix);
    const io = new IntersectionObserver(entries => entries.forEach(e => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      const el = e.target, end = +el.dataset.count, t0 = performance.now(), dur = 1100;
      const tick = now => {
        const k = Math.min(1, (now - t0) / dur);
        el.textContent = Math.round(end * (1 - Math.pow(1 - k, 3))) + el.dataset.suffix;
        if (k < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }), { threshold: 0.4 });
    nums.forEach(n => io.observe(n));
  }

  root.querySelectorAll('[data-copy]').forEach(btn => btn.addEventListener('click', () => {
    if (!navigator.clipboard) return;
    navigator.clipboard.writeText(btn.dataset.copy).then(() => {
      const svg = btn.querySelector('svg');
      if (!btn._icon) btn._icon = svg.outerHTML;
      clearTimeout(btn._t);
      svg.outerHTML = icon('check', 13);
      btn.classList.add('done');
      btn._t = setTimeout(() => { btn.querySelector('svg').outerHTML = btn._icon; btn.classList.remove('done'); }, 1400);
    });
  }));

  root.querySelectorAll('.wa-chip-more').forEach(b => b.addEventListener('click', () => {
    const open = b.closest('.wa-chips').classList.toggle('open');
    b.setAttribute('aria-expanded', open);
    b.textContent = open ? 'show less' : b.dataset.more;
  }));

  const chain = root.querySelector('.wa-phases');
  if (chain) {
    const steps = [...chain.querySelectorAll('.wa-phase')];
    let ticking = false;
    const update = () => {
      ticking = false;
      const mark = window.innerHeight * 0.6;
      const r = chain.getBoundingClientRect();
      chain.style.setProperty('--p', Math.max(0, Math.min(1, (mark - r.top) / r.height)).toFixed(3));
      steps.forEach(li => {
        const n = li.querySelector('.wa-phase-n').getBoundingClientRect();
        li.classList.toggle('on', n.top + n.height / 2 <= mark);
      });
    };
    const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    update();
  }

  initReveal(root.querySelectorAll('.wa-head, .wa-card, .wa-phase, .wa-prose, .wa-stat'), 0.08, 6);
})();
