/* ============================================================
   Hack More — SDF & AI Rendering — app.js
   Content loaded from content.json
   ============================================================ */
'use strict';

function buildBox(box) {
  let html = `<div class="box ${box.type || ''}">`;
  if (box.label) html += `<div class="box-label">${box.label}</div>`;
  if (box.title) html += `<div class="box-title">${box.title}</div>`;
  (box.paragraphs || []).forEach(p => { html += `<p>${p}</p>`; });
  (box.math || []).forEach(m => { html += m; });
  (box.paragraphsAfter || []).forEach(p => { html += `<p style="margin-top:.6rem;">${p}</p>`; });
  if (box.code) {
    html += `<div class="fc">
      <div class="fc-hdr">// pseudocodice</div>
      <div class="fc-math">${box.code.join('<br/>')}</div>
    </div>`;
  }
  if (box.linkHref) {
    html += `<a href="${box.linkHref}" target="_blank" rel="noopener" class="box-link">${box.linkLabel || 'Link →'}</a>`;
  }
  html += `</div>`;
  return html;
}

function setText(id, text) {
  const el = document.getElementById(id);
  if (el) el.textContent = text;
}

function injectContent(c) {
  document.title = c.meta.siteTitle;
  setText('c-nav-logo', c.meta.navLogo);

  // Footer
  const ft = document.getElementById('c-footer-text');
  if (ft) ft.innerHTML = `${c.meta.footerText} &middot; <span id="yr"></span>`;
  setText('c-footer-eq', c.meta.footerEq);
  const yr = document.getElementById('yr');
  if (yr) yr.textContent = new Date().getFullYear();

  // § 01 — Hack More & SDF
  const hm = c.hackmore;
  setText('c-hm-num', hm.sectionNum);
  setText('c-hm-title', hm.sectionTitle);
  const hmIntro = document.getElementById('c-hm-intro');
  if (hmIntro) hmIntro.textContent = hm.intro;
  const hmBoxes = document.getElementById('c-hm-boxes');
  if (hmBoxes) hmBoxes.innerHTML = hm.boxes.map(buildBox).join('');

  // § 02 — Proposta
  const pr = c.proposta;
  setText('c-pr-num', pr.sectionNum);
  setText('c-pr-title', pr.sectionTitle);
  const prYt = document.getElementById('c-pr-yt');
  if (prYt && pr.youtubeId) {
    prYt.innerHTML = `<iframe src="https://www.youtube.com/embed/${pr.youtubeId}" 
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" 
      allowfullscreen loading="lazy"></iframe>`;
  }
  const prBoxes = document.getElementById('c-pr-boxes');
  if (prBoxes) prBoxes.innerHTML = pr.boxes.map(buildBox).join('');

  // § 03 — Reply AI
  const ra = c.replyai;
  setText('c-ra-num', ra.sectionNum);
  setText('c-ra-title', ra.sectionTitle);
  const raBox = document.getElementById('c-ra-box');
  if (raBox) raBox.innerHTML = buildBox(ra.box);
  const raYt = document.getElementById('c-ra-yt');
  if (raYt && ra.youtubeId) {
    raYt.innerHTML = `<iframe src="https://www.youtube.com/embed/${ra.youtubeId}" 
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" 
      allowfullscreen loading="lazy"></iframe>`;
  }

  // § 04 — Contact
  const ct = c.contact;
  setText('c-contact-num', ct.sectionNum);
  setText('c-contact-title', ct.sectionTitle);
  const ctLinks = document.getElementById('c-contact-links');
  if (ctLinks) {
    ctLinks.innerHTML = ct.links.map(l =>
      `<a class="contact-pill" href="${l.href}" target="${l.href.startsWith('#') ? '_self' : '_blank'}">
        <span class="cp-icon">${l.icon}</span>
        <span>${l.label}</span>
        <span class="cp-arrow">→</span>
      </a>`
    ).join('');
  }

  // Re-typeset MathJax
  if (window.MathJax) MathJax.typesetPromise();
}

// ─── LOAD + BOOT ──────────────────────────────────────────
fetch('content.json')
  .then(r => r.json())
  .then(c => { injectContent(c); bootApp(c); })
  .catch(err => { console.error('content.json error:', err); bootApp(null); });

