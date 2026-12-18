/* CivicPulse AI — Page 3: Track Ticket (Official Dispatch Ledger) */
(function () {
  window.CP = window.CP || {};
  const html = CP.html;
  const { useState, useEffect, useRef } = React;
  const Icon = CP.Icon;

  const LEDGER_CLASS = { ai: 'ledger-event--ai', assign: 'ledger-event--assign', escalate: 'ledger-event--escalate', note: 'ledger-event--note', resolve: 'ledger-event--resolve' };

  function resolveQuery(q, tickets) {
    const s = String(q || '').trim().toUpperCase();
    if (!s) return null;
    let t = tickets.find(x => x.id.toUpperCase() === s);
    if (t) return t;
    const digits = s.replace(/[^0-9]/g, '');
    if (digits.length >= 3) { t = tickets.find(x => x.id.indexOf(digits) >= 0); if (t) return t; }
    return null;
  }

  function stageTimes(t) {
    const audit = t.audit || [];
    const find = (pred) => { const e = audit.find(pred); return e ? e.at : null; };
    return {
      submitted: t.createdAt,
      triaged: find(e => e.type === 'ai'),
      assigned: find(e => e.type === 'assign'),
      in_progress: find(e => e.label === 'In Field' || (e.type === 'status' && /In Field/i.test(e.text || ''))),
      resolved: t.resolvedAt || find(e => e.type === 'resolve')
    };
  }

  function TransitTrack(props) {
    const t = props.ticket;
    const cur = Math.max(0, CP.STATUSES.findIndex(s => s.key === t.status));
    const times = stageTimes(t);
    return html`
      <div className="transit">
        <div className="transit__head">
          <span className="transit__title">Transit progress · five stamped stages</span>
          <span className="transit__title" style=${{ color: 'var(--spruce)' }}>Stage ${String(cur + 1).padStart(2, '0')} / 05 · ${CP.STATUSES[cur].label}</span>
        </div>
        <div className="transit__track" role="list" aria-label="Ticket progress">
          ${CP.STATUSES.map((s, i) => {
            const done = i < cur || (i === cur && t.status === 'resolved');
            const current = i === cur && t.status !== 'resolved';
            const cls = 'tnode' + (done ? ' is-done' : current ? ' is-current' : ' is-pending');
            const ts = times[s.key];
            return html`
              <div key=${s.key} className=${cls} role="listitem" aria-current=${current ? 'step' : undefined}>
                <span className="tnode__line" aria-hidden="true"></span>
                <span className="tnode__mark" aria-hidden="true">${done ? html`<${Icon} name="check" size=${12} stroke=${3} />` : null}</span>
                <div className="tnode__label">${s.label}</div>
                <div className="tnode__time">${done || current ? (ts ? html`<span>${CP.fmt.dateTime(ts)}</span>` : html`<span>Verified</span>`) : html`<span>Awaiting</span>`}</div>
              </div>`;
          })}
        </div>
      </div>`;
  }

  function EvidencePlate(props) {
    const { ticket } = props;
    return html`
      <div className="plate">
        <div className="plate__frame">
          <span className="plate__mark plate__mark--tl" aria-hidden="true"></span>
          <span className="plate__mark plate__mark--tr" aria-hidden="true"></span>
          <span className="plate__mark plate__mark--bl" aria-hidden="true"></span>
          <span className="plate__mark plate__mark--br" aria-hidden="true"></span>
          <div className="plate__art">
            ${ticket.photo ? html`<img src=${ticket.photo} alt=${'Citizen evidence for ' + ticket.id} />` : html`<${CP.Art} kind=${ticket.art} />`}
          </div>
        </div>
        <div className="plate__cap">
          <span>Evidence plate · <b>${ticket.photo ? 'Citizen upload' : 'Illustrative reconstruction'}</b></span>
          <span>${CP.fmt.coord(ticket.lat, ticket.lng)}</span>
        </div>
      </div>`;
  }

  function Dossier(props) {
    const { ticket: t, now, state, onUpvote } = props;
    const sla = CP.slaState(t, now);
    const esc = CP.isEscalated(t, now);
    const cur = Math.max(0, CP.STATUSES.findIndex(s => s.key === t.status));
    const dept = CP.DEPTS.find(d => d.code === t.dept) || CP.DEPTS[0];
    const ai = t.ai || {};
    const escEvent = (t.audit || []).filter(e => e.type === 'escalate').slice(-1)[0];
    const magnitude = Math.abs(sla.remainingMs);
    const statusInfo = CP.STATUSES[cur];
    const linked = (t.duplicates || []).map(id => state.tickets.find(x => x.id === id)).filter(Boolean);

    let bandTitle = '', bandDetail = null;
    if (esc) {
      if (sla.breached) {
        bandTitle = 'SLA Breached · Escalated to Zonal Commissioner';
        bandDetail = html`<span>Charter of <b>${t.slaHours}h</b> crossed by <b>${CP.fmtDuration(magnitude)}</b>${state.breachSim ? ' under the +48h simulated clock' : ''} · Auto-escalated ${CP.fmt.rel(t.escalatedAt || t.updatedAt, now)}</span>`;
      } else {
        bandTitle = 'Escalated · Zonal Commissioner Review';
        bandDetail = html`<span>Priority review active · <b>${CP.fmtDuration(magnitude)}</b> left on the ${t.slaHours}h charter · Escalated ${CP.fmt.rel(t.escalatedAt || t.updatedAt, now)}</span>`;
      }
    }
    return html`
      <article className="panel dossier" aria-label=${'Ticket ' + t.id}>
        ${esc ? html`
          <div className="breach-band" role="status">
            <span className="breach-band__sq" aria-hidden="true"></span>
            <span className="breach-band__title">${bandTitle}</span>
            <span className="breach-band__detail">${bandDetail}</span>
          </div>` : null}

        <div className="dossier__head">
          <div className="dossier__main">
            <div className="dossier__idrow">
              <span className="dossier__id">${t.id}</span>
              <${CP.SeverityPill} severity=${t.severity} />
              <${CP.StatusPill} ticket=${t} now=${now} />
              ${linked.length ? html`<span className="pill pill--terracotta"><${Icon} name="layers" size=${11} /> ${linked.length} linked duplicate${linked.length > 1 ? 's' : ''}</span>` : null}
            </div>
            <h2 className="dossier__title">${t.title}</h2>
            <div className="dossier__meta">
              <span><${Icon} name="mapPin" size=${15} /> <b>${t.ward}</b> · ${t.landmark}</span>
              <span className="sep" aria-hidden="true"></span>
              <span><${Icon} name="building" size=${15} /> <b>${dept.code}</b> ${dept.full}</span>
              <span className="sep" aria-hidden="true"></span>
              <span><${Icon} name="clock" size=${15} /> Filed <b>${CP.fmt.dateTime(t.createdAt)}</b></span>
            </div>
          </div>
          <div className="dossier__side">
            <${CP.UpvoteButton} ticket=${t} onClick=${onUpvote} />
            <button type="button" className="btn btn--outline btn--icon copy-btn" style=${{ height: 'auto', minHeight: '66px', flexDirection: 'column', gap: '4px', padding: '8px 10px' }} onClick=${() => CP.copyText(t.id)} title="Copy ticket ID" aria-label="Copy ticket ID">
              <${Icon} name="copy" size=${16} />
              <span style=${{ fontFamily: 'var(--font-mono)', fontSize: '8.5px', fontWeight: 600, letterSpacing: '0.09em', textTransform: 'uppercase', color: 'var(--muted)' }}>Copy ID</span>
            </button>
          </div>
        </div>

        <${TransitTrack} ticket=${t} />

        <div className="dossier__body">
          <div className="dossier__left">
            <section>
              <div className="block-title"><span>01 · Citizen’s complaint</span><span className="block-title__aside">${t.citizen} · ${t.channel || 'Citizen Desk'}</span></div>
              <p className="complaint-quote">“${t.description}”</p>
              <div className="ai-box">
                <div className="ai-box__row">
                  <span className="ai-box__label">AI assessment</span>
                  <span className="tag tag--spruce">${ai.engine === 'gemini' ? 'Gemini · Live' : (ai.fallback ? 'Fallback · Demo AI' : 'Smart Demo AI')}</span>
                  ${ai.confidence ? html`<span className="tag">${Math.round(ai.confidence * 100)}% confidence</span>` : null}
                  <span className="tag tag--terra">Priority ${t.priority}/10</span>
                  <span className="tag">${t.slaHours}h SLA</span>
                </div>
                <p className="ai-box__reason">${ai.reasoning}</p>
                ${ai.findings && ai.findings.length ? html`
                  <div className="findings">
                    <div className="findings__title">What the AI found</div>
                    <ul>${ai.findings.map(f => html`<li key=${f}>${f}</li>`)}</ul>
                  </div>` : null}
                ${ai.tags && ai.tags.length ? html`
                  <div style=${{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>${ai.tags.map(tag => html`<span key=${tag} className="tag">${tag}</span>`)}</div>` : null}
              </div>
            </section>

            <section>
              <div className="block-title"><span>02 · Evidence plate</span><span className="block-title__aside">${t.photo ? 'Attached by citizen' : 'Custom vector reconstruction'}</span></div>
              <${EvidencePlate} ticket=${t} />
            </section>

            <section>
              <div className="block-title"><span>03 · SLA charter & clock</span><span className="block-title__aside">${state.breachSim ? 'Simulated clock · +48h' : 'Live clock'}</span></div>
              <div className="sla-strip">
                <div className="sla-cell">
                  <div className="sla-cell__k">Charter</div>
                  <div className="sla-cell__v">${t.slaHours} hours</div>
                  <small>Due ${CP.fmt.dateTime(new Date(sla.deadline).toISOString())}</small>
                </div>
                <div className="sla-cell">
                  <div className="sla-cell__k">${sla.resolved ? 'Closed' : sla.breached ? 'Overdue by' : 'Remaining'}</div>
                  <div className=${'sla-cell__v' + (sla.resolved ? ' is-ok' : sla.breached ? ' is-over' : ' is-ok')}>${sla.resolved ? (t.resolvedAt ? CP.fmtDuration(new Date(t.resolvedAt).getTime() - new Date(t.createdAt).getTime()) : 'Resolved') : CP.fmtDuration(magnitude)}</div>
                  <small>${sla.resolved ? 'Resolved ' + CP.fmt.rel(t.resolvedAt, now) : sla.breached ? 'Auto-escalation triggered' : t.severity + ' band · ' + t.slaHours + 'h charter'}</small>
                </div>
                <div className="sla-cell">
                  <div className="sla-cell__k">Queue position</div>
                  <div className="sla-cell__v">${statusInfo.label}</div>
                  <small>Updated ${CP.fmt.rel(t.updatedAt, now)}</small>
                </div>
              </div>
              ${esc && escEvent ? html`
                <p style=${{ marginTop: '10px', fontSize: '13px', lineHeight: 1.55, color: 'var(--body)' }}><b style=${{ color: 'var(--crit-text)' }}>Escalation note · ${escEvent.actor}:</b> ${escEvent.text}</p>` : null}
            </section>

            ${linked.length ? html`
              <section>
                <div className="block-title"><span>04 · Linked duplicate reports</span><span className="block-title__aside">Screened at filing</span></div>
                <div style=${{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  ${linked.map(d => html`
                    <a key=${d.id} href=${'#/track/' + d.id} className="note-card" style=${{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', color: 'inherit' }}>
                      <span>
                        <span style=${{ display: 'block', fontFamily: 'var(--font-mono)', fontSize: '11px', fontWeight: 600, color: 'var(--terracotta)', letterSpacing: '0.03em' }}>${d.id}</span>
                        <span style=${{ display: 'block', fontSize: '13px', fontWeight: 600, color: 'var(--ink)', marginTop: '2px' }}>${d.title}</span>
                      </span>
                      <${Icon} name="chevronRight" size=${16} />
                    </a>`)}
                </div>
              </section>` : null}
          </div>

          <aside className="dossier__right">
            <section>
              <div className="block-title"><span>Officer notes</span><span className="block-title__aside">${(t.notes || []).length} on record</span></div>
              ${(t.notes || []).length ? (t.notes || []).slice().reverse().map(n => html`
                <div key=${n.id} className="note-card">
                  <div className="note-card__meta"><span>${n.author}</span><span>${CP.fmt.dateTime(n.at)}</span></div>
                  <p className="note-card__text">${n.text}</p>
                </div>`) : html`<p className="dparagraph" style=${{ fontSize: '13px', color: 'var(--muted)' }}>No officer notes yet. Field updates appear here as soon as the ward engineer logs them in Officer Command.</p>`}
            </section>

            <section>
              <div className="block-title"><span>Dispatch ledger</span><span className="block-title__aside">${(t.audit || []).length} entries · immutable</span></div>
              <div>
                ${(t.audit || []).map((e, i) => html`
                  <div key=${i} className=${'ledger-event ' + (LEDGER_CLASS[e.type] || '')}>
                    <span className="ledger-event__dot" aria-hidden="true"></span>
                    <div className="ledger-event__meta"><span>${e.label}</span><span className="ledger-event__time">· ${CP.fmt.dateTime(e.at)}</span></div>
                    <div className="ledger-event__text"><b>${e.actor}</b> — ${e.text}</div>
                  </div>`)}
              </div>
            </section>
          </aside>
        </div>
      </article>`;
  }

  function TrackPage() {
    const app = React.useContext(CP.AppCtx);
    const { state, now, route } = app;
    const [query, setQuery] = useState(route.id || '');
    const didMount = useRef(false);
    useEffect(() => { setQuery(route.id || ''); }, [route.id]);
    useEffect(() => { if (route.id) didMount.current = true; }, [route.id]);

    const lookup = (raw) => {
      const q = String(raw || '').trim();
      if (!q) { CP.toast('Enter a ticket ID first — or pick one of the open cases below.', 'info', 'Lookup needs an ID'); return; }
      const hit = resolveQuery(q, state.tickets);
      if (hit) app.go('/track/' + hit.id);
      else { app.go('/track/' + encodeURIComponent(q.toUpperCase())); }
    };

    const ticket = route.id ? state.tickets.find(t => t.id.toUpperCase() === route.id.toUpperCase()) : null;
    const quick = state.tickets.filter(t => t.status !== 'resolved').slice().sort((a, b) => b.priority - a.priority || new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 5);
    const ledgerRows = state.tickets.slice().sort((a, b) => {
      const ar = a.status === 'resolved' ? 1 : 0, br = b.status === 'resolved' ? 1 : 0;
      return ar - br || new Date(b.createdAt) - new Date(a.createdAt);
    });

    const onUpvote = (t) => {
      const nt = CP.store.upvote(t.id);
      if (nt) CP.toast(nt.upvoted ? 'Upvote counted · ' + nt.upvotes + ' citizens back ' + nt.id + '.' : 'Upvote withdrawn from ' + nt.id + '.', nt.upvoted ? 'success' : 'info', 'Citizen upvote');
    };

    return html`
      <div>
        <section className="track-head blueprint" aria-labelledby="track-title">
          <div className="container">
            <div className="track-head__inner">
              <div className="eyebrow">Dispatch Ledger · Public Lookup</div>
              <h1 className="page-head__title" id="track-title" style=${{ marginTop: '10px' }}>Track a <em className="accent-italic">ticket</em>.</h1>
              <p className="page-head__sub" style=${{ maxWidth: '600px' }}>Every grievance carries a serial ID and a public, timestamped ledger. Enter an ID to see where it stands, who owns it and how much of its SLA charter is left.</p>
              <div className="lookup">
                <form className="lookup__form" onSubmit=${(e) => { e.preventDefault(); lookup(query); }} role="search" aria-label="Look up a ticket by ID">
                  <span className="lookup__icon"><${Icon} name="search" size=${19} /></span>
                  <input className="lookup__input" type="text" value=${query} onChange=${(e) => setQuery(e.target.value)} onKeyDown=${(e) => { if (e.key === 'Enter') { e.preventDefault(); lookup(query); } }} placeholder="Enter ticket ID — e.g. CP-2026-4821" aria-label="Ticket ID" autoComplete="off" spellCheck=${false} maxLength=${40} />
                  <button type="button" className="btn btn--primary" onClick=${(e) => { e.preventDefault(); lookup(query); }}>Locate Ticket <span className="arrow" aria-hidden="true">→</span></button>
                </form>
                <div className="lookup__chips">
                  <span className="lookup__chips-label">Open cases</span>
                  ${quick.map(t => html`
                    <a key=${t.id} href=${'#/track/' + t.id} className=${'id-chip' + (route.id && route.id.toUpperCase() === t.id.toUpperCase() ? ' is-active' : '')} title=${t.title}>
                      <span className="id-chip__dot" aria-hidden="true"></span>${t.id}
                    </a>`)}
                </div>
              </div>
            </div>
          </div>
        </section>

        <div className="track-body">
          <div className="container">
            ${route.id && ticket ? html`<${Dossier} ticket=${ticket} now=${now} state=${state} onUpvote=${() => onUpvote(ticket)} />` : null}

            ${route.id && !ticket ? html`
              <div className="panel notfound" role="alert">
                <span className="notfound__code">Lookup failed · ledger returned no match</span>
                <h3>No dispatch found for that ID.</h3>
                <p>We searched all ${state.tickets.length} seeded and filed tickets for <span className="notfound__id">${route.id}</span>. Check the serial on your receipt, or choose an open case below.</p>
                <div style=${{ display: 'flex', gap: '8px', flexWrap: 'wrap', justifyContent: 'center', marginTop: '6px' }}>
                  <button type="button" className="btn btn--primary" onClick=${() => app.go('/track')}>View open cases</button>
                  <a className="btn btn--secondary" href="#/report">File a grievance</a>
                </div>
              </div>` : null}

            ${!route.id ? html`
              <div className="panel case-index" aria-label="Open case ledger">
                <div className="case-index__head">
                  <span className="case-index__title">Ledger index · ${state.tickets.length} tickets on record</span>
                  <span className="filing__head-note">Sorted by open first · newest at top</span>
                </div>
                <div className="case-index__cols" aria-hidden="true">
                  <span>Ticket</span><span>Complaint</span><span>Ward</span><span>Severity</span><span>SLA clock</span><span></span>
                </div>
                ${ledgerRows.map(t => {
                  const sla = CP.slaState(t, now);
                  const cls = CP.isEscalated(t, now) ? 'critical' : t.severity.toLowerCase();
                  return html`
                    <a key=${t.id} href=${'#/track/' + t.id} className=${'case-row case-row--' + cls} aria-label=${'Open ticket ' + t.id + ': ' + t.title}>
                      <span className="case-row__id">${t.id}</span>
                      <span style=${{ minWidth: 0 }}>
                        <span className="case-row__title" style=${{ display: 'block' }}>${t.title}</span>
                        <span className="case-row__sub" style=${{ display: 'block' }}>${t.dept} · ${(CP.DEPTS.find(d => d.code === t.dept) || {}).name || ''} · Filed ${CP.fmt.rel(t.createdAt, now)}</span>
                      </span>
                      <span className="case-row__ward">${t.ward}</span>
                      <span><${CP.SeverityPill} severity=${t.severity} /></span>
                      <span className=${'case-row__sla' + (sla.breached ? ' is-over' : '')}>${t.status === 'resolved' ? 'Closed' : sla.breached ? 'Overdue ' + CP.fmtDuration(-sla.remainingMs) : CP.fmtDuration(sla.remainingMs)}<small>${t.slaHours}h charter</small></span>
                      <span className="case-row__go" aria-hidden="true"><${Icon} name="chevronRight" size=${17} /></span>
                    </a>`;
                })}
              </div>` : null}
          </div>
        </div>
      </div>`;
  }

  CP.TrackPage = TrackPage;
})();
