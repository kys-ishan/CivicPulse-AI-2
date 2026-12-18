/* CivicPulse AI — "Ask CivicPulse" assistant.
   A floating chat that answers questions about the live ticket ledger, wards,
   departments and how to use the site. Replies stream from Gemini; when Gemini
   cannot be reached, a small offline responder still answers ledger questions. */
(function () {
  window.CP = window.CP || {};
  const html = CP.html;
  const { useState, useEffect, useRef, useCallback } = React;
  const Icon = CP.Icon;
  const STORE_KEY = 'civicpulse.chat.v1';
  const ID_RE = /\bCP-\d{4}-\d{3,5}\b/g;

  const STARTERS = [
    'What needs attention most urgently?',
    'How do I report a problem?',
    'Which ward has the most open issues?',
    'Explain how the SLA clock works'
  ];

  /* ---------------- context the model sees ---------------- */
  const statusLabel = key => ((CP.STATUSES || []).find(s => s.key === key) || {}).label || key;
  const deptName = code => ((CP.DEPTS || []).find(d => d.code === code) || {}).full || code;

  function ticketLine(t, now) {
    const sla = CP.slaState(t, now);
    const clock = t.status === 'resolved' ? 'closed'
      : sla.breached ? 'OVERDUE by ' + CP.fmtDuration(Math.abs(sla.remainingMs))
      : CP.fmtDuration(Math.max(0, sla.remainingMs)) + ' left';
    return [t.id, t.title, 'ward ' + t.ward, t.dept + ' (' + deptName(t.dept) + ')', 'status ' + statusLabel(t.status),
      'priority ' + t.priority + '/10 ' + t.severity, 'SLA ' + clock,
      CP.isEscalated(t, now) ? 'ESCALATED to Zonal Commissioner' : null,
      t.upvotes ? t.upvotes + ' citizen upvotes' : null].filter(Boolean).join(' | ');
  }

  function buildSystem(state, now, route) {
    const tickets = state.tickets || [];
    const open = tickets.filter(t => t.status !== 'resolved');
    const esc = open.filter(t => CP.isEscalated(t, now));
    const pages = { '/': 'Home', '/report': 'Report Issue', '/track': 'Track Ticket', '/officer': 'Officer Command', '/analytics': 'Analytics' };
    return [
      'You are the CivicPulse Assistant, a friendly, concise civic helpdesk for CivicPulse AI — a smart grievance prototype for Ahmedabad Municipal Corporation (AMC).',
      'You help citizens and officers: explain how to report and track civic problems, answer questions about the tickets in the ledger below, explain departments, wards, priorities and SLA deadlines.',
      '',
      'RULES',
      '- Answer in 1–4 short paragraphs or a short bullet list. Use **bold** sparingly. No headings, no tables.',
      '- Reply in the language the user writes in (English, Hindi or Gujarati are common).',
      '- Only use ticket facts from the LEDGER. Never invent ticket IDs, numbers, names or outcomes. If something is not in the ledger, say so.',
      '- Always write ticket IDs exactly (e.g. CP-2026-4821); the interface turns them into links.',
      '- To send people somewhere, use markdown links to these in-app pages only: [File a grievance](#/report), [Track a ticket](#/track/<ID>), [Officer Command](#/officer), [ward queue](#/officer?ward=<Ward name>), [Analytics](#/analytics).',
      '- This is a demo prototype with local sample data, not an official AMC service. Do not promise real-world action.',
      '- If someone describes immediate danger (fire, live wire, injury, collapse), tell them first to call 112 (India emergency), then help them file a report.',
      '- Stay on civic topics. Politely decline unrelated requests.',
      '',
      'HOW THE SITE WORKS',
      '- Report Issue: describe the problem in plain words, pick the ward, optionally add a landmark and photo. AI triage picks the department, scores priority 1–10 with reasoning, checks for duplicates and issues a ticket ID.',
      '- Track Ticket: enter a ticket ID to see its five stages (Filed → AI Triaged → Assigned → In Field → Resolved), SLA clock, audit trail; citizens can upvote.',
      '- Officer Command: filter the queue by ward, department, severity and status; update status, add notes; simulate a +48h SLA breach.',
      '- Analytics: charts of the ledger and KPIs.',
      '- SLA deadlines by severity: Critical 24h, High 48h, Medium 72h, Low 120h. Priority 9–10 = Critical, 7–8 = High, 5–6 = Medium, 1–4 = Low. When a deadline passes, the ticket auto-escalates to the Zonal Commissioner.',
      '',
      'DEPARTMENTS: ' + (CP.DEPTS || []).map(d => d.code + ' = ' + d.full + ' (' + d.desc + ')').join(' '),
      'WARDS: ' + (CP.WARDS || []).map(w => w.name + ' (' + w.zone + ')').join(', '),
      '',
      'LEDGER right now (' + tickets.length + ' tickets, ' + open.length + ' open, ' + esc.length + ' escalated' + (state.breachSim ? ', +48h SLA simulation ACTIVE' : '') + '):',
      tickets.map(t => '- ' + ticketLine(t, now)).join('\n'),
      '',
      'The visitor is on the ' + (pages[route && route.base] || 'Home') + ' page' + (route && route.id ? ', viewing ' + route.id : '') + '. Local time: ' + new Date().toLocaleString('en-IN') + '.'
    ].join('\n');
  }

  /* ---------------- offline responder ---------------- */
  function offlineAnswer(q, state, now) {
    const text = q.toLowerCase();
    const tickets = state.tickets || [];
    const open = tickets.filter(t => t.status !== 'resolved');
    const ids = q.toUpperCase().match(ID_RE);
    if (ids) {
      const t = tickets.find(x => x.id === ids[0]);
      if (!t) return 'I can\'t find **' + ids[0] + '** in the ledger. Check the ID on your dispatch receipt, or open [Track a ticket](#/track).';
      return '**' + t.id + '** — ' + t.title + '\n- ' + ticketLine(t, now).split(' | ').slice(2).join('\n- ') + '\n\n[Open the full dossier](#/track/' + t.id + ')';
    }
    if (/report|file|complain|register|new issue/.test(text)) {
      return 'To report a problem:\n1. Open [File a grievance](#/report).\n2. Describe it in your own words and pick your ward.\n3. Add a landmark or photo if you can.\n4. Submit — you get a ticket ID with a department, priority and SLA deadline.\n\nIf anyone is in immediate danger, call **112** first.';
    }
    if (/urgent|escalat|critical|overdue|attention/.test(text)) {
      const top = [...open].sort((a, b) => Number(CP.isEscalated(b, now)) - Number(CP.isEscalated(a, now)) || b.priority - a.priority).slice(0, 3);
      if (!top.length) return 'There are no open tickets right now.';
      return 'Most urgent open tickets:\n' + top.map(t => '- ' + t.id + ' — ' + t.title + ' (' + t.ward + ', priority ' + t.priority + '/10' + (CP.isEscalated(t, now) ? ', escalated' : '') + ')').join('\n');
    }
    if (/ward/.test(text)) {
      const counts = {};
      open.forEach(t => { counts[t.ward] = (counts[t.ward] || 0) + 1; });
      const ranked = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 3);
      if (!ranked.length) return 'No ward has open tickets right now.';
      return 'Wards with the most open tickets:\n' + ranked.map(([w, n]) => '- [' + w + '](#/officer?ward=' + encodeURIComponent(w) + ') — ' + n + ' open').join('\n');
    }
    if (/sla|deadline|clock/.test(text)) {
      return 'Every ticket gets a public deadline from its severity: **Critical 24h, High 48h, Medium 72h, Low 120h**. When the clock runs out, the ticket auto-escalates to the Zonal Commissioner and the breach is recorded in its audit trail.';
    }
    return 'There are **' + open.length + '** open tickets across ' + new Set(open.map(t => t.ward)).size + ' wards right now. I can look up a ticket ID, list urgent cases, compare wards or walk you through [filing a grievance](#/report).';
  }

  /* ---------------- tiny safe markdown → React ---------------- */
  function renderInline(str, keyBase) {
    const out = [];
    const re = /\*\*([^*]+)\*\*|\[([^\]]+)\]\((#\/[^)\s]*)\)|\b(CP-\d{4}-\d{3,5})\b|(?<![\w*])\*(?![\s*])((?:\*\*[^*]+\*\*|[^*\n])+?)(?<![\s*])\*(?![\w*])|(?<!\w)_(?!\s)([^_\n]+?)(?<!\s)_(?!\w)/g;
    let last = 0, m, k = 0;
    while ((m = re.exec(str))) {
      if (m.index > last) out.push(str.slice(last, m.index));
      if (m[1]) out.push(html`<strong key=${keyBase + '-' + k++}>${renderInline(m[1], keyBase + '-b' + k)}</strong>`);
      else if (m[2]) out.push(html`<a key=${keyBase + '-' + k++} className="chat-link" href=${m[3]}>${m[2]}</a>`);
      else if (m[4]) out.push(html`<a key=${keyBase + '-' + k++} className="chat-ticket" href=${'#/track/' + m[4]}>${m[4]}</a>`);
      else if (m[5] || m[6]) out.push(html`<em key=${keyBase + '-' + k++}>${renderInline(m[5] || m[6], keyBase + '-i' + k)}</em>`);
      last = re.lastIndex;
    }
    if (last < str.length) out.push(str.slice(last));
    return out;
  }
  function renderRich(text) {
    const lines = String(text || '').replace(/\r/g, '').split('\n');
    const blocks = [];
    let list = null;
    lines.forEach((raw, i) => {
      const line = raw.replace(/^#{1,6}\s+/, '');
      const bullet = /^\s*(?:[-*•]|\d+[.)])\s+(.*)$/.exec(line);
      if (bullet) {
        const ordered = /^\s*\d/.test(line);
        if (!list || list.ordered !== ordered) { list = { ordered, items: [] }; blocks.push(list); }
        list.items.push(bullet[1]);
      } else if (line.trim()) {
        list = null;
        blocks.push({ p: line });
      } else {
        list = null;
      }
    });
    return blocks.map((b, i) => b.items
      ? (b.ordered
        ? html`<ol key=${i}>${b.items.map((it, j) => html`<li key=${j}>${renderInline(it, i + '.' + j)}</li>`)}</ol>`
        : html`<ul key=${i}>${b.items.map((it, j) => html`<li key=${j}>${renderInline(it, i + '.' + j)}</li>`)}</ul>`)
      : html`<p key=${i}>${renderInline(b.p, String(i))}</p>`);
  }

  /* ---------------- widget ---------------- */
  function loadHistory() {
    try { const v = JSON.parse(sessionStorage.getItem(STORE_KEY) || '[]'); return Array.isArray(v) ? v.slice(-40) : []; } catch (e) { return []; }
  }

  function ChatWidget() {
    const app = React.useContext(CP.AppCtx);
    const [open, setOpen] = useState(false);
    const [messages, setMessages] = useState(loadHistory);
    const [input, setInput] = useState('');
    const [busy, setBusy] = useState(false);
    const [engine, setEngine] = useState(null); /* 'live' | 'offline' */
    const listRef = useRef(null);
    const inputRef = useRef(null);
    const abortRef = useRef(null);
    const seq = useRef(Date.now());

    useEffect(() => { try { sessionStorage.setItem(STORE_KEY, JSON.stringify(messages.filter(m => !m.pending).slice(-40))); } catch (e) { /* ignore */ } }, [messages]);
    useEffect(() => { if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight; }, [messages, open]);
    useEffect(() => {
      if (!open) return;
      const t = setTimeout(() => inputRef.current && inputRef.current.focus(), 180);
      const onKey = e => { if (e.key === 'Escape') setOpen(false); };
      window.addEventListener('keydown', onKey);
      return () => { clearTimeout(t); window.removeEventListener('keydown', onKey); };
    }, [open]);
    useEffect(() => () => abortRef.current && abortRef.current.abort(), []);

    const patchLast = (fn) => setMessages(ms => { const copy = ms.slice(); copy[copy.length - 1] = fn(copy[copy.length - 1]); return copy; });

    const send = useCallback(async (raw) => {
      const q = String(raw || '').trim();
      if (!q || busy) return;
      setInput('');
      if (inputRef.current) { inputRef.current.style.height = ''; inputRef.current.style.overflowY = 'hidden'; }
      const userMsg = { id: ++seq.current, role: 'user', text: q };
      const botMsg = { id: ++seq.current, role: 'bot', text: '', pending: true };
      const history = messages.filter(m => !m.error && !m.offline && m.text).concat([userMsg]).slice(-16);
      while (history.length && history[0].role !== 'user') history.shift();
      setMessages(ms => ms.concat([userMsg, botMsg]));
      setBusy(true);

      const state = CP.store.getState();
      const now = app.now;
      const key = CP.geminiKey(CP.store.getSettings());
      if (!key) {
        patchLast(m => Object.assign({}, m, { text: offlineAnswer(q, state, now), pending: false, offline: true }));
        setEngine('offline'); setBusy(false);
        return;
      }
      const ctrl = new AbortController();
      abortRef.current = ctrl;
      let acc = '';
      try {
        const out = await CP.geminiChatStream({
          key, model: CP.CHAT_GEMINI_MODEL,
          system: buildSystem(state, now, app.route),
          history: history.map(m => ({ role: m.role === 'user' ? 'user' : 'model', text: m.text })),
          signal: ctrl.signal,
          onDelta: (d) => { acc += d; const snapshot = acc; patchLast(m => Object.assign({}, m, { text: snapshot })); }
        });
        patchLast(m => Object.assign({}, m, { pending: false, model: out.model }));
        setEngine('live');
      } catch (err) {
        if (err && err.aborted) {
          patchLast(m => Object.assign({}, m, { pending: false, text: (acc || '') + (acc ? ' …' : '_Stopped._'), stopped: true }));
        } else if (acc) {
          patchLast(m => Object.assign({}, m, { pending: false, text: acc + ' …', note: 'The connection dropped before the answer finished.' }));
        } else {
          patchLast(m => Object.assign({}, m, { pending: false, offline: true, text: offlineAnswer(q, state, now), note: 'Gemini is unavailable right now (' + String((err && err.message) || 'error').slice(0, 90) + '). Answered from the local ledger instead.' }));
          setEngine('offline');
        }
      } finally {
        abortRef.current = null;
        setBusy(false);
      }
    }, [busy, messages, app.now, app.route]);

    const onKeyDown = e => {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(input); }
    };
    const clear = () => { if (abortRef.current) abortRef.current.abort(); setMessages([]); setEngine(null); };
    const onLink = e => {
      const a = e.target.closest && e.target.closest('a[href^="#/"]');
      if (a && window.matchMedia('(max-width: 680px)').matches) setOpen(false);
    };

    const statusText = busy ? 'Thinking…' : engine === 'offline' ? 'Offline mode · local ledger' : 'Gemini · knows the live ledger';
    const grow = e => { const el = e.target; el.style.height = 'auto'; el.style.height = Math.min(el.scrollHeight + 2, 120) + 'px'; el.style.overflowY = el.scrollHeight > 118 ? 'auto' : 'hidden'; };

    return html`
      <div className=${'chat' + (open ? ' is-open' : '')}>
        <section className="chat-panel" role="dialog" aria-label="CivicPulse Assistant" aria-hidden=${!open} inert=${open ? undefined : ''}>
          <header className="chat-head">
            <span className="chat-avatar" aria-hidden="true"><${Icon} name="sparkle" size=${18} /></span>
            <div className="chat-head__text">
              <strong>CivicPulse Assistant</strong>
              <span className=${'chat-status' + (busy ? ' is-busy' : engine === 'offline' ? ' is-offline' : '')}><i></i>${statusText}</span>
            </div>
            ${messages.length ? html`<button type="button" className="chat-icon" onClick=${clear} aria-label="Clear conversation" title="Clear conversation"><${Icon} name="trash" size=${15} /></button>` : null}
            <button type="button" className="chat-icon" onClick=${() => setOpen(false)} aria-label="Close assistant" title="Close"><${Icon} name="close" size=${16} /></button>
          </header>

          <div className="chat-body" ref=${listRef} aria-live="polite" onClick=${onLink}>
            <div className="chat-msg chat-msg--bot chat-msg--intro">
              <div className="chat-bubble">
                <p><strong>Namaste! I'm the CivicPulse Assistant.</strong></p>
                <p>Ask me about any ticket, which wards need attention, or how to report and track a civic problem in Ahmedabad.</p>
              </div>
            </div>
            ${!messages.length ? html`
              <div className="chat-starters">
                ${STARTERS.map(s => html`<button key=${s} type="button" className="chat-starter" onClick=${() => send(s)}>${s}<${Icon} name="arrowRight" size=${13} /></button>`)}
              </div>` : null}
            ${messages.map(m => html`
              <div key=${m.id} className=${'chat-msg chat-msg--' + m.role}>
                <div className=${'chat-bubble' + (m.offline ? ' is-offline' : '')}>
                  ${m.role === 'user' ? html`<p>${m.text}</p>` : (m.pending && !m.text
                    ? html`<span className="chat-typing" aria-label="Assistant is typing"><i></i><i></i><i></i></span>`
                    : renderRich(m.text))}
                  ${m.pending && m.text ? html`<span className="chat-caret" aria-hidden="true"></span>` : null}
                </div>
                ${m.note ? html`<div className="chat-note">${m.note}</div>` : null}
              </div>`)}
          </div>

          <form className="chat-foot" onSubmit=${e => { e.preventDefault(); send(input); }}>
            <textarea ref=${inputRef} className="chat-input" rows="1" value=${input} placeholder="Ask about a ticket, ward or how to report…"
              onChange=${e => { setInput(e.target.value); grow(e); }} onKeyDown=${onKeyDown} aria-label="Message the CivicPulse Assistant" maxLength="1200"></textarea>
            ${busy
              ? html`<button type="button" className="chat-send is-stop" onClick=${() => abortRef.current && abortRef.current.abort()} aria-label="Stop generating"><span className="chat-stop-sq"></span></button>`
              : html`<button type="submit" className="chat-send" disabled=${!input.trim()} aria-label="Send message"><${Icon} name="send" size=${17} /></button>`}
          </form>
          <div className="chat-fine">AI can be wrong · demo data · emergencies: 112</div>
        </section>

        <button type="button" className="chat-fab" onClick=${() => setOpen(o => !o)} aria-expanded=${open} aria-label=${open ? 'Close CivicPulse Assistant' : 'Open CivicPulse Assistant'}>
          <span className="chat-fab__ring" aria-hidden="true"></span>
          <span className="chat-fab__icon" aria-hidden="true">${open ? html`<${Icon} name="close" size=${20} />` : html`<${Icon} name="sparkle" size=${20} />`}</span>
          <span className="chat-fab__label">Ask CivicPulse</span>
        </button>
      </div>`;
  }

  CP.ChatWidget = ChatWidget;
})();
