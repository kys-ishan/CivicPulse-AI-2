/* CivicPulse AI — Page 2: Report Issue (Civic Filing Desk + Stamped Dispatch Receipt) */
(function () {
  window.CP = window.CP || {};
  const html = CP.html;
  const { useState, useRef, useEffect } = React;
  const Icon = CP.Icon;
  const sleep = (ms) => new Promise(r => setTimeout(r, ms));

  const EMPTY_FORM = { title: '', description: '', ward: 'Navrangpura', landmark: '', citizen: '', phone: '', photo: null, photoName: '' };

  const STAGES = [
    { label: 'Parsing citizen input', desc: 'Normalising the complaint text, ward and landmark.', t: '0.2s' },
    { label: 'Classifying department & hazard', desc: 'Matching against 12 civic hazard categories and 5 AMC departments.', t: '0.6s' },
    { label: 'Scoring priority & SLA charter', desc: 'Priority 1–10 → severity band → 24, 48, 72 or 120-hour clock.', t: '1.0s' },
    { label: 'Scanning 10 wards for duplicates', desc: 'Comparing active tickets by type, ward, wording and landmark.', t: '1.4s' },
    { label: 'Stamping dispatch receipt', desc: 'Writing the serial ID, audit trail and first SLA event.', t: '1.8s' }
  ];

  /* ---------------- Receipt: idle ---------------- */
  function ReceiptIdle() {
    const items = [
      ['Owning department, named', 'One of five AMC departments with the ward zone attached.'],
      ['Priority score 1–10', 'A segmented gauge plus Critical / High / Medium / Low band.'],
      ['SLA charter clock', '24h for Critical, 48h High, 72h Medium, 120h Low.'],
      ['Duplicate scan', 'Checks active tickets across all 10 wards before filing.'],
      ['Serial ID & audit ledger', 'A monospaced ID and a timestamped first entry in the ledger.']
    ];
    return html`
      <div>
        <div className="receipt__idle-title">Your dispatch receipt will print here.</div>
        <p className="receipt__idle-sub">Submit the filing desk and watch raw citizen words become a routed, scored, clocked ticket — with the reasoning shown, not hidden.</p>
        <div className="checklist">
          ${items.map((it, i) => html`
            <div key=${it[0]} className="check-row">
              <span className="check-row__box" aria-hidden="true">0${i + 1}</span>
              <div>
                <div className="check-row__t">${it[0]}</div>
                <div className="check-row__d">${it[1]}</div>
              </div>
            </div>`)}
        </div>
        <div className="receipt__draft">Awaiting citizen input</div>
      </div>`;
  }

  /* ---------------- Receipt: processing ---------------- */
  function ReceiptProcessing(props) {
    const stage = props.stage;
    return html`
      <div>
        <div className="rcpt__serial-label">Now processing · hold the desk</div>
        <div className="receipt__idle-title" style=${{ marginTop: '5px' }}>Triaging your complaint…</div>
        <div className="stages" style=${{ marginTop: '18px' }} role="status" aria-live="polite">
          ${STAGES.map((s, i) => {
            const state = i < stage ? 'is-done' : i === stage ? 'is-active' : 'is-pending';
            return html`
              <div key=${s.label} className=${'stage ' + state}>
                <span className="stage__rail" aria-hidden="true"></span>
                <span className="stage__marker" aria-hidden="true">${i < stage ? html`<${Icon} name="check" size=${11} stroke=${3} />` : null}</span>
                <div style=${{ flex: 1, minWidth: 0 }}>
                  <div className="stage__label"><span>${s.label}</span><span className="stage__time">${i < stage ? 'DONE' : i === stage ? 'WORKING…' : ''}</span></div>
                  <div className="stage__desc">${s.desc}</div>
                </div>
              </div>`;
          })}
        </div>
        <div className="receipt__draft" style=${{ marginTop: '16px' }}>Smart-ticket in production</div>
      </div>`;
  }

  /* ---------------- Receipt: duplicate hold ---------------- */
  function ReceiptDuplicate(props) {
    const { pending, onUpvoteExisting, onFileAnyway, onCancel } = props;
    const r = pending.result;
    return html`
      <div className="rcpt" role="status">
        <div className="rcpt__top">
          <div>
            <div className="rcpt__serial-label">Duplicate scan · hold before filing</div>
            <div className="receipt__idle-title" style=${{ marginTop: '5px', fontSize: '22px' }}>Possible duplicate detected.</div>
          </div>
          <span className="stamp" style=${{ animation: 'none', fontSize: '9.5px', padding: '5px 8px', color: 'var(--high-text)', borderColor: 'var(--saffron)' }}>Review</span>
        </div>
        <p className="dparagraph" style=${{ fontSize: '13px' }}>The scan found an active ticket that closely matches this complaint. Upvoting it adds weight to one tracked case — or file anyway and both tickets will be linked in the ledger.</p>
        <div style=${{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' }}>
          <span className="tag tag--spruce">${r.dept} · ${r.categoryLabel}</span>
          <span className=${'pill pill--' + r.severity.toLowerCase()}>${r.severity}</span>
          <span className="tag">Priority ${r.priority}/10</span>
          <span className="tag">${r.slaHours}h charter</span>
        </div>
        ${pending.dupes.map(d => html`
          <div key=${d.ticketId} className="rcpt__dupe">
            <div className="rcpt__dupe-title"><${Icon} name="layers" size=${13} /> Match · ${d.score}% confidence</div>
            <div className="rcpt__dupe-item" style=${{ alignItems: 'flex-start', flexDirection: 'column', gap: '4px' }}>
              <div className="rcpt__dupe-name"><b>${d.ticketId}</b>${d.ticket.title}</div>
              <div style=${{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
                ${d.reasons.map(x => html`<span key=${x} className="tag" style=${{ background: 'rgba(253,252,250,0.6)', borderColor: 'var(--high-border)', color: 'var(--high-text)' }}>${x}</span>`)}
              </div>
              <div style=${{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', gap: '10px', marginTop: '4px', flexWrap: 'wrap' }}>
                <span style=${{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--high-text)', letterSpacing: '0.05em', textTransform: 'uppercase' }}>${d.ticket.status === 'in_progress' ? 'In field' : d.ticket.status === 'assigned' ? 'Assigned' : 'AI triaged'} · ${d.ticket.upvotes} upvotes · ${d.ticket.ward}</span>
                <button type="button" className="btn btn--sm btn--primary" onClick=${() => onUpvoteExisting(d)}><${Icon} name="arrowUp" size=${13} /> Upvote existing & open</button>
              </div>
            </div>
          </div>`)}
        <div className="rcpt__actions">
          <button type="button" className="btn btn--primary btn--block" onClick=${onFileAnyway}>File as new ticket anyway <span className="arrow" aria-hidden="true">→</span></button>
          <button type="button" className="btn btn--ghost btn--sm btn--block" onClick=${onCancel}>Back to edit complaint</button>
        </div>
      </div>`;
  }

  /* ---------------- Receipt: final stamped ticket ---------------- */
  function ReceiptDone(props) {
    const { receipt, onOpen, onAnother, onOfficer, onUpvoteExisting } = props;
    const t = receipt.ticket;
    const r = receipt.result;
    const dept = CP.DEPTS.find(d => d.code === t.dept) || CP.DEPTS[0];
    const ward = CP.WARDS.find(w => w.name === t.ward);
    const deadline = CP.deadlineOf(t);
    const engineLabel = receipt.engine === 'gemini' ? 'Gemini · Live' : (receipt.fallback ? 'Fallback · Demo AI' : 'Smart Demo AI');
    return html`
      <div className="rcpt" key=${t.id} role="status">
        <div className="rcpt__top">
          <div>
            <div className="rcpt__serial-label">Dispatch serial · lodged</div>
            <div className="rcpt__serial">${t.id.slice(0, 8)}<span>${t.id.slice(8)}</span></div>
          </div>
          <div className="stamp" title="Triaged and verified by the AI engine">
            AI Verified
            <small>${receipt.engine === 'gemini' ? 'GEMINI · LIVE' : receipt.fallback ? 'FALLBACK · DEMO' : 'AMC · AUTO-TRIAGED'}</small>
          </div>
        </div>
        <div className="rcpt__title">${t.title}</div>
        ${receipt.fallback ? html`
          <div className="notice notice--terra" style=${{ fontSize: '12px', padding: '9px 10px' }}>
            <${Icon} name="info" size=${15} />
            <span><b>Gemini was unavailable.</b> Smart Demo AI triaged this ticket instead. ${receipt.fallbackReason ? '(' + receipt.fallbackReason + ')' : ''}</span>
          </div>` : null}
        <div className="rcpt__grid">
          <div className="rcpt__cell">
            <div className="rcpt__k">Department</div>
            <div className="rcpt__v">${dept.code} · ${dept.name}<small>${dept.full}</small></div>
          </div>
          <div className="rcpt__cell">
            <div className="rcpt__k">Ward</div>
            <div className="rcpt__v">${t.ward}<small>${ward ? ward.zone + ' zone' : 'AMC ward'}</small></div>
          </div>
          <div className="rcpt__cell">
            <div className="rcpt__k">SLA charter</div>
            <div className="rcpt__v">${t.slaHours} hours<small>Due ${CP.fmt.dateTime(new Date(deadline).toISOString())}</small></div>
          </div>
          <div className="rcpt__cell">
            <div className="rcpt__k">Ledger reference</div>
            <div className="rcpt__v">${receipt.engine === 'gemini' ? 'Live Gemini AI' : 'Smart Demo AI'}<small>${auditCount(receipt)} audit entries written</small></div>
          </div>
        </div>
        <div className="rcpt__priority">
          <span className="rcpt__score">${String(t.priority).padStart(2, '0')}<small>/10</small></span>
          <${CP.PriorityMeter} value=${t.priority} tone=${t.severity} />
          <span className=${'pill pill--' + t.severity.toLowerCase()}>${t.severity}</span>
          <span className="rcpt__priority-label">Priority gauge · 10-point hazard & exposure scale</span>
        </div>
        <div className="findings">
          <div className="findings__title">What the AI found</div>
          <ul>${r.findings.map(f => html`<li key=${f}>${f}</li>`)}</ul>
        </div>
        <p className="rcpt__reason">${r.reasoning}</p>
        ${r.tags && r.tags.length ? html`
          <div className="rcpt__tags">${r.tags.map(tag => html`<span key=${tag} className="tag tag--spruce">${tag}</span>`)}</div>` : null}
        ${receipt.dupes && receipt.dupes.length ? html`
          <div className="rcpt__dupe" style=${{ background: 'var(--terracotta-wash)', borderColor: '#EFC3B3' }}>
            <div className="rcpt__dupe-title" style=${{ color: 'var(--terracotta-hover)' }}><${Icon} name="layers" size=${13} /> Linked duplicate · filed anyway</div>
            ${receipt.dupes.map(d => html`
              <div key=${d.ticketId} className="rcpt__dupe-item">
                <div className="rcpt__dupe-name" style=${{ color: '#6A2C16' }}><b>${d.ticketId}</b>${d.score}% match · ${d.ticket.title}</div>
                <button type="button" className="btn btn--sm btn--secondary" onClick=${() => onUpvoteExisting(d)}><${Icon} name="arrowUp" size=${13} /> Upvote original</button>
              </div>`)}
          </div>` : null}
        <div className="rcpt__actions">
          <button type="button" className="btn btn--primary btn--block" onClick=${() => onOpen(t.id)}>Open Dispatch Ticket <span className="arrow" aria-hidden="true">→</span></button>
          <div className="rcpt__actions-row">
            <button type="button" className="btn btn--secondary btn--sm" onClick=${onAnother}>File Another</button>
            <button type="button" className="btn btn--outline btn--sm" onClick=${onOfficer}>Officer Command</button>
          </div>
        </div>
        <div className="rcpt__footnote">Saved to this browser · ${engineLabel} · ${t.id}</div>
      </div>`;
  }

  function auditCount(receipt) {
    const t = receipt.ticket;
    return (t.audit && t.audit.length) || 2;
  }

  /* ---------------- Report page ---------------- */
  function ReportPage() {
    const app = React.useContext(CP.AppCtx);
    const { settings } = app;
    const [form, setForm] = useState(EMPTY_FORM);
    const [activeScenario, setActiveScenario] = useState(null);
    const [errors, setErrors] = useState({});
    const [phase, setPhase] = useState('idle');
    const [stage, setStage] = useState(0);
    const [pending, setPending] = useState(null);
    const [receipt, setReceipt] = useState(null);
    const [fresh, setFresh] = useState(false);
    const [dragOver, setDragOver] = useState(false);
    const runIdRef = useRef(0);
    const fileRef = useRef(null);
    const descRef = useRef(null);
    const receiptRef = useRef(null);

    useEffect(() => () => { runIdRef.current++; }, []);
    useEffect(() => {
      if (phase === 'done' && receiptRef.current && receiptRef.current.scrollIntoView && window.innerWidth < 1040) {
        receiptRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, [phase]);

    const softReset = () => {
      runIdRef.current++;
      setPhase('idle'); setStage(0); setPending(null); setReceipt(null); setFresh(false);
    };

    const editField = (key, val) => {
      setForm(f => Object.assign({}, f, { [key]: val }));
      if (errors[key]) setErrors(e => Object.assign({}, e, { [key]: null }));
      if (phase !== 'idle') { softReset(); if (key === 'description' || key === 'title' || key === 'photo' || key === 'ward') setActiveScenario(null); }
    };

    const fillScenario = (s) => {
      softReset();
      setErrors({});
      setActiveScenario(s.key);
      setForm({ title: s.title, description: s.description, ward: s.ward, landmark: s.landmark, citizen: s.citizen, phone: s.phone, photo: null, photoName: '' });
      CP.toast('Loaded “' + s.chip + '” scenario into the filing desk.', 'info', 'Demo scenario');
    };

    const clearForm = () => {
      runIdRef.current++;
      setForm(EMPTY_FORM); setActiveScenario(null); setErrors({}); setPhase('idle'); setStage(0); setPending(null); setReceipt(null); setFresh(false);
      CP.toast('Filing desk cleared. Ready for a fresh complaint.', 'info', 'Desk cleared');
    };

    const readFile = (file) => {
      if (!file) return;
      if (!/^image\//.test(file.type)) { CP.toast('Please attach an image file (JPG, PNG or WebP).', 'error', 'Unsupported file'); return; }
      if (file.size > 2.5 * 1024 * 1024) { CP.toast('Image is larger than 2.5 MB — attach a smaller photo.', 'error', 'File too large'); return; }
      const reader = new FileReader();
      reader.onload = () => { editField('photo', reader.result); setForm(f => Object.assign({}, f, { photo: reader.result, photoName: file.name })); };
      reader.onerror = () => CP.toast('Could not read that file. Try another image.', 'error', 'Upload failed');
      reader.readAsDataURL(file);
    };

    const validate = () => {
      const e = {};
      if (!form.description.trim() || form.description.trim().length < 25) e.description = 'Describe the issue in at least 25 characters so the AI has enough to triage.';
      if (!form.ward) e.ward = 'Choose the ward where the issue is located.';
      setErrors(e);
      return Object.keys(e).length === 0;
    };

    const finalize = (pend, myId) => {
      if (runIdRef.current !== myId) return;
      const r = pend.result;
      const input = pend.input;
      const wardObj = CP.WARDS.find(w => w.name === input.ward) || CP.WARDS[0];
      const nowIso = new Date().toISOString();
      const createdIso = new Date(Date.now() - 1800).toISOString();
      const id = CP.newTicketId(CP.store.getState().tickets);
      const dept = CP.DEPTS.find(d => d.code === r.dept) || CP.DEPTS[0];
      const dupeIds = pend.dupes.map(d => d.ticketId);
      const ticket = {
        id: id, title: r.title, description: input.description.trim(), category: r.category,
        dept: r.dept, ward: input.ward, landmark: input.landmark.trim() || wardObj.landmark,
        lat: wardObj.lat, lng: wardObj.lng,
        citizen: input.citizen.trim() || 'Anonymous citizen', phone: input.phone.trim() || '', channel: 'Citizen Desk',
        art: r.art, photo: input.photo || null, photoName: input.photoName || '',
        priority: r.priority, severity: r.severity, slaHours: r.slaHours, status: 'triaged',
        escalated: false, escalatedAt: null, escalatedBySim: false, upvotes: 0, upvoted: false,
        createdAt: createdIso, updatedAt: nowIso, resolvedAt: null,
        ai: {
          engine: r.engine, model: r.model || (r.engine === 'gemini' ? (settings.model || CP.DEFAULT_GEMINI_MODEL) : 'Smart Demo AI · rules v2'),
          summary: r.summary, reasoning: r.reasoning, findings: r.findings, tags: r.tags, confidence: r.confidence,
          fallback: !!pend.fallback, fallbackReason: pend.fallbackReason || null
        },
        duplicates: dupeIds, notes: [],
        audit: [
          { at: createdIso, type: 'created', label: 'Filed', actor: 'Citizen', text: 'Grievance filed from the Citizen Desk · ' + input.ward + '.' },
          { at: nowIso, type: 'ai', label: 'AI Triage', actor: r.engine === 'gemini' ? 'Live Gemini AI' : 'Smart Demo AI',
            text: 'Classified as ' + r.categoryLabel.toLowerCase() + ' → ' + dept.full + ' · priority ' + r.priority + '/10 · ' + r.slaHours + 'h charter · ' + (dupeIds.length ? dupeIds.length + ' possible duplicate linked (' + dupeIds.join(', ') + ')' : 'no duplicate found') + '.' + (pend.fallback ? ' Fallback engaged.' : '') }
        ]
      };
      CP.store.addTicket(ticket);
      setPending(pend);
      setReceipt({ ticket: ticket, result: r, dupes: pend.dupes, engine: r.engine, fallback: !!pend.fallback, fallbackReason: pend.fallbackReason || null });
      setPhase('done'); setFresh(true);
      CP.toast('Ticket ' + ticket.id + ' routed to ' + dept.full + ' with a ' + ticket.slaHours + 'h SLA clock.', 'success', 'Grievance filed & triaged');
    };

    const runTriage = async () => {
      if (phase === 'processing') return;
      if (!validate()) {
        CP.toast('Add a few more details in the highlighted fields before submitting.', 'error', 'Check the filing desk');
        if (descRef.current) descRef.current.focus();
        return;
      }
      const myId = ++runIdRef.current;
      const input = { title: form.title, description: form.description, ward: form.ward, landmark: form.landmark, citizen: form.citizen, phone: form.phone };
      setPhase('processing'); setStage(0); setPending(null); setReceipt(null); setFresh(false);
      const aiPromise = CP.triage(input, settings).then(r => ({ ok: true, r: r })).catch(err => ({ ok: false, err: err }));
      for (let i = 0; i < STAGES.length; i++) {
        if (runIdRef.current !== myId) return;
        setStage(i);
        await sleep(i === 0 ? 280 : 380);
      }
      const res = await aiPromise;
      if (runIdRef.current !== myId) return;
      if (!res.ok) {
        setPhase('idle');
        const msg = String((res.err && res.err.message) || res.err || 'AI request failed');
        CP.store.reportAiFailure(msg, false);
        CP.toast('Gemini request failed: ' + msg, 'error', 'Triage failed');
        return;
      }
      const out = res.r;
      if (out.fallback) {
        CP.store.reportAiFailure(out.fallbackReason, true);
        CP.toast('Gemini was unavailable — Smart Demo AI triaged this complaint instead.', 'info', 'Fallback engaged');
      } else if (out.engine === 'gemini') {
        CP.store.clearAiFailure();
      }
      const r = out.result;
      const cand = { title: r.title, description: input.description, ward: input.ward, landmark: input.landmark, category: r.category, dept: r.dept };
      const dupes = CP.findDuplicates(cand, CP.store.getState().tickets);
      const pend = { input: Object.assign({}, input, { photo: form.photo, photoName: form.photoName }), result: r, dupes: dupes, engine: out.engine, fallback: out.fallback, fallbackReason: out.fallbackReason };
      setPending(pend);
      if (dupes.length > 0) { setPhase('duplicate'); return; }
      finalize(pend, myId);
    };

    const onUpvoteExisting = (d) => {
      CP.store.upvoteOnce(d.ticketId);
      CP.toast('Upvote added to ' + d.ticketId + '. Opening that ticket instead of filing a duplicate.', 'success', 'Duplicate upvoted');
      softReset();
      app.go('/track/' + d.ticketId);
    };

    const onFileAnyway = () => { if (pending) { const myId = ++runIdRef.current; finalize(pending, myId); } };

    const onAnother = () => {
      runIdRef.current++;
      setForm(EMPTY_FORM); setActiveScenario(null); setErrors({}); setPhase('idle'); setStage(0); setPending(null); setReceipt(null); setFresh(false);
    };

    const onOpen = (id) => { softReset(); app.go('/track/' + id); };

    const descLen = form.description.length;
    const busy = phase === 'processing';

    return html`
      <div>
        <section className="page-head page-head--blueprint blueprint" aria-labelledby="report-title">
          <div className="container">
            <div className="page-head__row">
              <div>
                <div className="eyebrow">Citizen Desk · Form AMC-SG/04</div>
                <h1 className="page-head__title" id="report-title">File a <em className="accent-italic">grievance</em>.</h1>
                <p className="page-head__sub">Describe the problem the way you would tell a neighbour. The AI triage desk reads it, scores it, checks for duplicates and prints an official dispatch receipt on the right — in seconds.</p>
              </div>
              <div style=${{ display: 'flex', gap: '8px', flexWrap: 'wrap', paddingBottom: '4px' }}>
                <span className="pill pill--spruce pill--dot">10 wards live</span>
                <span className="pill">SLA 24–120h</span>
              </div>
            </div>
          </div>
        </section>

        <div className="container">
          <div className="report-grid">
            <!-- FILING DESK -->
            <form className="panel filing" onSubmit=${(e) => { e.preventDefault(); runTriage(); }} noValidate aria-label="Civic filing desk">
              <div className="filing__head">
                <span className="filing__head-title"><${Icon} name="fileText" size=${15} /> Civic Filing Desk</span>
                <span className="filing__head-note">${form.ward.toUpperCase()} · ${form.citizen ? form.citizen.toUpperCase() : 'ANONYMOUS CITIZEN'}</span>
              </div>
              <div className="filing__form">
                <!-- 01 -->
                <section className="filing-section" aria-labelledby="sec-01">
                  <div className="filing-section__head">
                    <span className="filing-section__num">01</span>
                    <span className="filing-section__slash">/</span>
                    <h2 className="filing-section__title" id="sec-01">Issue Description</h2>
                    <span className="filing-section__aside">Plain language welcome</span>
                  </div>
                  <div className="field">
                    <div className="label"><span>Try a demo scenario</span><span className="label__hint">One tap fills the desk</span></div>
                    <div className="scenario-row" role="group" aria-label="Demo scenarios">
                      ${CP.DEMO_SCENARIOS.map((s, i) => html`
                        <button key=${s.key} type="button" className=${'scenario-chip' + (activeScenario === s.key ? ' is-active' : '')} onClick=${() => fillScenario(s)} aria-pressed=${activeScenario === s.key}>
                          <span className="scenario-chip__n">0${i + 1}</span>${s.chip}
                        </button>`)}
                    </div>
                  </div>
                  <div className="field">
                    <label className="label" htmlFor="r-title"><span>Complaint title</span><span className="label__hint">Optional · AI drafts one if blank</span></label>
                    <input id="r-title" className="input" type="text" maxLength=${92} placeholder="e.g. Open manhole near school gate" value=${form.title} onChange=${(e) => editField('title', e.target.value)} disabled=${busy} />
                  </div>
                  <div className=${'field' + (errors.description ? ' has-error' : '')}>
                    <label className="label" htmlFor="r-desc"><span>What is the problem? <span aria-hidden="true" style=${{ color: 'var(--terracotta)' }}>*</span></span><span className="char-count" style=${{ color: errors.description ? 'var(--crit-text)' : descLen >= 25 ? 'var(--spruce)' : 'var(--muted)' }}>${descLen < 25 ? 'min 25 · ' : ''}${descLen} chars</span></label>
                    <textarea id="r-desc" ref=${descRef} className="textarea" rows="5" maxLength=${700} placeholder="Tell us what is wrong, where it is, how long it has been like this and who is affected. Mention landmarks, schools, hospitals or anything that makes it more urgent." value=${form.description} onChange=${(e) => editField('description', e.target.value)} disabled=${busy} aria-invalid=${!!errors.description} aria-describedby=${errors.description ? 'r-desc-err' : undefined}></textarea>
                    ${errors.description ? html`<div className="field__error" id="r-desc-err" role="alert"><${Icon} name="alert" size=${14} /> ${errors.description}</div>` : html`<div className="field__hint" style=${{ fontSize: '12px', color: 'var(--muted)' }}>The AI looks for hazard words, vulnerable groups, duration and scale — the more specific, the sharper the priority.</div>`}
                  </div>
                </section>

                <!-- 02 -->
                <section className="filing-section" aria-labelledby="sec-02">
                  <div className="filing-section__head">
                    <span className="filing-section__num">02</span>
                    <span className="filing-section__slash">/</span>
                    <h2 className="filing-section__title" id="sec-02">Photographic Evidence</h2>
                    <span className="filing-section__aside">Optional · speeds up verification</span>
                  </div>
                  <input id="evidence-input" ref=${fileRef} type="file" accept="image/*" style=${{ position: 'absolute', width: '1px', height: '1px', opacity: 0, pointerEvents: 'none' }} onChange=${(e) => { if (e.target.files && e.target.files[0]) readFile(e.target.files[0]); e.target.value = ''; }} tabIndex=${-1} aria-hidden="true" />
                  ${form.photo ? html`
                    <div className="upload-preview">
                      <img src=${form.photo} alt="Attached evidence preview" />
                      <div className="upload-preview__bar">
                        <span style=${{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>ATTACHED · ${form.photoName || 'photo.jpg'}</span>
                        <button type="button" className="upload-preview__remove" onClick=${() => { editField('photo', null); setForm(f => Object.assign({}, f, { photoName: '' })); }}>Remove</button>
                      </div>
                    </div>` : html`
                    <label htmlFor="evidence-input" className=${'upload' + (dragOver ? ' is-drag' : '')}
                      onDragOver=${(e) => { e.preventDefault(); setDragOver(true); }}
                      onDragLeave=${() => setDragOver(false)}
                      onDrop=${(e) => { e.preventDefault(); setDragOver(false); if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) readFile(e.dataTransfer.files[0]); }}>
                      <span className="upload__icon"><${Icon} name="upload" size=${20} /></span>
                      <span>
                        <span className="upload__title">Drop a photo here or <em>browse the device</em></span>
                        <span className="upload__hint" style=${{ display: 'block' }}>JPG · PNG · WEBP · up to 2.5 MB · stays in this browser</span>
                      </span>
                    </label>`}
                </section>

                <!-- 03 -->
                <section className="filing-section" aria-labelledby="sec-03">
                  <div className="filing-section__head">
                    <span className="filing-section__num">03</span>
                    <span className="filing-section__slash">/</span>
                    <h2 className="filing-section__title" id="sec-03">Ward & Coordinates</h2>
                    <span className="filing-section__aside">Auto-pinned to ward centroid</span>
                  </div>
                  <div className="form-row">
                    <div className=${'field' + (errors.ward ? ' has-error' : '')}>
                      <label className="label" htmlFor="r-ward"><span>Ward <span aria-hidden="true" style=${{ color: 'var(--terracotta)' }}>*</span></span><span className="label__hint">10 active wards</span></label>
                      <select id="r-ward" className="select" value=${form.ward} onChange=${(e) => editField('ward', e.target.value)} disabled=${busy}>
                        ${CP.WARDS.map(w => html`<option key=${w.name} value=${w.name}>${w.name} · ${w.code}</option>`)}
                      </select>
                      ${errors.ward ? html`<div className="field__error" role="alert"><${Icon} name="alert" size=${14} /> ${errors.ward}</div>` : null}
                    </div>
                    <div className="field">
                      <label className="label" htmlFor="r-landmark"><span>Landmark / street</span><span className="label__hint">Optional</span></label>
                      <input id="r-landmark" className="input" type="text" maxLength=${110} placeholder=${(CP.WARDS.find(w => w.name === form.ward) || CP.WARDS[0]).landmark} value=${form.landmark} onChange=${(e) => editField('landmark', e.target.value)} disabled=${busy} />
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="field">
                      <label className="label" htmlFor="r-citizen"><span>Your name</span><span className="label__hint">Optional</span></label>
                      <input id="r-citizen" className="input" type="text" maxLength=${60} placeholder="Anonymous citizen" value=${form.citizen} onChange=${(e) => editField('citizen', e.target.value)} disabled=${busy} autoComplete="name" />
                    </div>
                    <div className="field">
                      <label className="label" htmlFor="r-phone"><span>Phone</span><span className="label__hint">Optional · for updates</span></label>
                      <input id="r-phone" className="input" type="tel" maxLength=${18} placeholder="+91 98XXX XXXXX" value=${form.phone} onChange=${(e) => editField('phone', e.target.value)} disabled=${busy} autoComplete="tel" />
                    </div>
                  </div>
                  <div className="notice" style=${{ padding: '10px 12px', fontSize: '12px' }}>
                    <${Icon} name="mapPin" size=${15} />
                    <span>Pinned centroid for <b>${form.ward}</b>: <span className="mono">${CP.fmt.coord((CP.WARDS.find(w => w.name === form.ward) || CP.WARDS[0]).lat, (CP.WARDS.find(w => w.name === form.ward) || CP.WARDS[0]).lng)}</span> · ${(CP.WARDS.find(w => w.name === form.ward) || CP.WARDS[0]).zone} zone.</span>
                  </div>
                </section>

                <div className="filing__actions">
                  <button type="button" className="btn btn--primary btn--lg" disabled=${busy} onClick=${(e) => { e.preventDefault(); runTriage(); }}>
                    ${busy ? 'Triaging…' : html`<span>${'Submit & Run AI Triage'}</span> <span className="arrow" aria-hidden="true">→</span>`}
                  </button>
                  <button type="button" className="btn btn--ghost" onClick=${clearForm} disabled=${busy}>Clear desk</button>
                  <span style=${{ marginLeft: 'auto', display: 'inline-flex', alignItems: 'center', gap: '6px', fontFamily: 'var(--font-mono)', fontSize: '10px', letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--muted)' }}>
                    <span className=${'live-dot' + (CP.engineStatus(settings).live ? ' live-dot--spruce' : '')} aria-hidden="true"></span> ${CP.engineStatus(settings).label}
                  </span>
                </div>
                <p className="filing__fineprint"><${Icon} name="shield" size=${14} /> <span>Your filing is saved only in this browser’s localStorage. With Live Gemini enabled, the complaint text is sent to Google’s Generative Language API for triage; in Smart Demo AI mode nothing leaves this device.</span></p>
              </div>
            </form>

            <!-- DISPATCH RECEIPT -->
            <div className="receipt-wrap" ref=${receiptRef}>
              <aside className=${'receipt' + (fresh && phase === 'done' ? ' is-fresh' : '')} aria-label="AI dispatch receipt preview">
                <div className="receipt__head grid-dark">
                  <span className="receipt__head-title"><${Icon} name="sparkle" size=${15} /> Dispatch Preview · Live Triage</span>
                  <span className="receipt__head-tag">${phase === 'done' ? 'LODGED' : phase === 'processing' ? 'PROCESSING' : phase === 'duplicate' ? 'ON HOLD' : 'DRAFT'}</span>
                </div>
                <div className="receipt__tear" aria-hidden="true"></div>
                <div className="receipt__body">
                  ${phase === 'idle' ? html`<${ReceiptIdle} />` : null}
                  ${phase === 'processing' ? html`<${ReceiptProcessing} stage=${stage} />` : null}
                  ${phase === 'duplicate' && pending ? html`<${ReceiptDuplicate} pending=${pending} onUpvoteExisting=${onUpvoteExisting} onFileAnyway=${onFileAnyway} onCancel=${softReset} />` : null}
                  ${phase === 'done' && receipt ? html`<${ReceiptDone} receipt=${receipt} onOpen=${onOpen} onAnother=${onAnother} onOfficer=${() => { softReset(); app.go('/officer'); }} onUpvoteExisting=${onUpvoteExisting} />` : null}
                </div>
              </aside>
            </div>
          </div>
        </div>
      </div>`;
  }

  CP.ReportPage = ReportPage;
})();
