/* Звук перелистывания: вырезанный кусок вашей записи, вшит в журнал. */
(function () {
  const VOLUME = 0.7;
  let ctx = null, buffer = null, loading = null, start = 0, current = null;
  let enabled = true;
  try { enabled = localStorage.getItem('journal-sound') !== 'off'; } catch (e) { /* без сохранения */ }

  function ensure() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!ctx) ctx = new AC();
    if (ctx.state === 'suspended') ctx.resume();
    if (!loading) {
      const bin = atob(window.ASSETS.flip.split(',')[1]);
      const bytes = Uint8Array.from(bin, (ch) => ch.charCodeAt(0));
      loading = new Promise((resolve, reject) => ctx.decodeAudioData(bytes.buffer, resolve, reject)).then((decoded) => {
        buffer = decoded;
        /* тишину в начале пропускаем, чтобы шелест совпадал с движением листа */
        const data = decoded.getChannelData(0);
        let i = 0;
        while (i < data.length && Math.abs(data[i]) < 0.02) i++;
        start = i < data.length ? Math.max(0, i / decoded.sampleRate - 0.02) : 0;
      }).catch(() => {});
    }
    return ctx;
  }

  function shoot() {
    if (!buffer) return;
    if (current) { try { current.stop(); } catch (e) { /* уже остановлен */ } }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const gain = ctx.createGain();
    gain.gain.value = VOLUME;
    src.connect(gain).connect(ctx.destination);
    src.start(0, start);
    current = src;
  }

  window.PageSound = {
    unlock() { if (enabled) ensure(); },
    play() {
      if (!enabled || !ensure()) return;
      if (buffer) shoot(); else loading.then(shoot);
    },
    get enabled() { return enabled; },
    toggle() {
      enabled = !enabled;
      try { localStorage.setItem('journal-sound', enabled ? 'on' : 'off'); } catch (e) { /* без сохранения */ }
      return enabled;
    }
  };
})();
