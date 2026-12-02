/* Нарисованные «вырезки»: звёзды, флажки, колпак, торт, шарики, пластинка, карта звёзд. */
(function () {
  const COLORS = { blue: '#1f4e9c', sky: '#4f96d8', red: '#c9252d', green: '#5f9e45', sun: '#f3bd2c', orange: '#ee8a3a', pink: '#ee86ab', white: '#fffdf8', ink: '#1d1b1a' };
  /* сдержанный вариант: молочный, винный, чернильный, песочный */
  const CALM = { blue: '#2b2724', sky: '#8f877b', red: '#8e1f26', green: '#6d6a58', sun: '#b89c6e', orange: '#a65f4a', pink: '#c4968f', white: '#fffdf8', ink: '#1f1c1a' };
  const calm = document.documentElement.dataset.theme === 'calm';
  const c = (n) => (calm ? CALM : COLORS)[n] || n;

  // псевдослучайность с зерном: рисунок одинаковый при каждом открытии
  function rng(seed) {
    let s = seed % 2147483647 || 1;
    return () => (s = (s * 16807) % 2147483647) / 2147483647;
  }

  const svg = (vb, body) => `<svg viewBox="${vb}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">${body}</svg>`;

  function starPath(cx, cy, R, r, n, jitter, seed) {
    const rand = rng(seed || 7);
    let d = '';
    for (let i = 0; i < n * 2; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / n;
      const rad = (i % 2 ? r : R) * (1 + (rand() - 0.5) * (jitter || 0));
      d += (i ? 'L' : 'M') + (cx + Math.cos(a) * rad).toFixed(1) + ' ' + (cy + Math.sin(a) * rad).toFixed(1);
    }
    return d + 'Z';
  }

  // штриховка «мелком» внутри фигуры
  function hatch(seed, w, h, color) {
    const rand = rng(seed);
    let out = '';
    for (let i = -h; i < w; i += 6) {
      out += `<path d="M${i + rand() * 4} ${h} L${i + h + rand() * 6} ${rand() * 6}" stroke="${color}" stroke-width="${2 + rand() * 3}" opacity="${0.18 + rand() * 0.3}" fill="none" stroke-linecap="round"/>`;
    }
    return out;
  }

  let uid = 0;

  const D = {
    star(color) {
      const p = starPath(50, 52, 44, 21, 5, 0.12, 11);
      const id = 'st' + uid++;
      return svg('0 0 100 100', `<defs><clipPath id="${id}"><path d="${p}"/></clipPath></defs>
        <path d="${p}" fill="${c(color)}" stroke="#fffdf8" stroke-width="9" stroke-linejoin="round" paint-order="stroke"/>
        <g clip-path="url(#${id})">${hatch(5, 100, 100, '#fff')}</g>`);
    },

    silverStar() {
      const p = 'M60 8 C66 8 72 38 79 43 C86 48 113 43 112 51 C111 59 88 70 87 77 C86 85 100 108 92 111 C85 114 68 91 60 91 C52 91 33 114 27 109 C20 105 34 83 32 76 C30 69 7 58 9 50 C11 42 38 48 44 42 C51 36 54 8 60 8Z';
      const id = 'sv' + uid++;
      return svg('0 0 120 120', `<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#f7f9fb"/><stop offset=".28" stop-color="#8e969f"/><stop offset=".45" stop-color="#e9edf1"/><stop offset=".62" stop-color="#4d555f"/><stop offset=".8" stop-color="#c9d0d7"/><stop offset="1" stop-color="#6d757e"/></linearGradient></defs>
        <path d="${p}" fill="url(#${id})" stroke="#fffdf8" stroke-width="9" paint-order="stroke"/>
        <path d="M60 24 C64 44 70 52 92 53 M40 60 C48 66 50 78 40 94" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".8"/>`);
    },

    spark(color) {
      return svg('0 0 100 100', `<path d="${starPath(50, 50, 48, 22, 11, 0.3, 4)}" fill="${c(color)}"/>`);
    },

    burst(color) {
      const rand = rng(23);
      let out = '';
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        const r1 = 30 + rand() * 6, r2 = 42 + rand() * 7;
        out += `<path d="M${50 + Math.cos(a) * r1} ${50 + Math.sin(a) * r1}L${50 + Math.cos(a) * r2} ${50 + Math.sin(a) * r2}" stroke="${c(color)}" stroke-width="5" stroke-linecap="round"/>`;
      }
      return svg('0 0 100 100', out);
    },

    dashes(color) {
      return svg('0 0 60 60', `<g stroke="${c(color)}" stroke-width="7" stroke-linecap="round" fill="none"><path d="M6 40 L24 26"/><path d="M18 52 L44 40"/><path d="M4 20 L12 5"/></g>`);
    },

    confetti(seed) {
      const rand = rng(seed || 3);
      const cols = ['red', 'green', 'sun', 'sky', 'orange', 'pink'];
      let out = '';
      for (let i = 0; i < 80; i++) {
        const x = rand() * 400, y = rand() * 400, a = rand() * Math.PI;
        if (Math.abs(x - 200) < 125 && Math.abs(y - 200) < 150) continue; // середину не засыпаем: там лицо
        out += `<path d="M${x} ${y}l${Math.cos(a) * 12} ${Math.sin(a) * 12}" stroke="${c(cols[i % cols.length])}" stroke-width="${4 + rand() * 3}" stroke-linecap="round"/>`;
      }
      return svg('0 0 400 400', out);
    },

    bunting() {
      const cols = ['orange', 'red', 'green', 'orange', 'green', 'red', 'sun', 'green'];
      let flags = '';
      cols.forEach((col, i) => {
        const t = (i + 0.5) / cols.length;
        const x = 10 + t * 480;
        const y = 150 - 135 * t + Math.sin(t * Math.PI) * 34;
        const id = 'fl' + uid++;
        const p = `M-28 -2 L28 -12 L7 48 Z`;
        flags += `<g transform="translate(${x} ${y})"><defs><clipPath id="${id}"><path d="${p}"/></clipPath></defs>
          <path d="${p}" fill="${c(col)}" stroke="#fffdf8" stroke-width="7" stroke-linejoin="round" paint-order="stroke"/>
          <g clip-path="url(#${id})" transform="translate(0 0)"><g transform="translate(-30 -14)">${hatch(i + 2, 60, 64, '#fff')}</g></g></g>`;
      });
      return svg('0 0 500 220', `<path d="M4 154 Q 250 140 496 12" stroke="#fffdf8" stroke-width="7" fill="none"/><path d="M4 154 Q 250 140 496 12" stroke="#8a7a66" stroke-width="1.5" fill="none"/>${flags}`);
    },

    hat() {
      const id = 'ht' + uid++;
      const p = 'M12 108 L52 16 L90 100 Q52 120 12 108Z';
      return svg('0 0 104 126', `<defs><clipPath id="${id}"><path d="${p}"/></clipPath></defs>
        <path d="${p}" fill="${c('sky')}" stroke="#fffdf8" stroke-width="7" paint-order="stroke" stroke-linejoin="round"/>
        <g clip-path="url(#${id})">${hatch(9, 104, 126, '#fff')}${hatch(31, 104, 126, c('blue'))}</g>
        <circle cx="52" cy="14" r="11" fill="${c('blue')}" stroke="#fffdf8" stroke-width="4"/>`);
    },

    cake() {
      let candles = '';
      [52, 72, 92, 112, 132].forEach((x, i) => {
        candles += `<path d="M${x} 62 l${i - 2} -30" stroke="${c(i % 2 ? 'sky' : 'pink')}" stroke-width="7" stroke-linecap="round"/>
          <path d="M${x + i - 2} 10 q 9 12 0 17 q -9 -5 0 -17" fill="${c('sun')}" stroke="${c('orange')}" stroke-width="2"/>`;
      });
      const rand = rng(41);
      let berries = '';
      for (let i = 0; i < 20; i++) berries += `<circle cx="${38 + rand() * 112}" cy="${72 + rand() * 80}" r="${3 + rand() * 4}" fill="${c(['red', 'sky', 'pink'][i % 3])}"/>`;
      return svg('0 0 190 190', `<ellipse cx="95" cy="160" rx="90" ry="22" fill="#e8e6e2" stroke="#fffdf8" stroke-width="6"/>
        ${candles}
        <path d="M44 62 Q95 46 146 62 L148 106 Q95 124 42 106Z" fill="#fbf1e2" stroke="#fffdf8" stroke-width="6" paint-order="stroke"/>
        <path d="M24 108 Q95 128 166 108 L164 154 Q95 180 26 154Z" fill="#f8e7cf" stroke="#fffdf8" stroke-width="6" paint-order="stroke"/>
        <path d="M28 132 Q95 154 162 132 M46 88 Q95 102 144 88" stroke="#c98f3d" stroke-width="7" fill="none" opacity=".75" stroke-linecap="round"/>
        ${berries}`);
    },

    balloons() {
      const b = [[52, 52, 40], [112, 46, 38], [38, 108, 34], [98, 100, 44], [145, 100, 30]];
      let strings = '', balls = '';
      b.forEach(([x, y, r]) => {
        strings += `<path d="M${x} ${y + r} Q ${x - 18} ${y + r + 60} 55 250" stroke="#6b6b6b" stroke-width="1.4" fill="none"/>`;
        balls += `<ellipse cx="${x}" cy="${y}" rx="${r * 0.9}" ry="${r}" fill="#f4f2ee" stroke="#fffdf8" stroke-width="5"/>
          <ellipse cx="${x + r * 0.2}" cy="${y + r * 0.25}" rx="${r * 0.55}" ry="${r * 0.6}" fill="#d9dde0" opacity=".65"/>
          <ellipse cx="${x - r * 0.32}" cy="${y - r * 0.4}" rx="${r * 0.18}" ry="${r * 0.28}" fill="#fff"/>`;
      });
      return svg('0 0 185 256', strings + balls);
    },

    heart(color) {
      return svg('0 0 100 90', `<path d="M50 84 C24 66 5 49 7 29 C9 8 37 1 50 24 C62 0 92 8 93 29 C95 50 74 68 50 84Z" fill="${c(color)}" stroke="#fffdf8" stroke-width="8" paint-order="stroke"/>`);
    },

    flower(color) {
      let petals = '';
      for (let i = 0; i < 6; i++) petals += `<ellipse cx="50" cy="24" rx="14" ry="23" fill="${c(color)}" transform="rotate(${i * 60} 50 50)"/>`;
      return svg('0 0 100 100', `<g stroke="#fffdf8" stroke-width="3">${petals}</g><circle cx="50" cy="50" r="13" fill="${c('sun')}"/>`);
    },

    arrow(color) {
      return svg('0 0 100 50', `<path d="M6 40 C 30 4 62 8 88 22 M74 8 L90 23 L70 30" stroke="${c(color)}" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`);
    },

    underline(color) {
      return svg('0 0 300 20', `<path d="M4 12 C 70 4 150 16 296 6 M20 17 C 110 11 190 15 270 12" stroke="${c(color)}" stroke-width="4" fill="none" stroke-linecap="round"/>`);
    },

    vinyl() {
      let rings = '';
      for (let r = 54; r < 146; r += 7) rings += `<circle cx="150" cy="150" r="${r}" fill="none" stroke="#fff" stroke-opacity=".09"/>`;
      return svg('0 0 300 300', `<circle cx="150" cy="150" r="148" fill="#17151a"/>${rings}<circle cx="150" cy="150" r="46" fill="${c('red')}"/><circle cx="150" cy="150" r="6" fill="#f7f4ec"/>`);
    },

    wave() {
      const rand = rng(77);
      let bars = '';
      for (let i = 0; i < 24; i++) {
        const h = 4 + rand() * 18;
        bars += `<rect x="${i * 5}" y="${12 - h / 2}" width="2.6" height="${h}" rx="1.3" fill="currentColor"/>`;
      }
      return svg('0 0 120 24', bars);
    },

    barcode(seed) {
      const rand = rng(seed || 5);
      let x = 6, bars = '';
      while (x < 114) {
        const w = 1 + Math.floor(rand() * 3);
        bars += `<rect x="${x}" y="6" width="${w}" height="34" fill="#1d1b1a"/>`;
        x += w + 1 + Math.floor(rand() * 3);
      }
      return svg('0 0 120 46', `<rect width="120" height="46" fill="#fff"/>${bars}`);
    },

    // декоративная карта: не астрономически точная
    skymap(seedText) {
      const seed = [...String(seedText)].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) % 100003, 17);
      const rand = rng(seed);
      const R = 190;
      const inside = (max) => {
        const a = rand() * Math.PI * 2, r = Math.sqrt(rand()) * max;
        return [200 + Math.cos(a) * r, 200 + Math.sin(a) * r];
      };
      let dots = '', lines = '';
      for (let i = 0; i < 260; i++) {
        const [x, y] = inside(R - 6);
        dots += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(rand() * 1.5 + 0.3).toFixed(1)}" fill="#fff"/>`;
      }
      for (let k = 0; k < 13; k++) {
        let [x, y] = inside(R - 55);
        let d = `M${x} ${y}`;
        let nodes = `<circle cx="${x}" cy="${y}" r="2.8" fill="#fff"/>`;
        const n = 3 + Math.floor(rand() * 4);
        for (let i = 0; i < n; i++) {
          x += (rand() - 0.5) * 70; y += (rand() - 0.5) * 70;
          const dx = x - 200, dy = y - 200, dist = Math.hypot(dx, dy);
          if (dist > R - 14) { x = 200 + (dx / dist) * (R - 14); y = 200 + (dy / dist) * (R - 14); }
          d += `L${x.toFixed(1)} ${y.toFixed(1)}`;
          nodes += `<circle cx="${x}" cy="${y}" r="2.6" fill="#fff"/>`;
        }
        lines += `<path d="${d}" stroke="${calm ? '#e6dccb' : '#cfe0ff'}" stroke-width=".8" fill="none" opacity=".75"/>${nodes}`;
      }
      let ticks = '';
      for (let i = 0; i < 120; i++) {
        const a = (i / 120) * Math.PI * 2;
        ticks += `<path d="M${200 + Math.cos(a) * 192} ${200 + Math.sin(a) * 192}L${200 + Math.cos(a) * (i % 5 ? 195 : 198)} ${200 + Math.sin(a) * (i % 5 ? 195 : 198)}" stroke="#f7f4ec" stroke-width="1"/>`;
      }
      return svg('0 0 400 400', `<circle cx="200" cy="200" r="199" fill="${calm ? '#1a1715' : '#101a35'}"/>${dots}${lines}<circle cx="200" cy="200" r="${R}" fill="none" stroke="#f7f4ec" stroke-width="1.5"/>${ticks}`);
    }
  };

  window.Decor = D;
})();
