/* CivicPulse AI — Page 4: Officer Command Dashboard (High-Density Control Ledger) + Ticket Inspector Drawer */
(function () {
  window.CP = window.CP || {};
  const html = CP.html;
  const { useState, useEffect, useMemo, useRef } = React;
  const Icon = CP.Icon;

  const SEV_ORDER = { Critical: 4, High: 3, Medium: 2, Low: 1 };
  const LEDGER_CLASS = { ai: 'ledger-event--ai', assign: 'ledger-event--assign', escalate: 'ledger-event--escalate', note: 'ledger-event--note', resolve: 'ledger-event--resolve' };
  const STATUS_LABEL = {};
  CP.STATUSES.forEach(s => { STATUS_LABEL[s.key] = s.label; });

  const DEFAULT_FILTERS = { ward: '', dept: '', severity: '', status: '', search: '', sort: 'priority', escalatedOnly: false };

  function filtersFromQuery(q) {
    const f = Object.assign({}, DEFAULT_FILTERS);
    if (!q) return f;
    if (q.ward && CP.WARDS.some(w => w.name === q.ward)) f.ward = q.ward;
    if (q.dept && CP.DEPTS.some(d => d.code === q.dept)) f.dept = q.dept.toUpperCase();
    if (q.focus === 'escalated') f.escalatedOnly = true;
    if (q.status) f.status = q.status;
    return f;
  }

  function wardOpenStats(tickets, now) {
    const m = {};
    CP.WARDS.forEach(w => { m[w.name] = { open: 0, top: 'none' }; });
    tickets.forEach(t => {
      const e = m[t.ward]; if (!e || t.status === 'resolved') return;
      e.open++;
      const esc = CP.isEscalated(t, now);
      const lvl = esc || t.severity === 'Critical' ? 'critical' : t.severity === 'High' ? 'high' : 'low';
      const rank = { none: 0, low: 1, high: 2, critical: 3 };
      if (rank[lvl] > rank[e.top]) e.top = lvl;
    });
    return m;
  }

  /* ================================================================== */
  /* Ticket Inspector Drawer                                             */
  /* ================================================================== */
  function TicketDrawer() {
    const app = React.useContext(CP.AppCtx);
    const { state, now, drawerId, closeDrawer } = app;
    const ticket = drawerId ? state.tickets.find(t => t.id === drawerId) : null;
    const [noteText, setNoteText] = useState('');
    const noteRef = useRef(null);

    useEffect(() => {
      setNoteText('');
      const onKey = (e) => { if (e.key === 'Escape') closeDrawer(); };
      window.addEventListener('keydown', onKey);
      document.body.classList.add('no-scroll');
      return () => { window.removeEventListener('keydown', onKey); document.body.classList.remove('no-scroll'); };
    }, [drawerId, closeDrawer]);

    if (!ticket) return null;
    const t = ticket;
    const sla = CP.slaState(t, now);
    const cur = Math.max(0, CP.STATUSES.findIndex(s => s.key === t.status));
    const dept = CP.DEPTS.find(d => d.code === t.dept) || CP.DEPTS[0];
    const ai = t.ai || {};
    const magn = Math.abs(sla.remainingMs);
    const nextInfo = cur < CP.STATUSES.length - 1 ? CP.STATUSES[cur + 1] : null;
    const escLocked = !!t.escalatedBySim || (sla.breached && !t.escalated);
    const linked = (t.duplicates || []).map(id => state.tickets.find(x => x.id === id)).filter(Boolean);

    const advance = () => {
      if (t.status === 'resolved') {
        CP.store.setStatus(t.id, 'triaged');
        CP.toast(t.id + ' reopened and returned to the ward queue.', 'info', 'Ticket reopened');
      } else if (nextInfo) {
        CP.store.advanceStatus(t.id);
        CP.toast(t.id + ' moved to “' + nextInfo.label + '”. Audit ledger updated.', 'success', 'Stage advanced');
      }
    };
    const markResolved = () => {
      CP.store.setStatus(t.id, 'resolved');
      CP.toast(t.id + ' marked resolved. The SLA clock has stopped.', 'success', 'Ticket resolved');
    };
    const toggleEsc = () => {
      const next = !t.escalated;
      CP.store.setEscalated(t.id, next);
      CP.toast(next ? t.id + ' escalated to the Zonal Commissioner for priority review.' : t.id + ' returned to the standard ward queue.', next ? 'error' : 'info', next ? 'Escalated' : 'Escalation withdrawn');
    };
    const addNote = (e) => {
      if (e) e.preventDefault();
      const txt = noteText.trim();
      if (!txt) { CP.toast('Write a short field note before adding it to the ledger.', 'info', 'Note is empty'); if (noteRef.current) noteRef.current.focus(); return; }
      CP.store.addNote(t.id, txt, 'Officer on duty');
      setNoteText('');
      CP.toast('Note appended to the dispatch ledger of ' + t.id + '.', 'success', 'Officer note saved');
    };

    return html`
      <div className="drawer-backdrop" onMouseDown=${(e) => { if (e.target === e.currentTarget) closeDrawer(); }}>
        <aside className="drawer" role="dialog" aria-modal="true" aria-labelledby="drawer-title">
          <div className="drawer__head grid-dark">
            <div style=${{ minWidth: 0 }}>
              <div className="drawer__eyebrow"><${Icon} name="target" size=${13} /> Ticket Inspector · Officer Command</div>
              <div className="drawer__id">${t.id}</div>
              <h2 className="drawer__title" id="drawer-title">${t.title}</h2>
            </div>
            <button type="button" className="icon-btn" onClick=${closeDrawer} aria-label="Close ticket inspector"><${Icon} name="close" size=${18} /></button>
          </div>

          <div className="drawer__body">
            <div className="drow">
              <${CP.SeverityPill} severity=${t.severity} />
              <${CP.StatusPill} ticket=${t} now=${now} />
              <span className="tag tag--spruce">${dept.code} · ${dept.name}</span>
              <span className="tag"><${Icon} name="mapPin" size=${11} /> ${t.ward}</span>
              <span style=${{ marginLeft: 'auto' }}><${CP.UpvoteButton} ticket=${t} onClick=${() => { const nt = CP.store.upvote(t.id); if (nt) CP.toast(nt.upvoted ? 'Upvote counted on ' + nt.id + '.' : 'Upvote withdrawn.', nt.upvoted ? 'success' : 'info', 'Citizen upvote'); }} /></span>
            </div>

            <div>
              <div className="drawer__section-title"><span>Stage pipeline</span><span className="count">${cur + 1} / 5</span></div>
              <div className="status-steps" aria-hidden="true">
                ${CP.STATUSES.map((s, i) => html`<span key=${s.key} className=${'status-step' + (i <= cur ? ' is-on' : '')} title=${s.label}></span>`)}
              </div>
              <div style=${{ display: 'flex', justifyContent: 'space-between', marginTop: '6px', fontFamily: 'var(--font-mono)', fontSize: '9.5px', fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--muted)' }}>
                <span>Filed</span><span>Triaged</span><span>Assigned</span><span>In field</span><span>Resolved</span>
              </div>
            </div>

            <div className="dgrid">
              <div className="dbox">
                <div className="dbox__k">Priority score</div>
                <div className="dbox__v" style=${{ display: 'flex', alignItems: 'baseline', gap: '3px' }}>${String(t.priority).padStart(2, '0')}<span style=${{ fontSize: '11px', color: 'var(--muted)', fontWeight: 500 }}>/10</span></div>
                <${CP.PriorityMeter} value=${t.priority} tone=${t.severity} />
                <div className="dbox__sub">${t.severity} band · ${t.slaHours}h charter</div>
              </div>
              <div className="dbox">
                <div className="dbox__k">${sla.resolved ? 'SLA outcome' : sla.breached ? 'Overdue by' : 'SLA remaining'}</div>
                <div className=${'dbox__v' + (sla.breached ? ' is-over' : '')}>${sla.resolved ? 'Closed' : CP.fmtDuration(magn)}</div>
                <div className="dbox__sub">${sla.resolved ? 'Closed ' + CP.fmt.rel(t.resolvedAt, now) : (sla.breached ? 'Breached · due ' : 'Due ') + CP.fmt.dateTime(new Date(sla.deadline).toISOString())}</div>
                <div className="dbox__sub" style=${{ color: sla.breached ? 'var(--crit-text)' : 'var(--spruce)', fontWeight: 600 }}>${sla.resolved ? 'Charter met' : sla.breached ? 'Auto-escalated to Zonal Commissioner' : t.slaHours + 'h clock running live'}</div>
              </div>
              <div className="dbox dbox--wide">
                <div className="dbox__k">Location & citizen</div>
                <div style=${{ marginTop: '4px', fontSize: '13.5px', fontWeight: 600, color: 'var(--ink)', lineHeight: 1.45 }}>${t.landmark}</div>
                <div className="dbox__sub">${t.ward} ward · <span className="mono">${CP.fmt.coord(t.lat, t.lng)}</span> · ${t.citizen}${t.phone ? ' · ' + t.phone : ''} · filed ${CP.fmt.dateTime(t.createdAt)}</div>
              </div>
            </div>

            <section>
              <div className="drawer__section-title"><span>Citizen’s complaint & AI assessment</span><span className="count">${ai.engine === 'gemini' ? 'Gemini · live' : (ai.fallback ? 'Fallback · demo AI' : 'Smart Demo AI')}</span></div>
              <p className="complaint-quote" style=${{ fontSize: '15px' }}>“${t.description}”</p>
              <div className="ai-box" style=${{ marginTop: '12px' }}>
                <p className="ai-box__reason">${ai.reasoning}</p>
                ${ai.findings && ai.findings.length ? html`
                  <div className="findings">
                    <div className="findings__title">What the AI found</div>
                    <ul>${ai.findings.map(f => html`<li key=${f}>${f}</li>`)}</ul>
                  </div>` : null}
                <div style=${{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  ${(ai.tags || []).map(tag => html`<span key=${tag} className="tag">${tag}</span>`)}
                  ${ai.confidence ? html`<span className="tag tag--spruce">${Math.round(ai.confidence * 100)}% confidence</span>` : null}
                </div>
              </div>
            </section>

            <section>
              <div className="drawer__section-title"><span>Evidence plate</span><span className="count">${t.photo ? 'Citizen upload' : 'Vector reconstruction'}</span></div>
              <div className="plate">
                <div className="plate__frame">
                  <span className="plate__mark plate__mark--tl" aria-hidden="true"></span>
                  <span className="plate__mark plate__mark--tr" aria-hidden="true"></span>
                  <span className="plate__mark plate__mark--bl" aria-hidden="true"></span>
                  <span className="plate__mark plate__mark--br" aria-hidden="true"></span>
                  <div className="plate__art">${t.photo ? html`<img src=${t.photo} alt=${'Evidence for ' + t.id} />` : html`<${CP.Art} kind=${t.art} />`}</div>
                </div>
                <div className="plate__cap"><span>Evidence plate · <b>${t.dept}</b> / ${t.ward}</span><span>${CP.fmt.coord(t.lat, t.lng)}</span></div>
              </div>
            </section>

            ${linked.length ? html`
              <section>
                <div className="drawer__section-title"><span>Linked duplicate reports</span><span className="count">${linked.length}</span></div>
                <div style=${{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  ${linked.map(d => html`
                    <button key=${d.id} type="button" className="note-card" style=${{ textAlign: 'left', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', cursor: 'pointer' }} onClick=${() => app.openDrawer(d.id)}>
                      <span>
                        <span style=${{ display: 'block', fontFamily: 'var(--font-mono)', fontSize: '11px', fontWeight: 600, color: 'var(--terracotta)', letterSpacing: '0.03em' }}>${d.id} · ${d.ward}</span>
                        <span style=${{ display: 'block', fontSize: '13px', fontWeight: 600, color: 'var(--ink)', marginTop: '2px' }}>${d.title}</span>
                      </span>
                      <${Icon} name="chevronRight" size=${16} />
                    </button>`)}
                </div>
              </section>` : null}

            <section>
              <div className="drawer__section-title"><span>Officer notes</span><span className="count">${(t.notes || []).length} on record</span></div>
              <form className="note-form" onSubmit=${addNote}>
                <label className="label" htmlFor="officer-note" style=${{ position: 'absolute', left: '-9999px' }}>Officer note</label>
                <textarea id="officer-note" ref=${noteRef} className="textarea" maxLength=${420} placeholder="Log a field action, a site finding or a hand-over note for the next shift…" value=${noteText} onChange=${(e) => setNoteText(e.target.value)}></textarea>
                <div className="note-form__row">
                  <span className="note-form__hint">Signed as “Officer on duty” · ${noteText.length}/420</span>
                  <button type="button" className="btn btn--sm btn--terracotta" onClick=${addNote}><${Icon} name="note" size=${14} /> Add note to ledger</button>
                </div>
              </form>
              ${(t.notes || []).length ? (t.notes || []).slice().reverse().map(n => html`
                <div key=${n.id} className="note-card">
                  <div className="note-card__meta"><span>${n.author}</span><span>${CP.fmt.dateTime(n.at)}</span></div>
                  <p className="note-card__text">${n.text}</p>
                </div>`) : html`<p className="dparagraph" style=${{ fontSize: '13px', color: 'var(--muted)' }}>No officer notes yet for this ticket.</p>`}
            </section>

            <section>
              <div className="drawer__section-title"><span>Dispatch ledger</span><span className="count">${(t.audit || []).length} entries</span></div>
              <div>
                ${(t.audit || []).slice().reverse().map((e, i) => html`
                  <div key=${i} className=${'ledger-event ' + (LEDGER_CLASS[e.type] || '')}>
                    <span className="ledger-event__dot" aria-hidden="true"></span>
                    <div className="ledger-event__meta"><span>${e.label}</span><span className="ledger-event__time">· ${CP.fmt.dateTime(e.at)}</span></div>
                    <div className="ledger-event__text"><b>${e.actor}</b> — ${e.text}</div>
                  </div>`)}
              </div>
            </section>
          </div>

          <div className="drawer__foot">
            <button type="button" className="btn btn--primary" onClick=${advance}>
              ${t.status === 'resolved' ? 'Reopen Ticket' : html`<span>Advance → ${nextInfo ? nextInfo.label : ''}</span>`}
            </button>
            ${t.status !== 'resolved' ? html`
              <button type="button" className="btn btn--secondary" onClick=${markResolved}><${Icon} name="check" size=${15} /> Mark Resolved</button>` : null}
            <button type="button" className=${'btn ' + (t.escalated && !t.escalatedBySim ? 'btn--danger' : 'btn--danger-outline')} onClick=${toggleEsc} disabled=${escLocked} title=${escLocked ? 'Escalation is currently driven by the SLA breach simulation' : ''}>
              <${Icon} name="flag" size=${14} /> ${t.escalated ? 'Withdraw Escalation' : 'Escalate'}
            </button>
          </div>
        </aside>
      </div>`;
  }
  CP.TicketDrawer = TicketDrawer;

  /* ================================================================== */
  /* Officer Command page                                                */
  /* ================================================================== */
  function OfficerPage() {
    const app = React.useContext(CP.AppCtx);
    const { state, now, route } = app;
    const [filters, setFilters] = useState(() => filtersFromQuery(route.query));
    const searchRef = useRef(null);

    useEffect(() => { setFilters(filtersFromQuery(route.query)); }, [route.search]);

    const set = (patch) => setFilters(f => Object.assign({}, f, patch));
    const clearFilters = () => setFilters(f => Object.assign({}, DEFAULT_FILTERS, { sort: f.sort }));

    const active = useMemo(() => state.tickets.filter(t => t.status !== 'resolved'), [state.tickets]);
    const breachedNow = active.filter(t => CP.isBreached(t, now));
    const escalatedNow = active.filter(t => CP.isEscalated(t, now));
    const resolvedList = state.tickets.filter(t => t.status === 'resolved');
    const avgPri = active.length ? (active.reduce((a, t) => a + t.priority, 0) / active.length) : 0;
    const avgCloseDays = resolvedList.length ? (resolvedList.reduce((a, t) => a + Math.max(0, (t.resolvedAt ? new Date(t.resolvedAt).getTime() : now) - new Date(t.createdAt).getTime()), 0) / resolvedList.length / CP.DAY) : null;
    const wardStats = useMemo(() => wardOpenStats(state.tickets, now), [state.tickets, now]);

    const visible = useMemo(() => {
      const q = filters.search.trim().toLowerCase();
      let list = state.tickets.filter(t => {
        if (filters.ward && t.ward !== filters.ward) return false;
        if (filters.dept && t.dept !== filters.dept) return false;
        if (filters.severity && t.severity !== filters.severity) return false;
        if (filters.escalatedOnly && !CP.isEscalated(t, now)) return false;
        if (filters.status === 'active' && t.status === 'resolved') return false;
        if (filters.status === 'escalated' && !CP.isEscalated(t, now)) return false;
        if (filters.status && filters.status !== 'active' && filters.status !== 'escalated' && t.status !== filters.status) return false;
        if (q) {
          const hay = (t.id + ' ' + t.title + ' ' + t.ward + ' ' + t.dept + ' ' + t.landmark + ' ' + t.citizen + ' ' + (t.description || '')).toLowerCase();
          if (hay.indexOf(q) === -1) return false;
        }
        return true;
      });
      const slaLeft = (t) => CP.deadlineOf(t) - now;
      if (filters.sort === 'priority') list.sort((a, b) => (b.priority - a.priority) || (a.status === 'resolved' ? 1 : 0) - (b.status === 'resolved' ? 1 : 0) || (slaLeft(a) - slaLeft(b)));
      else if (filters.sort === 'sla') list.sort((a, b) => ((a.status === 'resolved' ? 1 : 0) - (b.status === 'resolved' ? 1 : 0)) || (slaLeft(a) - slaLeft(b)) || (b.priority - a.priority));
      else if (filters.sort === 'newest') list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      else if (filters.sort === 'upvotes') list.sort((a, b) => (b.upvotes || 0) - (a.upvotes || 0));
      return list;
    }, [state.tickets, filters, now]);

    const anyFilter = !!(filters.ward || filters.dept || filters.severity || filters.status || filters.search.trim() || filters.escalatedOnly);

    const onToggleBreach = () => {
      const res = CP.store.toggleBreachSim();
      if (res.active) {
        setFilters(f => Object.assign({}, f, { status: '', escalatedOnly: false }));
        CP.toast(res.newly + ' tickets auto-escalated · ' + res.breached + ' past charter under the +48h clock.', 'error', 'SLA Breach simulated (+48h)');
      } else {
        setFilters(f => Object.assign({}, f, { escalatedOnly: false }));
        CP.toast('Simulated clock withdrawn · ' + res.restored + ' simulated escalations rolled back.', 'info', 'Clock restored');
      }
    };

    const showEscalated = () => {
      setFilters(f => Object.assign({}, DEFAULT_FILTERS, { sort: f.sort, escalatedOnly: true, sort: 'sla' }));
      CP.toast('Filtered to escalated and breached tickets, most urgent SLA first.', 'info', 'Escalated queue');
    };

    const slaText = (t) => {
      const sla = CP.slaState(t, now);
      if (sla.resolved) return { main: 'Closed', sub: t.resolvedAt ? 'in ' + CP.fmtDuration(new Date(t.resolvedAt).getTime() - new Date(t.createdAt).getTime()) : 'resolved', cls: '' };
      if (sla.breached) return { main: 'Overdue ' + CP.fmtDuration(-sla.remainingMs), sub: 'Due ' + CP.fmt.dateTime(new Date(sla.deadline).toISOString()), cls: ' is-over' };
      const soon = sla.remainingMs < 0.25 * t.slaHours * CP.HOUR;
      return { main: 'in ' + CP.fmtDuration(sla.remainingMs), sub: 'Due ' + CP.fmt.dateTime(new Date(sla.deadline).toISOString()), cls: soon ? ' is-soon' : '' };
    };

    return html`
      <div>
        <section className="officer-head blueprint" aria-labelledby="officer-title">
          <div className="container">
            <div className="officer-head__inner">
              <div>
                <div className="eyebrow">Operations · Zonal Control Desk</div>
                <div className="officer-title-row">
                  <h1 className="officer-title" id="officer-title">Officer Command <em className="accent-italic">Desk</em></h1>
                  <span className="queue-badge"><span className="live-dot live-dot--spruce" aria-hidden="true"></span> Live queue <b>${String(active.length).padStart(2, '0')}</b></span>
                </div>
                <p className="officer-head__sub">Every ward, every ticket, one ledger. Sort by priority or SLA urgency, open a ticket to inspect the AI’s reasoning, log officer notes and move the work order forward.</p>
              </div>
              <div className="officer-head__actions">
                <button type="button" className=${'btn btn--breach' + (state.breachSim ? ' is-on' : '')} onClick=${onToggleBreach} aria-pressed=${!!state.breachSim} title="Advance the effective clock by 48 hours to see SLA breaches and auto-escalations">
                  <${Icon} name=${state.breachSim ? 'refresh' : 'bolt'} size=${16} />
                  <span>${state.breachSim ? 'SLA Breach Active' : 'Simulate SLA Breach'}</span>
                  <span className="mono">${state.breachSim ? '· RESET CLOCK' : '(+48h)'}</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        <div className="container officer-body">
          ${state.breachSim ? html`
            <div className="breach-banner" role="status">
              <div className="breach-banner__left">
                <span className="breach-banner__sq" aria-hidden="true"></span>
                <div>
                  <div className="breach-banner__title">SLA Breach Window Active · Simulated Clock +48 Hours</div>
                  <div className="breach-banner__text"><b>${breachedNow.length} tickets</b> are past their charter deadline under the simulated clock and <b>${escalatedNow.length} escalated tickets</b> now sit with the Zonal Commissioner for priority review.</div>
                </div>
              </div>
              <div className="breach-banner__actions">
                <button type="button" className=${'btn btn--sm ' + (filters.escalatedOnly ? 'btn--on-dark' : 'btn--on-dark-outline')} onClick=${showEscalated}><${Icon} name="flag" size=${14} /> ${filters.escalatedOnly ? 'Showing escalated' : 'Show escalated (' + escalatedNow.length + ')'}</button>
                ${filters.escalatedOnly || anyFilter ? html`<button type="button" className="btn btn--sm btn--on-dark-outline" onClick=${() => setFilters(f => Object.assign({}, DEFAULT_FILTERS, { sort: f.sort }))}>Clear filters</button>` : null}
              </div>
            </div>` : null}

          <!-- Unified hairline metrics strip -->
          <div className="metrics" role="list" aria-label="Queue metrics">
            <div className="metric" role="listitem">
              <div className="metric__top"><span>Open Queue</span><span className="metric__dot" aria-hidden="true"></span></div>
              <div className="metric__val"><${CP.CountUp} value=${active.length} pad=${2} duration=${650} /><small>/ ${state.tickets.length} on record</small></div>
              <div className="metric__sub">${active.filter(t => t.status === 'in_progress').length} in field · ${active.filter(t => t.status === 'assigned').length} assigned</div>
            </div>
            <div className="metric" role="listitem">
              <div className="metric__top"><span>SLA Breached / Escalated</span><span className="metric__dot metric__dot--crit" aria-hidden="true"></span></div>
              <div className=${'metric__val' + (escalatedNow.length > 0 ? ' is-alert' : '')}><${CP.CountUp} value=${escalatedNow.length} pad=${2} duration=${650} /><small>${breachedNow.length} past deadline</small></div>
              <div className="metric__sub">${state.breachSim ? 'Simulated +48h clock is advancing' : escalatedNow.length ? 'Auto-escalated to Zonal Commissioner' : 'All clocks inside charter'}</div>
            </div>
            <div className="metric" role="listitem">
              <div className="metric__top"><span>Avg Priority</span><span className="metric__dot metric__dot--saffron" aria-hidden="true"></span></div>
              <div className="metric__val"><${CP.CountUp} value=${active.length ? avgPri : 0} decimals=${1} duration=${750} /><small>/ 10</small></div>
              <div className="metric__sub">${active.filter(t => t.severity === 'Critical').length} critical · ${active.filter(t => t.severity === 'High').length} high in open queue</div>
            </div>
            <div className="metric" role="listitem">
              <div className="metric__top"><span>Resolved</span><span className="metric__dot metric__dot--terra" aria-hidden="true"></span></div>
              <div className="metric__val"><${CP.CountUp} value=${resolvedList.length} pad=${2} duration=${650} /><small>/ ${state.tickets.length}</small></div>
              <div className="metric__sub">${avgCloseDays != null ? 'Avg close ' + avgCloseDays.toFixed(1) + ' days against 7-day target' : 'No tickets closed yet'}</div>
            </div>
          </div>

          <!-- Ward quick-filter strip -->
          <div className="wardstrip" role="group" aria-label="Filter by ward">
            <button type="button" className=${'wardpill wardpill--all' + (!filters.ward ? ' is-active' : '')} onClick=${() => set({ ward: '' })} aria-pressed=${!filters.ward}>
              All wards <span className="wardpill__count">${String(active.length).padStart(2, '0')}</span>
            </button>
            ${CP.WARDS.map(w => {
              const s = wardStats[w.name];
              const on = filters.ward === w.name;
              return html`
                <button key=${w.name} type="button" className=${'wardpill' + (on ? ' is-active' : '')} onClick=${() => set({ ward: on ? '' : w.name })} aria-pressed=${on} title=${w.name + ' · ' + s.open + ' open · ' + w.code}>
                  <span className=${'wardpill__dot wardpill__dot--' + s.top} aria-hidden="true"></span>${w.name} <span className="wardpill__count">${String(s.open).padStart(2, '0')}</span>
                </button>`;
            })}
          </div>

          <!-- Filter bar -->
          <div className="filterbar" role="search" aria-label="Filter tickets">
            <div className="searchbox">
              <span className="searchbox__icon"><${Icon} name="search" size=${16} /></span>
              <input className="input" type="search" placeholder="Search ID, title, landmark, citizen…" value=${filters.search} onChange=${(e) => set({ search: e.target.value })} aria-label="Search tickets" />
            </div>
            <select className="select" value=${filters.dept} onChange=${(e) => set({ dept: e.target.value })} aria-label="Filter by department">
              <option value="">All departments</option>
              ${CP.DEPTS.map(d => html`<option key=${d.code} value=${d.code}>${d.code} · ${d.name}</option>`)}
            </select>
            <select className="select" value=${filters.severity} onChange=${(e) => set({ severity: e.target.value })} aria-label="Filter by severity">
              <option value="">All severities</option>
              <option value="Critical">Critical</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
            <select className="select" value=${filters.status} onChange=${(e) => set({ status: e.target.value })} aria-label="Filter by status">
              <option value="">All statuses</option>
              <option value="active">Open queue</option>
              <option value="escalated">Escalated / breached</option>
              <option value="triaged">AI Triaged</option>
              <option value="assigned">Assigned</option>
              <option value="in_progress">In Field</option>
              <option value="resolved">Resolved</option>
            </select>
            <select className="select" value=${filters.sort} onChange=${(e) => set({ sort: e.target.value })} aria-label="Sort tickets">
              <option value="priority">Sort · Priority first</option>
              <option value="sla">Sort · SLA urgency</option>
              <option value="newest">Sort · Newest first</option>
              <option value="upvotes">Sort · Most upvoted</option>
            </select>
            ${anyFilter ? html`<button type="button" className="btn btn--sm btn--ghost" onClick=${clearFilters}><${Icon} name="close" size=${13} /> Clear</button>` : null}
            <span className="filterbar__count"><b>${visible.length}</b> of ${state.tickets.length} tickets</span>
          </div>

          <!-- Ticket ledger table -->
          <div className="panel table-panel">
            <div className="table-scroll">
              <table className="tickets" aria-label="Grievance queue">
                <thead>
                  <tr>
                    <th scope="col">Ticket</th>
                    <th scope="col">Department</th>
                    <th scope="col">Priority</th>
                    <th scope="col">SLA Clock</th>
                    <th scope="col">Status</th>
                    <th scope="col">Upvotes</th>
                    <th scope="col"><span style=${{ position: 'absolute', left: '-9999px' }}>Inspect</span></th>
                  </tr>
                </thead>
                <tbody>
                  ${visible.length === 0 ? html`
                    <tr style=${{ cursor: 'default' }}>
                      <td colSpan="7" style=${{ padding: 0, boxShadow: 'none' }}>
                        <div className="empty-state">
                          <span className="empty-state__icon"><${Icon} name="inbox" size=${22} /></span>
                          <h4>No tickets match these filters</h4>
                          <p style=${{ fontSize: '13.5px', maxWidth: '380px' }}>Try another ward, relax a filter, or clear the selection to bring the full queue back into view.</p>
                          <button type="button" className="btn btn--secondary btn--sm" onClick=${clearFilters}>Clear all filters</button>
                        </div>
                      </td>
                    </tr>` : null}
                  ${visible.map(t => {
                    const sla = slaText(t);
                    const esc = CP.isEscalated(t, now);
                    const stripe = esc ? 'critical' : t.severity.toLowerCase();
                    const selected = app.drawerId === t.id;
                    return html`
                      <tr key=${t.id} className=${'sev--' + stripe + (selected ? ' is-selected' : '')} tabIndex="0" onClick=${() => app.openDrawer(t.id)}
                          onKeyDown=${(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); app.openDrawer(t.id); } }}
                          aria-label=${'Inspect ticket ' + t.id}>
                        <td>
                          <div className="tcell-id">${t.id}</div>
                          <div className="tcell-title">${t.title}</div>
                          <div className="tcell-sub">${t.ward} · ${t.citizen} · filed ${CP.fmt.rel(t.createdAt, now)}</div>
                        </td>
                        <td>
                          <div className="tcell-dept">
                            <span className="code-chip">${t.dept}</span>
                            <span className="tcell-dept__name">${(CP.DEPTS.find(d => d.code === t.dept) || {}).name || ''}</span>
                          </div>
                        </td>
                        <td>
                          <div className="tcell-priority">
                            <span className="tcell-priority__score">${String(t.priority).padStart(2, '0')}/10</span>
                            <${CP.PriorityMeter} value=${t.priority} tone=${t.severity} />
                          </div>
                        </td>
                        <td>
                          <div className="tcell-sla">
                            <div className=${'tcell-sla__main' + sla.cls}>${sla.main}</div>
                            <div className="tcell-sla__sub">${sla.sub}</div>
                          </div>
                        </td>
                        <td><${CP.StatusPill} ticket=${t} now=${now} /></td>
                        <td><span className="tcell-votes">▲ ${t.upvotes}</span></td>
                        <td style=${{ paddingRight: '18px' }}><span className="tcell-go" aria-hidden="true"><${Icon} name="chevronRight" size=${17} /></span></td>
                      </tr>`;
                  })}
                </tbody>
              </table>
            </div>
            <div style=${{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap', padding: '11px 20px', borderTop: '1px solid var(--line-soft)', background: '#FAF8F3', fontFamily: 'var(--font-mono)', fontSize: '10px', fontWeight: 500, letterSpacing: '0.07em', textTransform: 'uppercase', color: 'var(--muted)' }}>
              <span>Row stripe = severity · <span style=${{ color: 'var(--crit-text)' }}>■ Critical / Escalated</span> · <span style=${{ color: 'var(--saffron)' }}>■ High</span> · <span style=${{ color: 'var(--teal)' }}>■ Medium</span> · <span style=${{ color: '#1B6644' }}>■ Low / Resolved</span></span>
              <span>Click any row to open the <b style=${{ color: 'var(--spruce)' }}>Ticket Inspector</b> →</span>
            </div>
          </div>
        </div>
      </div>`;
  }

  CP.OfficerPage = OfficerPage;
})();
