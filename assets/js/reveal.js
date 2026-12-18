/* CivicPulse AI — site-wide motion layer.
   1. Scroll reveal: cards, rows, panels and chips on the inner pages rise into
      place in a short cascade as they scroll into view. Works on whatever React
      renders (a MutationObserver tags new nodes before they paint), using a
      data attribute React never touches.
   2. Nav ink: one underline that glides between nav links on route change.
   Everything is skipped under prefers-reduced-motion. */
(function () {
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
  if (!('IntersectionObserver' in window) || !('MutationObserver' in window)) return;

  const TARGETS = [
    '.metrics > .metric',
    '.chart-panel',
    '.donut-legend__row',
    '.editorial-finding',
    '.wardstrip > *',
    '.filterbar',
    'table.tickets tbody tr',
    '.filing-section',
    '.scenario-row > *',
    '.receipt-wrap',
    '.lookup__chips > *',
    '.dossier',
    '.case-row',
    '.ledger-event',
    '.note-card',
    '.sla-cell',
    '.track-body > .container > .panel',
    '.breach-banner'
  ].join(',');
  const SKIP = '.home-refined, .drawer, .modal, .chat, .toast-stack, [data-rv-skip]';

  const queue = [];
  let flushRaf = 0;
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) { io.unobserve(e.target); queue.push(e.target); }
    });
    if (queue.length && !flushRaf) flushRaf = requestAnimationFrame(flush);
  }, { rootMargin: '0px 0px -6% 0px', threshold: 0.08 });

  /* Reveal everything that became visible in the same frame as one cascade. */
  function flush() {
    flushRaf = 0;
    queue.sort((a, b) => {
      const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
      return (ra.top - rb.top) || (ra.left - rb.left);
    });
    queue.splice(0).forEach((el, i) => {
      el.style.setProperty('--rv-d', Math.min(i, 10) * 55 + 'ms');
      el.setAttribute('data-rv', 'in');
    });
  }

  function onEnd(e) {
    const el = e.target;
    if ((e.animationName === 'rvIn' || e.animationName === 'rvInLite') && el.getAttribute && el.getAttribute('data-rv') === 'in') {
      el.setAttribute('data-rv', 'done');
      el.style.removeProperty('--rv-d');
    }
  }

  function tag(el) {
    if (el.hasAttribute('data-rv') || el.closest(SKIP)) return;
    el.setAttribute('data-rv', '');
    io.observe(el);
  }
  function scan(node) {
    if (!node || node.nodeType !== 1) return;
    if (node.matches(TARGETS)) tag(node);
    node.querySelectorAll(TARGETS).forEach(tag);
  }

  /* ---------------- nav ink ---------------- */
  let ink = null;
  function placeInk(instant) {
    const nav = document.querySelector('.navlinks');
    if (!nav) return;
    if (!ink || !nav.contains(ink)) {
      ink = document.createElement('span');
      ink.className = 'nav-ink';
      ink.setAttribute('aria-hidden', 'true');
      nav.appendChild(ink);
      nav.classList.add('has-ink');
      instant = true;
    }
    const active = nav.querySelector('.navlink.is-active');
    if (!active || active.offsetWidth === 0) { ink.style.opacity = '0'; return; }
    const pad = 14;
    if (instant) ink.style.transition = 'none';
    ink.style.opacity = '1';
    ink.style.width = Math.max(0, active.offsetWidth - pad * 2) + 'px';
    ink.style.translate = (active.offsetLeft + pad) + 'px 0';
    if (instant) { ink.offsetWidth; ink.style.transition = ''; }
  }

  function start() {
    if (reduce && reduce.matches) return;
    document.documentElement.classList.add('has-rv');
    document.addEventListener('animationend', onEnd, true);
    scan(document.body);
    new MutationObserver((muts) => {
      for (const m of muts) {
        if (m.type === 'childList') m.addedNodes.forEach(scan);
      }
      placeInk(false);
    }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-current'] });
    window.addEventListener('resize', () => placeInk(true));
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => placeInk(true));
    placeInk(true);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
