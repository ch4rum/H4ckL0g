// writeup.js - Logic for writeup.html

const urlParams        = new URLSearchParams(window.location.search);
const id               = urlParams.get('id');
const writeupContainer = document.getElementById('writeup-container');
const sectionWriteups  = document.getElementById('section-writeups');

// ── BUILD TOC ON LEFT SIDE ──
function buildTOC(pageTitle, contentSel, backHref) {
  const content = document.querySelector(contentSel);
  if (!content) return;

  const headings = Array.from(content.querySelectorAll('h1,h2,h3'));
  const sidebar = document.getElementById('toc-sidebar');
  if (!sidebar || headings.length === 0) return;

  headings.forEach((h, i) => { if (!h.id) h.id = 'toc-' + i; });

  let html = `
    <div class="toc-header">
      <span class="toc-icon">≡</span>
      <span class="toc-title-label">On This Page</span>
      <span class="toc-progress-pct">0%</span>
    </div>
    <ul class="toc-list">`;

  headings.forEach(h => {
    const level = parseInt(h.tagName[1]);
    const indent = level <= 2 ? '' : 'toc-l3';
    const text = h.textContent.replace(/^[#/]+ */, '').trim();
    html += `<li class="toc-item ${indent}">
      <a href="#${h.id}" class="toc-link">${text}</a>
    </li>`;
  });

  html += `</ul>`;
  sidebar.innerHTML = html;
  sidebar.style.display = 'block';
  markTocTreeEnds(sidebar);
  initReadingProgress();

  initTocSpy(sidebar, headings);
}

// ── ORBIT CIRCLE ──
function initOrbit() {
  const img    = document.getElementById('wu-orbit-img');
  const stats  = document.getElementById('wu-stats-row');
  const circle = document.querySelector('.wu-orbit-circle');

  if (!img || !WRITEUPS) return;

  // Stats
  if (stats) {
    const total  = WRITEUPS.length;
    const pwned  = WRITEUPS.filter(w => !w.locked).length;
    const active = WRITEUPS.filter(w =>  w.locked).length;
    const easy   = WRITEUPS.filter(w => (w.difficulty||'').toLowerCase() === 'easy').length;
    const medium = WRITEUPS.filter(w => (w.difficulty||'').toLowerCase() === 'medium').length;
    const hard   = WRITEUPS.filter(w => (w.difficulty||'').toLowerCase() === 'hard').length;
    const insane = WRITEUPS.filter(w => (w.difficulty||'').toLowerCase() === 'insane').length;

    stats.innerHTML = [
      { label:'TOTAL',  val: total,  color:'var(--neon-cyan)'   },
      { label:'PWNED',  val: pwned,  color:'var(--neon-green)'  },
      { label:'ACTIVE', val: active, color:'var(--neon-pink)'   },
      { label:'EASY',   val: easy,   color:'var(--neon-green)'  },
      { label:'MEDIUM', val: medium, color:'var(--neon-orange)'  },
      { label:'HARD',   val: hard,   color:'var(--neon-pink)'   },
      { label:'INSANE', val: insane, color:'var(--neon-purple)' },
    ].map(s => `
      <div class="wu-orbit-stat">
        <span class="wu-orbit-stat-val" style="color:${s.color}">${s.val}</span>
        <span class="wu-orbit-stat-label">${s.label}</span>
      </div>`).join('');
  }

  const targets = WRITEUPS.filter(w => w.image);
  if (!targets.length) return;
  const box     = document.getElementById('wu-target');
  const readout = document.getElementById('wu-readout');
  const still   = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const GLYPHS  = '!<>-_\\/[]{}=+*^?#01ABCDEF';

  function decode(el, text) {
    if (still) { el.textContent = text; return; }
    let frame = 0;
    const total = 14;
    clearInterval(el._t);
    el._t = setInterval(() => {
      const done = Math.floor(text.length * frame / total);
      el.textContent = text.slice(0, done) +
        Array.from(text.slice(done), c => c === ' ' ? ' ' : GLYPHS[Math.floor(Math.random() * GLYPHS.length)]).join('');
      if (++frame > total) { clearInterval(el._t); el.textContent = text; }
    }, 40);
  }

  if (readout) readout.innerHTML = `
    <p class="wu-ro-head"><span>&gt;</span> target_lock <i class="wu-ro-dot"></i></p>
    <dl>
      <dt>name</dt>  <dd data-k="name"></dd>
      <dt>os</dt>    <dd data-k="os"></dd>
      <dt>level</dt> <dd data-k="level"></dd>
      <dt>status</dt><dd data-k="status"></dd>
      <dt>date</dt>  <dd data-k="date"></dd>
    </dl>
    <p class="wu-ro-foot"><span class="wu-ro-ps1">$</span> <span data-k="cmd"></span><span class="cursor"></span></p>`;
  const field = k => readout && readout.querySelector(`[data-k="${k}"]`);

  let cur = -1;
  function show(i) {
    const w = targets[i];
    cur = i;
    const name = String(w.title).replace(/^[^:]+:\s*/, '');
    if (box) {
      box.style.setProperty('--tone', difficultyTone(w.difficulty));
      box.classList.toggle('is-locked', !!w.locked);
    }
    if (circle) {
      circle.dataset.id     = w.id;
      circle.dataset.locked = w.locked ? '1' : '';
      circle.classList.remove('is-glitch'); void circle.offsetWidth; circle.classList.add('is-glitch');
    }
    img.src = w.image;
    img.alt = name;
    if (readout) {
      decode(field('name'),   name);
      decode(field('os'),     w.os || 'unknown');
      decode(field('level'),  w.difficulty || 'Medium');
      decode(field('status'), w.locked ? 'ACTIVE · encrypted' : 'PWNED · root');
      decode(field('date'),   w.date || '—');
      field('status').className = w.locked ? 'is-active' : 'is-pwned';
      field('cmd').textContent = w.locked ? `gpg -d ${w.id}.md.gpg` : `cat ${w.category}/${w.id}.md`;
    }
  }
  function next() {
    let n;
    do { n = Math.floor(Math.random() * targets.length); } while (targets.length > 1 && n === cur);
    show(n);
  }

  show(0);
  if (circle) circle.addEventListener('click', () => {
    if (circle.dataset.id && circle.dataset.locked !== '1') location.href = `writeup.html?id=${encodeURIComponent(circle.dataset.id)}`;
  });
  let timer = setInterval(next, 4200);
  if (box) {
    box.addEventListener('mouseenter', () => clearInterval(timer));
    box.addEventListener('mouseleave', () => { clearInterval(timer); timer = setInterval(next, 4200); });
  }
}

function relatedWriteups(meta) {
  const tags = new Set(meta.tags || []);
  return pickRelated(WRITEUPS.filter(w => !w.locked), meta, w =>
      (w.tags || []).filter(t => tags.has(t)).length * 2
    + (w.os && w.os === meta.os ? 1 : 0)
    + (w.platform === meta.platform ? 1 : 0))
    .map(w => ({
      href: `writeup.html?id=${w.id}`, img: w.image, title: w.title, date: w.date,
      label: w.difficulty || 'Medium',
      tone: difficultyTone(w.difficulty)
    }));
}

// ── INDIVIDUAL WRITEUP ──
if (id) {
  if (sectionWriteups) sectionWriteups.style.display = 'none';
  if (writeupContainer) writeupContainer.style.display = 'block';

  const meta = WRITEUPS.find(w => w.id === id);

  if (!meta) {
    location.replace(`404.html?from=${encodeURIComponent(location.pathname + location.search)}`);

  } else if (meta.locked) {
    document.title = '🔒 ' + meta.title + ' - H4ckL0g Writeup';
    writeupContainer.innerHTML = `
      <div class="post-header">
        <a href="writeup.html" class="back-link">← Back to writeups</a>
      </div>
      <div class="locked-page" style="--tone:${difficultyTone(meta.difficulty || 'Medium')}">
        <img class="locked-page-bg" src="${escapeHtml(meta.image || '')}" alt=""/>
        ${lockedCardHtml(meta, `<a href="writeup.html" class="locked-modal-close">← back to writeups</a>`)}
      </div>`;
    renderRelatedCarousel(writeupContainer, relatedWriteups(meta), 'Read meanwhile');

  } else {
    document.title = meta.title + ' - H4ckL0g Writeup';
    fetch(`writeups/${meta.category}/${meta.id}.md`)
      .then(res => { if (!res.ok) throw new Error('Not found'); return res.text(); })
      .then(md => {
        updateMetaTags({
          title:       meta.title + ' - H4ckL0g Writeup',
          description: meta.excerpt,
          image:       meta.image,
          url:         `${window.location.origin}${window.location.pathname}?id=${meta.id}`,
          type:        'article'
        });

        writeupContainer.innerHTML = `
          <div class="post-header">
            <a href="writeup.html" class="back-link">← Back to writeups</a>
            <div class="post-hero-row">
              <div class="post-hero-img-wrap">
                <img src="${meta.image}" alt="${meta.title}" class="post-hero-circle"/>
              </div>
              <div class="post-hero-info">
                <span class="post-tag ${meta.category}">${meta.category.toUpperCase()}</span>
                <h1 class="post-title">${meta.title}</h1>
                <div class="post-meta">
                  <span>📅 ${meta.date}</span>
                  <span>🏷️ ${meta.platform || meta.category}</span>
                  <span>⭐ ${meta.difficulty || 'Medium'}</span>
                  ${meta.os ? `<span class="os-badge os-${meta.os.toLowerCase()}">${meta.os}</span>` : ''}
                  <span>✍️ ${meta.author || 'H4ckL0g'}</span>
                </div>
                ${(meta.tags || []).filter(Boolean).length ? `
                <div class="wu-tag-links">
                  ${meta.tags.filter(Boolean).map(t =>
                    `<a class="wu-tag-link" href="writeup.html?tag=${encodeURIComponent(t)}">#${escapeHtml(t)}</a>`).join('')}
                </div>` : ''}
              </div>
            </div>
          </div>
          <div class="post-content" id="writeup-body">${renderMarkdown(md)}</div>
          ${achievementHtml(meta)}`;

        setTimeout(() => {
          document.querySelectorAll('pre code').forEach(b => hljs.highlightElement(b));
          document.getElementById('toc-sidebar')?.style.setProperty('--tone', difficultyTone(meta.difficulty));
          buildTOC(meta.title, '#writeup-body', 'writeup.html');
          addHeadingAnchors(document.getElementById('writeup-body'));
          renderRelatedCarousel(writeupContainer, relatedWriteups(meta));
          initReveal(document.getElementById('writeup-body').querySelectorAll(':scope > h2, :scope > pre, :scope > table, :scope > blockquote, :scope img'), 0.05, 2);
        }, 100);
      })
      .catch(() => {
        writeupContainer.innerHTML = `
          <div class="post-header">
            <a href="writeup.html" class="back-link">← Back to writeups</a>
            <h1 class="post-title">${meta.title}</h1>
            <div class="warning-box">The markdown file for this writeup could not be found.</div>
          </div>`;
      });
  }

} else {
  // ── LIST VIEW ──
  if (writeupContainer) writeupContainer.style.display = 'none';
  if (sectionWriteups)  sectionWriteups.style.display  = 'block';

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initOrbit);
  } else {
    initOrbit();
  }

  const platformSelect   = document.getElementById('wu-platform-select');
  const statusSelect     = document.getElementById('wu-status-select');
  const writeupsList     = document.getElementById('writeups-list');
  const writeupCount     = document.getElementById('writeup-count');
  const osSelect         = document.getElementById('wu-os-select');
  const diffSelect       = document.getElementById('wu-diff-select');
  const tagsDropdown     = document.getElementById('wu-tags-dropdown');
  const tagsToggle       = document.getElementById('wu-tags-toggle');
  const tagsToggleLabel  = document.getElementById('wu-tags-toggle-label');
  const tagsPanel        = document.getElementById('wu-tags-panel');

  const currentFilters = { platform: 'all', status: 'all', os: 'all', difficulty: 'all', tags: new Set() };
  const writeupsPagination = document.getElementById('writeups-pagination');
  const WRITEUPS_PER_PAGE   = 10;
  const WRITEUP_SERIALS     = buildSerials(WRITEUPS);
  let currentWriteupsPage   = 1;

  // Platform dropdown
  if (platformSelect && WRITEUPS) {
    const categories = ['all', ...new Set(WRITEUPS.map(w => w.category))];
    platformSelect.innerHTML = categories.map(cat =>
      `<option value="${cat}">${cat === 'all' ? 'All Platforms' : cat.toUpperCase()}</option>`).join('');
  }

  // Status dropdown (locked = active HTB, unpublished / no locked = pwned, now published)
  if (statusSelect) {
    statusSelect.innerHTML = `
      <option value="all">All Status</option>
      <option value="pwned">Pwned</option>
      <option value="active">Active</option>`;
  }

  // OS dropdown
  if (osSelect && WRITEUPS) {
    const osList = ['all', ...new Set(WRITEUPS.map(w => (w.os || '').trim()).filter(Boolean))];
    osSelect.innerHTML = osList.map(o =>
      `<option value="${o}">${o === 'all' ? 'All OS' : o}</option>`).join('');
  }

  // Difficulty dropdown
  if (diffSelect && WRITEUPS) {
    const diffList = ['all', ...new Set(WRITEUPS.map(w => (w.difficulty || '').trim()).filter(Boolean))];
    diffSelect.innerHTML = diffList.map(d =>
      `<option value="${d}">${d === 'all' ? 'All Difficulty' : d}</option>`).join('');
  }

  // Tags dropdown (multi-select)
  if (tagsPanel && WRITEUPS) {
    const allTags = [...new Set(WRITEUPS.flatMap(w => w.tags || []))].sort();
    if (allTags.length === 0) {
      if (tagsDropdown) tagsDropdown.style.display = 'none';
    } else {
      tagsPanel.innerHTML = allTags.map(tag => `
        <label class="wu-tag-option">
          <input type="checkbox" value="${tag}">
          <span>${tag}</span>
        </label>`).join('');
    }
  }

  // Filters
  function syncFilterLook() {
    [platformSelect, statusSelect, osSelect, diffSelect].forEach(sel => {
      if (!sel) return;
      const btn = sel._btn || sel;
      btn.classList.toggle('is-set', sel.value !== 'all');
      if (sel._label) sel._label.textContent = sel.options[sel.selectedIndex]?.text || '';
      sel._panel?.querySelectorAll('.wu-dd-opt').forEach(o => o.classList.toggle('is-sel', o.dataset.v === sel.value));
    });
    const anySet = [platformSelect, statusSelect, osSelect, diffSelect].some(s => s && s.value !== 'all') || currentFilters.tags.size > 0;
    const resetBtn = document.getElementById('wu-reset');
    if (resetBtn) resetBtn.hidden = !anySet;
    if (diffSelect) (diffSelect._dd || diffSelect).style.setProperty('--tone', diffSelect.value === 'all' ? 'var(--neon-orange)' : difficultyTone(diffSelect.value));
  }
  document.getElementById('wu-filters-wrap')?.addEventListener('change', syncFilterLook);
  setTimeout(syncFilterLook, 0);

  function updateTagsLabel() {
    if (!tagsToggleLabel) return;
    const n = currentFilters.tags.size;
    tagsToggleLabel.textContent = n === 0 ? 'Tags' : `Tags (${n})`;
    if (tagsToggle) tagsToggle.classList.toggle('is-set', n > 0);
    if (typeof syncFilterLook === 'function') syncFilterLook();
  }

  function buildCard(writeup) {
    const card = document.createElement('div');
    card.className = 'writeup-card';
    card.style.setProperty('--tone', difficultyTone(writeup.difficulty));

    const osBadge = writeup.os
      ? `<span class="os-badge os-${writeup.os.toLowerCase()}">${writeup.os}</span>` : '';

    card.innerHTML = `
      <div class="wc-img-wrap">
        <img src="${writeup.image}" alt="${writeup.title}" loading="lazy"
             onerror="this.src='https://placehold.co/80x80/0d1117/00e0ff?text=HTB'"/>
        ${writeup.locked ? '<div class="wc-img-lock">🔒</div>' : ''}
      </div>
      <div class="wc-body">
        <div class="wc-meta-top">
          <span class="repo-badge ${writeup.category}">${writeup.category.toUpperCase()}</span>
          ${osBadge}
          <span class="wc-diff diff-${(writeup.difficulty||'medium').toLowerCase()}">
            ⭐ ${writeup.difficulty || 'Medium'}
          </span>
        </div>
        <div class="wc-title">${writeup.title}</div>
        <div class="wc-excerpt">${writeup.excerpt.substring(0, 130)}…</div>
        <div class="wc-footer">
          <span class="wc-date">📅 ${writeup.date}</span>
          <span class="wc-arrow">${writeup.locked ? '🔒' : '→'}</span>
        </div>
      </div>`;

    card.addEventListener('click', () => {
      if (writeup.locked) showLockedModal(writeup);
      else window.location.href = `writeup.html?id=${writeup.id}`;
    });
    return card;
  }

  function passesFilters(w) {
    if (currentFilters.platform   !== 'all' && w.category !== currentFilters.platform)   return false;
    if (currentFilters.status !== 'all') {
      const isLocked = !!w.locked;
      if (currentFilters.status === 'active' && !isLocked) return false;
      if (currentFilters.status === 'pwned'  &&  isLocked) return false;
    }
    if (currentFilters.os         !== 'all' && (w.os || '') !== currentFilters.os)       return false;
    if (currentFilters.difficulty !== 'all' && (w.difficulty || '') !== currentFilters.difficulty) return false;
    if (currentFilters.tags.size > 0) {
      const wTags  = w.tags || [];
      const hasAny = [...currentFilters.tags].some(t => wTags.includes(t));
      if (!hasAny) return false;
    }
    return true;
  }

  function renderWriteupsList() {
    const filtered   = WRITEUPS.filter(passesFilters);
    const totalPages = Math.max(1, Math.ceil(filtered.length / WRITEUPS_PER_PAGE));
    currentWriteupsPage = Math.min(currentWriteupsPage, totalPages);
    const page = filtered.slice((currentWriteupsPage - 1) * WRITEUPS_PER_PAGE, currentWriteupsPage * WRITEUPS_PER_PAGE);

    if (writeupCount) writeupCount.textContent = `(${filtered.length})`;
    if (writeupsList) writeupsList.innerHTML = '';
    page.forEach((w, i) => {
      if (!writeupsList) return;
      const card = buildCard(w);
      const idx  = document.createElement('span');
      idx.className   = 'card-index';
      idx.textContent = hexIndex(WRITEUP_SERIALS.get(w.id));
      card.appendChild(idx);
      writeupsList.appendChild(card);
    });
    if (writeupsList) initReveal(writeupsList.children, 0.05, 5);

    buildPagination(writeupsPagination, currentWriteupsPage, totalPages, p => {
      currentWriteupsPage = p;
      renderWriteupsList();
      writeupsList.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  if (platformSelect) {
    platformSelect.addEventListener('change', () => {
      currentFilters.platform = platformSelect.value;
      currentWriteupsPage = 1;
      renderWriteupsList();
    });
  }

  if (statusSelect) {
    statusSelect.addEventListener('change', () => {
      currentFilters.status = statusSelect.value;
      currentWriteupsPage = 1;
      renderWriteupsList();
    });
  }

  if (osSelect) {
    osSelect.addEventListener('change', () => {
      currentFilters.os = osSelect.value;
      currentWriteupsPage = 1;
      renderWriteupsList();
    });
  }

  if (diffSelect) {
    diffSelect.addEventListener('change', () => {
      currentFilters.difficulty = diffSelect.value;
      currentWriteupsPage = 1;
      renderWriteupsList();
    });
  }

  if (tagsPanel) {
    tagsPanel.addEventListener('change', e => {
      const cb = e.target.closest('input[type="checkbox"]');
      if (!cb) return;
      if (cb.checked) currentFilters.tags.add(cb.value);
      else currentFilters.tags.delete(cb.value);
      updateTagsLabel();
      currentWriteupsPage = 1;
      renderWriteupsList();
    });
  }

  if (tagsToggle) {
    tagsToggle.addEventListener('click', e => {
      e.stopPropagation();
      tagsDropdown.classList.toggle('open');
    });
  }

  document.addEventListener('click', e => {
    if (tagsDropdown && !tagsDropdown.contains(e.target)) {
      tagsDropdown.classList.remove('open');
    }
  });

  const linkedTag = new URLSearchParams(location.search).get('tag');
  if (linkedTag && tagsPanel) {
    const cb = [...tagsPanel.querySelectorAll('input[type="checkbox"]')].find(c => c.value === linkedTag);
    if (cb) {
      cb.checked = true;
      currentFilters.tags.add(linkedTag);
      updateTagsLabel();
    }
  }

  document.getElementById('wu-reset')?.addEventListener('click', () => {
    [platformSelect, statusSelect, osSelect, diffSelect].forEach(s => { if (s) s.value = 'all'; });
    Object.assign(currentFilters, { platform: 'all', status: 'all', os: 'all', difficulty: 'all' });
    currentFilters.tags.clear();
    tagsPanel?.querySelectorAll('input[type="checkbox"]').forEach(cb => { cb.checked = false; });
    if (new URLSearchParams(location.search).has('tag')) history.replaceState(null, '', location.pathname);
    updateTagsLabel();
    currentWriteupsPage = 1;
    renderWriteupsList();
  });

  enhanceSelects([platformSelect, statusSelect, osSelect, diffSelect], tagsDropdown, syncFilterLook);
  renderWriteupsList();
}

// ── CUSTOM DROPDOWNS ──
function enhanceSelects(selects, tagsDropdown, sync) {
  const TONES = { 'wu-platform-select': 'var(--neon-cyan)', 'wu-status-select': 'var(--neon-green)',
                  'wu-os-select': 'var(--neon-purple)', 'wu-diff-select': 'var(--neon-orange)' };
  const all = [];
  const closeAll = except => {
    all.forEach(d => { if (d !== except) d.classList.remove('open'); });
    if (tagsDropdown && except !== tagsDropdown) tagsDropdown.classList.remove('open');
  };
  selects.filter(Boolean).forEach(sel => {
    const dd = document.createElement('div');
    dd.className = 'wu-dd';
    dd.style.setProperty('--tone', TONES[sel.id] || 'var(--neon-cyan)');
    dd.innerHTML = `
      <button type="button" class="wu-select wu-dd-btn" aria-haspopup="listbox" aria-expanded="false">
        <span class="wu-dd-label"></span><span class="wu-tags-caret">▾</span>
      </button>
      <div class="wu-tags-panel wu-dd-panel" role="listbox">
        ${[...sel.options].map(o => {
          const tone = sel.id === 'wu-diff-select' && o.value !== 'all' ? ` style="--tone:${difficultyTone(o.value)}"` : '';
          return `<button type="button" class="wu-dd-opt" role="option" data-v="${escapeHtml(o.value)}"${tone}>${escapeHtml(o.text)}</button>`;
        }).join('')}
      </div>`;
    sel.parentNode.insertBefore(dd, sel);
    dd.appendChild(sel);
    sel.classList.add('wu-native');
    sel.tabIndex = -1;
    sel.setAttribute('aria-hidden', 'true');
    sel._dd = dd;
    sel._btn = dd.querySelector('.wu-dd-btn');
    sel._label = dd.querySelector('.wu-dd-label');
    sel._panel = dd.querySelector('.wu-dd-panel');
    all.push(dd);

    sel._btn.addEventListener('click', e => {
      e.stopPropagation();
      const open = !dd.classList.contains('open');
      closeAll(dd);
      dd.classList.toggle('open', open);
      sel._btn.setAttribute('aria-expanded', open);
      if (open) (sel._panel.querySelector('.is-sel') || sel._panel.querySelector('.wu-dd-opt'))?.focus();
    });
    sel._panel.addEventListener('click', e => {
      const o = e.target.closest('.wu-dd-opt');
      if (!o) return;
      e.stopPropagation();
      if (sel.value !== o.dataset.v) {
        sel.value = o.dataset.v;
        sel.dispatchEvent(new Event('change', { bubbles: true }));
      }
      dd.classList.remove('open');
      sel._btn.setAttribute('aria-expanded', 'false');
      sel._btn.focus();
    });
    sel._panel.addEventListener('keydown', e => {
      const opts = [...sel._panel.querySelectorAll('.wu-dd-opt')];
      const i = opts.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') { e.preventDefault(); opts[Math.min(i + 1, opts.length - 1)]?.focus(); }
      if (e.key === 'ArrowUp')   { e.preventDefault(); opts[Math.max(i - 1, 0)]?.focus(); }
    });
  });
  tagsDropdown?.querySelector('.wu-tags-toggle')?.addEventListener('click', () => closeAll(tagsDropdown));
  document.addEventListener('click', e => { all.forEach(d => { if (!d.contains(e.target)) d.classList.remove('open'); }); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeAll(); });
  sync();
}

// ── ACHIEVEMENT ──
function achievementHtml(meta) {
  let url;
  try { url = new URL(meta.achievement || ''); } catch { return ''; }
  if (url.protocol !== 'https:') return '';
  const plat = meta.platform || 'the platform';
  const htb  = url.hostname === 'labs.hackthebox.com' && url.pathname.match(/^\/achievement\/machine\/(\d+)\/(\d+)\/?$/);
  const img  = htb ? `https://labs.hackthebox.com/achievement/machine/preview/${htb[1]}/${htb[2]}.png` : '';
  // tracking params (utm_*) are noise in a proof link; share ids stay
  [...url.searchParams.keys()].filter(k => k.startsWith('utm_')).forEach(k => url.searchParams.delete(k));
  return `
    <section class="wu-achievement" style="--tone:${difficultyTone(meta.difficulty)}">
      <p class="wu-achievement-label"><span>&gt;_</span> proof of pwn</p>
      <a class="wu-achievement-card" href="${escapeHtml(url.href)}" target="_blank" rel="noopener noreferrer">
        ${img
          ? `<img src="${img}" alt="${escapeHtml(meta.title)} pwned on ${escapeHtml(plat)}" width="700" height="360" loading="lazy"/>`
          : `<span class="wu-achievement-generic">
              ${meta.image ? `<img class="wu-achievement-logo" src="${escapeHtml(meta.image)}" alt="" width="72" height="72"/>` : ''}
              <span class="wu-achievement-info">
                <strong>${escapeHtml(meta.title)}</strong>
                <span>Completed on ${escapeHtml(plat)}${meta.difficulty ? ` · ${escapeHtml(meta.difficulty)}` : ''}</span>
              </span>
              <span class="wu-achievement-link">Verify on platform ↗</span>
            </span>`}
      </a>
    </section>`;
}

// ── LOCKED MODAL ──
function lockedCardHtml(meta, action) {
  const e    = s => escapeHtml(String(s ?? ''));
  const diff = meta.difficulty || 'Medium';
  const plat = meta.platform || 'HackTheBox';
  return `
    <div class="locked-modal-box" role="dialog" aria-label="${e(meta.title)} is locked" style="--tone:${difficultyTone(diff)}">
      <div class="locked-bar">
        <span class="cmdk-dots"><i></i><i></i><i></i></span>
        <span class="locked-bar-path">~/writeups/${e(meta.category)}/${e(meta.id)}.md</span>
        <span class="locked-bar-tag">LOCKED</span>
      </div>
      <div class="locked-body">
        <div class="locked-modal-img">
          <img src="${e(meta.image)}" alt=""/>
          <span class="locked-scan"></span>
          <svg class="locked-modal-lock" width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/><circle cx="12" cy="16" r="1.2" fill="currentColor"/></svg>
        </div>
        <h3 class="locked-modal-title">${e(meta.title)}</h3>
        <p class="locked-term"><span>$</span> cat ${e(meta.id)}.md<br><em>Permission denied:</em> machine is <strong>active</strong> on ${e(plat)}</p>
        <p class="locked-modal-sub">The writeup goes public the day the machine retires. Platform rules: no spoilers while it is live.</p>
        <div class="locked-modal-badges">
          <span class="repo-badge ${e(meta.category)}">${e(String(meta.category || '').toUpperCase())}</span>
          ${meta.os ? `<span class="os-badge os-${e(meta.os.toLowerCase())}">${e(meta.os)}</span>` : ''}
          <span class="wc-diff diff-${e(diff.toLowerCase())}">⭐ ${e(diff)}</span>
        </div>
        ${action}
      </div>
    </div>`;
}

function showLockedModal(meta) {
  document.getElementById('locked-modal')?.remove();
  const modal = document.createElement('div');
  modal.id        = 'locked-modal';
  modal.className = 'locked-modal-backdrop';
  modal.innerHTML = lockedCardHtml(meta, `<button class="locked-modal-close" id="locked-modal-close-btn">[ ESC ] close</button>`);
  modal.firstElementChild.setAttribute('aria-modal', 'true');
  document.body.appendChild(modal);
  modal.addEventListener('click', e => {
    if (e.target === modal || e.target.id === 'locked-modal-close-btn') modal.remove();
  });
  document.addEventListener('keydown', function esc(e) {
    if (e.key === 'Escape') { modal.remove(); document.removeEventListener('keydown', esc); }
  });
}