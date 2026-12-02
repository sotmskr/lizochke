// Собирает журнал для просмотра: journal.html (один файл) и папку site для хостинга. Запуск: node build.js
// Фото и тексты лежат в src/content.json.
const fs = require('fs');
const path = require('path');
const here = (...p) => path.join(__dirname, ...p);
const read = (...p) => fs.readFileSync(here(...p), 'utf8').replace(/\r\n/g, '\n');

/* движок перелистывания дорабатывается под редактор */
let book = read('src', 'book.js');
const sub = (a, b) => {
  if (!book.includes(a)) throw new Error('book.js изменился, не найдено: ' + a);
  book = book.replace(a, () => b);
};
sub("el.innerHTML = p.html;", "window.Store.items(i).forEach(({ id, spec }) => el.appendChild(window.Store.build(i, id, spec)));");
const from = book.indexOf('  /* ---------- фотографии из папки photos');
const to = book.indexOf('  /* ---------- состояние');
book = book.slice(0, from) + `  /* ---------- подгон длинных текстов ---------- */
  function fit(el) {
    if (!el.classList.contains('text') || el.hidden || !el.isConnected || el.classList.contains('news')) return;
    const c = el.querySelector('.content');
    if (c === document.activeElement) return;
    const box = (window.Store.state.boxes[el.dataset.id] || {});
    c.style.fontSize = box.fs ? box.fs + 'px' : '';
    if (box.fs) return; // размер выбран вручную
    let size = parseFloat(getComputedStyle(c).fontSize);
    while (size > 9 && (c.scrollHeight > c.clientHeight + 2 || c.scrollWidth > c.clientWidth + 2)) c.style.fontSize = --size + 'px';
  }

` + book.slice(to);
sub("if (e.button !== 0 || !e.isPrimary || e.target.closest('a')) return;", "if (e.button !== 0 || !e.isPrimary || document.body.classList.contains('editing')) return;");
sub("  function updateUi() {", "  function updateUi() {\n    if (window.onBookRender) window.onBookRender();");
sub("if (e.button !== 0 || !e.isPrimary || document.body.classList.contains('editing')) return;", "if (e.button !== 0 || !e.isPrimary || document.body.classList.contains('editing') || e.target.closest('.video-sound')) return;");
sub("if (e.altKey || e.ctrlKey || e.metaKey) return;", "if (e.altKey || e.ctrlKey || e.metaKey || e.target.isContentEditable) return;");
const tail = book.indexOf('  /* тексты подгоняются на скрытой полке');
book = book.slice(0, tail) + `  function refit() {
    const parked = nodes.map((n) => n.parentNode);
    nodes.forEach((n) => store.appendChild(n));
    nodes.forEach((n) => n.querySelectorAll('.el.text').forEach(fit));
    nodes.forEach((n, i) => parked[i].appendChild(n));
  }
  /* видео играет только на открытой странице; тексты и жесты это не трогает */
  window.onBookRender = () => document.querySelectorAll('video').forEach((v) => {
    const open = v.closest('.slot') || v.closest('#leaf:not([hidden])');
    if (open && v.paused) v.play().catch(() => {});
    else if (!open && !v.paused) v.pause();
  });
  window.onBookRender();
  window.Book = { nodes, fit, refit, scale: () => scale, shown: () => views[index].filter((v) => v != null) };
  refit();
  if (document.fonts) { document.fonts.ready.then(refit); document.fonts.addEventListener('loadingdone', refit); }
})();
`;
const fonts = 'https://fonts.googleapis.com/css2?family=Bodoni+Moda:opsz,wght@6..96,400;6..96,600;6..96,800&family=Cormorant+Garamond:ital,wght@1,500;1,600&family=Golos+Text:wght@400;600;700;800&family=Great+Vibes&family=Oranienbaum&family=Oswald:wght@700&family=PT+Mono&family=PT+Serif&family=Playfair+Display:ital,wght@0,400;0,700;0,800;1,400&display=swap';

const shell = `<div id="app">
  <main id="stage">
    <div id="book">
      <div class="slot left" id="slot-left"></div>
      <div class="slot right" id="slot-right"></div>
      <div id="leaf" hidden><div class="face front" id="leaf-front"></div><div class="face back" id="leaf-back"></div></div>
    </div>
  </main>
  <nav class="bar" aria-label="Управление журналом">
    <button type="button" id="prev" aria-label="Предыдущая страница"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
    <output id="counter" aria-live="polite"></output>
    <button type="button" id="next" aria-label="Следующая страница"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>
    <button type="button" id="sound" aria-pressed="true"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10v4h4l5 4V6l-5 4H4z"/><path class="on" d="M16 9a4 4 0 010 6M18.500 6.500a8 8 0 010 11"/><path class="off" d="M16 9l6 6M22 9l-6 6"/></svg><span class="sr">Звук</span></button>
  </nav>
  <div id="store" aria-hidden="true" inert></div>
</div>`;

/* фото, видео и карта неба вшиваются в сам журнал */
const data = (file, type) => `data:${type};base64,` + fs.readFileSync(here('assets', file)).toString('base64');
const assets = {
  selfie: data('selfie.jpg', 'image/jpeg'),
  art: data('ty-avtor.png', 'image/png'),
  devochka: data('devochka.png', 'image/png'),
  tvorec: data('tvorec.jpg', 'image/jpeg'),
  video: data('video.mov', 'video/mp4'),
  sky: read('assets', 'sky.svg'),
  flip: data('flip.mp3', 'audio/mpeg')
};

const scripts = [
  'window.ASSETS = ' + JSON.stringify(assets).replace(/</g, '\\u003c') + ';',
  read('src', 'decor.js'),
  read('src', 'pages.js'),
  read('src', 'render.js'),
  read('src', 'sound.js'),
  book
];
scripts.forEach((s, i) => { if (/<\/script/i.test(s)) throw new Error('закрывающий тег внутри скрипта ' + i); });

const html = `<!doctype html>
<html lang="ru" data-theme="calm">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex, nofollow">
<title>Журнал ко дню рождения</title>
<link href="${fonts.replace(/&/g, '&amp;')}" rel="stylesheet">
<style>
${read('src', 'style.css')}
</style>
</head>
<body data-view>
${shell}
<script type="application/json" id="saved">${read('src', 'content.json').replace(/</g, '\\u003c')}</script>
${scripts.map((s) => `<script data-app>\n${s}\n</script>`).join('\n')}
</body>
</html>
`;
fs.writeFileSync(here('journal.html'), html);
console.log('journal.html', Math.round(html.length / 1024), 'КБ');

/* сайт: видео отдельным файлом, так оно надёжно играет на телефонах */
fs.mkdirSync(here('site'), { recursive: true });
const embedded = '"video":' + JSON.stringify(assets.video);
if (!html.includes(embedded)) throw new Error('видео не найдено в сборке');
const page = html.replace(embedded, () => '"video":"video.mp4"');
fs.copyFileSync(here('assets', 'video.mov'), here('site', 'video.mp4'));
fs.writeFileSync(here('site', 'index.html'), page);
console.log('site/index.html', Math.round(page.length / 1024), 'КБ + video.mp4');
