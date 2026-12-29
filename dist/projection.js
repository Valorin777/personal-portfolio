import * as T from './three.module.min.js';
// A clip only decodes while its page is facing the viewer.
export function projection() {
  let current,
    active = false;
  const films = new Map(),
    skip = navigator.connection?.saveData;
  function close() {
    if (!current) return;
    current.video.pause();
    current = null;
    active = false;
  }
  function play(item) {
    if (current === item) return;
    close();
    current = item;
    active = true;
    item.video.play().catch(() => {
      if (current === item) active = false;
    });
  }
  function update(key, un, amount) {
    const url =
      key === 'porsche-911-gt3-rs'
        ? 'assets/plates/gt3.mp4'
        : key === 'rusjet'
          ? 'assets/v5/rusjet-taxi.mp4'
          : null;
    if (!url || !amount || skip) {
      close();
      return;
    }
    if (!films.has(url)) {
      const video = document.createElement('video');
      video.muted = true;
      video.loop = true;
      video.playsInline = true;
      video.preload = 'auto';
      video.src = url;
      const texture = new T.VideoTexture(video);
      texture.colorSpace = T.SRGBColorSpace;
      films.set(url, { video, texture });
    }
    const item = films.get(url);
    play(item);
    if (active && item.video.readyState >= 2) {
      un.movie.value = item.texture;
      un.motion.value = amount;
    }
  }
  return { close, update };
}
