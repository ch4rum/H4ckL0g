// main.js - Logic for index.html
// Depends on: utils.js · posts.js · writeups.js · githubs.js · github.js

// The `$ ...` prompt line is typed by initTypingPrompt() in utils.js.

// ═══════════════════════════════════════════════════════════════
// POSTS
// ═══════════════════════════════════════════════════════════════
if (typeof POSTS !== 'undefined') {
  const postFilterBar  = document.getElementById('post-filter-bar');
  const postsGrid      = document.getElementById('posts-grid');
  const noResultsPosts = document.getElementById('no-results-posts');
  const postCount      = document.getElementById('post-count');

  if (postFilterBar) {
    ['all', ...new Set(POSTS.map(p => p.category))].forEach(cat => {
      const btn = document.createElement('button');
      btn.className      = 'filter-btn';
      btn.dataset.filter = cat;
      if (cat !== 'all') btn.style.setProperty('--tone', categoryTone(cat));
      btn.textContent    = cat === 'all' ? 'All' : cat;
      postFilterBar.insertBefore(btn, postFilterBar.querySelector('.filter-profile'));
    });
  }

  // ?cat=<category> opens the home already filtered (used by whoami → Research)
  const CATS      = new Set(POSTS.map(p => p.category));
  const linkedCat = new URLSearchParams(location.search).get('cat');
  let currentPostFilter = CATS.has(linkedCat) ? linkedCat : 'all', currentPostPage = 1;
  const POSTS_PER_PAGE  = 9;
  const POST_SERIALS    = buildSerials(POSTS);
  const postsPagination  = document.getElementById('posts-pagination');

  function renderPostsPage() {
    const filtered   = currentPostFilter === 'all' ? POSTS : POSTS.filter(p => p.category === currentPostFilter);
    const totalPages = Math.max(1, Math.ceil(filtered.length / POSTS_PER_PAGE));
    const pagePosts  = filtered.slice((currentPostPage - 1) * POSTS_PER_PAGE, currentPostPage * POSTS_PER_PAGE);

    if (postCount)      postCount.textContent = `(${filtered.length})`;
    if (postsGrid)      postsGrid.innerHTML = '';
    if (noResultsPosts) noResultsPosts.style.display = filtered.length === 0 ? 'block' : 'none';

    pagePosts.forEach((post, i) => {
      const card = document.createElement('a');
      card.href  = `post.html?id=${post.id}`;
      card.className = 'card';
      card.dataset.cat = post.category;
      card.style.setProperty('--tone', categoryTone(post.category));
      card.style.animationDelay = `${i * 0.08}s`;
      card.innerHTML = `
        <div class="card-img"><img src="${post.image}" alt="${post.title}" loading="lazy"/></div>
        <div class="card-body">
          <span class="card-tag">${post.category}</span>
          <span class="card-index">${hexIndex(POST_SERIALS.get(post.id))}</span>
          <h2 class="card-title">${post.title}</h2>
          <p class="card-excerpt">${post.excerpt}</p>
          <div class="card-meta"><span>📅 ${post.date}</span><span>⏱ ${post.reading}</span></div>
        </div>`;
      postsGrid.appendChild(card);
    });
    initReveal(postsGrid.children, 0.08, 3);

    buildPagination(postsPagination, currentPostPage, totalPages, page => {
      currentPostPage = page;
      renderPostsPage();
      postsGrid.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  if (postFilterBar) {
    postFilterBar.addEventListener('click', e => {
      const btn = e.target.closest('.filter-btn');
      if (!btn) return;
      postFilterBar.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentPostFilter = btn.dataset.filter;
      currentPostPage   = 1;
      const url = new URL(location.href);
      if (currentPostFilter === 'all') url.searchParams.delete('cat');
      else url.searchParams.set('cat', currentPostFilter);
      history.replaceState(null, '', url);
      renderPostsPage();
    });
  }

  postFilterBar?.querySelector(`.filter-btn[data-filter="${CSS.escape(currentPostFilter)}"]`)?.classList.add('active');
  renderPostsPage();
  if (currentPostFilter !== 'all' && postFilterBar) {
    requestAnimationFrame(() => postFilterBar.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }
}

// ── RANDOM HERO IMAGE FROM POSTS ──────────────────────────────
function initRandomHeroImage() {
  const heroImageDiv = document.getElementById('random-hero-image');
  const heroImg      = document.getElementById('random-post-img');
  const heroTag      = document.querySelector('.hero-post-tag');
  const heroTitle    = document.querySelector('.hero-post-title');

  if (!heroImageDiv || !heroImg) return;

  if (typeof POSTS === 'undefined' || POSTS.length === 0) {
    setTimeout(initRandomHeroImage, 100);
    return;
  }

  let currentIndex = 0;
  let interval     = null;
  const imgs  = [heroImg, document.getElementById('random-post-img-b')].filter(Boolean);
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let front = 0, swapping = false;

  function writeText(post) {
    if (heroTag)   heroTag.textContent   = post.category;
    if (heroTitle) heroTitle.textContent = post.title;
    const backImg     = document.getElementById('random-post-img-back');
    const backTag     = document.getElementById('hero-back-tag');
    const backTitle   = document.getElementById('hero-back-title');
    const backExcerpt = document.getElementById('hero-back-excerpt');
    if (backImg)     { backImg.src = post.image; backImg.alt = post.title; }
    if (backTag)     backTag.textContent     = post.category;
    if (backTitle)   backTitle.textContent   = post.title;
    if (backExcerpt) backExcerpt.textContent = post.excerpt;
    heroImageDiv.dataset.postId = post.id;
    if (typeof categoryTone === 'function') heroImageDiv.style.setProperty('--tone', categoryTone(post.category));
  }

  function writePost(post) {
    imgs[front].src = post.image;
    imgs[front].alt = post.title;
    writeText(post);
  }

  function swapTo(post) {
    if (imgs.length < 2 || still) return writePost(post);
    if (swapping) return;
    swapping = true;
    const next = imgs[1 - front], cur = imgs[front];
    const go = () => {
      next.alt = post.title; next.removeAttribute('aria-hidden'); cur.setAttribute('aria-hidden', 'true'); cur.alt = '';
      heroImageDiv.classList.remove('is-swapping'); void heroImageDiv.offsetWidth;
      heroImageDiv.classList.add('is-swapping');
      next.classList.add('is-on'); cur.classList.remove('is-on');
      setTimeout(() => writeText(post), 380);
      setTimeout(() => { front = 1 - front; swapping = false; heroImageDiv.classList.remove('is-swapping'); }, 1300);
    };
    next.onload = go; next.onerror = () => { swapping = false; };
    next.src = post.image;
    if (next.complete && next.naturalWidth) { next.onload = null; go(); }
  }

  function nextPost() {
    let newIndex;
    do {
      newIndex = Math.floor(Math.random() * POSTS.length);
    } while (POSTS.length > 1 && newIndex === currentIndex);
    currentIndex = newIndex;
    swapTo(POSTS[currentIndex]);
  }

  heroImageDiv.addEventListener('mouseenter', () => {
    clearInterval(interval);
    interval = null;
    heroImageDiv.classList.add('is-flipped');
  });

  heroImageDiv.addEventListener('mouseleave', () => {
    heroImageDiv.classList.remove('is-flipped');
    clearInterval(interval);
    interval = setInterval(nextPost, 6500);
  });

  heroImageDiv.addEventListener('click', function () {
    const postId = this.dataset.postId;
    if (postId) window.location.href = `post.html?id=${postId}`;
  });

  writePost(POSTS[0]);
  interval = setInterval(nextPost, 6500);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initRandomHeroImage);
} else {
  initRandomHeroImage();
}

// ── HERO TILT — light 3D tilt on the featured-post card ──
(function initHeroTilt() {
  const hero = document.querySelector('.hero');
  if (!hero) return;
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const stage = document.querySelector('.hero-flip-stage');
  if (!stage || still) return;
  hero.addEventListener('mousemove', e => {
    const r = stage.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width - .5) * 6;
    const y = -((e.clientY - r.top) / r.height - .5) * 6;
    stage.style.transform = `perspective(1000px) rotateY(${x}deg) rotateX(${y}deg)`;
  });
  hero.addEventListener('mouseleave', () => { stage.style.transform = ''; });
})();
