/* CivicPulse — pointer effects shared by every page.
   One delegated listener drives the card glow/tilt and magnetic buttons, so
   components stay free of motion bookkeeping. Does nothing for touch input
   or when the visitor prefers reduced motion. */
(function () {
  window.CP = window.CP || {};
  const GLOW = '.dept-card, .rail__step';
  const MAGNET = '.cinema-btn, .finale__actions .btn, .live-demo-copy .btn';
  const finePointer = () => window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const allowed = () => finePointer() && !(CP.prefersReducedMotion && CP.prefersReducedMotion());

  let frame = 0, lastEvent = null, magnet = null;

  function releaseMagnet() {
    if (magnet) { magnet.style.translate = ''; magnet = null; }
  }

  function apply() {
    frame = 0;
    const e = lastEvent;
    if (!e || !(e.target instanceof Element)) return;

    const card = e.target.closest(GLOW);
    if (card) {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      card.style.setProperty('--gx', (x * 100).toFixed(1) + '%');
      card.style.setProperty('--gy', (y * 100).toFixed(1) + '%');
      card.style.setProperty('--rx', ((0.5 - y) * 5).toFixed(2) + 'deg');
      card.style.setProperty('--ry', ((x - 0.5) * 6).toFixed(2) + 'deg');
    }

    const btn = e.target.closest(MAGNET);
    if (btn !== magnet) releaseMagnet();
    if (btn) {
      magnet = btn;
      btn.classList.add('is-magnetic');
      const r = btn.getBoundingClientRect();
      const dx = (e.clientX - (r.left + r.width / 2)) / r.width;
      const dy = (e.clientY - (r.top + r.height / 2)) / r.height;
      btn.style.translate = (dx * 8).toFixed(1) + 'px ' + (dy * 6).toFixed(1) + 'px';
    }
  }

  document.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || !allowed()) return;
    lastEvent = e;
    if (!frame) frame = requestAnimationFrame(apply);
  }, { passive: true });

  document.addEventListener('pointerout', (e) => {
    if (!(e.target instanceof Element)) return;
    const card = e.target.closest(GLOW);
    if (card && !card.contains(e.relatedTarget)) {
      card.style.setProperty('--rx', '0deg');
      card.style.setProperty('--ry', '0deg');
    }
    if (magnet && !magnet.contains(e.relatedTarget)) releaseMagnet();
  }, { passive: true });
})();
