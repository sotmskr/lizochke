/* Состояние правок и отрисовка элементов. */
(function () {
  const saved = document.getElementById('saved');
  let embedded = null;
  try { embedded = saved ? JSON.parse(saved.textContent) : null; } catch (e) { embedded = null; }

  const empty = () => ({ texts: {}, photos: {}, boxes: {}, added: [], savedAt: 0 });
  const Store = { state: Object.assign(empty(), embedded || {}), empty };

  const esc = (s) => s.replace(/[&<>]/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[m]));
  const rich = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');

  /* стебли с мелкими соцветиями; каждый стебель: начало, изгиб, верхушка */
  function blossoms(stems, seed) {
    let n = seed;
    const rnd = () => (n = (n * 16807) % 2147483647) / 2147483647;
    let lines = '', dots = '';
    for (const [x0, y0, cx, cy, x1, y1] of stems) {
      lines += `<path d="M${x0} ${y0} Q${cx} ${cy} ${x1} ${y1}"/>`;
      for (let i = 0; i < 22; i++) {
        const x = x1 + (rnd() - 0.5) * 30, y = y1 + (rnd() - 0.5) * 24;
        if (i % 4 === 0) lines += `<path d="M${x1} ${y1 + 8} L${x.toFixed(1)} ${y.toFixed(1)}"/>`;
        dots += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(1.4 + rnd() * 2).toFixed(1)}" opacity="${(0.55 + rnd() * 0.45).toFixed(2)}"/>`;
      }
    }
    return `<g fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round">${lines}</g><g fill="currentColor">${dots}</g>`;
  }

  /* рисованные элементы */
  const svg = (vb, body, extra) => `<svg viewBox="${vb}" ${extra || ''} xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${body}</svg>`;
  const ART = {
    barcode: () => window.Decor.barcode(31).replace('<svg ', '<svg preserveAspectRatio="none" '),
    skymap: () => window.ASSETS.sky,
    none: () => '',
    sprig: () => svg('0 0 100 156', blossoms([[50, 152, 44, 96, 50, 20], [47, 104, 26, 78, 18, 52], [47, 82, 70, 62, 80, 34]], 11)),
    bouquet: () => svg('0 0 300 226', blossoms([
      [150, 214, 118, 150, 52, 78], [150, 214, 132, 120, 100, 34], [150, 214, 150, 110, 154, 20],
      [150, 214, 172, 124, 208, 38], [150, 214, 190, 152, 252, 82], [150, 214, 120, 178, 74, 138], [150, 214, 182, 180, 230, 140]
    ], 29) + '<path d="M132 190 Q150 198 168 190 M150 194 L126 222 M150 194 L172 220" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>'),
    flourish: () => svg('0 0 200 22', '<path d="M6 13 C 50 2, 78 20, 100 11 C 122 2, 150 20, 194 8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="100" cy="11" r="3" fill="currentColor"/>'),
    border: () => svg('0 0 556 776', '<rect x="1" y="1" width="554" height="774" fill="none" stroke="currentColor" stroke-width="1"/><rect x="8" y="8" width="540" height="760" fill="none" stroke="currentColor" stroke-width=".5" opacity=".6"/>', 'preserveAspectRatio="none"'),
    spark: () => svg('0 0 40 40', '<path d="M20 0 C22 14 26 18 40 20 C26 22 22 26 20 40 C18 26 14 22 0 20 C14 18 18 14 20 0Z" fill="currentColor"/>'),
    devochka: () => `<img src="${window.ASSETS.devochka}" alt="Эта девочка может всё!" draggable="false">`,
    arrow: () => svg('0 0 90 100', `<g fill="none" stroke="#a30a12" stroke-linecap="round" stroke-linejoin="round">
      <path d="M78 6 C 84 40, 70 66, 44 66 C 30 66, 30 50, 42 50 C 54 51, 52 72, 36 80 C 27 85, 18 87, 8 86" stroke-width="2.6"/>
      <path d="M80 9 C 84 36, 74 58, 56 64" stroke-width="1" opacity=".7"/>
      <path d="M21 75 L7 86 L22 95" stroke-width="2.6"/></g>`),
    tyavtor: () => `<img src="${window.ASSETS.art}" alt="Ты — автор, а не зритель своей жизни" draggable="false">`,
    wave: () => `<div style="color:#8d1520;height:100%">${window.Decor.wave()}</div>`,
    cassette: () => svg('0 0 120 78', `<rect x="2" y="2" width="116" height="74" rx="7" fill="#2a2727" stroke="#fff" stroke-width="3"/>
      <rect x="12" y="10" width="96" height="42" rx="4" fill="#e9e4dc"/><rect x="12" y="10" width="96" height="12" fill="#8d1520"/>
      <rect x="30" y="28" width="60" height="18" rx="9" fill="#2a2727"/><circle cx="41" cy="37" r="6" fill="#e9e4dc"/><circle cx="79" cy="37" r="6" fill="#e9e4dc"/>
      <path d="M28 76 L36 60 H84 L92 76" fill="#151313"/><text x="60" y="19" font-family="sans-serif" font-size="9" font-weight="700" fill="#fff" text-anchor="middle">PLAYLIST</text>`)
  };

  /* все элементы страницы: из макета и добавленные вами */
  Store.items = (pageIndex) => window.PAGES[pageIndex].items
    .map((spec, i) => ({ id: `${window.PAGES[pageIndex].key}.${i + window.PAGES[pageIndex].base}`, spec }))
    .concat(Store.state.added.filter((a) => a.page === window.PAGES[pageIndex].key - 1).map((a) => ({ id: a.id, spec: a.spec })));

  Store.text = (id, spec) => (id in Store.state.texts ? Store.state.texts[id] : spec.text);

  /* фото элемента: ваше, а если не меняли, то заложенное в макет */
  Store.photo = (id, spec) => Store.state.photos[id] || (spec.asset ? { src: window.ASSETS[spec.asset], x: 50, y: 50, z: 1 } : null);

  function paintVideo(el, content, spec) {
    if (content.querySelector('video')) return;
    content.textContent = '';
    const v = document.createElement('video');
    v.src = window.ASSETS[spec.video];
    v.muted = v.loop = v.playsInline = true;
    v.preload = 'auto';
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'video-sound';
    b.textContent = 'Включить звук';
    b.addEventListener('click', () => {
      v.muted = !v.muted;
      b.textContent = v.muted ? 'Включить звук' : 'Выключить звук';
      v.play().catch(() => {});
    });
    content.append(v, b);
  }

  Store.paint = (el, id, spec) => {
    const b = Object.assign({}, spec, Store.state.boxes[id] || {});
    el.style.cssText = `left:${b.x}px;top:${b.y}px;width:${b.w}px;height:${b.h}px;${b.rot ? `transform:rotate(${b.rot}deg);` : ''}${b.z ? `z-index:${b.z};` : ''}`;
    el.hidden = !!b.hidden;
    el.classList.toggle('thin-el', b.h < 40);
    const content = el.querySelector('.content');
    content.style.fontSize = '';
    content.style.color = '';
    if (spec.type === 'text') {
      content.innerHTML = rich(Store.text(id, spec));
      if (b.color) content.style.color = b.color;
    } else if (spec.type === 'shape') {
      if (b.color) content.style.background = b.color;
    } else if (spec.type === 'photo') {
      const p = Store.photo(id, spec);
      el.classList.toggle('filled', !!p);
      el.classList.toggle('movie', !p && !!spec.video);
      if (!p && spec.video) { paintVideo(el, content, spec); return; }
      content.textContent = '';
      if (p) {
        const img = new Image();
        img.alt = '';
        img.draggable = false;
        img.src = p.src;
        img.style.objectPosition = `${p.x}% ${p.y}%`;
        img.style.transformOrigin = `${p.x}% ${p.y}%`;
        img.style.transform = `scale(${p.z})`;
        content.appendChild(img);
      } else {
        content.innerHTML = `<div class="hint"><b>фото</b><span>${esc(spec.hint)}</span></div>`;
      }
    }
  };

  Store.build = (pageIndex, id, spec) => {
    const el = document.createElement('div');
    el.className = `el ${spec.type} ${spec.type === 'art' ? spec.art : ''} ${spec.cls || ''}`;
    el.dataset.id = id;
    const content = document.createElement('div');
    content.className = 'content';
    if (spec.type === 'art') content.innerHTML = ART[spec.art]();
    el.appendChild(content);
    Store.paint(el, id, spec);
    return el;
  };

  window.Store = Store;
})();
