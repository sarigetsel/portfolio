{
  // Videos and screenshots open over the page. Without JavaScript they are plain links.
  const viewer = document.getElementById('viewer');
  const body = document.getElementById('viewer-b');
  const title = document.getElementById('viewer-t');

  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[data-video],a[data-image]');
    if (!link || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    const isVideo = 'video' in link.dataset;
    const el = document.createElement(isVideo ? 'video' : 'img');
    title.textContent = link.dataset.video || link.dataset.image;
    if (isVideo) { el.controls = true; el.playsInline = true; el.autoplay = true; }
    else el.alt = title.textContent;
    el.src = link.href;
    body.replaceChildren(el);
    viewer.showModal();
    refresh();
  });
  document.getElementById('viewer-x').addEventListener('click', () => viewer.close());
  viewer.addEventListener('click', (e) => { if (e.target === viewer) viewer.close(); });
  viewer.addEventListener('close', () => {
    body.querySelector('video')?.pause();
    body.replaceChildren();
    refresh();
  });

  // Silent videos play while they are on screen and stop when they leave it.
  const videos = [...document.querySelectorAll('video[data-auto]')];
  const seen = new Set();
  const stopped = new WeakSet(); // paused by the visitor in the player
  let motion = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  try { const saved = localStorage.getItem('motion'); if (saved) motion = saved === 'on'; } catch { /* storage is blocked */ }

  // Project films try to start with sound. Browsers often block that, and then they start silently.
  const tried = new WeakSet();
  let sound = true;
  try { sound = localStorage.getItem('sound') !== 'off'; } catch { /* storage is blocked */ }
  function start(v) {
    if ('sound' in v.dataset && sound && !tried.has(v)) {
      v.muted = false;
      v.play().then(() => tried.add(v), (err) => {
        if (err.name !== 'NotAllowedError') return;
        tried.add(v);
        v.muted = true;
        v.play().catch(() => {});
      });
    } else v.play().catch(() => {});
  }

  function refresh() {
    for (const v of videos) {
      const play = motion && seen.has(v) && !viewer.open && !stopped.has(v);
      if (play && v.paused) start(v);
      else if (!play && !v.paused) { v.dataset.auto = 'pausing'; v.pause(); }
    }
  }
  for (const v of videos) {
    if (!v.controls) continue;
    v.addEventListener('pause', () => { if (v.dataset.auto !== 'pausing' && !v.seeking) stopped.add(v); v.dataset.auto = ''; });
    v.addEventListener('play', () => stopped.delete(v));
  }
  for (const v of document.querySelectorAll('video[data-sound]')) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'sound';
    const name = () => { b.textContent = v.muted ? 'Turn sound on' : 'Mute'; };
    b.addEventListener('click', () => {
      tried.add(v);
      v.muted = !v.muted;
      try { localStorage.setItem('sound', v.muted ? 'off' : 'on'); } catch { /* storage is blocked */ }
      if (!v.muted && v.paused) v.play().catch(() => {});
    });
    v.addEventListener('volumechange', name);
    name();
    v.after(b);
  }

  // Smaller projects show a still image and play while the mouse is over them.
  for (const v of document.querySelectorAll('video[data-hover]')) {
    const box = v.closest('.shot');
    box.addEventListener('pointerenter', (e) => { if (motion && e.pointerType === 'mouse') v.play().catch(() => {}); });
    box.addEventListener('pointerleave', () => { if (v.currentSrc) { v.pause(); v.load(); } });
  }

  const watch = new IntersectionObserver((list) => {
    for (const x of list) x.isIntersecting ? seen.add(x.target) : seen.delete(x.target);
    refresh();
  }, { threshold: 0.35 });
  videos.forEach((v) => watch.observe(v));

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'motion';
  const label = () => { button.textContent = motion ? 'Pause videos' : 'Play videos'; };
  button.addEventListener('click', () => {
    motion = !motion;
    try { localStorage.setItem('motion', motion ? 'on' : 'off'); } catch { /* storage is blocked */ }
    label();
    refresh();
  });
  label();
  document.querySelector('.top nav').append(button);
}