function bootApp(content) {

  // ─── FADE OBSERVER ────────────────────────────────────
  const fader = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('vis');
      fader.unobserve(entry.target);
    });
  }, { threshold: 0.12 });
  document.querySelectorAll('.fade').forEach(el => fader.observe(el));

  // ─── NAV ACTIVE LINK ─────────────────────────────────
  const navLinks = document.querySelectorAll('.nav-links a');
  const navObs = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        navLinks.forEach(a => {
          a.style.color = a.getAttribute('href') === '#' + entry.target.id ? 'var(--yellow)' : '';
        });
      }
    });
  }, { threshold: 0.4 });
  document.querySelectorAll('section[id]').forEach(s => navObs.observe(s));

  // ─── SLIDE SLIDER ────────────────────────────────────
  const slidesCount = content && content.hackmore ? content.hackmore.slidesCount : 43;
  loadSliderImages({
    folder: 'slides', ext: 'jpg',
    altPrefix: 'Hack More slide',
    trackId: 'hmSlides', wrapId: 'hmTrack',
    prevId: 'hmPrev', nextId: 'hmNext',
    dotsId: 'hmDots', counterId: 'hmCounter',
    maxProbe: slidesCount + 5
  });

} // end bootApp

// ─── DYNAMIC SLIDER LOADER ──────────────────────────────
function loadSliderImages(config) {
  const {
    folder, ext, altPrefix,
    trackId, wrapId, prevId, nextId, dotsId, counterId,
    startIndex = 1, maxProbe = 50
  } = config;

  const slidesEl = document.getElementById(trackId);
  const dotsEl = document.getElementById(dotsId);
  if (!slidesEl || !dotsEl) return;

  let index = startIndex;
  let loaded = [];

  function probeNext() {
    if (index > startIndex + maxProbe) { build(); return; }
    const num = String(index).padStart(4, '0');
    const src = `${folder}/hackmore_page-${num}.${ext}`;
    const img = new Image();
    img.onload = () => { loaded.push(src); index++; probeNext(); };
    img.onerror = () => { build(); };
    img.src = src;
  }

  function build() {
    if (loaded.length === 0) return;
    slidesEl.innerHTML = loaded.map((src, i) =>
      `<div class="slide"><img src="${src}" alt="${altPrefix} ${i + 1}" draggable="false"/></div>`
    ).join('');
    dotsEl.innerHTML = loaded.map((_, i) =>
      `<span class="sl-dot${i === 0 ? ' active' : ''}" data-idx="${i}"></span>`
    ).join('');
    const counter = document.getElementById(counterId);
    if (counter) counter.textContent = `1 / ${loaded.length}`;
    makeSlider({ trackId, wrapId, prevId, nextId, dotsId, counterId });
  }

  probeNext();
}

// ─── SLIDER FACTORY ─────────────────────────────────────
function makeSlider({ trackId, wrapId, prevId, nextId, dotsId, counterId }) {
  const track = document.getElementById(trackId);
  const wrap = document.getElementById(wrapId);
  const prevBtn = document.getElementById(prevId);
  const nextBtn = document.getElementById(nextId);
  const dotsEl = document.getElementById(dotsId);
  const counter = document.getElementById(counterId);
  if (!track || !wrap) return;

  const slides = track.querySelectorAll('.slide');
  const total = slides.length;
  if (total === 0) return;
  let current = 0;

  function goTo(idx) {
    current = ((idx % total) + total) % total;
    track.style.transform = `translateX(-${current * 100}%)`;
    if (counter) counter.textContent = `${current + 1} / ${total}`;
    if (dotsEl) {
      dotsEl.querySelectorAll('.sl-dot').forEach((d, i) => {
        d.classList.toggle('active', i === current);
      });
    }
  }

  prevBtn && prevBtn.addEventListener('click', () => goTo(current - 1));
  nextBtn && nextBtn.addEventListener('click', () => goTo(current + 1));

  if (dotsEl) {
    dotsEl.querySelectorAll('.sl-dot').forEach(d => {
      d.addEventListener('click', () => goTo(parseInt(d.dataset.idx)));
    });
  }

  // Touch / mouse swipe
  let startX = null;
  let isDragging = false;

  wrap.addEventListener('pointerdown', e => {
    startX = e.clientX; isDragging = false;
    wrap.setPointerCapture(e.pointerId);
  });
  wrap.addEventListener('pointermove', e => {
    if (startX === null) return;
    const dx = e.clientX - startX;
    if (!isDragging && Math.abs(dx) > 6) isDragging = true;
    if (isDragging) {
      track.style.transition = 'none';
      track.style.transform = `translateX(calc(-${current * 100}% + ${dx}px))`;
    }
  });
  wrap.addEventListener('pointerup', e => {
    if (startX === null) return;
    const dx = e.clientX - startX;
    track.style.transition = '';
    if (Math.abs(dx) > 50) { dx < 0 ? goTo(current + 1) : goTo(current - 1); }
    else { goTo(current); }
    startX = null; isDragging = false;
  });
  wrap.addEventListener('pointercancel', () => {
    track.style.transition = ''; goTo(current); startX = null;
  });

  wrap.setAttribute('tabindex', '0');
  wrap.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') goTo(current - 1);
    if (e.key === 'ArrowRight') goTo(current + 1);
  });

  goTo(0);
}
