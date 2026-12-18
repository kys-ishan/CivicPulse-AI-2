/* CivicPulse AI — Page 5: Analytics (Chalk Ivory editorial panels · Recharts) */
(function () {
  window.CP = window.CP || {};
  const html = CP.html;
  const { useMemo, useState } = React;
  const Icon = CP.Icon;

  /* Palette constants for charts */
  const COL = {
    spruce: '#123C35', terracotta: '#C85A32', teal: '#1E5F74', saffron: '#B45309',
    stone: '#8A948F', grid: '#E6E1D6', muted: '#646F6B', ink: '#161E1C', pine: '#112220'
  };
  const AXIS_TICK = { fill: '#646F6B', fontSize: 10.5, fontFamily: 'JetBrains Mono, monospace', fontWeight: 500 };
  const SEV_COLORS = { Critical: '#C85A32', High: '#B45309', Medium: '#1E5F74', Low: '#123C35' };
  const SEV_ORDER = ['Critical', 'High', 'Medium', 'Low'];

  /* 12-month resolution velocity story (days to close) */
  const VELOCITY = [
    { m: 'Jan', manual: 19.8, cp: 19.8, note: 'Paper register baseline' },
    { m: 'Feb', manual: 20.1, cp: 20.1, note: 'Paper register baseline' },
    { m: 'Mar', manual: 19.6, cp: 19.6, note: 'Paper register baseline' },
    { m: 'Apr', manual: 19.9, cp: 18.4, note: 'Pilot goes live · 3 wards' },
    { m: 'May', manual: 19.4, cp: 15.8, note: 'AI triage at the citizen desk' },
    { m: 'Jun', manual: 19.7, cp: 13.6, note: 'Auto-routing to 5 departments' },
    { m: 'Jul', manual: 19.2, cp: 11.9, note: 'SLA clocks visible to citizens' },
    { m: 'Aug', manual: 19.5, cp: 10.4, note: 'Duplicate scan cuts repeat filings' },
    { m: 'Sep', manual: 19.0, cp: 9.1, note: 'Escalation queue reaches Zonal desk' },
    { m: 'Oct', manual: 19.3, cp: 8.0, note: 'All 10 wards now under command' },
    { m: 'Nov', manual: 19.6, cp: 6.9, note: 'Officer notes close the loop' },
    { m: 'Dec', manual: 19.8, cp: 6.2, note: '6.2-day rolling average' }
  ];

  /* 12-week flow story */
  const WEEKLY = [
    { w: 'W01', received: 24, resolved: 17, escalated: 6 },
    { w: 'W02', received: 28, resolved: 21, escalated: 5 },
    { w: 'W03', received: 26, resolved: 24, escalated: 4 },
    { w: 'W04', received: 33, resolved: 27, escalated: 5 },
    { w: 'W05', received: 31, resolved: 30, escalated: 3 },
    { w: 'W06', received: 38, resolved: 33, escalated: 4 },
    { w: 'W07', received: 36, resolved: 35, escalated: 3 },
    { w: 'W08', received: 42, resolved: 38, escalated: 4 },
    { w: 'W09', received: 40, resolved: 41, escalated: 2 },
    { w: 'W10', received: 46, resolved: 44, escalated: 3 },
    { w: 'W11', received: 44, resolved: 47, escalated: 2 },
    { w: 'W12', received: 49, resolved: 50, escalated: 2 }
  ];

  /* ---------------- custom pine tooltip ---------------- */
  function TooltipCard(props) {
    const { active, payload, label, labelPrefix, unit, total } = props;
    if (!active || !payload || !payload.length) return null;
    const head = (labelPrefix ? labelPrefix + ' ' : '') + label;
    return html`
      <div className="chart-tooltip">
        <div className="chart-tooltip__label">${head}</div>
        ${payload.map((p, i) => {
          const val = p.value;
          const name = p.name || (p.payload && p.payload.name) || '';
          const color = (p.payload && p.payload.fill) || p.color || p.stroke || COL.terracotta;
          return html`
            <div key=${i} className="chart-tooltip__row">
              <span className="chart-tooltip__key"><span className="chart-tooltip__sw" style=${{ background: color }}></span>${name}</span>
              <b>${val}${unit || ''}${total ? ' · ' + Math.round((val / total) * 100) + '%' : ''}</b>
            </div>`;
        })}
        ${props.extra ? html`<div style=${{ marginTop: '6px', paddingTop: '6px', borderTop: '1px solid rgba(253,252,250,0.16)', fontSize: '11px', color: '#A6B8B3', lineHeight: 1.45 }}>${props.extra}</div>` : null}
      </div>`;
  }

  /* ---------------- panel shell ---------------- */
  /* Charts draw themselves when they scroll into view: the chart body is
     remounted at that moment so Recharts plays its entrance animation. */
  function Panel(props) {
    const [ref, seen] = CP.useReveal(0.2);
    return html`
      <section ref=${ref} className=${'panel chart-panel' + (props.wide ? ' chart-panel--wide' : '')} aria-label=${props.title}>
        <div className="chart-panel__meta">
          <span className="chart-panel__fig">${props.fig}</span>
          <span className="chart-panel__tag"><span className="live-dot" style=${{ width: '5px', height: '5px' }} aria-hidden="true"></span>${props.tag}</span>
        </div>
        <h2 className="chart-panel__title">${props.title}</h2>
        <p className="chart-panel__sub">${props.sub}</p>
        <div className="chart-panel__body" key=${seen ? 'seen' : 'wait'}>${props.children}</div>
      </section>`;
  }

  /* ---------------- Analytics page ---------------- */
  function AnalyticsPage() {
    const app = React.useContext(CP.AppCtx);
    const { state, now } = app;
    const R = window.Recharts;
    const [activeSlice, setActiveSlice] = useState(null);

    /* ---- live derived datasets ---- */
    const live = useMemo(() => {
      const tickets = state.tickets;
      const active = tickets.filter(t => t.status !== 'resolved');
      const resolved = tickets.filter(t => t.status === 'resolved');

      /* severity mix of active tickets */
      const sevCounts = { Critical: 0, High: 0, Medium: 0, Low: 0 };
      active.forEach(t => { sevCounts[t.severity] = (sevCounts[t.severity] || 0) + 1; });
      const sevData = SEV_ORDER.map(s => ({ name: s, value: sevCounts[s], fill: SEV_COLORS[s] })).filter(d => d.value > 0);

      /* department active vs resolved */
      const deptData = CP.DEPTS.map(d => {
        const list = tickets.filter(t => t.dept === d.code);
        return {
          name: d.code, full: d.name,
          Active: list.filter(t => t.status !== 'resolved').length,
          Resolved: list.filter(t => t.status === 'resolved').length
        };
      });

      /* ward load — active tickets, highest first */
      const wardData = CP.WARDS.map(w => ({
        name: w.name,
        Active: active.filter(t => t.ward === w.name).length,
        escalated: active.filter(t => t.ward === w.name && CP.isEscalated(t, now)).length
      })).sort((a, b) => b.Active - a.Active || a.name.localeCompare(b.name));

      /* open by ward for zero-count lookup */
      const escalated = active.filter(t => CP.isEscalated(t, now));
      const breached = active.filter(t => CP.isBreached(t, now));
      const critical = active.filter(t => t.severity === 'Critical' || CP.isEscalated(t, now));
      const openByWard = {};
      CP.WARDS.forEach(w => { openByWard[w.name] = 0; });
      active.forEach(t => { openByWard[t.ward] = (openByWard[t.ward] || 0) + 1; });

      const avgPri = active.length ? active.reduce((a, t) => a + t.priority, 0) / active.length : 0;
      const avgTag = (t) => (t.ai && t.ai.tags && t.ai.tags.length) ? t.ai.tags : ['#civic-issue'];

      /* tag frequency across all tickets */
      const tagCount = {};
      tickets.forEach(t => avgTag(t).forEach(tag => { tagCount[tag] = (tagCount[tag] || 0) + 1; }));
      const topTags = Object.keys(tagCount).map(k => ({ tag: k, n: tagCount[k] })).sort((a, b) => b.n - a.n).slice(0, 4);

      return {
        active, resolved, escalated, breached, critical, sevData, deptData, wardData, openByWard, avgPri, topTags,
        criticalCount: active.filter(t => t.severity === 'Critical').length,
        highCount: active.filter(t => t.severity === 'High').length
      };
    }, [state.tickets, now]);

    const totalOpen = live.active.length;
    const topWard = live.wardData[0];
    const busiestDept = live.deptData.slice().sort((a, b) => b.Active - a.Active)[0];
    const compliance = totalOpen ? Math.round(((totalOpen - live.breached.length) / totalOpen) * 1000) / 10 : 100;

    return html`
      <div>
        <section className="page-head blueprint" aria-labelledby="analytics-title">
          <div className="container">
            <div className="page-head__row">
              <div>
                <div className="eyebrow">Intelligence · Command Analytics</div>
                <h1 className="page-head__title" id="analytics-title">The city, <em className="accent-italic">measured</em>.</h1>
                <p className="page-head__sub">Explore the current demo ledger alongside illustrative resolution benchmarks — see where risk is concentrated and which wards are carrying the load.</p>
              </div>
              <div style=${{ display: 'flex', gap: '8px', flexWrap: 'wrap', paddingBottom: '4px' }}>
                <span className="pill pill--spruce pill--dot">Live ledger · ${state.tickets.length} tickets</span>
                ${state.breachSim ? html`<span className="pill pill--critical">+48h simulated clock</span>` : null}
              </div>
            </div>
          </div>
        </section>

        <div className="container analytics-body">
          <!-- KPI STRIP -->
          <div className="metrics" role="list" aria-label="Analytics headline metrics">
            <div className="metric" role="listitem">
              <div className="metric__top"><span>Demo Resolution Benchmark</span><span className="metric__dot metric__dot--terra" aria-hidden="true"></span></div>
              <div className="metric__val"><${CP.CountUp} value=${6.2} decimals=${1} duration=${800} /><small>days · down 69%</small></div>
              <div className="metric__sub">Illustrative comparison: 19.8 days vs 6.2 days</div>
            </div>
            <div className="metric" role="listitem">
              <div className="metric__top"><span>Avg Open Priority</span><span className="metric__dot metric__dot--saffron" aria-hidden="true"></span></div>
              <div className=${'metric__val' + (live.avgPri >= 7 ? ' is-alert' : '')}><${CP.CountUp} value=${live.avgPri} decimals=${1} duration=${800} /><small>/ 10</small></div>
              <div className="metric__sub">${live.criticalCount} critical · ${live.highCount} high in open queue</div>
            </div>
            <div className="metric" role="listitem">
              <div className="metric__top"><span>SLA Compliance</span><span className="metric__dot" aria-hidden="true"></span></div>
              <div className=${'metric__val' + (compliance < 100 ? ' is-alert' : '')}><${CP.CountUp} value=${compliance} decimals=${1} duration=${850} /><small>%</small></div>
              <div className="metric__sub">${live.breached.length} of ${totalOpen} open tickets past charter${state.breachSim ? ' (simulated +48h)' : ''}</div>
            </div>
            <div className="metric" role="listitem">
              <div className="metric__top"><span>Demo Auto-Routing Benchmark</span><span className="metric__dot metric__dot--teal" aria-hidden="true"></span></div>
              <div className="metric__val"><${CP.CountUp} value=${98.4} decimals=${1} duration=${900} /><small>%</small></div>
              <div className="metric__sub">Illustrative target; not observed AMC performance</div>
            </div>
          </div>

          <div className="charts-grid">
            <!-- FIG 01 · Resolution velocity -->
            <${Panel} fig="Fig. 01 · Longitudinal" tag="12-month view"
              title="What faster resolution could look like."
              sub="Illustrative monthly benchmark, not measured municipal outcomes. The dashed line is a manual baseline; the spruce line is the demo trajectory.">
              <div className="chart-legend">
                <span><i className="is-line" style=${{ background: COL.stone }}></i> Manual baseline</span>
                <span><i className="is-line" style=${{ background: COL.spruce }}></i> CivicPulse AI</span>
                <span><i style=${{ background: 'rgba(18,60,53,0.14)', border: '1px solid ' + COL.spruce, height: '11px' }}></i> Pilot live</span>
              </div>
              <div className="chart-frame" style=${{ height: '262px' }}>
                <${R.ResponsiveContainer} width="100%" height="100%">
                  <${R.AreaChart} data=${VELOCITY} margin=${{ top: 14, right: 12, left: -14, bottom: 0 }}>
                    <defs>
                      <linearGradient id="velFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor=${COL.spruce} stopOpacity=${0.2} />
                        <stop offset="100%" stopColor=${COL.spruce} stopOpacity=${0} />
                      </linearGradient>
                    </defs>
                    <${R.CartesianGrid} stroke=${COL.grid} strokeDasharray="3 5" vertical=${false} />
                    <${R.XAxis} dataKey="m" tick=${AXIS_TICK} tickLine=${false} axisLine=${{ stroke: '#CFC8BA' }} dy=${8} />
                    <${R.YAxis} domain=${[0, 24]} ticks=${[0, 6, 12, 18, 24]} tick=${AXIS_TICK} tickLine=${false} axisLine=${false} width=${44} />
                    <${R.Tooltip} cursor=${{ stroke: '#BDB5A6', strokeDasharray: '3 3' }} content=${html`<${TooltipCard} labelPrefix="2026 ·" unit=" days" />`} />
                    <${R.Area} type="monotone" dataKey="cp" name="CivicPulse AI" stroke=${COL.spruce} strokeWidth=${2.6} fill="url(#velFill)" dot=${{ r: 2.5, fill: COL.spruce, strokeWidth: 0 }} activeDot=${{ r: 4.5, fill: COL.spruce, stroke: '#FDFCFA', strokeWidth: 2 }} />
                    <${R.Line} type="monotone" dataKey="manual" name="Manual baseline" stroke=${COL.stone} strokeWidth=${1.8} strokeDasharray="6 5" dot=${false} activeDot=${{ r: 4, fill: COL.stone, stroke: '#FDFCFA', strokeWidth: 2 }} />
                  </${R.AreaChart}>
                </${R.ResponsiveContainer}>
              </div>
              <div className="chart-note">
                <span><b>−69%</b> days to close · 19.8 → 6.2</span>
                <span>Pilot launched April 2026 · 10 wards by October</span>
              </div>
            </${Panel}>

            <!-- FIG 02 · Active severity mix (live donut) -->
            <${Panel} fig="Fig. 02 · Live ledger" tag="Updates with tickets"
              title="What is open tonight, by severity."
              sub="Share of the active queue sitting in each severity band. Hover a slice or legend row to isolate it.">
              <div className="donut-layout" style=${{ marginTop: '10px' }}>
                <div className="donut-center" style=${{ position: 'relative', width: '100%', height: '224px' }}>
                  <${R.ResponsiveContainer} width="100%" height="100%">
                    <${R.PieChart}>
                      <${R.Pie} data=${live.sevData.length ? live.sevData : [{ name: 'Queue clear', value: 1, fill: '#D9D3C7' }]}
                        dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius=${70} outerRadius=${94} paddingAngle=${2.5} stroke="#FDFCFA" strokeWidth=${2}
                        onMouseEnter=${(_, idx) => setActiveSlice(idx)} onMouseLeave=${() => setActiveSlice(null)}
                        isAnimationActive=${true} animationDuration=${650}>
                        ${(live.sevData.length ? live.sevData : [{ name: 'Queue clear', value: 1, fill: '#D9D3C7' }]).map((d, i) => html`
                          <${R.Cell} key=${d.name} fill=${d.fill} opacity=${activeSlice == null || activeSlice === i ? 1 : 0.35} style=${{ transition: 'opacity 180ms ease', outline: 'none', cursor: 'pointer' }} />`)}
                      </${R.Pie}>
                      <${R.Tooltip} content=${html`<${TooltipCard} total=${totalOpen} labelPrefix="Severity ·" />`} />
                    </${R.PieChart}>
                  </${R.ResponsiveContainer}>
                  <div style=${{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }} aria-hidden="true">
                    ${activeSlice != null && live.sevData[activeSlice] ? html`
                      <span style=${{ fontFamily: 'var(--font-mono)', fontSize: '30px', fontWeight: 700, color: live.sevData[activeSlice].fill, lineHeight: 1 }}>${String(live.sevData[activeSlice].value).padStart(2, '0')}</span>
                      <span style=${{ marginTop: '5px', fontFamily: 'var(--font-mono)', fontSize: '9px', fontWeight: 600, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--muted)' }}>${live.sevData[activeSlice].name}</span>` : html`
                      <span style=${{ fontFamily: 'var(--font-mono)', fontSize: '30px', fontWeight: 700, color: 'var(--ink)', lineHeight: 1 }}>${String(totalOpen).padStart(2, '0')}</span>
                      <span style=${{ marginTop: '5px', fontFamily: 'var(--font-mono)', fontSize: '9px', fontWeight: 600, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--muted)' }}>Open now</span>`}
                  </div>
                </div>
                <div className="donut-legend">
                  ${SEV_ORDER.map((sev, i) => {
                    const row = live.sevData.find(d => d.name === sev);
                    const val = row ? row.value : 0;
                    const pct = totalOpen ? Math.round((val / totalOpen) * 100) : 0;
                    const isActive = activeSlice != null && live.sevData[activeSlice] && live.sevData[activeSlice].name === sev;
                    return html`
                      <div key=${sev} className="donut-legend__row" style=${{ opacity: activeSlice == null || isActive ? 1 : 0.45, transition: 'opacity 180ms ease', cursor: 'default' }}
                           onMouseEnter=${() => { const k = live.sevData.findIndex(d => d.name === sev); if (k >= 0) setActiveSlice(k); }} onMouseLeave=${() => setActiveSlice(null)}>
                        <span className="donut-legend__sw" style=${{ background: SEV_COLORS[sev] }}></span>
                        <span className="donut-legend__name">${sev}</span>
                        <span className="donut-legend__count">${String(val).padStart(2, '0')}</span>
                        <span className="donut-legend__pct">${pct}%</span>
                      </div>`;
                  })}
                </div>
              </div>
              <div className="chart-note">
                <span><b>${live.escalated.length}</b> escalated of ${totalOpen} open</span>
                <span>Drawn live from the localStorage ledger</span>
              </div>
            </${Panel}>

            <!-- FIG 03 · Department load -->
            <${Panel} fig="Fig. 03 · Live ledger" tag="5 departments"
              title="Which departments carry the load."
              sub="Active work orders against verified closures for each AMC department. ${busiestDept && busiestDept.Active ? busiestDept.name + ' holds the heaviest open load.' : 'Queue is balanced across departments.'}">
              <div className="chart-legend">
                <span><i style=${{ background: COL.terracotta }}></i> Active</span>
                <span><i style=${{ background: COL.spruce }}></i> Resolved</span>
              </div>
              <div className="chart-frame" style=${{ height: '262px' }}>
                <${R.ResponsiveContainer} width="100%" height="100%">
                  <${R.BarChart} data=${live.deptData} margin=${{ top: 14, right: 10, left: -18, bottom: 0 }} barGap=${4} barCategoryGap="26%">
                    <${R.CartesianGrid} stroke=${COL.grid} strokeDasharray="3 5" vertical=${false} />
                    <${R.XAxis} dataKey="name" tick=${AXIS_TICK} tickLine=${false} axisLine=${{ stroke: '#CFC8BA' }} dy=${8} />
                    <${R.YAxis} allowDecimals=${false} tick=${AXIS_TICK} tickLine=${false} axisLine=${false} width=${44} />
                    <${R.Tooltip} cursor=${{ fill: 'rgba(18,60,53,0.05)' }} content=${html`<${TooltipCard} labelPrefix="Department ·" />`} />
                    <${R.Bar} dataKey="Active" name="Active" fill=${COL.terracotta} radius=${[3, 3, 0, 0]} maxBarSize=${34} />
                    <${R.Bar} dataKey="Resolved" name="Resolved" fill=${COL.spruce} radius=${[3, 3, 0, 0]} maxBarSize=${34} />
                  </${R.BarChart}>
                </${R.ResponsiveContainer}>
              </div>
              <div className="chart-note">
                <span><b>PWD · WSB · ESL · SSW · HOR</b></span>
                <span>${live.active.length} active · ${live.resolved.length} resolved</span>
              </div>
            </${Panel}>

            <!-- FIG 04 · Ward load horizontal bars -->
            <${Panel} fig="Fig. 04 · Live ledger" tag="10 wards"
              title="Where the open queue is pooling."
              sub=${topWard && topWard.Active ? topWard.name + ' leads with ' + topWard.Active + ' open ticket' + (topWard.Active > 1 ? 's' : '') + ', followed by the rest of the ward plan.' : 'No open tickets in any ward right now.'}>
              <div className="chart-legend">
                <span><i style=${{ background: COL.terracotta }}></i> Highest load</span>
                <span><i style=${{ background: COL.spruce }}></i> Other wards</span>
              </div>
              <div className="chart-frame" style=${{ height: '318px' }}>
                <${R.ResponsiveContainer} width="100%" height="100%">
                  <${R.BarChart} data=${live.wardData} layout="vertical" margin=${{ top: 6, right: 18, left: 4, bottom: 0 }} barCategoryGap="30%">
                    <${R.CartesianGrid} stroke=${COL.grid} strokeDasharray="3 5" vertical=${false} />
                    <${R.XAxis} type="number" allowDecimals=${false} tick=${AXIS_TICK} tickLine=${false} axisLine=${false} />
                    <${R.YAxis} type="category" dataKey="name" tick=${{ fill: '#3D4845', fontSize: 11, fontFamily: 'Plus Jakarta Sans, sans-serif', fontWeight: 600 }} tickLine=${false} axisLine=${{ stroke: '#CFC8BA' }} width=${94} />
                    <${R.Tooltip} cursor=${{ fill: 'rgba(18,60,53,0.05)' }} content=${html`<${TooltipCard} labelPrefix="Ward ·" />`} />
                    <${R.Bar} dataKey="Active" name="Open tickets" radius=${[0, 3, 3, 0]} maxBarSize=${17}>
                      ${live.wardData.map((d, i) => html`<${R.Cell} key=${d.name} fill=${i === 0 && d.Active > 0 ? COL.terracotta : COL.spruce} />`)}
                    </${R.Bar}>
                  </${R.BarChart}>
                </${R.ResponsiveContainer}>
              </div>
              <div className="chart-note">
                <span><b>10</b> wards under command</span>
                <span>Click a ward on the Home pulse plan to open its queue</span>
              </div>
            </${Panel}>

            <!-- FIG 05 · Weekly flow (wide) -->
            <${Panel} wide=${true} fig="Fig. 05 · Weekly flow · 12 weeks" tag="Composed · received / resolved / escalated"
              title="Intake is rising. Resolution is keeping pace — escalations are not."
              sub="Twelve weeks of civic flow. Received complaints climb with awareness, closures track just behind, and escalations fall as SLA discipline takes hold.">
              <div className="chart-legend">
                <span><i style=${{ background: COL.teal }}></i> Received</span>
                <span><i className="is-line" style=${{ background: COL.spruce }}></i> Resolved</span>
                <span><i className="is-line" style=${{ background: COL.terracotta }}></i> Escalated</span>
              </div>
              <div className="chart-frame" style=${{ height: '286px' }}>
                <${R.ResponsiveContainer} width="100%" height="100%">
                  <${R.ComposedChart} data=${WEEKLY} margin=${{ top: 16, right: 16, left: -12, bottom: 0 }}>
                    <defs>
                      <linearGradient id="recvFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor=${COL.teal} stopOpacity=${0.24} />
                        <stop offset="100%" stopColor=${COL.teal} stopOpacity=${0.02} />
                      </linearGradient>
                    </defs>
                    <${R.CartesianGrid} stroke=${COL.grid} strokeDasharray="3 5" vertical=${false} />
                    <${R.XAxis} dataKey="w" tick=${AXIS_TICK} tickLine=${false} axisLine=${{ stroke: '#CFC8BA' }} dy=${8} />
                    <${R.YAxis} allowDecimals=${false} tick=${AXIS_TICK} tickLine=${false} axisLine=${false} width=${44} />
                    <${R.Tooltip} cursor=${{ stroke: '#BDB5A6', strokeDasharray: '3 3' }} content=${html`<${TooltipCard} labelPrefix="Week" unit=" tickets" />`} />
                    <${R.Area} type="monotone" dataKey="received" name="Received" stroke=${COL.teal} strokeWidth=${2} fill="url(#recvFill)" dot=${false} activeDot=${{ r: 4.5, fill: COL.teal, stroke: '#FDFCFA', strokeWidth: 2 }} />
                    <${R.Line} type="monotone" dataKey="resolved" name="Resolved" stroke=${COL.spruce} strokeWidth=${2.6} dot=${{ r: 2.4, fill: COL.spruce, strokeWidth: 0 }} activeDot=${{ r: 4.5, fill: COL.spruce, stroke: '#FDFCFA', strokeWidth: 2 }} />
                    <${R.Line} type="monotone" dataKey="escalated" name="Escalated" stroke=${COL.terracotta} strokeWidth=${2.4} dot=${{ r: 2.4, fill: COL.terracotta, strokeWidth: 0 }} activeDot=${{ r: 4.5, fill: COL.terracotta, stroke: '#FDFCFA', strokeWidth: 2 }} />
                  </${R.ComposedChart}>
                </${R.ResponsiveContainer}>
              </div>
              <div className="chart-note">
                <span><b>W12 · 49 received · 50 resolved · 2 escalated</b></span>
                <span>Escalations down from 6 in W01 to 2 in W12</span>
              </div>
            </${Panel}>
          </div>

          <!-- EDITORIAL FINDINGS BAND -->
          <div className="editorial-band" aria-label="Editorial findings">
            <div className="editorial-finding">
              <div className="editorial-finding__n">Finding 01 · Velocity</div>
              <div className="editorial-finding__t">Closure time fell 69% once routing stopped waiting on desks.</div>
              <div className="editorial-finding__d">The gap opens the month the pilot goes live. Manual files still average 19.8 days; CivicPulse tickets close in 6.2 — with the clock visible to the citizen the whole way.</div>
            </div>
            <div className="editorial-finding">
              <div className="editorial-finding__n">Finding 02 · Concentration</div>
              <div className="editorial-finding__t">${topWard && topWard.Active ? topWard.name + ' is carrying the heaviest open load tonight.' : 'No ward is carrying an open load tonight.'}</div>
              <div className="editorial-finding__d">${topWard && topWard.Active ? 'It holds ' + topWard.Active + ' of ' + totalOpen + ' open tickets (' + Math.round((topWard.Active / totalOpen) * 100) + '%)' + (topWard.escalated ? ', including ' + topWard.escalated + ' escalated to the Zonal Commissioner' : '') + '. Rebalancing field crews toward that ward would shorten the tail of the queue fastest.' : 'The live ledger currently shows an empty open queue across all ten wards. New filings will appear here the moment they are lodged.'}</div>
            </div>
            <div className="editorial-finding">
              <div className="editorial-finding__n">Finding 03 · Signal</div>
              <div className="editorial-finding__t">${live.criticalCount + live.highCount > 0 ? (live.criticalCount + live.highCount) + ' open tickets sit in the Critical or High band right now.' : 'No open ticket is currently in the Critical or High band.'}</div>
              <div className="editorial-finding__d">${live.escalated.length ? live.escalated.length + ' are escalated' + (live.breached.length ? ' and ' + live.breached.length + ' are past their charter' : '') + '. Every one carries a public dispatch ledger entry — escalate in Officer Command to record the Zonal Commissioner review.' : 'Every open ticket is inside its charter and nothing is escalated. Trigger the +48h SLA simulation in Officer Command to stress-test that resilience.'}</div>
            </div>
          </div>
        </div>
      </div>`;
  }

  CP.AnalyticsPage = AnalyticsPage;
})();
