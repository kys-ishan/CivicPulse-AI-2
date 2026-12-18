/* CivicPulse AI — shared UI primitives, masthead, footer, AI settings modal, toasts */
(function () {
  window.CP = window.CP || {};
  const html = htm.bind(React.createElement);
  CP.html = html;
  const { useState, useEffect, useRef } = React;

  /* ------------------------------------------------------------------ */
  /* Icons — crisp 1.8px line set                                        */
  /* ------------------------------------------------------------------ */
  const ICONS = {
    arrowRight: html`<path d="M4 12h15M13 6l6 6-6 6" />`,
    arrowUp: html`<path d="M12 19V5M6 11l6-6 6 6" />`,
    search: html`<circle cx="11" cy="11" r="6.5" /><path d="M16 16l4.5 4.5" />`,
    close: html`<path d="M6 6l12 12M18 6L6 18" />`,
    gear: html`<circle cx="12" cy="12" r="3.2" /><path d="M12 2.8v2.4M12 18.8v2.4M4.2 7.5l2 1.2M17.8 15.3l2 1.2M4.2 16.5l2-1.2M17.8 8.7l2-1.2M2.8 12h2.4M18.8 12h2.4" />`,
    check: html`<path d="M4.5 12.5l5 5L19.5 7" />`,
    plus: html`<path d="M12 5v14M5 12h14" />`,
    upload: html`<path d="M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 001 1h14a1 1 0 001-1v-3" />`,
    mapPin: html`<path d="M12 21s7-5.6 7-11a7 7 0 10-14 0c0 5.4 7 11 7 11z" /><circle cx="12" cy="10" r="2.6" />`,
    clock: html`<circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3.2 2" />`,
    shield: html`<path d="M12 3l7.5 3v5.4c0 4.6-3.1 8.1-7.5 9.6-4.4-1.5-7.5-5-7.5-9.6V6z" /><path d="M8.8 12l2.3 2.3 4.2-4.4" />`,
    layers: html`<path d="M12 3.5l8.5 4.5-8.5 4.5L3.5 8z" /><path d="M3.5 12l8.5 4.5 8.5-4.5M3.5 16l8.5 4.5 8.5-4.5" />`,
    route: html`<circle cx="6" cy="18" r="2.3" /><circle cx="18" cy="6" r="2.3" /><path d="M8.3 18H14a3.5 3.5 0 000-7h-4a3.5 3.5 0 010-7h5.7" />`,
    fileText: html`<path d="M6 3h8l4 4v14H6z" /><path d="M14 3v4.5h4.5M9 12h6M9 15.5h6M9 8.5h2.5" />`,
    alert: html`<path d="M12 4l9.2 16H2.8z" /><path d="M12 10v4.5M12 17.4v.2" />`,
    chevronRight: html`<path d="M9 5l7 7-7 7" />`,
    chevronDown: html`<path d="M5 9l7 7 7-7" />`,
    copy: html`<rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V6a2 2 0 00-2-2H6a2 2 0 00-2 2v8a2 2 0 002 2h2" />`,
    sparkle: html`<path d="M11 3l1.9 5.1L18 10l-5.1 1.9L11 17l-1.9-5.1L4 10l5.1-1.9z" /><path d="M18.5 15l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z" />`,
    lock: html`<rect x="5" y="10.5" width="14" height="10" rx="2" /><path d="M8 10.5V8a4 4 0 018 0v2.5M12 14.5V17" />`,
    trash: html`<path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13M10 11v5M14 11v5" />`,
    refresh: html`<path d="M20 11a8 8 0 10-2.3 6.3" /><path d="M20 4.5V11h-6.2" />`,
    bolt: html`<path d="M13 2.5L5 13.5h6l-1 8 8-11h-6z" />`,
    building: html`<path d="M4 21V8l8-4 8 4v13" /><path d="M2.5 21h19M9 21v-4.5h6V21M8 10.5h1.5M14.5 10.5H16M8 14h1.5M14.5 14H16" />`,
    user: html`<circle cx="12" cy="8" r="3.6" /><path d="M4.5 20.5c1.2-3.6 4-5.3 7.5-5.3s6.3 1.7 7.5 5.3" />`,
    note: html`<path d="M5 4h14v12l-4 4H5z" /><path d="M15 20v-4h4M9 9h6M9 12.5h4" />`,
    filter: html`<path d="M3.5 5.5h17L14 12.5v6l-4 2v-8z" />`,
    activity: html`<path d="M2.5 12h4.5l2.5-7 4.5 14 2.5-7h5" />`,
    trendDown: html`<path d="M3.5 7l6 6 4-4 7 7" /><path d="M15 16h5.5v-5.5" />`,
    send: html`<path d="M21 3.5L3.5 10.5l7 2.8 2.8 7z" /><path d="M21 3.5L10.5 13.3" />`,
    flag: html`<path d="M5.5 21V4M5.5 4.5h12l-2.5 4 2.5 4h-12" />`,
    target: html`<circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="4.5" /><circle cx="12" cy="12" r="1" />`,
    eye: html`<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" /><circle cx="12" cy="12" r="3" />`,
    info: html`<circle cx="12" cy="12" r="8.5" /><path d="M12 11v5.5M12 7.6v.2" />`,
    checkCircle: html`<circle cx="12" cy="12" r="8.5" /><path d="M8 12.3l2.8 2.8 5.2-5.6" />`,
    xCircle: html`<circle cx="12" cy="12" r="8.5" /><path d="M9 9l6 6M15 9l-6 6" />`,
    grid: html`<rect x="4" y="4" width="7" height="7" rx="1" /><rect x="13" y="4" width="7" height="7" rx="1" /><rect x="4" y="13" width="7" height="7" rx="1" /><rect x="13" y="13" width="7" height="7" rx="1" />`,
    inbox: html`<path d="M3.5 13.5l3-8.5h11l3 8.5v5.5h-17z" /><path d="M3.5 13.5h5l1.2 2.5h4.6l1.2-2.5h5" />`,
    external: html`<path d="M13 5h6v6M19 5l-8.5 8.5M9.5 6.5H5v12.5h12.5V14.5" />`,
    compass: html`<circle cx="12" cy="12" r="8.5" /><path d="M15.5 8.5l-2 5.2-5.2 2 2-5.2z" />`,
    scale: html`<path d="M12 4v16M6.5 20h11M4 8h16M7.5 8L4.5 14h6zM16.5 8l-3 6h6z" />`
  };

  function Icon(props) {
    const size = props.size || 18;
    return html`
      <svg width=${size} height=${size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth=${props.stroke || 1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style=${{ flex: 'none', display: 'inline-block', verticalAlign: 'middle' }}>
        ${ICONS[props.name] || null}
      </svg>`;
  }
  CP.Icon = Icon;

  function LogoMark() {
    return html`
      <svg viewBox="0 0 40 40" className="brand__mark" role="img" aria-label="CivicPulse AI mark">
        <rect x="0.75" y="0.75" width="38.5" height="38.5" rx="9" fill="#123C35" />
        <rect x="0.75" y="0.75" width="38.5" height="38.5" rx="9" fill="none" stroke="rgba(253,252,250,0.18)" strokeWidth="1.2" />
        <path d="M11 30.5 V19.5 a9 9 0 0 1 18 0 V30.5" fill="none" stroke="#FDFCFA" strokeWidth="2.6" strokeLinecap="square" />
        <path d="M6 23.5 H12.8 L15.6 17.2 L19.6 29.2 L22.6 21.6 H34" fill="none" stroke="#C85A32" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>`;
  }
  CP.LogoMark = LogoMark;

  /* ------------------------------------------------------------------ */
  /* Pills, meters, tags                                                 */
  /* ------------------------------------------------------------------ */
  function SeverityPill(props) {
    const sev = props.severity || 'Low';
    const cls = sev.toLowerCase();
    return html`<span className=${'pill pill--' + cls}>${sev === 'Critical' ? 'Critical' : sev}</span>`;
  }

  function StatusPill(props) {
    const t = props.ticket; const now = props.now || Date.now();
    if (t.status === 'resolved') return html`<span className="pill pill--resolved pill--dot">Resolved</span>`;
    if (CP.isEscalated(t, now)) return html`<span className="pill pill--escalated pill--dot">Escalated</span>`;
    const info = CP.STATUSES.find(s => s.key === t.status) || CP.STATUSES[0];
    const tone = info.key === 'triaged' ? 'pill--terracotta' : 'pill--open';
    return html`<span className=${'pill pill--dot ' + tone}>${info.label}</span>`;
  }

  function PriorityMeter(props) {
    const value = Math.max(0, Math.min(10, Math.round(props.value || 0)));
    const tone = (props.tone || CP.SEVERITY_BY_PRIORITY(value)).toLowerCase();
    const light = props.light ? ' meter--light' : '';
    const segs = [];
    for (let i = 1; i <= 10; i++) segs.push(html`<span key=${i} className=${'meter__seg' + (i <= value ? ' on' : '')}></span>`);
    return html`<span className=${'meter meter--' + tone + light} role="img" aria-label=${'Priority ' + value + ' of 10'}>${segs}</span>`;
  }

  /* ------------------------------------------------------------------ */
  /* Motion primitives: scroll reveal + animated number count-up         */
  /* ------------------------------------------------------------------ */
  CP.prefersReducedMotion = function () {
    return typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  };

  CP.useReveal = function (threshold) {
    const ref = useRef(null);
    const [visible, setVisible] = useState(() => CP.prefersReducedMotion() || typeof IntersectionObserver === 'undefined');
    useEffect(() => {
      if (visible) return;
      const el = ref.current;
      if (!el || typeof IntersectionObserver === 'undefined') { setVisible(true); return; }
      const obs = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) { setVisible(true); obs.disconnect(); }
        });
      }, { threshold: threshold || 0.14, rootMargin: '0px 0px -32px 0px' });
      obs.observe(el);
      /* safety fallback in case element is already visible on tall screens */
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.96) { setVisible(true); obs.disconnect(); }
      return () => obs.disconnect();
    }, [visible, threshold]);
    return [ref, visible];
  };

  function CountUp(props) {
    const { value, decimals = 0, pad = 0, duration = 900, active = true } = props;
    const target = Number(value) || 0;
    const [cur, setCur] = useState(() => (CP.prefersReducedMotion() ? target : 0));
    const prevRef = useRef(CP.prefersReducedMotion() ? target : 0);

    useEffect(() => {
      if (!active) return;
      if (CP.prefersReducedMotion()) { setCur(target); prevRef.current = target; return; }
      const startVal = prevRef.current;
      const start = performance.now();
      let raf = 0;
      const step = (now) => {
        const t = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        const next = startVal + (target - startVal) * eased;
        setCur(next);
        if (t < 1) raf = requestAnimationFrame(step);
        else { setCur(target); prevRef.current = target; }
      };
      raf = requestAnimationFrame(step);
      return () => cancelAnimationFrame(raf);
    }, [target, active, duration]);

    let txt = decimals > 0 ? cur.toFixed(decimals) : String(Math.round(cur));
    if (pad > 0 && decimals === 0) txt = txt.padStart(pad, '0');
    return txt;
  }
  CP.CountUp = CountUp;

  function UpvoteButton(props) {
    const t = props.ticket;
    const [pop, setPop] = useState(false);
    const handle = (e) => {
      setPop(true);
      setTimeout(() => setPop(false), 320);
      if (props.onClick) props.onClick(e);
    };
    return html`
      <button type="button" className=${'upvote-btn' + (t.upvoted ? ' is-on' : '') + (pop ? ' is-pop' : '')} onClick=${handle} aria-pressed=${!!t.upvoted} aria-label=${(t.upvoted ? 'Remove upvote from ' : 'Upvote ') + t.id} title=${t.upvoted ? 'You upvoted this issue' : 'Upvote this issue'}>
        <span className="upvote-btn__arrow">▲</span>
        <span className="upvote-btn__count">${t.upvotes}</span>
        <span className="upvote-btn__label">${t.upvoted ? 'Upvoted' : 'Upvote'}</span>
      </button>`;
  }

  function SectionHead(props) {
    const [ref, vis] = CP.useReveal(0.2);
    return html`
      <div ref=${ref} className=${'section-head sh-reveal' + (vis ? ' is-visible' : '') + (props.center ? ' section-head--center' : '')}>
        <div>
          <div className=${'eyebrow' + (props.spruce ? ' eyebrow--spruce' : '')}>${props.eyebrow}</div>
          <div className="h2 section-head__title">${props.title}</div>
        </div>
        ${props.aside ? html`<div className="section-head__aside">${props.aside}</div>` : null}
      </div>`;
  }

  /* ------------------------------------------------------------------ */
  /* Masthead — two-tier civic masthead                                  */
  /* ------------------------------------------------------------------ */
  const NAV = [
    { path: '/', label: 'Home', short:'Home', icon:'building' },
    { path: '/report', label: 'Report Issue', short:'Report', icon:'fileText' },
    { path: '/track', label: 'Track Ticket', short:'Track', icon:'search' },
    { path: '/officer', label: 'Officer Command', short:'Command', icon:'grid' },
    { path: '/analytics', label: 'Analytics', short:'Analytics', icon:'activity' }
  ];

  function Masthead(props) {
    const { state, settings, route, onOpenSettings } = props;
    const now = CP.effectiveNow(state);
    const active = state.tickets.filter(t => t.status !== 'resolved');
    const open = active.length;
    const escalated = active.filter(t => CP.isEscalated(t, now)).length;
    const eng = CP.engineStatus(settings);
    const [scrolled, setScrolled] = useState(false);
    const [progress, setProgress] = useState(0);

    useEffect(() => {
      let ticking = false;
      const onScroll = () => {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(() => {
          const y = window.scrollY || document.documentElement.scrollTop || 0;
          const docH = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
          setScrolled(y > 14);
          setProgress(Math.max(0, Math.min(100, (y / docH) * 100)));
          ticking = false;
        });
      };
      onScroll();
      window.addEventListener('scroll', onScroll, { passive: true });
      window.addEventListener('resize', onScroll, { passive: true });
      return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); };
    }, [route.base, route.id]);

    return html`
      <header className=${'masthead' + (scrolled ? ' is-scrolled' : '')}>
        <div className="ribbon">
          <div className="ribbon__inner container-wide">
            <div className="ribbon__left">
              <span className="live-dot" aria-hidden="true"></span>
              <span className="ribbon__title">Ahmedabad · Smart Grievance Prototype · 10 Active Wards</span>
              <span className="ribbon__sep" aria-hidden="true"></span>
              <span className="ribbon__count ribbon__count--open">Open <b>${String(open).padStart(2, '0')}</b></span>
              <span className="ribbon__sep" aria-hidden="true"></span>
              <span className=${'ribbon__count ribbon__count--warn' + (escalated > 0 ? ' is-hot' : '')}>Escalated <b>${String(escalated).padStart(2, '0')}</b></span>
              ${state.breachSim ? html`<span className="ribbon__sep" aria-hidden="true"></span><span className="ribbon__count ribbon__count--warn"><b>SIM +48H</b></span>` : null}
            </div>
            <button type="button" className=${'engine-pill' + (eng.live ? '' : ' engine-pill--demo')} onClick=${onOpenSettings} title="Open AI engine settings" aria-label=${'AI engine: ' + eng.label + '. Open AI settings'}>
              <span className="engine-pill__dot" aria-hidden="true"></span>
              <span>${eng.label}</span>
              <span className="engine-pill__gear" aria-hidden="true"><${Icon} name="gear" size=${12} /></span>
            </button>
          </div>
        </div>
        <div className="navrow">
          <div className="navrow__inner container-wide">
            <a className="brand" href="#/" aria-label="CivicPulse AI — home">
              <${LogoMark} />
              <span className="brand__word">CivicPulse<span className="brand__ai">AI</span></span>
            </a>
            <nav className="navlinks" aria-label="Primary">
              ${NAV.map(n => {
                const rp = route.base || '/';
                const isActive = n.path === '/' ? rp === '/' : (rp === n.path || rp.indexOf(n.path + '/') === 0);
                return html`<a key=${n.path} href=${'#' + n.path} className=${'navlink' + (isActive ? ' is-active' : '')} aria-label=${n.label} aria-current=${isActive ? 'page' : undefined}><span className="navlink-icon"><${Icon} name=${n.icon} size=${18}/></span><span className="navlink-long">${n.label}</span><span className="navlink-short">${n.short}</span></a>`;
              })}
            </nav>
            <a className="btn btn--primary btn--sm" href="#/report">File Grievance <span className="arrow" aria-hidden="true">→</span></a>
          </div>
          <div className="scroll-progress" style=${{ width: progress.toFixed(1) + '%' }} aria-hidden="true"></div>
        </div>
      </header>`;
  }
  CP.Masthead = Masthead;

  const ROUTE_LABELS = { '/': 'Overview', '/report': 'Report Issue', '/track': 'Track Ticket', '/officer': 'Officer Command', '/analytics': 'Analytics' };
  function RouteBar(props) {
    const { route, state } = props;
    const base = route.base || '/';
    const here = ROUTE_LABELS[base] || 'Overview';
    return html`
      <div className="routebar">
        <div className="routebar__inner container">
          <span>CivicPulse AI</span>
          <span className="routebar__sep">/</span>
          <span>AMC Smart Grievance Command</span>
          <span className="routebar__sep">/</span>
          <span className="routebar__here">${here}${route.id ? ' · ' + route.id : ''}</span>
          ${state.breachSim ? html`<span className="routebar__sep">/</span><span style=${{ color: '#A61B29', fontWeight: 600 }}>SLA Clock +48h Simulation Active</span>` : null}
          <span className="routebar__right">Draft No. AMC-SG/04 · Rev 2.6</span>
        </div>
      </div>`;
  }
  CP.RouteBar = RouteBar;

  /* ------------------------------------------------------------------ */
  /* Footer                                                              */
  /* ------------------------------------------------------------------ */
  function Footer(props) {
    const { state, settings } = props;
    const eng = CP.engineStatus(settings);
    return html`
      <footer className="footer">
        <div className="footer__inner container-wide">
          <div className="footer__top">
            <div>
              <a className="brand" href="#/" aria-label="CivicPulse AI — home">
                <${LogoMark} />
                <span className="brand__word">CivicPulse<span className="brand__ai">AI</span></span>
              </a>
              <p className="footer__tagline">A smart grievance prototype for Ahmedabad — every demo complaint triaged, routed and held to an accountable clock.</p>
            </div>
            <div>
              <div className="footer__col-title">Citizen Desk</div>
              <a className="footer__link" href="#/">Home</a>
              <a className="footer__link" href="#/report">Report an Issue</a>
              <a className="footer__link" href="#/track">Track a Ticket</a>
              <a className="footer__link" href="#/track">Open Cases</a>
            </div>
            <div>
              <div className="footer__col-title">Command Desk</div>
              <a className="footer__link" href="#/officer">Officer Command</a>
              <a className="footer__link" href="#/officer?focus=escalated">Escalation Queue</a>
              <a className="footer__link" href="#/analytics">Analytics</a>
              <button type="button" className="footer__link" style=${{ background: 'none', border: 0, padding: '4px 0', cursor: 'pointer' }} onClick=${props.onOpenSettings}>AI Settings</button>
            </div>
            <div>
              <div className="footer__col-title">System Status</div>
              <div className="footer__status">
                <div className="footer__status-row"><span>AI triage engine</span><b>${eng.label}</b></div>
                <div className="footer__status-row"><span>Seeded tickets</span><b>${state.tickets.length} · 10 wards</b></div>
                <div className="footer__status-row"><span>Persistence</span><b>Browser localStorage</b></div>
                <div className="footer__status-row" style=${{ borderBottom: 0 }}><span>Prototype build</span><b>AMC · SG/04 · v2.6</b></div>
              </div>
            </div>
          </div>
          <div className="footer__bottom">
            <span>© 2026 CivicPulse AI · Smart Governance Prototype · Ahmedabad Municipal Corporation</span>
            <span>Terracotta & Civic Spruce · <button type="button" className="footer__reset" onClick=${props.onReset}>Reset demo data</button></span>
          </div>
        </div>
      </footer>`;
  }
  CP.Footer = Footer;

  /* ------------------------------------------------------------------ */
  /* AI Settings modal                                                   */
  /* ------------------------------------------------------------------ */
  function SettingsModal(props) {
    const { settings, onClose } = props;
    const [engine, setEngine] = useState(settings.engine);
    const [apiKey, setApiKey] = useState(settings.apiKey || '');
    const [model, setModel] = useState(() => {
      const m = settings.model;
      return !m || (CP.RETIRED_GEMINI_MODELS || []).indexOf(m) >= 0 ? CP.DEFAULT_GEMINI_MODEL : m;
    });
    const [fallback, setFallback] = useState(settings.fallback !== false);
    const [showKey, setShowKey] = useState(false);
    const [testing, setTesting] = useState(false);
    const [testResult, setTestResult] = useState(null);
    const [models, setModels] = useState(CP.GEMINI_MODELS);
    const [modelsNote, setModelsNote] = useState(null);
    const closeRef = useRef(null);

    /* Fill the model list with what this key can really use, so the dropdown
       never offers a model Google has retired. */
    useEffect(() => {
      const key = apiKey.trim();
      if (key.length < 20) { setModels(CP.GEMINI_MODELS); setModelsNote(null); return; }
      let alive = true;
      setModelsNote({ kind: 'busy', text: 'Loading models for this key…' });
      const id = setTimeout(async () => {
        try {
          const list = await CP.listGeminiModels(key);
          if (!alive) return;
          if (!list.length) { setModelsNote({ kind: 'warn', text: 'No text models are available for this key.' }); return; }
          const sorted = CP.sortGeminiModels(list);
          setModels(sorted);
          setModel(cur => (sorted.indexOf(cur) >= 0 ? cur : CP.pickBestGeminiModel(sorted)));
          setModelsNote({ kind: 'ok', text: sorted.length + ' models available for this key' });
        } catch (err) {
          if (alive) setModelsNote({ kind: 'warn', text: 'Could not load models: ' + String((err && err.message) || err).slice(0, 90) });
        }
      }, 500);
      return () => { alive = false; clearTimeout(id); };
    }, [apiKey]);
    const modelOptions = models.indexOf(model) >= 0 ? models : [model].concat(models);

    useEffect(() => {
      const onKey = (e) => { if (e.key === 'Escape') onClose(); };
      window.addEventListener('keydown', onKey);
      if (closeRef.current) closeRef.current.focus();
      return () => window.removeEventListener('keydown', onKey);
    }, [onClose]);

    const runTest = async () => {
      setTesting(true); setTestResult(null);
      const r = await CP.testGemini(apiKey, model);
      if (r.ok && r.model && r.model !== model) {
        setModels(ms => (ms.indexOf(r.model) >= 0 ? ms : [r.model].concat(ms)));
        setModel(r.model);
      }
      setTesting(false); setTestResult(r);
    };

    const save = () => {
      const cleanKey = apiKey.trim();
      CP.store.saveSettings({ engine: engine === 'gemini' && cleanKey ? 'gemini' : 'demo', apiKey: cleanKey, model, fallback });
      const eng = CP.engineStatus(CP.store.getSettings());
      CP.toast('AI engine set to ' + eng.label + ' · ' + eng.detail + '.', 'success', 'Settings saved');
      onClose();
    };

    const preview = CP.engineStatus({ engine, apiKey, model, fallback, runtime: { lastError: null } });

    return html`
      <div className="modal-backdrop" onMouseDown=${(e) => { if (e.target === e.currentTarget) onClose(); }}>
        <div className="modal" role="dialog" aria-modal="true" aria-labelledby="ai-settings-title">
          <div className="modal__head">
            <div>
              <div className="modal__eyebrow">System Configuration · Triage Engine</div>
              <h2 className="modal__title" id="ai-settings-title">AI Settings</h2>
            </div>
            <button type="button" className="icon-btn modal__close" onClick=${onClose} aria-label="Close AI settings" ref=${closeRef}><${Icon} name="close" size=${18} /></button>
          </div>
          <div className="modal__body">
            <p className="dparagraph" style=${{ fontSize: '13.5px' }}>CivicPulse runs on two interchangeable engines. Switch freely — every ticket, audit trail and SLA clock works identically in both modes.</p>

            <div style=${{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <button type="button" className=${'engine-card' + (engine === 'demo' ? ' is-active' : '')} onClick=${() => setEngine('demo')} aria-pressed=${engine === 'demo'}>
                <span className="engine-card__radio" aria-hidden="true"></span>
                <span>
                  <span className="engine-card__title">Smart Demo AI <span className="tag tag--spruce">No setup</span></span>
                  <span className="engine-card__desc" style=${{ display: 'block' }}>Deterministic in-browser rules. Keyword scoring, explainable findings, duplicate scan — works offline, instantly.</span>
                </span>
              </button>
              <button type="button" className=${'engine-card' + (engine === 'gemini' ? ' is-active' : '')} onClick=${() => setEngine('gemini')} aria-pressed=${engine === 'gemini'}>
                <span className="engine-card__radio" aria-hidden="true"></span>
                <span>
                  <span className="engine-card__title">Live Gemini AI <span className="tag tag--terra">API key</span></span>
                  <span className="engine-card__desc" style=${{ display: 'block' }}>Google Gemini reads each complaint and returns structured triage JSON. Falls back to Smart Demo AI if a call fails.</span>
                </span>
              </button>
            </div>

            <div className="field">
              <label className="label" htmlFor="gemini-key">Gemini API key <span className="label__hint">${engine === 'gemini' ? 'Required for live mode' : 'Optional'}</span></label>
              <div className="pw-wrap">
                <input id="gemini-key" className="input input--mono" type=${showKey ? 'text' : 'password'} placeholder="AIza… paste key from Google AI Studio" value=${apiKey} onChange=${(e) => setApiKey(e.target.value)} autoComplete="off" spellCheck=${false} />
                <button type="button" className="pw-toggle" onClick=${() => setShowKey(!showKey)} aria-label=${showKey ? 'Hide API key' : 'Show API key'}>${showKey ? 'Hide' : 'Show'}</button>
              </div>
            </div>

            <div style=${{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', alignItems: 'start' }}>
              <div className="field">
                <label className="label" htmlFor="gemini-model">Gemini model</label>
                <select id="gemini-model" className="select" value=${model} onChange=${(e) => { setModel(e.target.value); setTestResult(null); }}>
                  ${modelOptions.map(m => html`<option key=${m} value=${m}>${m}${m === CP.DEFAULT_GEMINI_MODEL ? ' (recommended)' : ''}</option>`)}
                </select>
                ${modelsNote ? html`<span className="field__hint" style=${{ display: 'block', marginTop: '6px', fontSize: '11.5px', color: modelsNote.kind === 'warn' ? 'var(--crit-text)' : 'var(--muted)' }}>${modelsNote.text}</span>` : null}
              </div>
              <div className="field">
                <span className="label">Connection test</span>
                <button type="button" className="btn btn--secondary" onClick=${runTest} disabled=${testing || !apiKey.trim()}>
                  <${Icon} name="activity" size=${15} /> ${testing ? 'Testing…' : 'Test Gemini connection'}
                </button>
              </div>
            </div>

            ${testResult ? html`
              <div className=${'notice ' + (testResult.ok ? 'notice--spruce' : 'notice--crit')} role="status">
                <${Icon} name=${testResult.ok ? 'checkCircle' : 'xCircle'} size=${16} />
                <span><b>${testResult.ok ? 'Connection OK.' : 'Connection failed.'}</b> ${testResult.message}</span>
              </div>` : null}

            <label style=${{ display: 'flex', alignItems: 'flex-start', gap: '9px', fontSize: '13px', color: 'var(--body)', cursor: 'pointer' }}>
              <input type="checkbox" checked=${fallback} onChange=${(e) => setFallback(e.target.checked)} style=${{ marginTop: '3px', accentColor: '#123C35', width: '15px', height: '15px' }} />
              <span><b style=${{ color: 'var(--ink)' }}>Auto-fallback to Smart Demo AI.</b> If Gemini is unreachable, rate-limited or returns malformed JSON, the ticket is triaged with the in-browser engine and clearly flagged as a fallback.</span>
            </label>

            <div className="notice">
              <${Icon} name="lock" size=${16} />
              <span>The API key is stored only in this browser's localStorage and sent directly to Google's Generative Language API. For a public deployment, proxy Gemini through a server so the key is never exposed.</span>
            </div>
          </div>
          <div className="modal__foot">
            <div style=${{ fontSize: '12.5px', color: 'var(--muted)' }}>Active engine: <b style=${{ color: 'var(--ink)' }}>${preview.label}</b></div>
            <div style=${{ display: 'flex', gap: '8px' }}>
              <button type="button" className="btn btn--ghost" onClick=${onClose}>Cancel</button>
              <button type="button" className="btn btn--primary" onClick=${save}>Save settings</button>
            </div>
          </div>
        </div>
      </div>`;
  }
  CP.SettingsModal = SettingsModal;

  /* ------------------------------------------------------------------ */
  /* Toast stack                                                         */
  /* ------------------------------------------------------------------ */
  function ToastStack() {
    const [items, setItems] = useState(CP.toastBus.items);
    useEffect(() => CP.toastBus.subscribe(() => setItems(CP.toastBus.items.slice())), []);
    const iconFor = (k) => k === 'success' ? 'checkCircle' : k === 'error' ? 'alert' : 'info';
    return html`
      <div className="toast-stack" aria-live="polite" aria-atomic="false">
        ${items.map(t => html`
          <button key=${t.id} type="button" className=${'toast toast--' + t.kind} onClick=${() => CP.toastBus.dismiss(t.id)} title="Dismiss notification">
            <span className="toast__icon"><${Icon} name=${iconFor(t.kind)} size=${17} /></span>
            <span>
              <span className="toast__title" style=${{ display: 'block' }}>${t.title}</span>
              <span className="toast__msg">${t.msg}</span>
            </span>
          </button>`)}
      </div>`;
  }
  CP.ToastStack = ToastStack;

  /* Tiny copy helper */
  CP.copyText = function (text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(() => CP.toast('Copied ' + text + ' to clipboard.', 'success', 'Copied')).catch(() => CP.toast('Copy blocked by the browser. ID: ' + text, 'info'));
      } else throw new Error('no clipboard');
    } catch (e) { CP.toast('Copy unavailable — ID is ' + text, 'info'); }
  };

  CP.SeverityPill = SeverityPill;
  CP.StatusPill = StatusPill;
  CP.PriorityMeter = PriorityMeter;
  CP.UpvoteButton = UpvoteButton;
  CP.SectionHead = SectionHead;
})();
