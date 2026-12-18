/* CivicPulse AI — App shell: hash router, context, ticker, modal & drawer orchestration */
(function () {
  window.CP = window.CP || {};
  const html = CP.html;
  const { useState, useEffect, useCallback, useMemo } = React;

  CP.AppCtx = React.createContext(null);

  /* ---------------- router ---------------- */
  function parseHash() {
    const raw = window.location.hash.replace(/^#/, '') || '/';
    const qIdx = raw.indexOf('?');
    const pathPart = qIdx >= 0 ? raw.slice(0, qIdx) : raw;
    const queryPart = qIdx >= 0 ? raw.slice(qIdx + 1) : '';
    const query = {};
    queryPart.split('&').forEach(pair => {
      if (!pair) return;
      const eq = pair.indexOf('=');
      const k = eq >= 0 ? pair.slice(0, eq) : pair;
      const v = eq >= 0 ? pair.slice(eq + 1) : '';
      try { query[decodeURIComponent(k)] = decodeURIComponent(v.replace(/\+/g, ' ')); } catch (e) { query[k] = v; }
    });
    const segs = (pathPart.startsWith('/') ? pathPart : '/' + pathPart).split('/').filter(Boolean);
    let base = '/', id = null;
    if (!segs.length) base = '/';
    else if (segs[0] === 'track') { base = '/track'; id = segs[1] || null; }
    else if (segs[0] === 'report' || segs[0] === 'officer' || segs[0] === 'analytics') { base = '/' + segs[0]; }
    else base = '/';
    return { base, id, query, search: queryPart, raw: pathPart, full: raw };
  }

  const TITLES = {
    '/': 'CivicPulse AI — Smart Grievance Command · AMC',
    '/report': 'File a Grievance · CivicPulse AI',
    '/track': 'Track a Ticket · CivicPulse AI',
    '/officer': 'Officer Command Desk · CivicPulse AI',
    '/analytics': 'City Analytics · CivicPulse AI'
  };

  CP.go = function (path) {
    const target = '#' + (path.charAt(0) === '/' ? path : '/' + path);
    if (window.location.hash === target) {
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    } else {
      window.location.hash = target;
    }
  };

  /* ---------------- App ---------------- */
  function App() {
    const [route, setRoute] = useState(parseHash);
    const [tick, setTick] = useState(0);
    const [drawerId, setDrawerId] = useState(null);
    const [modalOpen, setModalOpen] = useState(false);

    /* store subscription — bump tick on any state or settings change */
    useEffect(() => CP.store.subscribe(() => setTick(t => t + 1)), []);

    /* clock ticker — keeps SLA timers honest every 15 seconds */
    useEffect(() => {
      const id = setInterval(() => setTick(t => t + 1), 15000);
      return () => clearInterval(id);
    }, []);

    /* hash listener — page changes cross-fade with the View Transitions API
       where available; query-only changes (filters) update in place. */
    const routeRef = React.useRef(route);
    routeRef.current = route;
    useEffect(() => {
      const onHash = () => {
        const next = parseHash();
        const cur = routeRef.current;
        const pageChange = next.base !== cur.base || next.id !== cur.id;
        const canAnimate = pageChange && typeof document.startViewTransition === 'function'
          && !CP.prefersReducedMotion() && document.visibilityState === 'visible';
        if (!canAnimate) { setRoute(next); return; }
        const root = document.documentElement;
        root.classList.add('is-view-transition');
        try {
          const vt = document.startViewTransition(() => {
            ReactDOM.flushSync(() => setRoute(next));
            window.scrollTo({ top: 0, behavior: 'auto' });
          });
          vt.finished.finally(() => root.classList.remove('is-view-transition'));
        } catch (err) {
          root.classList.remove('is-view-transition');
          setRoute(next);
        }
      };
      window.addEventListener('hashchange', onHash);
      return () => window.removeEventListener('hashchange', onHash);
    }, []);

    /* route side-effects: title, scroll, close drawer */
    useEffect(() => {
      document.title = TITLES[route.base] || TITLES['/'];
      setDrawerId(null);
      window.scrollTo({ top: 0, behavior: 'auto' });
    }, [route.base, route.id]);

    const state = CP.store.getState();
    const settings = CP.store.getSettings();
    const now = CP.effectiveNow(state) + 0;
    /* account for elapsed time since last render via tick */
    const effectiveNow = useMemo(() => Date.now() + (state.breachSim ? CP.SIM_OFFSET_H * CP.HOUR : 0), [state.breachSim, tick]);

    const openDrawer = useCallback((id) => setDrawerId(id), []);
    const closeDrawer = useCallback(() => setDrawerId(null), []);
    const openSettings = useCallback(() => setModalOpen(true), []);
    const closeSettings = useCallback(() => setModalOpen(false), []);

    const onReset = useCallback(() => {
      if (!window.confirm('Reset the demo ledger? This restores the 10 seeded Ahmedabad tickets and clears any tickets you filed, upvotes, notes and the SLA simulation.')) return;
      CP.store.resetDemo();
      setDrawerId(null);
      CP.toast('Ledger restored to the 10 seeded Ahmedabad tickets. Your AI settings were kept.', 'success', 'Demo data reset');
    }, []);

    const ctx = {
      state, settings, now: effectiveNow, route,
      go: CP.go, drawerId, openDrawer, closeDrawer, openSettings
    };

    let page = null;
    if (route.base === '/') page = html`<${CP.HomePage} />`;
    else if (route.base === '/report') page = html`<${CP.ReportPage} />`;
    else if (route.base === '/track') page = html`<${CP.TrackPage} />`;
    else if (route.base === '/officer') page = html`<${CP.OfficerPage} />`;
    else if (route.base === '/analytics') page = html`<${CP.AnalyticsPage} />`;

    return html`
      <${CP.AppCtx.Provider} value=${ctx}>
        <div className="route-sweep" key=${'sweep|' + route.base + '|' + (route.id || '')} aria-hidden="true"></div>
        <a href="#main" className="skip-link" onClick=${(e) => { e.preventDefault(); const m = document.getElementById('main'); if (m) { m.focus(); m.scrollIntoView(); } }}>Skip to main content</a>
        <${CP.Masthead} state=${state} settings=${settings} route=${route} onOpenSettings=${openSettings} />
        ${route.base !== '/' ? html`<${CP.RouteBar} route=${route} state=${state} />` : null}
        <main id="main" className="page-stage" tabIndex="-1" key=${route.base + '|' + (route.id || '')}>
          ${page}
        </main>
        <${CP.Footer} state=${state} settings=${settings} onOpenSettings=${openSettings} onReset=${onReset} />
        ${modalOpen ? html`<${CP.SettingsModal} settings=${settings} onClose=${closeSettings} />` : null}
        ${drawerId ? html`<${CP.TicketDrawer} />` : null}
        <${CP.ToastStack} />
        <${CP.ChatWidget} />
      </${CP.AppCtx.Provider}>`;
  }

  window.addEventListener('error', (e) => {
    console.error('[CivicPulse runtime error]', e.message || e);
  });

  const rootEl = document.getElementById('root');
  ReactDOM.createRoot(rootEl).render(html`<${App} />`);
})();
