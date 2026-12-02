/* Книга: на широком экране разворот, на узком — по одной странице. */
(function () {
  const W = 600, H = 820;
  const stage = document.getElementById('stage');
  const book = document.getElementById('book');
  const slotL = document.getElementById('slot-left');
  const slotR = document.getElementById('slot-right');
  const leaf = document.getElementById('leaf');
  const front = document.getElementById('leaf-front');
  const back = document.getElementById('leaf-back');
  const prevBtn = document.getElementById('prev');
  const nextBtn = document.getElementById('next');
  const soundBtn = document.getElementById('sound');
  const counter = document.getElementById('counter');
  const store = document.getElementById('store');
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- страницы ---------- */
  const nodes = window.PAGES.map((p, i) => {
    const el = document.createElement('section');
    el.className = `page ${p.cls} ${i % 2 ? 'is-left' : 'is-right'}`;
    el.setAttribute('aria-label', `Страница ${i + 1}: ${p.label}`);
    el.innerHTML = p.html;
    store.appendChild(el);
    return el;
  });

  /* ---------- фотографии из папки photos ---------- */
  const EXT = ['jpg', 'jpeg', 'png', 'webp', 'JPG', 'JPEG', 'PNG'];
  function loadPhoto(target) {
    const id = target.dataset.photo;
    let i = 0;
    const img = new Image();
    img.alt = '';
    img.draggable = false;
    img.onload = () => { target.innerHTML = ''; target.appendChild(img); target.classList.add('filled'); };
    img.onerror = () => { if (++i < EXT.length) img.src = `photos/${id}.${EXT[i]}`; };
    img.src = `photos/${id}.${EXT[0]}`;
  }
  store.querySelectorAll('[data-photo]').forEach(loadPhoto);

  /* ---------- подгон длинных текстов ---------- */
  function fitAll() {
    store.querySelectorAll('[data-fit]').forEach((el) => {
      el.style.fontSize = '';
      let size = parseFloat(getComputedStyle(el).fontSize);
      while (size > 11 && (el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1)) {
        el.style.fontSize = `${--size}px`;
      }
    });
  }

  /* ---------- состояние ---------- */
  let single = false;
  let views = [];
  let index = 0;     // текущий разворот или страница
  let turn = null;   // { from, t } — перелистывание между from и from+1
  let anim = 0;
  let scale = 1;

  function buildViews() {
    if (single) return nodes.map((_, i) => [null, i]);
    const v = [[null, 0]];
    for (let i = 1; i < nodes.length - 1; i += 2) v.push([i, i + 1]);
    v.push([nodes.length - 1, null]);
    return v;
  }

  const currentPage = () => { const v = views[index]; return v[0] != null ? v[0] : v[1]; };

  /* страницы переезжают между слотами, каждая в документе ровно один раз */
  function fill(slot, pageIndex) {
    const want = pageIndex == null ? null : nodes[pageIndex];
    if (slot.firstChild === want && (want || !slot.firstChild)) return;
    while (slot.firstChild) store.appendChild(slot.firstChild);
    if (want) slot.appendChild(want);
    slot.classList.toggle('empty', !want);
  }

  const shiftFor = (v) => (single ? -W / 2 : v[0] == null ? -W / 2 : v[1] == null ? W / 2 : 0);

  function place(shift) {
    book.style.transform = `translate(-50%, -50%) scale(${scale}) translateX(${shift}px)`;
  }

  function render() {
    if (!turn) {
      const [l, r] = views[index];
      leaf.hidden = true;
      fill(front, null); fill(back, null);
      fill(slotL, l); fill(slotR, r);
      slotL.style.setProperty('--cast', 0); slotR.style.setProperty('--cast', 0);
      place(shiftFor(views[index]));
    } else {
      const a = views[turn.from], b = views[turn.from + 1], t = turn.t;
      fill(slotL, single ? null : a[0]);
      fill(slotR, b[1]);
      fill(front, a[1]);
      fill(back, single ? null : b[0]);
      leaf.hidden = false;
      const bend = Math.sin(Math.PI * t);
      leaf.style.transform = `rotateY(${-180 * t}deg)`;
      leaf.style.opacity = single && t > 0.55 ? Math.max(0, 1 - (t - 0.55) / 0.4) : 1;
      leaf.style.setProperty('--bend', bend.toFixed(3));
      slotR.style.setProperty('--cast', (t < 0.5 ? bend : bend * 0.35).toFixed(3));
      slotL.style.setProperty('--cast', (t > 0.5 ? bend : bend * 0.35).toFixed(3));
      place(shiftFor(a) + (shiftFor(b) - shiftFor(a)) * t);
    }
    updateUi();
  }

  function updateUi() {
    const v = views[index];
    const shown = v.filter((x) => x != null).map((x) => x + 1);
    counter.textContent = `${shown.join('–')} из ${nodes.length}`;
    prevBtn.disabled = index === 0 && !turn;
    nextBtn.disabled = index === views.length - 1 && !turn;
  }

  /* ---------- анимация ---------- */
  function animateTo(target) {
    cancelAnimationFrame(anim);
    const start = turn.t;
    const dist = Math.abs(target - start);
    const duration = calm.matches ? 1 : Math.max(180, 820 * dist);
    const t0 = performance.now();
    const finish = () => {
      index = turn.from + (target === 1 ? 1 : 0);
      turn = null;
      render();
    };
    const tick = (now) => {
      const k = Math.min(1, (now - t0) / duration);
      const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      turn.t = start + (target - start) * e;
      if (k < 1) { render(); anim = requestAnimationFrame(tick); } else finish();
    };
    anim = requestAnimationFrame(tick);
  }

  /* незаконченное перелистывание мгновенно доводится до конца */
  function settle() {
    if (!turn) return;
    cancelAnimationFrame(anim);
    index = turn.from + (turn.t >= 0.5 ? 1 : 0);
    if (turn.target != null) index = turn.from + turn.target;
    turn = null;
    render();
  }

  function flip(dir) {
    settle();
    if (dir > 0 ? index >= views.length - 1 : index <= 0) return;
    turn = { from: dir > 0 ? index : index - 1, t: dir > 0 ? 0 : 1, target: dir > 0 ? 1 : 0 };
    render();
    window.PageSound.play();
    animateTo(turn.target);
  }

  /* ---------- жесты: тап и перетаскивание ---------- */
  let drag = null;

  stage.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || !e.isPrimary || e.target.closest('a')) return;
    settle();
    window.PageSound.unlock();
    const r = book.getBoundingClientRect();
    const frac = (e.clientX - r.left) / r.width;
    const onBook = e.clientY >= r.top && e.clientY <= r.bottom && frac >= 0 && frac <= 1;
    drag = { x: e.clientX, y: e.clientY, last: e.clientX, time: e.timeStamp, v: 0, dir: 0, frac, onBook };
    stage.setPointerCapture(e.pointerId);
  });

  stage.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    if (!drag.dir) {
      if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(e.clientY - drag.y)) return;
      const dir = dx < 0 ? 1 : -1;
      if (dir > 0 ? index >= views.length - 1 : index <= 0) return;
      drag.dir = dir;
      turn = { from: dir > 0 ? index : index - 1, t: dir > 0 ? 0 : 1 };
    }
    const span = W * scale * (single ? 0.95 : 1.5);
    const pulled = Math.min(1, Math.max(0, (-dx * drag.dir) / span)); // доля пути в выбранную сторону
    turn.t = drag.dir > 0 ? pulled : 1 - pulled;
    drag.v = (e.clientX - drag.last) / Math.max(1, e.timeStamp - drag.time);
    drag.last = e.clientX;
    drag.time = e.timeStamp;
    render();
  });

  function release(e, cancelled) {
    if (!drag) return;
    const d = drag;
    drag = null;
    if (d.dir) {
      const fling = Math.abs(d.v) > 0.35;
      let target = turn.t > 0.35 ? 1 : 0;
      if (d.dir < 0) target = turn.t < 0.65 ? 0 : 1;
      if (fling) target = d.v < 0 ? 1 : 0;
      if (cancelled) target = d.dir > 0 ? 0 : 1;
      turn.target = target;
      if (target === (d.dir > 0 ? 1 : 0)) window.PageSound.play();
      animateTo(target);
    } else if (!cancelled && d.onBook && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 8) {
      const v = views[index];
      if (!single && v[0] == null) flip(1);
      else if (!single && v[1] == null) flip(-1);
      else flip(d.frac < (single ? 0.3 : 0.5) ? -1 : 1);
    }
  }
  stage.addEventListener('pointerup', (e) => release(e, false));
  stage.addEventListener('pointercancel', (e) => release(e, true));

  /* ---------- кнопки и клавиатура ---------- */
  prevBtn.addEventListener('click', () => flip(-1));
  nextBtn.addEventListener('click', () => flip(1));

  function syncSound() {
    const on = window.PageSound.enabled;
    soundBtn.setAttribute('aria-pressed', String(on));
    soundBtn.querySelector('span').textContent = on ? 'Звук включён' : 'Звук выключен';
  }
  soundBtn.addEventListener('click', () => {
    if (!window.PageSound.toggle()) {
      document.querySelectorAll('video').forEach((v) => { v.muted = true; });
      document.querySelectorAll('.video-sound').forEach((b) => { b.textContent = 'Включить звук'; });
    }
    syncSound();
    window.PageSound.play();
  });
  syncSound();

  document.addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); flip(1); }
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); flip(-1); }
    else if (e.key === 'Home') { settle(); index = 0; render(); }
    else if (e.key === 'End') { settle(); index = views.length - 1; render(); }
  });

  /* ---------- размер ---------- */
  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    const wantSingle = w / h < 1.05;
    if (wantSingle !== single || !views.length) {
      settle();
      const keep = views.length ? currentPage() : 0;
      single = wantSingle;
      views = buildViews();
      index = Math.max(0, views.findIndex((v) => v.includes(keep)));
      book.classList.toggle('single', single);
    }
    const pad = single ? 16 : 40;
    scale = Math.min((w - pad) / (single ? W : W * 2), (h - pad) / H);
    render();
  }

  new ResizeObserver(resize).observe(stage);
  resize();

  /* ссылка вида index.html#6 открывает альбом сразу на шестой странице */
  function openFromHash() {
    const n = parseInt(location.hash.slice(1), 10);
    if (!(n >= 1 && n <= nodes.length)) return;
    settle();
    index = views.findIndex((v) => v.includes(n - 1));
    render();
  }
  window.addEventListener('hashchange', openFromHash);
  openFromHash();

  /* тексты подгоняются на скрытой полке, пока все страницы можно измерить */
  const refit = () => {
    const parked = nodes.map((n) => n.parentNode);
    nodes.forEach((n) => store.appendChild(n));
    fitAll();
    nodes.forEach((n, i) => parked[i].appendChild(n));
  };
  refit();
  if (document.fonts) document.fonts.ready.then(refit);
  if (document.fonts) document.fonts.addEventListener('loadingdone', refit);
})();
