/* ==========================================================================
   MANTENIMIENTO TOTAL — script.js
   Vanilla JS, sin librerías externas. Un único motor de scroll (rAF, pasivo).
   ========================================================================== */

/* Única fuente del número de WhatsApp (formato internacional sin "+").
   Si queda vacío, el botón flotante y el envío del formulario se ocultan. */
const WHATSAPP_NUMBER = '528331555040';

(function () {
  'use strict';
  window.__mtOk = true; // avisa al script en línea del <head> que el JS arrancó

  const d = document;
  const root = d.documentElement;
  const $ = (s, c = d) => c.querySelector(s);
  const $$ = (s, c = d) => Array.from(c.querySelectorAll(s));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => t * t * (3 - 2 * t);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
  let vw = innerWidth, vh = innerHeight;
  const hooks = [];        // funciones que corren en cada cuadro de scroll
  const resizers = [];     // funciones que corren al cambiar tamaño

  /* ---------- Motor de scroll ---------- */
  let ticking = false;
  function runHooks() { ticking = false; for (const f of hooks) { try { f(); } catch (e) { /* un efecto no rompe a los demás */ } } }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(runHooks); } }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', () => {
    vw = innerWidth; vh = innerHeight;
    for (const f of resizers) { try { f(); } catch (e) {} }
    onScroll();
  });

  /* ---------- Listo (activa la entrada del hero) ---------- */
  let isReady = false;
  function ready() { if (isReady) return; isReady = true; root.classList.add('is-ready'); onScroll(); }
  setTimeout(ready, 2400);
  /* Respaldo: tras 4.5 s el hero queda visible pase lo que pase */
  setTimeout(() => { ready(); root.classList.add('h-done'); }, 4500);

  /* ---------- WhatsApp ---------- */
  const waOK = !!WHATSAPP_NUMBER;
  const waUrl = t => `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(t)}`;
  function initWhatsApp() {
    if (!waOK) { root.classList.add('no-wa'); return; }
    $$('[data-wa]').forEach(a => {
      a.href = waUrl(a.dataset.wa);
      a.target = '_blank';
      a.rel = 'noopener';
    });
    const b = $('#waBubble');
    if (b && !reduce) {
      setTimeout(() => { b.classList.add('show'); setTimeout(() => b.classList.remove('show'), 6000); }, 4000);
    }
  }

  /* ---------- Cargador ---------- */
  function initLoader() {
    const el = $('#loader');
    if (!el) { ready(); return; }
    if (reduce) { el.remove(); ready(); return; }
    const pct = $('#ldPct'), lab = $('#ldLabel'), arc = $('#ldArc');
    const labels = ['Presurizando…', 'Filtrando…', 'Purificando…', 'Cargando energía…'];
    const C = 477.5, dur = 1600, t0 = performance.now();
    let lastL = -1;
    function step(now) {
      const t = clamp((now - t0) / dur);
      const e = 1 - Math.pow(1 - t, 1.8);
      arc.style.strokeDashoffset = (C * (1 - e)).toFixed(1);
      pct.textContent = String(Math.round(e * 100)).padStart(2, '0') + ' %';
      const li = Math.min(3, Math.floor(t * 4));
      if (li !== lastL) { lastL = li; lab.textContent = labels[li]; }
      if (t < 1) requestAnimationFrame(step);
      else {
        setTimeout(() => el.classList.add('open'), 140);
        setTimeout(() => { el.style.display = 'none'; ready(); }, 140 + 760);
      }
    }
    requestAnimationFrame(step);
  }

  /* ---------- División de texto en palabras ---------- */
  function splitWords(rootEl, cls) {
    let n = 0;
    (function walk(node) {
      Array.from(node.childNodes).forEach(ch => {
        if (ch.nodeType === 3) {
          const f = d.createDocumentFragment();
          ch.textContent.split(/(\s+)/).forEach(p => {
            if (!p) return;
            if (/^\s+$/.test(p)) f.appendChild(d.createTextNode(' '));
            else { const s = d.createElement('span'); s.className = cls; s.style.setProperty('--i', n++); s.textContent = p; f.appendChild(s); }
          });
          ch.replaceWith(f);
        } else if (ch.nodeType === 1) walk(ch);
      });
    })(rootEl);
    return n;
  }

  /* ---------- Revelados con respaldo por geometría ---------- */
  function initReveals() {
    const els = $$('[data-reveal]');
    els.forEach(el => {
      if (el.dataset.reveal === 'stagger') Array.from(el.children).forEach((c, i) => c.style.setProperty('--i', i));
    });
    // Catálogo: onda diagonal (retardo = (fila + columna) * 70 ms)
    const grid = $('#catGrid');
    function catDelays() {
      if (!grid) return;
      const cols = Math.max(1, getComputedStyle(grid).gridTemplateColumns.split(' ').length);
      Array.from(grid.children).forEach((li, i) => li.style.setProperty('--d', ((Math.floor(i / cols) + (i % cols)) * 70) + 'ms'));
    }
    catDelays(); resizers.push(catDelays);

    const show = el => el.classList.add('in');
    if (reduce) { els.forEach(show); return; }
    let io = null;
    if ('IntersectionObserver' in window) {
      io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { show(e.target); io.unobserve(e.target); } }), { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
      els.forEach(el => io.observe(el));
    } else els.forEach(show);
    // Respaldo: revela todo lo que ya esté dentro de la ventana
    const sweep = () => {
      els.forEach(el => {
        if (el.classList.contains('in')) return;
        const r = el.getBoundingClientRect();
        if (r.top < vh * 0.96 && r.bottom > 0) show(el);
      });
    };
    hooks.push(sweep);
    resizers.push(sweep);
    setTimeout(sweep, 2000);
    setTimeout(sweep, 4000);
    addEventListener('load', () => setTimeout(sweep, 300));
  }

  /* ---------- Encabezado, menú, navegación activa ---------- */
  function initHeader() {
    const header = $('#siteHeader'), burger = $('#burger'), menu = $('#menu');
    let lastY = scrollY;
    hooks.push(() => {
      const y = scrollY;
      if (!root.classList.contains('menu-open')) {
        if (y > lastY + 6 && y > 220) header.classList.add('hide');
        else if (y < lastY - 4 || y < 120) header.classList.remove('hide');
      }
      lastY = y;
    });
    function setMenu(open) {
      root.classList.toggle('menu-open', open);
      burger.setAttribute('aria-expanded', open);
      burger.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
      menu.setAttribute('aria-hidden', !open);
    }
    burger.addEventListener('click', () => setMenu(!root.classList.contains('menu-open')));
    $$('a', menu).forEach(a => a.addEventListener('click', () => setMenu(false)));
    addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });
    // sección activa
    const links = $$('.nav-main a');
    const targets = links.map(a => $(a.getAttribute('href')));
    hooks.push(() => {
      let idx = -1;
      targets.forEach((t, i) => { if (t && t.getBoundingClientRect().top <= vh * 0.4) idx = i; });
      // si ya pasamos la última sección enlazada, no resaltar
      const last = targets[targets.length - 1];
      if (last && last.getBoundingClientRect().bottom < vh * 0.4) idx = -1;
      links.forEach((a, i) => a.classList.toggle('active', i === idx));
    });
  }

  /* ---------- Tanque / barra de progreso ---------- */
  function initTank() {
    const pctEl = $('#tankPct');
    let last = -1;
    hooks.push(() => {
      const max = d.documentElement.scrollHeight - vh;
      const p = max > 0 ? clamp(scrollY / max) : 0;
      root.style.setProperty('--p', p.toFixed(4));
      const t = Math.round(p * 100);
      if (t !== last && pctEl) { last = t; pctEl.textContent = t + '%'; }
    });
  }

  /* ---------- Rotador de palabra (hero) ---------- */
  function initRotator() {
    const rot = $('[data-rot]');
    if (!rot) return;
    const words = ['bombeo', 'filtración', 'purificación', 'energía solar'];
    rot.setAttribute('aria-label', words.join(', ').replace(/, ([^,]*)$/, ' y $1'));
    rot.textContent = '';
    const items = words.map((w, i) => {
      const s = d.createElement('span');
      s.className = 'rot-i' + (i === 0 ? ' on' : '');
      s.setAttribute('aria-hidden', 'true');
      s.textContent = w;
      rot.appendChild(s);
      return s;
    });
    if (reduce) return;
    let cur = 0;
    setInterval(() => {
      const prev = items[cur];
      cur = (cur + 1) % items.length;
      prev.classList.remove('on'); prev.classList.add('out');
      items[cur].classList.add('on');
      setTimeout(() => {
        prev.style.transition = 'none';
        prev.classList.remove('out');
        void prev.offsetWidth;
        prev.style.transition = '';
      }, 760);
    }, 2400);
  }

  /* ---------- Hero: partículas + sistema orbital ---------- */
  function initHero() {
    const hero = $('#inicio'), cv = $('#heroCanvas'), copy = $('#heroCopy'), wrap = $('#orbitWrap'), tilt = $('#orbitTilt'), tcv = $('#orbitTrails');
    if (!hero) return;
    const ctx = cv.getContext('2d'), tctx = tcv.getContext('2d');
    const small = innerWidth < 700;
    let w = 0, h = 0, dpr = 1, tw = 0, th = 0;
    let bub = [], pho = [];
    let heroOn = true, raf = 0;
    const rnd = (a, b) => a + Math.random() * (b - a);

    function size() {
      dpr = Math.min(devicePixelRatio || 1, 2);
      const r = cv.getBoundingClientRect(); w = r.width; h = r.height;
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      tw = wrap.offsetWidth; th = wrap.offsetHeight;
      tcv.width = Math.round(tw * dpr); tcv.height = Math.round(th * dpr);
      tctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function seed() {
      bub = []; pho = [];
      const nb = small ? 45 : 90, np = small ? 20 : 40;
      for (let i = 0; i < nb; i++) bub.push({ x: rnd(0, w), y: rnd(0, h), r: rnd(1, 4), a: rnd(.15, .5), s: rnd(.2, .8), ph: rnd(0, 6.28), amp: rnd(6, 20) });
      for (let i = 0; i < np; i++) pho.push(newPhoton(true));
    }
    function newPhoton(init) {
      return { x: rnd(w * .55, w * 1.05), y: init ? rnd(-20, h) : rnd(-40, 20), len: rnd(7, 18), v: rnd(.9, 2), a: rnd(.3, .75) };
    }
    function drawParticles(t) {
      ctx.clearRect(0, 0, w, h);
      for (const b of bub) {
        b.y -= b.s; if (b.y < -10) { b.y = h + 10; b.x = rnd(0, w); }
        const x = b.x + Math.sin(t * .0008 + b.ph) * b.amp;
        ctx.beginPath(); ctx.arc(x, b.y, b.r, 0, 6.283);
        ctx.fillStyle = `rgba(92,200,236,${b.a})`; ctx.fill();
        if (b.r > 2.6) { ctx.strokeStyle = `rgba(190,235,255,${b.a * .8})`; ctx.lineWidth = .8; ctx.stroke(); }
      }
      ctx.lineCap = 'round'; ctx.lineWidth = 1.6;
      for (const p of pho) {
        p.x -= p.v * .5; p.y += p.v;
        if (p.y > h + 20 || p.x < -30) Object.assign(p, newPhoton(false));
        ctx.strokeStyle = `rgba(253,185,19,${p.a})`;
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + p.len * .5, p.y - p.len); ctx.stroke();
      }
    }

    // Órbita
    const nodes = $$('.orbit-plane .node', wrap);
    const hist = nodes.map(() => []);
    let mx = 0, my = 0, cx = 0, cy = 0, frame = 0;
    if (fine) addEventListener('pointermove', e => { mx = (e.clientX / vw) * 2 - 1; my = (e.clientY / vh) * 2 - 1; }, { passive: true });

    function drawTrails() {
      tctx.clearRect(0, 0, tw, th);
      const wr = wrap.getBoundingClientRect();
      const sc = tw ? wr.width / tw : 1;
      nodes.forEach((n, i) => {
        const r = n.getBoundingClientRect();
        const x = (r.left + r.width / 2 - wr.left) / sc, y = (r.top + r.height / 2 - wr.top) / sc;
        const hs = hist[i];
        if (frame % 3 === 0) { hs.push({ x, y }); if (hs.length > 6) hs.shift(); }
        const solar = n.dataset.c === 's';
        hs.forEach((p, k) => {
          const f = (k + 1) / (hs.length + 1);
          tctx.beginPath(); tctx.arc(p.x, p.y, 2 + f * 3, 0, 6.283);
          tctx.fillStyle = solar ? `rgba(253,185,19,${f * .45})` : `rgba(92,200,236,${f * .45})`;
          tctx.fill();
        });
      });
    }

    function loop(t) {
      if (!heroOn) { raf = 0; return; }
      drawParticles(t);
      if (fine) { cx += (mx - cx) * .06; cy += (my - cy) * .06; }
      else { cx = Math.sin(t * .0004) * .7; cy = Math.cos(t * .0003) * .5; }
      tilt.style.setProperty('--rx', (-cy * 8).toFixed(2) + 'deg');
      tilt.style.setProperty('--ry', (cx * 8).toFixed(2) + 'deg');
      frame++; drawTrails();
      raf = requestAnimationFrame(loop);
    }
    function start() { if (!raf && heroOn && !reduce) raf = requestAnimationFrame(loop); }

    size(); seed();
    if (reduce) drawParticles(0);
    resizers.push(() => { size(); seed(); if (reduce) drawParticles(0); });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(es => { heroOn = es[0].isIntersecting; if (heroOn) start(); }, { threshold: 0 }).observe(hero);
    }
    start();

    // Scroll: el texto sube y la órbita se encoge y se desvanece (en hijos, no en el observado)
    hooks.push(() => {
      const y = scrollY;
      if (y > vh * 1.2) return;
      const p = clamp(y / vh);
      copy.style.transform = `translate3d(0,${(y * .35).toFixed(1)}px,0)`;
      copy.style.opacity = (1 - p * 1.25).toFixed(3);
      wrap.style.transform = `scale(${(1 - p * .35).toFixed(3)}) translate3d(0,${(y * .15).toFixed(1)}px,0)`;
      wrap.style.opacity = clamp(1 - p * 1.3).toFixed(3);
    });
    // Los nodos hacen scroll a su tarjeta (el ancla ya lo hace; esto cuida el desplazamiento suave)
  }

  /* ---------- Manifiesto ---------- */
  function initManifiesto() {
    const txt = $('#mfText');
    if (!txt) return;
    const n = splitWords(txt, 'mw');
    const words = $$('.mw', txt);
    const drop = $('#mfDrop'), sun = $('#mfSun'), sec = $('#manifiesto');
    const state = new Array(n).fill(-1);
    hooks.push(() => {
      const r = txt.getBoundingClientRect();
      if (r.bottom > -200 && r.top < vh + 200) {
        const p = clamp((vh * .85 - r.top) / (vh * .5 + r.height));
        words.forEach((wd, i) => {
          const t = clamp((p * (n + 4) - i) / 4);
          const q = Math.round(t * 20);
          if (state[i] !== q) {
            state[i] = q;
            wd.style.opacity = (.14 + .86 * t).toFixed(3);
            wd.classList.toggle('on', t >= 1);
          }
        });
      }
      const sr = sec.getBoundingClientRect();
      if (sr.bottom > 0 && sr.top < vh) {
        const c = (sr.top + sr.height / 2 - vh / 2);
        drop.style.translate = `0 ${(c * -.12).toFixed(1)}px`;
        sun.style.translate = `0 ${(c * .16).toFixed(1)}px`;
      }
    });
  }

  /* ---------- Tarjetas apiladas ---------- */
  function initStack() {
    const cards = $$('[data-sol]');
    const mq = matchMedia('(min-width:900px)');
    hooks.push(() => {
      if (!mq.matches) {
        cards.forEach(c => { c.style.transform = ''; $('.sc-shade', c).style.opacity = 0; });
        return;
      }
      const qs = cards.map((c, j) => {
        if (j === 0) return 0;
        const top = 96 + j * 18;
        const r = c.getBoundingClientRect();
        return clamp(1 - (r.top - top) / (r.height * .9));
      });
      cards.forEach((c, i) => {
        let sum = 0;
        for (let j = i + 1; j < cards.length; j++) sum += qs[j];
        c.style.transform = sum > 0.001 ? `scale(${(1 - sum * .035).toFixed(4)})` : '';
        $('.sc-shade', c).style.opacity = Math.min(.55, sum * .2).toFixed(3);
      });
    });
  }

  /* ---------- Proceso: scroll horizontal fijado ---------- */
  function initProceso() {
    const sec = $('#proceso');
    if (!sec) return;
    const track = $('#procTrack'), panels = $$('.panel', track), fill = $('#pipeFill'), drop = $('#procDrop'), vfill = $('#vFill'), word = $('#procWord');
    const nodes = panels.map(p => $('.node', p));
    const mq = matchMedia('(min-width:900px)');
    let pinned = false, W = 0, nx = [];

    function measure() {
      pinned = mq.matches;
      sec.classList.toggle('pinned', pinned);
      if (pinned) {
        track.style.transform = '';
        W = track.offsetWidth;
        sec.style.height = Math.round(W - vw + vh) + 'px';
        nx = panels.map(p => p.offsetLeft + 35);
      } else {
        sec.style.height = '';
        track.style.transform = '';
        W = 0;
      }
    }
    measure();
    resizers.push(measure);
    addEventListener('load', measure);

    hooks.push(() => {
      if (pinned) {
        const r = sec.getBoundingClientRect();
        if (r.bottom < -50 || r.top > vh + 50) return;
        const total = sec.offsetHeight - vh;
        const p = clamp(-r.top / total);
        const x = p * (W - vw);
        track.style.transform = `translate3d(${(-x).toFixed(1)}px,0,0)`;
        if (word) word.style.transform = `translate3d(${(x * .4).toFixed(1)}px,0,0)`;
        const dx = x + vw * .35;
        drop.style.transform = `translate3d(${dx.toFixed(1)}px,0,0)`;
        fill.style.transform = `scaleX(${clamp(dx / W).toFixed(4)})`;
        panels.forEach((pn, i) => {
          const on = dx >= nx[i];
          nodes[i].classList.toggle('activo', on);
          pn.classList.toggle('on', on && (i === panels.length - 1 || dx < nx[i + 1]));
        });
      } else {
        const tr = track.getBoundingClientRect();
        if (tr.bottom < -50 || tr.top > vh + 50) return;
        vfill.style.height = clamp(vh * .65 - tr.top, 0, tr.height - 28) + 'px';
        panels.forEach((pn, i) => {
          const r = nodes[i].getBoundingClientRect();
          const on = r.top < vh * .68;
          nodes[i].classList.toggle('activo', on);
          pn.classList.toggle('on', on);
        });
      }
    });
  }

  /* ---------- Proyectos: paneles que se expanden ---------- */
  function initProyectos() {
    const items = $$('.proj');
    if (!items.length) return;
    let cur = 0, auto = true, visible = false;
    function set(i) {
      cur = i;
      items.forEach((p, k) => {
        p.classList.toggle('active', k === i);
        $('.proj-tab', p).setAttribute('aria-expanded', k === i);
      });
    }
    const stop = () => { auto = false; };
    items.forEach((p, i) => {
      p.addEventListener('click', e => { if (e.target.closest('a,.thumb')) return; stop(); set(i); });
      p.addEventListener('focusin', () => { stop(); set(i); });
      if (fine) p.addEventListener('mouseenter', () => { if (matchMedia('(min-width:900px)').matches) { stop(); set(i); } });
    });
    const list = $('#projList');
    if ('IntersectionObserver' in window) new IntersectionObserver(es => { visible = es[0].isIntersecting; }, { threshold: .08 }).observe(list);
    if (!reduce) setInterval(() => { if (auto && visible) set((cur + 1) % items.length); }, 3000);
  }

  /* ---------- Catálogo: inclinación 3D ---------- */
  function initCatalogo() {
    if (!fine || reduce) return;
    $$('.cat-card').forEach(card => {
      const t = $('.cat-tilt', card), g = $('.glare', card);
      card.addEventListener('pointermove', e => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        t.style.setProperty('--ry', ((x - .5) * 20).toFixed(2) + 'deg');
        t.style.setProperty('--rx', ((.5 - y) * 20).toFixed(2) + 'deg');
        g.style.setProperty('--gx', (x * 100).toFixed(1) + '%');
        g.style.setProperty('--gy', (y * 100).toFixed(1) + '%');
      });
      card.addEventListener('pointerleave', () => { t.style.setProperty('--rx', '0deg'); t.style.setProperty('--ry', '0deg'); });
    });
  }

  /* ---------- Fichas: la imagen se abre al hacer scroll ---------- */
  function initFichas() {
    const sec = $('#fichas');
    if (!sec) return;
    const slides = $$('.slide', sec), dots = $$('#fichasDots i');
    const marcos = slides.map(s => $('.marco', s));
    sec.classList.add('pinned');
    slides.forEach(s => {
      const img = $('img', s);
      const setAr = () => { if (img.naturalWidth) s.style.setProperty('--ar', (img.naturalWidth / img.naturalHeight).toFixed(4)); };
      if (img.complete) setAr(); else img.addEventListener('load', setAr);
      // las imágenes de la sección fijada deben cargar aunque estén "lejos"
      img.loading = 'eager';
    });
    // el --ar se hereda: se aplica al .marco desde la figura
    hooks.push(() => {
      const r = sec.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) return;
      const total = Math.max(1, sec.offsetHeight - vh);
      const p = clamp(-r.top / total);
      const p3 = p * 3;
      slides.forEach((s, i) => {
        const open = ease(clamp((p3 - i) / .7));
        const exit = i < 2 ? ease(clamp((p3 - (i + 1)) / .7)) : 0;
        const vis = clamp((p3 - i + .3) / .3);
        const sc = lerp(.447, 1, open) * lerp(1, .82, exit);
        const ty = lerp(vh * .1, 0, open) - exit * vh * .05;
        const m = marcos[i];
        m.style.transform = `translate3d(0,${ty.toFixed(1)}px,0) scale(${sc.toFixed(4)})`;
        m.style.clipPath = `inset(${lerp(14, 0, open).toFixed(2)}% round ${lerp(28, 12, open).toFixed(1)}px)`;
        m.style.filter = exit > .01 ? `blur(${(exit * 10).toFixed(1)}px)` : 'none';
        m.style.opacity = (vis * (1 - exit * .85)).toFixed(3);
        s.style.zIndex = i + 1;
        s.style.setProperty('--cap', (clamp((open - .7) / .3) * (1 - clamp(exit * 4))).toFixed(3));
        s.style.pointerEvents = open > .5 && exit < .3 ? 'auto' : 'none';
      });
      const idx = Math.min(2, Math.floor(p3 + .3));
      dots.forEach((dt, i) => dt.classList.toggle('on', i === idx));
    });
  }

  /* ---------- Bento: foco de luz ---------- */
  function initBento() {
    if (!fine) return;
    $$('.tile').forEach(t => t.addEventListener('pointermove', e => {
      const r = t.getBoundingClientRect();
      t.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      t.style.setProperty('--my', (e.clientY - r.top) + 'px');
    }));
  }

  /* ---------- FAQ animado ---------- */
  function initFaq() {
    $$('.faq-list details').forEach(det => {
      const sum = $('summary', det);
      sum.addEventListener('click', e => {
        e.preventDefault();
        if (det.classList.contains('is-open')) {
          det.classList.remove('is-open');
          setTimeout(() => { if (!det.classList.contains('is-open')) det.removeAttribute('open'); }, reduce ? 0 : 460);
        } else {
          $$('.faq-list details.is-open').forEach(o => { o.classList.remove('is-open'); setTimeout(() => { if (!o.classList.contains('is-open')) o.removeAttribute('open'); }, 460); });
          det.setAttribute('open', '');
          void det.offsetHeight;
          det.classList.add('is-open');
        }
      });
    });
  }

  /* ---------- Contacto: amanecer + formulario ---------- */
  function initContacto() {
    const sec = $('#contacto'), sun = $('#sunrise');
    hooks.push(() => {
      const r = sec.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) return;
      const p = clamp((vh - r.top) / (vh + r.height * .6));
      sun.style.translate = `0 ${lerp(220, -70, p).toFixed(1)}px`;
    });
    const form = $('#coForm'), err = $('#formErr');
    form.addEventListener('submit', e => {
      e.preventDefault();
      const nombre = form.nombre.value.trim();
      if (!nombre) { err.hidden = false; form.nombre.focus(); return; }
      err.hidden = true;
      if (!waOK) return;
      const needs = $$('input[name=need]:checked', form).map(i => i.value);
      const msg = form.mensaje.value.trim();
      const text = `Hola, soy ${nombre}. Estoy en ${form.zona.value}. Mi proyecto es ${form.tipo.value.toLowerCase()}` +
        (needs.length ? ` y me interesa: ${needs.join(', ')}.` : '.') +
        (msg ? ` ${msg}` : '') + ' Vi su página y quiero una cotización.';
      const win = window.open(waUrl(text), '_blank', 'noopener');
      if (!win) location.href = waUrl(text);
    });
    form.nombre.addEventListener('input', () => { err.hidden = true; });
  }

  /* ---------- Pie: texto gigante que se rellena ---------- */
  function initFooter() {
    const mega = $('#mega');
    if (!mega) return;
    if (!reduce) mega.style.setProperty('--fp', '0%');
    hooks.push(() => {
      const r = mega.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh + 100) return;
      const p = clamp((vh - r.top) / (vh * .75 + r.height * .5));
      mega.style.setProperty('--fp', (p * 118).toFixed(1) + '%');
    });
  }

  /* ---------- Visor ---------- */
  function initVisor() {
    const dlg = $('#visor'), img = $('#visorImg');
    if (!dlg || typeof dlg.showModal !== 'function') return;
    d.addEventListener('click', e => {
      const z = e.target.closest('[data-zoom]');
      if (!z) return;
      const im = $('img', z);
      if (!im) return;
      img.src = im.currentSrc || im.src;
      img.alt = im.alt || 'Hoja de catálogo ampliada';
      dlg.showModal();
      const sc = $('.visor-scroll', dlg); sc.scrollTop = 0; sc.scrollLeft = 0;
    });
    $('#visorX').addEventListener('click', () => dlg.close());
    dlg.addEventListener('click', e => { if (e.target === dlg || e.target.classList.contains('visor-scroll')) dlg.close(); });
  }

  /* ---------- Botones magnéticos y resplandor del cursor ---------- */
  function initPointerFx() {
    if (!fine || reduce) return;
    $$('[data-magnet]').forEach(b => {
      b.addEventListener('pointermove', e => {
        const r = b.getBoundingClientRect();
        const x = clamp((e.clientX - (r.left + r.width / 2)) * .22, -10, 10);
        const y = clamp((e.clientY - (r.top + r.height / 2)) * .3, -10, 10);
        b.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`;
      });
      b.addEventListener('pointerleave', () => { b.style.translate = ''; });
    });
    const g = $('#cursorGlow');
    addEventListener('pointermove', e => {
      g.style.transform = `translate3d(${e.clientX}px,${e.clientY}px,0)`;
      g.classList.toggle('on', !!e.target.closest && !!e.target.closest('.dark'));
    }, { passive: true });
  }

  /* ---------- Arranque ---------- */
  function boot() {
    const h1 = $('.hero [data-split]');
    if (h1) splitWords(h1, 'w');
    initWhatsApp();
    initReveals();
    initHeader();
    initTank();
    initRotator();
    initHero();
    initManifiesto();
    initStack();
    initProceso();
    initProyectos();
    initCatalogo();
    initFichas();
    initBento();
    initFaq();
    initContacto();
    initFooter();
    initVisor();
    initPointerFx();
    initLoader();
    onScroll();
    setTimeout(onScroll, 600);
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', boot); else boot();
})();
