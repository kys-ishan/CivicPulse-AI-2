/* CivicPulse AI — Page 1: Home / landing (Architectural Civic Editorial + Motion) */
(function () {
  window.CP = window.CP || {};
  const html = CP.html;
  const { useState, useEffect, useMemo, useRef } = React;
  const Icon = CP.Icon;

  /* ---------------- Hero: interactive live triage preview ---------------- */
  function HeroPreview() {
    const [idx, setIdx] = useState(0);
    const [phase, setPhase] = useState('routing');
    const [paused, setPaused] = useState(false);
    const [hovered, setHovered] = useState(false);
    const [focusWithin, setFocusWithin] = useState(false);
    const [inView, setInView] = useState(false);
    const [typedCount, setTypedCount] = useState(0);
    const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
    const cardRef = useRef(null);
    const scenario = CP.HERO_SCENARIOS[idx];
    const isCyclePaused = paused || hovered || focusWithin || !inView;

    useEffect(() => {
      if (!cardRef.current || !('IntersectionObserver' in window)) {setInView(true);return;}
      const observer = new IntersectionObserver(entries => setInView(entries[0].isIntersecting), {threshold:0.1});
      observer.observe(cardRef.current);
      return () => observer.disconnect();
    }, []);

    /* Phase + typewriter stream per scenario */
    useEffect(() => {
      const reduced = CP.prefersReducedMotion();
      if (reduced) {
        setTypedCount(scenario.raw.length);
        setPhase('routed');
        return;
      }
      setPhase('routing');
      setTypedCount(0);
      const fullLen = scenario.raw.length;
      const stepMs = 14;
      const typer = setInterval(() => {
        setTypedCount(c => {
          if (c >= fullLen) { clearInterval(typer); return fullLen; }
          return Math.min(fullLen, c + 3);
        });
      }, stepMs);
      const doneTimer = setTimeout(() => {
        setTypedCount(fullLen);
        setPhase('routed');
      }, 760);
      return () => { clearInterval(typer); clearTimeout(doneTimer); };
    }, [idx, scenario.raw]);

    /* Auto-cycle scenarios smoothly unless hovered or manually paused */
    useEffect(() => {
      if (isCyclePaused || CP.prefersReducedMotion()) return;
      const id = setInterval(() => {
        setIdx(i => (i + 1) % CP.HERO_SCENARIOS.length);
      }, 6400);
      return () => clearInterval(id);
    }, [isCyclePaused]);

    const result = useMemo(() => CP.demoTriage({
      description: scenario.raw, ward: scenario.ward, landmark: scenario.landmark, title: ''
    }), [scenario]);

    const dept = CP.DEPTS.find(d => d.code === result.dept) || CP.DEPTS[0];
    const serial = ['CP-2026-4912', 'CP-2026-4918', 'CP-2026-4925'][idx];
    const isRouted = phase === 'routed';
    const shownText = isRouted ? scenario.raw : scenario.raw.slice(0, typedCount);

    const onMove = (e) => {
      if (CP.prefersReducedMotion() || !cardRef.current) return;
      const rect = cardRef.current.getBoundingClientRect();
      const px = (e.clientX - rect.left) / rect.width - 0.5;
      const py = (e.clientY - rect.top) / rect.height - 0.5;
      setTilt({ rx: (-py * 4).toFixed(2), ry: (px * 5).toFixed(2) });
    };
    const onLeave = () => { setHovered(false); setTilt({ rx: 0, ry: 0 }); };

    const tiltStyle = {
      transform: `perspective(1100px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`
    };

    return html`
      <aside
        ref=${cardRef}
        className=${'preview grid-dark' + (isRouted ? ' is-routed' : ' is-routing')}
        style=${tiltStyle}
        aria-label="Live AI triage preview"
        onMouseEnter=${() => setHovered(true)}
        onMouseMove=${onMove}
        onMouseLeave=${onLeave}
        onFocusCapture=${() => setFocusWithin(true)}
        onBlurCapture=${e => {if(!e.currentTarget.contains(e.relatedTarget))setFocusWithin(false);}}
      >
        <div className="preview__progress" aria-hidden="true">
          <span key=${idx} className=${'preview__progress-bar' + (isCyclePaused ? ' is-paused' : '')}></span>
        </div>
        <div className="preview__top">
          <span className="preview__eyebrow"><span className="live-dot" aria-hidden="true"></span> Live Triage Preview</span>
          <div style=${{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
            <span className=${'preview__latency' + (isRouted ? ' is-ready' : '')}>${isRouted ? 'SAMPLE ROUTED' : 'ANALYSING INPUT…'}</span>
            <button
              type="button"
              className="preview__pause"
              onClick=${() => setPaused(p => !p)}
              aria-label=${paused ? 'Resume auto-demo' : 'Pause auto-demo'}
              title=${paused ? 'Resume auto-demo' : 'Pause auto-demo'}
            >${paused ? '▶' : '❚❚'}</button>
          </div>
        </div>
        <div className="preview__tabs" role="tablist" aria-label="Preview scenarios">
          ${CP.HERO_SCENARIOS.map((s, i) => html`
            <button
              key=${s.key}
              type="button"
              role="tab"
              aria-selected=${i === idx}
              className=${'preview__tab' + (i === idx ? ' is-active' : '')}
              onClick=${() => setIdx(i)}
            >${s.label}</button>`)}
        </div>
        <div className="preview__body" role="tabpanel">
          <div className="preview__raw">
            ${!isRouted ? html`<span className="preview__scan" aria-hidden="true"></span>` : null}
            <div className="preview__raw-label">
              <span>Raw citizen input</span>
              <span>WARD · ${scenario.ward.toUpperCase()}</span>
            </div>
            <p className="preview__raw-text">“${shownText}${!isRouted ? html`<span className="typing-caret" aria-hidden="true"></span>` : null}”</p>
          </div>
          <div className="preview__flow">
            <span>${isRouted ? 'AI triage · routed & clocked' : 'Scoring hazard, ward & duplicates…'}</span>
          </div>
          ${isRouted ? html`
            <div className="ticket-stub" key=${idx}>
              <div className="ticket-stub__top">
                <span className="ticket-stub__route"><span className="code-chip">${dept.code}</span> ${dept.full}</span>
                <span className="ticket-stub__id">${serial}</span>
              </div>
              <div className="ticket-stub__title">${result.title}</div>
              <div className="ticket-stub__meta">
                <div><div className="ticket-stub__k">Ward</div><div className="ticket-stub__v">${scenario.ward}</div></div>
                <div><div className="ticket-stub__k">SLA clock</div><div className=${'ticket-stub__v' + (result.severity === 'Critical' ? ' is-warn' : '')}>${result.slaHours}h charter</div></div>
                <div><div className="ticket-stub__k">Severity</div><div className="ticket-stub__v">${result.severity}</div></div>
              </div>
              <div className="ticket-stub__score">
                <b>${String(result.priority).padStart(2, '0')}/10</b>
                <${CP.PriorityMeter} value=${result.priority} tone=${result.severity} light=${true} />
                <small>Priority score</small>
              </div>
              <p className="ticket-stub__reason">${result.reasoning}</p>
            </div>` : html`
            <div className="ticket-stub ticket-stub--skeleton" aria-hidden="true">
              <div className="skel-line" style=${{ width: '44%', height: '11px' }}></div>
              <div className="skel-line" style=${{ width: '90%', height: '17px' }}></div>
              <div className="skel-line" style=${{ width: '68%', height: '17px' }}></div>
              <div className="skel-sep"></div>
              <div className="skel-line skel-line--terra" style=${{ width: '74%', height: '11px' }}></div>
              <div className="skel-line" style=${{ width: '56%', height: '11px' }}></div>
            </div>`}
        </div>
        <div className="preview__foot">
          <span>Sample preview · Smart Demo AI</span>
          <a className="preview__cta" href="#/report">Try live filing →</a>
        </div>
      </aside>`;
  }

  /* ---------------- Live dispatch telemetry ticker ---------------- */
  function LiveTicker(props) {
    const { state, now } = props;
    const [paused, setPaused] = useState(false);
    const items = useMemo(() => {
      return state.tickets.slice(0, 8).map(t => {
        const esc = CP.isEscalated(t, now);
        const sla = CP.slaState(t, now);
        const tag = t.status === 'resolved'
          ? 'RESOLVED'
          : esc
            ? 'ESCALATED'
            : t.status === 'in_progress'
              ? 'IN FIELD'
              : t.status === 'assigned'
                ? 'ASSIGNED'
                : 'TRIAGED';
        const tone = t.status === 'resolved' ? 'ok' : (esc || t.severity === 'Critical') ? 'crit' : 'live';
        const clock = t.status === 'resolved'
          ? 'CLOSED'
          : sla.breached
            ? '+' + CP.fmtDuration(Math.abs(sla.remainingMs)) + ' OVER'
            : CP.fmtDuration(Math.abs(sla.remainingMs)) + ' LEFT';
        return { id: t.id, ward: t.ward, dept: t.dept, priority: t.priority, tag, tone, clock };
      });
    }, [state.tickets, now]);

    const loop = items.concat(items);

    return html`
      <div className=${'ticker' + (paused ? ' ticker--paused' : '')} aria-label="Live civic dispatch telemetry">
        <div className="ticker__badge">
          <span className="live-dot" aria-hidden="true"></span>
          <span>Live Ledger Feed</span>
        </div>
        <div className="ticker__viewport">
          <div className="ticker__track">
            ${loop.map((it, i) => html`
              <a key=${it.id + '-' + i} href=${'#/track/' + it.id} className="ticker__item" tabIndex=${i >= items.length ? -1 : 0} aria-hidden=${i >= items.length ? 'true' : undefined}>
                <span className=${'ticker__dot ticker__dot--' + it.tone} aria-hidden="true"></span>
                <span className="ticker__id">${it.id}</span>
                <span className="ticker__sep">·</span>
                <span className="ticker__ward">${it.ward}</span>
                <span className="ticker__dept">${it.dept}</span>
                <span className="ticker__pri">P${it.priority}</span>
                <span className=${'ticker__status ticker__status--' + it.tone}>${it.tag} · ${it.clock}</span>
              </a>`)}
          </div>
        </div>
        <button type="button" className="ticker-pause" aria-label=${paused?'Resume live ledger feed':'Pause live ledger feed'} aria-pressed=${paused} onClick=${()=>setPaused(v=>!v)}>
          ${paused?html`<svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor" aria-hidden="true"><path d="M3 2L12 7 3 12Z"/></svg>`:html`<svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor" aria-hidden="true"><rect x="3" y="2" width="2.7" height="10" rx="1"/><rect x="8.3" y="2" width="2.7" height="10" rx="1"/></svg>`}
        </button>
      </div>`;
  }

  /* ---------------- How it works: editorial numbered rail + kinetic micro-widgets ---------------- */
  function StepMicroWidget(props) {
    if (props.n === '01') {
      return html`
        <div className="step-widget" aria-hidden="true">
          <div className="step-wave">
            <span></span><span></span><span></span><span></span><span></span>
          </div>
          <span className="step-widget__tag">Plain text · Ward pinned</span>
        </div>`;
    }
    if (props.n === '02') {
      return html`
        <div className="step-widget" aria-hidden="true">
          <svg className="step-ring" viewBox="0 0 28 28" width="24" height="24">
            <circle cx="14" cy="14" r="10.5" fill="none" stroke="#E2DDD1" strokeWidth="2.5" />
            <circle className="step-ring__arc" cx="14" cy="14" r="10.5" fill="none" stroke="#123C35" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="66" strokeDashoffset="8" transform="rotate(-90 14 14)" />
          </svg>
          <span className="step-widget__tag">Priority scored · 0 dupes</span>
        </div>`;
    }
    return html`
      <div className="step-widget" aria-hidden="true">
        <span className="step-clock"><i className="step-clock__hand"></i></span>
        <span className="step-widget__tag">Auto-escalates on breach</span>
      </div>`;
  }

  function NumberedRail() {
    const [ref, vis] = CP.useReveal(0.15);
    const steps = [
      { n: '01', icon: 'fileText', title: 'Submit in plain language', meta: '≈ 45 seconds · any ward', text: 'A citizen describes the problem naturally — a missing manhole cover, a dead streetlight, sewage in a lane. One tap can load a realistic demo scenario.' },
      { n: '02', icon: 'sparkle', title: 'AI triage & duplicate scan', meta: '≈ 2.4 seconds · 5 departments', text: 'The engine classifies the hazard, scores priority 1–10 with visible reasoning, scans active tickets for duplicates and names the owning department.' },
      { n: '03', icon: 'clock', title: 'SLA clock & auto-escalation', meta: '24–120 hour charter · audit-ready', text: 'Every ticket carries a public deadline. When a clock runs out, the Zonal Commissioner is notified automatically and the breach is etched into the ledger.' }
    ];
    return html`
      <section className="section section--tight" aria-labelledby="how-title">
        <div className="container">
          <${CP.SectionHead} eyebrow="Process · Three Stages" title=${html`<span id="how-title">One complaint. Three clear <em className="accent-italic">steps</em>.</span>`} aside="No manual forwarding between desks. Every stage is time-stamped, visible and audit-ready — from the first keystroke to verification." />
          <div ref=${ref} className=${'rail reveal-stagger' + (vis ? ' is-visible' : '')}>
            <div className="rail__beam" aria-hidden="true"><span></span></div>
            ${steps.map(s => html`
              <article key=${s.n} className="rail__step">
                <div className="rail__top">
                  <span className="rail__num">${s.n}</span>
                  <span className="rail__icon"><${Icon} name=${s.icon} size=${20} /></span>
                </div>
                <h3 className="rail__title">${s.title}</h3>
                <p className="rail__text">${s.text}</p>
                <${StepMicroWidget} n=${s.n} />
                <div className="rail__meta">${s.meta}</div>
              </article>`)}
          </div>
        </div>
      </section>`;
  }

  /* ---------------- Today vs CivicPulse AI split ledger + Velocity Benchmark ---------------- */
  function TodayVsAI() {
    const [ref, vis] = CP.useReveal(0.12);
    const [activeRow, setActiveRow] = useState(null);
    const rows = [
      ['Intake', 'Paper slips, phone calls and WhatsApp forwards sit in different registers.', 'One structured Citizen Desk. Every complaint gets a monospaced serial, a ward and a timestamp.'],
      ['Triage', 'A clerk reads each complaint and guesses which department owns it.', 'AI classifies the hazard, scores priority 1–10 and shows the reasoning behind every call.'],
      ['Routing', 'Files move desk to desk for days before reaching a ward engineer.', 'Auto-routed to the owning department in seconds, with the ward engineer named on the ledger.'],
      ['Duplicates', 'Ten people report the same pothole; ten separate files are opened.', 'A duplicate scan links look-alike complaints, so citizens upvote one tracked ticket instead.'],
      ['Accountability', 'No shared clock. Nobody knows a file is overdue until it is far too late.', 'A 24–120h SLA clock runs on every ticket; a breach auto-escalates to the Zonal Commissioner.'],
      ['Visibility', 'Citizens call the ward office to ask, “What happened to my complaint?”', 'A five-stage transit track and a dispatch ledger anyone can inspect with a ticket ID.']
    ];
    const oldMark = html`<span className="mark mark--x" aria-hidden="true"><${Icon} name="close" size=${10} stroke=${2.6} /></span>`;
    const newMark = html`<span className="mark mark--tick" aria-hidden="true"><${Icon} name="check" size=${10} stroke=${2.8} /></span>`;

    return html`
      <div ref=${ref} className=${'reveal' + (vis ? ' is-visible' : '')}>
        <!-- Animated Resolution Velocity Benchmark -->
        <div className="panel velocity-bench">
          <div className="velocity-bench__head">
            <div>
              <span className="micro" style=${{ color: 'var(--terracotta)' }}>Resolution Velocity Benchmark</span>
              <div className="velocity-bench__title">Average days from filing to verified closure</div>
            </div>
            <span className="pill pill--spruce pill--dot">3.2× Faster Resolution</span>
          </div>
          <div className="velocity-bench__bars">
            <div className="vbar">
              <div className="vbar__meta">
                <span>Manual paper & phone register</span>
                <b className="mono">~20.0 DAYS</b>
              </div>
              <div className="vbar__track"><i className="vbar__fill vbar__fill--old" style=${{ width: vis ? '100%' : '0%' }}></i></div>
            </div>
            <div className="vbar">
              <div className="vbar__meta">
                <span style=${{ color: 'var(--spruce)', fontWeight: 700 }}>CivicPulse AI command ledger</span>
                <b className="mono" style=${{ color: 'var(--terracotta)' }}>6.2 DAYS · TARGET UNDER 7D</b>
              </div>
              <div className="vbar__track"><i className="vbar__fill vbar__fill--new" style=${{ width: vis ? '31%' : '0%' }}></i></div>
            </div>
          </div>
        </div>

        <div className="compare" onMouseLeave=${() => setActiveRow(null)}>
          <div className="compare-col compare-col--old">
            <div className="compare-col__head">
              <div>
                <div className="compare-col__title">The manual today</div>
                <div className="compare-col__sub">Sandstone ledger · ~20 days average</div>
              </div>
              <span className="pill pill--high">Before</span>
            </div>
            ${rows.map((r, idx) => html`
              <div
                key=${r[0]}
                className=${'compare-row' + (activeRow === idx ? ' is-paired' : '')}
                onMouseEnter=${() => setActiveRow(idx)}
              >
                <div className="compare-row__stage">${oldMark} ${r[0]}</div>
                <div className="compare-row__text">${r[1]}</div>
              </div>`)}
          </div>
          <div className="compare-col compare-col--new">
            <div className="compare-col__head">
              <div>
                <div className="compare-col__title">With CivicPulse AI</div>
                <div className="compare-col__sub">Spruce ledger · under 7 days, clocked</div>
              </div>
              <span className="pill pill--spruce">After</span>
            </div>
            ${rows.map((r, idx) => html`
              <div
                key=${r[0]}
                className=${'compare-row' + (activeRow === idx ? ' is-paired' : '')}
                onMouseEnter=${() => setActiveRow(idx)}
              >
                <div className="compare-row__stage" style=${{ color: 'var(--spruce)' }}>${newMark} ${r[0]}</div>
                <div className="compare-row__text">${r[2]}</div>
              </div>`)}
          </div>
        </div>
      </div>`;
  }

  /* ---------------- Departments directory (3 + 2) ---------------- */
  function DeptDirectory(props) {
    const { state, now } = props;
    const [ref, vis] = CP.useReveal(0.12);
    const stats = CP.DEPTS.map(d => {
      const list = state.tickets.filter(t => t.dept === d.code);
      const open = list.filter(t => t.status !== 'resolved');
      const esc = open.filter(t => CP.isEscalated(t, now));
      const resolved = list.length - open.length;
      const avgPri = list.length ? (list.reduce((a, t) => a + t.priority, 0) / list.length).toFixed(1) : '—';
      const pctOpen = list.length ? Math.round((open.length / list.length) * 100) : 0;
      return { d, open: open.length, esc: esc.length, resolved, avgPri, total: list.length, pctOpen };
    });
    return html`
      <div ref=${ref} className=${'dept-grid reveal-stagger' + (vis ? ' is-visible' : '')}>
        ${stats.map((s, i) => html`
          <a key=${s.d.code} className="dept-card" href=${'#/officer?dept=' + s.d.code} style=${{ color: 'inherit' }} aria-label=${'Open ' + s.d.full + ' queue'}>
            <div className="dept-card__top">
              <span className="dept-card__code">${s.d.code}</span>
              <span className="dept-card__idx">DEPT · 0${i + 1} / 05</span>
            </div>
            <div>
              <div className="dept-card__name">${s.d.name}</div>
              <div className="dept-card__desc" style=${{ marginTop: '5px' }}>${s.d.desc}</div>
            </div>
            <div className="dept-card__bar" aria-hidden="true">
              <i style=${{ width: (vis ? s.pctOpen : 0) + '%', background: s.esc > 0 ? 'var(--terracotta-line)' : 'var(--spruce)' }}></i>
            </div>
            <div className="dept-card__foot">
              <span className="dept-stat"><b>${String(s.open).padStart(2, '0')}</b> open</span>
              <span className=${'dept-stat' + (s.esc > 0 ? ' dept-stat--crit' : '')}><b>${String(s.esc).padStart(2, '0')}</b> escalated</span>
              <span className="dept-stat"><b>${s.avgPri}</b> avg score</span>
              <span className="dept-card__go" aria-hidden="true"><${Icon} name="arrowRight" size=${17} /></span>
            </div>
          </a>`)}
      </div>`;
  }

  /* ---------------- Closing Command Callout Finale ---------------- */
  function CommandFinale(props) {
    const { state, activeCount, escalatedCount } = props;
    const [ref, vis] = CP.useReveal(0.15);

    const onSim = () => {
      const res = CP.store.toggleBreachSim();
      if (res.active) {
        CP.toast('Clock advanced +48h across all 10 wards — ' + res.newly + ' newly breached ticket(s) auto-escalated.', 'error', 'SLA +48h Simulation Active');
      } else {
        CP.toast('Live clock restored — ' + res.restored + ' simulated escalation(s) cleared.', 'info', 'Live Clock Restored');
      }
    };

    return html`
      <section className="section section--tight" aria-labelledby="finale-title">
        <div className="container">
          <div ref=${ref} className=${'finale grid-dark reveal' + (vis ? ' is-visible' : '')}>
            <div className="finale__content">
              <div className="eyebrow eyebrow--on-dark">Interactive Command Demo · AMC</div>
              <h2 className="finale__title" id="finale-title">See accountability in action.</h2>
              <p className="finale__copy">File a live complaint, inspect any ticket’s five-stage dispatch ledger, or simulate a <b>+48h SLA breach</b> right here to see the ward pulse map and escalation counters respond immediately.</p>
              <div className="finale__actions">
                <a className="btn btn--on-dark btn--lg" href="#/report">File a Grievance <span className="arrow" aria-hidden="true">→</span></a>
                <a className="btn btn--on-dark-outline btn--lg" href="#/track/CP-2026-4821"><${Icon} name="eye" size=${17} /> Inspect Live Dossier</a>
                <button type="button" className=${'btn btn--lg ' + (state.breachSim ? 'btn--danger' : 'btn--terracotta')} onClick=${onSim}>
                  <${Icon} name="bolt" size=${17} />
                  ${state.breachSim ? 'Restore Live Clock' : 'Simulate +48h SLA Breach'}
                </button>
              </div>
            </div>
            <div className="finale__ledger">
              <div className="finale__ledger-head">
                <span>COMMAND TELEMETRY</span>
                <span className="live-dot" aria-hidden="true"></span>
              </div>
              <div className="finale__stat">
                <span>Active open queue</span>
                <b>${String(activeCount).padStart(2, '0')} tickets</b>
              </div>
              <div className="finale__stat">
                <span>Escalated to Commissioner</span>
                <b style=${{ color: escalatedCount > 0 ? '#FF9AA4' : '#8FD6B4' }}>${String(escalatedCount).padStart(2, '0')} active</b>
              </div>
              <div className="finale__stat">
                <span>SLA clock mode</span>
                <b>${state.breachSim ? '+48h Simulation' : 'Live Wall Clock'}</b>
              </div>
              <a href="#/analytics" className="finale__stat finale__stat--link">
                <span>Explore 12-month analytics</span>
                <b>View charts →</b>
              </a>
            </div>
          </div>
        </div>
      </section>`;
  }

  /* ---------------- Hero headline: words rise in one by one ---------------- */
  function Words({ text, start }) {
    const parts = text.split(' ');
    const out = [];
    parts.forEach((w, i) => {
      out.push(html`<span key=${'w' + i} className="hw"><span style=${{ '--i': start + i }}>${w}</span></span>`);
      if (i < parts.length - 1) out.push(' ');
    });
    return out;
  }

  /* ---------------- Hero case deck: the most urgent open cases, shuffled ---------------- */
  function CaseCard({ t, now, front }) {
    const dept = CP.DEPTS.find(d => d.code === t.dept);
    const sla = CP.slaState(t, now);
    const esc = CP.isEscalated(t, now);
    return html`
      <div className="city-case-top"><span className="city-case-live"><i></i> ${front ? 'Current case spotlight' : 'In the queue'}</span><${Icon} name="external" size=${15}/></div>
      <div className="city-case-main">
        <span className=${'city-case-icon' + (esc ? ' is-esc' : '')}><${Icon} name="alert" size=${24}/></span>
        <div><span className="city-case-id">${t.id} · ${t.ward}</span><strong>${t.title}</strong></div>
      </div>
      <div className="city-case-progress">
        <span><i></i> Priority <b>${t.priority}/10</b></span>
        <span><${Icon} name="clock" size=${13}/> SLA <b>${sla.breached ? 'Overdue' : CP.fmtDuration(Math.max(0, sla.remainingMs)) + ' left'}</b></span>
      </div>
      <div className="city-case-bottom"><span><${Icon} name="route" size=${14}/> ${dept ? dept.full : t.dept}</span><${CP.SeverityPill} severity=${t.severity}/></div>`;
  }

  function CaseDeck({ cases, now, paused }) {
    const [idx, setIdx] = useState(0);
    const [prev, setPrev] = useState(null);
    const [hold, setHold] = useState(false);
    const n = cases.length;
    const reduced = CP.prefersReducedMotion();
    const stopped = paused || hold || n < 2;
    const show = (next) => { setPrev(idx); setIdx(((next % n) + n) % n); };
    /* The progress bar drives the rotation, so pausing it (hover, focus,
       motion toggle) keeps the timer and the deck perfectly in sync. */
    const onTimerEnd = () => { if (!reduced && !stopped) show(idx + 1); };
    useEffect(() => { if (idx >= n) setIdx(0); }, [n]);
    return html`
      <div className="hero-deck entrance" style=${{ '--enter': '620ms' }}
        onMouseEnter=${() => setHold(true)} onMouseLeave=${() => setHold(false)}
        onFocusCapture=${() => setHold(true)} onBlurCapture=${e => { if (!e.currentTarget.contains(e.relatedTarget)) setHold(false); }}>
        <div className="hero-deck__stack">
          ${cases.map((t, i) => {
            const pos = (i - idx + n) % n;
            const front = pos === 0;
            const cls = 'deck-card deck-pos-' + Math.min(pos, 2) + (front ? ' city-case is-front' : '') + (i === prev && !front ? ' is-leaving' : '');
            return html`<a key=${t.id} className=${cls} href=${'#/track/' + t.id} tabIndex=${front ? 0 : -1} aria-hidden=${front ? undefined : 'true'}>
              <${CaseCard} t=${t} now=${now} front=${front}/>
            </a>`;
          })}
        </div>
        ${n > 1 ? html`
          <div className="hero-deck__nav">
            <div className="hero-deck__dots" role="group" aria-label="Spotlight cases">
              ${cases.map((t, i) => html`<button key=${t.id} type="button" className=${'hero-deck__dot' + (i === idx ? ' is-on' : '')} aria-label=${'Show case ' + t.id} aria-pressed=${i === idx} onClick=${() => i !== idx && show(i)}>
                ${i === idx ? html`<i key=${'p' + idx} className=${stopped || reduced ? 'is-held' : ''} onAnimationEnd=${onTimerEnd}></i>` : null}
              </button>`)}
            </div>
            <span className="hero-deck__count">${String(idx + 1).padStart(2, '0')} / ${String(n).padStart(2, '0')}</span>
          </div>` : null}
      </div>`;
  }

  /* ---------------- Landing: city-led storytelling, live ledger and interactive AI ---------------- */
  function HomePage() {
    const app = React.useContext(CP.AppCtx);
    const { state, now } = app;
    const photoRef = useRef(null);
    const heroRef = useRef(null);
    const [motionPaused, setMotionPaused] = useState(false);
    const active = state.tickets.filter(t => t.status !== 'resolved');
    const escalated = active.filter(t => CP.isEscalated(t, now));
    const resolved = state.tickets.length - active.length;
    const ranked = [...active].sort((a,b) => Number(CP.isEscalated(b, now)) - Number(CP.isEscalated(a, now)) || b.priority - a.priority);
    const spotlight = ranked[0];
    const deckCases = ranked.slice(0, 3);

    /* Scroll-linked depth: the photo sinks, the copy lifts and fades as the hero leaves. */
    useEffect(() => {
      const hero = heroRef.current;
      if (!hero || CP.prefersReducedMotion()) return;
      let raf = 0;
      const update = () => {
        raf = 0;
        const h = hero.offsetHeight || 1;
        const p = Math.max(0, Math.min(1, (window.scrollY || 0) / h));
        hero.style.setProperty('--hs', p.toFixed(4));
      };
      const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
      update();
      window.addEventListener('scroll', onScroll, { passive: true });
      return () => { window.removeEventListener('scroll', onScroll); if (raf) cancelAnimationFrame(raf); };
    }, []);

    const editPhoto = e => {
      if (!photoRef.current || CP.prefersReducedMotion() || !matchMedia('(pointer: fine)').matches) return;
      const r = e.currentTarget.getBoundingClientRect();
      photoRef.current.style.setProperty('--px', (((e.clientX-r.left)/r.width-.5)*12).toFixed(2)+'px');
      photoRef.current.style.setProperty('--py', (((e.clientY-r.top)/r.height-.5)*8).toFixed(2)+'px');
      e.currentTarget.style.setProperty('--mx', (e.clientX - r.left).toFixed(0) + 'px');
      e.currentTarget.style.setProperty('--my', (e.clientY - r.top).toFixed(0) + 'px');
      e.currentTarget.classList.add('is-glowing');
    };
    const resetPhoto = () => {
      if (photoRef.current) { photoRef.current.style.removeProperty('--px'); photoRef.current.style.removeProperty('--py'); }
      if (heroRef.current) heroRef.current.classList.remove('is-glowing');
    };
    const scrollOn = () => {
      const target = document.querySelector('.city-ledger');
      if (target) window.scrollTo({ top: target.getBoundingClientRect().top + window.scrollY - 96, behavior: CP.prefersReducedMotion() ? 'auto' : 'smooth' });
    };
    const seeDemo = () => {
      const target = document.getElementById('live-demo');
      if (target) target.scrollIntoView({behavior:CP.prefersReducedMotion()?'auto':'smooth',block:'start'});
    };
    const metrics = [
      {icon:'inbox', value:active.length, label:'Open reports', desc:'Across the current ledger', path:'/officer?status=active', tone:'spruce'},
      {icon:'alert', value:escalated.length, label:'Escalated', desc:'Needs officer attention', path:'/officer?focus=escalated', tone:'warning'},
      {icon:'checkCircle', value:resolved, label:'Resolved', desc:'Cases marked closed', path:'/officer?status=resolved', tone:'green'},
      {icon:'mapPin', value:CP.WARDS.length, label:'Wards covered', desc:'Prototype service area', path:'/analytics', tone:'spruce'}
    ];

    return html`
      <div className="home-refined">
        <section ref=${heroRef} className=${'cinema-hero cinema-hero--motion cinema-hero--fx'+(motionPaused?' is-motion-paused':'')} aria-labelledby="hero-title" onPointerMove=${motionPaused?undefined:editPhoto} onPointerLeave=${resetPhoto}>
          <div className="cinema-photo" ref=${photoRef} aria-hidden="true"></div>
          <div className="cinema-overlay" aria-hidden="true"></div>
          <${CP.HeroMotion} paused=${motionPaused}/>
          <div className="cinema-glow" aria-hidden="true"></div>
          <div className="container cinema-inner">
            <div className="cinema-copy">
              <div className="city-kicker entrance" style=${{'--enter':'60ms'}}><span className="city-kicker-dot"></span> CIVICPULSE AI <span className="kicker-line"></span> AHMEDABAD</div>
              <h1 id="hero-title" className="cinema-title cinema-title--words" aria-label="A city that listens. A system that acts.">
                <span className="hl" aria-hidden="true"><${Words} text="A city that listens." start=${0}/></span>
                <span className="hl hl--accent" aria-hidden="true"><em><${Words} text="A system that acts." start=${4}/></em>
                  <svg className="hl-stroke" viewBox="0 0 400 24" preserveAspectRatio="none" aria-hidden="true"><path d="M4 16 C 70 6, 150 5, 230 10 S 350 19, 396 8" pathLength="100"/></svg>
                </span>
              </h1>
              <p className="cinema-intro entrance" style=${{'--enter':'310ms'}}>Report a civic issue in your own words. AI routes it to the right department, tracks its deadline and keeps every step accountable.</p>
              <div className="cinema-actions entrance" style=${{'--enter':'420ms'}}>
                <a className="cinema-btn cinema-btn--primary" href="#/report"><${Icon} name="plus" size=${19} /> File a grievance <${Icon} name="arrowRight" size=${17} /></a>
                <a className="cinema-btn cinema-btn--secondary" href="#/track"><${Icon} name="search" size=${18} /> Track a ticket</a>
              </div>
              <button type="button" className="demo-link entrance" style=${{'--enter':'510ms'}} onClick=${seeDemo}><span className="demo-play"><${Icon} name="sparkle" size=${16} /></span> Watch AI triage in action <${Icon} name="chevronDown" size=${15} /></button>
              <div className="city-proof entrance" style=${{'--enter':'580ms'}}><${Icon} name="shield" size=${16} /> <span>Prototype for accountable city services <span className="proof-divider">·</span> Local demo data</span></div>
            </div>
            <div className="cinema-side">
              <div className="cinema-side-head">
              <div className="city-caption entrance" style=${{'--enter':'460ms'}}><${Icon} name="mapPin" size=${15} /> <span>Ahmedabad riverfront <small>AI-generated concept imagery</small></span></div>
                <button className="hero-motion-toggle" type="button" aria-label=${motionPaused?'Resume background motion':'Pause background motion'} aria-pressed=${motionPaused} title=${motionPaused?'Resume background motion':'Pause background motion'} onClick=${()=>{resetPhoto();setMotionPaused(v=>!v);}}>
                  ${motionPaused?html`<svg viewBox="0 0 16 16" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M5 3l8 5-8 5z"/></svg>`:html`<svg viewBox="0 0 16 16" width="15" height="15" fill="currentColor" aria-hidden="true"><rect x="4" y="3" width="2.5" height="10" rx="1"/><rect x="9.5" y="3" width="2.5" height="10" rx="1"/></svg>`}
                </button>
              </div>
              ${spotlight ? html`<${CaseDeck} cases=${deckCases} now=${now} paused=${motionPaused}/>`
                : html`<a className="city-case entrance" href="#/report"><div className="city-case-top"><span className="city-case-live"><i></i> No open cases</span><${Icon} name="external" size=${15}/></div><strong>Start a new report</strong></a>`}
            </div>
          </div>
          <button type="button" className="hero-scroll-cue entrance" style=${{'--enter':'900ms'}} onClick=${scrollOn} aria-label="Scroll to the live ledger">
            <span className="hero-scroll-cue__mouse" aria-hidden="true"><i></i></span>
            <span>Scroll to explore</span>
          </button>
          <div className="hero-bottomline" aria-hidden="true"></div>
        </section>

        <section className="city-ledger" aria-label="Current demo ledger">
          <div className="container city-ledger-inner">
            ${metrics.map((m,i)=>html`<a key=${m.label} href=${'#'+m.path} className=${'city-metric metric-'+m.tone} style=${{'--enter':(i*65)+'ms'}}>
              <span className="city-metric-icon"><${Icon} name=${m.icon} size=${22}/></span><div><div className="city-metric-value"><b className="city-metric-number"><${CP.CountUp} value=${m.value} pad=${2} duration=${720}/></b><span className="city-metric-name">${m.label}</span></div><small>${m.desc}</small></div><${Icon} name="chevronRight" size=${17} />
            </a>`)}
          </div>
        </section>
        <${LiveTicker} state=${state} now=${now} />

        <section className="section live-demo-section" id="live-demo" aria-labelledby="live-demo-title">
          <div className="container live-demo-layout">
            <div className="live-demo-copy">
              <div className="eyebrow">Interactive AI demo</div>
              <h2 id="live-demo-title">From citizen words to <em>real action.</em></h2>
              <p>Choose a sample complaint and watch the triage engine turn it into a structured, scored and routed case.</p>
              <ul className="demo-benefits">
                <li><span className="benefit-icon"><${Icon} name="route" size=${21}/></span><div><strong>Intelligent routing</strong><span>Identify the responsible department.</span></div></li>
                <li><span className="benefit-icon"><${Icon} name="target" size=${21}/></span><div><strong>Transparent prioritisation</strong><span>See the severity and reasoning together.</span></div></li>
                <li><span className="benefit-icon"><${Icon} name="clock" size=${21}/></span><div><strong>Accountable deadlines</strong><span>A visible SLA and escalation trail.</span></div></li>
              </ul>
              <a className="btn btn--primary btn--lg" href="#/officer"><${Icon} name="compass" size=${18}/> Open officer command <${Icon} name="arrowRight" size=${17}/></a>
            </div>
            <div className="live-demo-visual"><${HeroPreview}/></div>
          </div>
        </section>

        <${NumberedRail} />

        <section className="section home-wards" aria-labelledby="pulse-title">
          <div className="container">
            <${CP.SectionHead} eyebrow="City intelligence" title=${html`<span id="pulse-title">Every ward, <em className="accent-italic">in view.</em></span>`} aside="Select a ward to explore its active cases, then open its queue. The map reflects the current demo ledger." />
            <${CP.WardIntelligence} state=${state} now=${now} paused=${motionPaused} onToggleMotion=${()=>setMotionPaused(v=>!v)}/>
          </div>
        </section>

        <section className="section section--ruled home-comparison" aria-labelledby="compare-title">
          <div className="container">
            <${CP.SectionHead} eyebrow="The case for change" title=${html`<span id="compare-title">Less waiting. <em className="accent-italic">More accountability.</em></span>`} aside="An illustrative comparison of manual forwarding and the CivicPulse prototype. The resolution times are demo benchmarks, not measured AMC outcomes." />
            <${TodayVsAI} />
          </div>
        </section>

        <section className="section section--ruled home-depts" aria-labelledby="dept-title">
          <div className="container">
            <${CP.SectionHead} eyebrow="Department directory" title=${html`<span id="dept-title">Five departments. <em className="accent-italic">One queue.</em></span>`} aside="Select a department to open its filtered command view. Counts update with your local ledger." />
            <${DeptDirectory} state=${state} now=${now} go=${app.go} />
          </div>
        </section>

        <${CommandFinale} state=${state} activeCount=${active.length} escalatedCount=${escalated.length} />
      </div>`;
  }

  CP.HomePage = HomePage;
})();
