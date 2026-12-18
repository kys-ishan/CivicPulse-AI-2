/* CivicPulse AI — localStorage persistence, ticket actions, SLA simulation, toasts & formatters */
(function () {
  window.CP = window.CP || {};
  const STATE_KEY = 'civicpulse.state.v3';
  const SETTINGS_KEY = 'civicpulse.settings.v3';
  const listeners = new Set();
  const H = CP.HOUR;

  const DEFAULT_SETTINGS = { engine: 'demo', apiKey: '', model: CP.DEFAULT_GEMINI_MODEL || 'gemini-flash-latest', fallback: true, runtime: { lastError: null } };

  function freshState() {
    const now = Date.now();
    return { version: 3, seededAt: new Date(now).toISOString(), breachSim: false, tickets: CP.buildSeedTickets(now) };
  }
  function loadState() {
    try {
      const raw = localStorage.getItem(STATE_KEY);
      if (raw) {
        const s = JSON.parse(raw);
        if (s && s.version === 3 && Array.isArray(s.tickets) && s.tickets.length) return s;
      }
    } catch (e) { /* corrupted or unavailable storage → reseed */ }
    return freshState();
  }
  /* Adopt the site's configured Gemini key once per key version, so a new key
     in config.js reaches browsers that saved an older one. A key typed into AI
     Settings afterwards keeps the same version and is left alone. */
  function adoptConfiguredKey(s) {
    const cfg = CP.CONFIG || {};
    if (!cfg.geminiKey || s.keyVersion === cfg.geminiKeyVersion) return s;
    return Object.assign({}, s, { apiKey: cfg.geminiKey, engine: 'gemini', keyVersion: cfg.geminiKeyVersion, runtime: { lastError: null } });
  }
  function loadSettings() {
    return adoptConfiguredKey(loadSavedSettings());
  }
  function loadSavedSettings() {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (raw) {
        const s = JSON.parse(raw);
        if (s && typeof s === 'object') {
          const merged = Object.assign({}, DEFAULT_SETTINGS, s, { runtime: s.runtime || { lastError: null } });
          /* Saved settings pointing at a model Google has retired move to the
             rolling alias, and the stale failure that model caused is cleared. */
          if (!merged.model || (CP.RETIRED_GEMINI_MODELS || []).indexOf(merged.model) >= 0) {
            merged.model = DEFAULT_SETTINGS.model;
            merged.runtime = { lastError: null };
          }
          return merged;
        }
      }
    } catch (e) { /* ignore */ }
    return JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
  }

  let state = loadState();
  let settings = loadSettings();
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch (e) { /* ignore */ }
  let storageWarned = false;

  function persistState() {
    try { localStorage.setItem(STATE_KEY, JSON.stringify(state)); }
    catch (e) { if (!storageWarned) { storageWarned = true; bus.push('Browser storage is full — this session will keep working in memory.', 'error', 'Storage limit'); } }
  }
  function persistSettings() {
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch (e) { /* ignore */ }
  }
  function emit() { listeners.forEach(fn => { try { fn(); } catch (e) { console.error(e); } }); }

  /* ---------------- toast bus ---------------- */
  const bus = {
    items: [], seq: 1, subs: new Set(),
    push(msg, kind, title) {
      const t = { id: bus.seq++, msg, kind: kind || 'info', title: title || (kind === 'success' ? 'Done' : kind === 'error' ? 'Attention' : 'Notice') };
      bus.items = bus.items.concat([t]).slice(-4);
      bus.subs.forEach(fn => fn());
      setTimeout(() => bus.dismiss(t.id), 4600);
      return t.id;
    },
    dismiss(id) { bus.items = bus.items.filter(t => t.id !== id); bus.subs.forEach(fn => fn()); },
    subscribe(fn) { bus.subs.add(fn); return () => bus.subs.delete(fn); }
  };
  CP.toast = (msg, kind, title) => bus.push(msg, kind, title);
  CP.toastBus = bus;

  /* ---------------- audit helper ---------------- */
  function pushAudit(t, type, label, actor, text) {
    const at = new Date().toISOString();
    if (!Array.isArray(t.audit)) t.audit = [];
    t.audit.push({ at, type, label, actor, text });
    t.updatedAt = at;
  }
  const STATUS_AUDIT = {
    submitted: { type: 'status', label: 'Reopened', text: 'Ticket reopened at the citizen desk for re-inspection.' },
    triaged: { type: 'ai', label: 'AI Triaged', text: 'Re-triaged by the Smart Triage desk; routing and priority confirmed.' },
    assigned: { type: 'assign', label: 'Assigned', text: 'Assigned to the ward engineer for inspection and scheduling.' },
    in_progress: { type: 'status', label: 'In Field', text: 'Field crew dispatched to the site; work order in progress.' },
    resolved: { type: 'resolve', label: 'Resolved', text: 'Work verified by the ward engineer; ticket marked resolved.' }
  };

  const store = {
    getState() { return state; },
    getSettings() { return settings; },
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },

    resetDemo() {
      state = freshState();
      persistState(); emit();
    },

    saveSettings(patch) {
      const before = { engine: settings.engine, apiKey: settings.apiKey, model: settings.model };
      settings = Object.assign({}, settings, patch);
      if (patch.runtime !== undefined) settings.runtime = patch.runtime;
      const changed = before.engine !== settings.engine || before.apiKey !== settings.apiKey || before.model !== settings.model;
      if (changed) settings.runtime = { lastError: null };
      persistSettings(); emit();
    },

    reportAiFailure(reason, fellBack) {
      settings = Object.assign({}, settings, { runtime: { lastError: reason, at: new Date().toISOString(), fellBack: !!fellBack } });
      persistSettings(); emit();
    },
    // recover to Live Gemini when enabled and a call succeeds
    clearAiFailure() {
      if (settings.runtime && settings.runtime.lastError) {
        settings = Object.assign({}, settings, { runtime: { lastError: null } });
        persistSettings(); emit();
      }
    },

    addTicket(ticket) {
      state.tickets = [ticket].concat(state.tickets);
      persistState(); emit();
    },

    upvote(id) {
      const t = state.tickets.find(x => x.id === id);
      if (!t) return null;
      if (t.upvoted) { t.upvoted = false; t.upvotes = Math.max(0, t.upvotes - 1); }
      else { t.upvoted = true; t.upvotes = (t.upvotes || 0) + 1; }
      persistState(); emit();
      return t;
    },

    upvoteOnce(id) {
      const t = state.tickets.find(x => x.id === id);
      if (!t) return null;
      if (!t.upvoted) { t.upvoted = true; t.upvotes = (t.upvotes || 0) + 1; persistState(); emit(); }
      return t;
    },

    addNote(id, text, author) {
      const t = state.tickets.find(x => x.id === id);
      if (!t || !text || !text.trim()) return null;
      const note = { id: 'n-' + Date.now().toString(36), at: new Date().toISOString(), author: author || 'Officer on duty', text: text.trim() };
      if (!Array.isArray(t.notes)) t.notes = [];
      t.notes.push(note);
      pushAudit(t, 'note', 'Officer Note', note.author, note.text);
      persistState(); emit();
      return note;
    },

    setStatus(id, status) {
      const t = state.tickets.find(x => x.id === id);
      if (!t) return null;
      const info = CP.STATUSES.find(s => s.key === status);
      if (!info) return null;
      t.status = status;
      const meta = STATUS_AUDIT[status];
      if (status === 'resolved') {
        t.resolvedAt = new Date().toISOString();
        t.escalated = false; t.escalatedBySim = false;
      } else if (t.resolvedAt) {
        t.resolvedAt = null;
      }
      pushAudit(t, meta.type, meta.label, 'Officer on duty', meta.text);
      persistState(); emit();
      return t;
    },

    advanceStatus(id) {
      const t = state.tickets.find(x => x.id === id);
      if (!t) return null;
      const i = CP.STATUSES.findIndex(s => s.key === t.status);
      if (i < 0 || i >= CP.STATUSES.length - 1) return t;
      return store.setStatus(id, CP.STATUSES[i + 1].key);
    },

    setEscalated(id, flag) {
      const t = state.tickets.find(x => x.id === id);
      if (!t) return null;
      const nowIso = new Date().toISOString();
      t.escalated = !!flag; t.escalatedBySim = false;
      t.escalatedAt = flag ? nowIso : null;
      if (flag) pushAudit(t, 'escalate', 'Escalated', 'Officer on duty', 'Manually escalated to the Zonal Commissioner for priority review.');
      else pushAudit(t, 'status', 'De-escalated', 'Officer on duty', 'Escalation withdrawn; ticket returns to the standard ward queue.');
      persistState(); emit();
      return t;
    },

    /* SLA Breach (+48h) simulation — advance the effective clock by 48 hours */
    toggleBreachSim() {
      const realNow = Date.now();
      const nowIso = new Date(realNow).toISOString();
      if (!state.breachSim) {
        state.breachSim = true;
        const effNow = realNow + CP.SIM_OFFSET_H * H;
        let newly = 0, breached = 0;
        state.tickets.forEach(t => {
          if (t.status === 'resolved') return;
          const deadline = CP.deadlineOf(t);
          if (effNow > deadline) {
            breached++;
            const over = effNow - deadline;
            if (!t.escalated) {
              t.escalated = true; t.escalatedBySim = true; t.escalatedAt = nowIso; newly++;
              pushAudit(t, 'escalate', 'SLA Breach', 'SLA Engine · +48h simulation',
                'Charter deadline of ' + t.slaHours + 'h crossed by ' + CP.fmtDuration(over) + ' under the simulated +48h clock. Auto-escalated to the Zonal Commissioner.');
            } else {
              pushAudit(t, 'escalate', 'SLA Breach', 'SLA Engine · +48h simulation',
                'Simulated +48h clock shows this ticket ' + CP.fmtDuration(over) + ' past its ' + t.slaHours + 'h charter. Escalation reconfirmed.');
            }
          }
        });
        persistState(); emit();
        return { active: true, newly, breached };
      }
      state.breachSim = false;
      let restored = 0;
      state.tickets.forEach(t => {
        if (t.escalatedBySim) {
          t.escalated = false; t.escalatedBySim = false; t.escalatedAt = null; restored++;
          pushAudit(t, 'status', 'Clock Restored', 'SLA Engine', 'Simulated +48h clock withdrawn; ticket returned to its pre-simulation queue position.');
        }
      });
      persistState(); emit();
      return { active: false, restored };
    }
  };

  CP.store = store;

  /* ---------------- formatters ---------------- */
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const pad = (n) => String(n).padStart(2, '0');
  const fmt = {
    dateTime(iso) { if (!iso) return '—'; const d = new Date(iso); return d.getDate() + ' ' + MON[d.getMonth()] + ' · ' + pad(d.getHours()) + ':' + pad(d.getMinutes()); },
    date(iso) { if (!iso) return '—'; const d = new Date(iso); return d.getDate() + ' ' + MON[d.getMonth()] + ' ' + d.getFullYear(); },
    shortDate(iso) { if (!iso) return '—'; const d = new Date(iso); return d.getDate() + ' ' + MON[d.getMonth()].toUpperCase(); },
    time(iso) { if (!iso) return '—'; const d = new Date(iso); return pad(d.getHours()) + ':' + pad(d.getMinutes()); },
    full(iso) { if (!iso) return '—'; const d = new Date(iso); return d.getDate() + ' ' + MON[d.getMonth()] + ' ' + d.getFullYear() + ' · ' + pad(d.getHours()) + ':' + pad(d.getMinutes()); },
    rel(iso, now) {
      const t = new Date(iso).getTime(); const diff = (now || Date.now()) - t;
      if (diff < 60000) return 'just now';
      const m = Math.floor(diff / 60000); if (m < 60) return m + 'm ago';
      const h = Math.floor(m / 60); if (h < 24) return h + 'h ago';
      const d = Math.floor(h / 24); return d + 'd ago';
    },
    coord(lat, lng) { return Number(lat).toFixed(4) + '° N · ' + Number(lng).toFixed(4) + '° E'; },
    clock(ms) { const d = new Date(ms); return pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds()); }
  };
  CP.fmt = fmt;
})();
