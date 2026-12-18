/* CivicPulse AI — dual-mode triage engine (Live Gemini API + Smart Demo AI fallback), duplicate scan, SLA math */
(function () {
  window.CP = window.CP || {};
  const H = CP.HOUR;

  /* ------------------------------------------------------------------ */
  /* Categories & keyword rules (Smart Demo AI)                         */
  /* ------------------------------------------------------------------ */
  const CATEGORIES = [
    {
      key: 'open_manhole', label: 'Open manhole', short: 'Open manhole', dept: 'PWD', base: 6, art: 'manhole', tag: '#open-manhole',
      re: /manhole|open\s+(drain|chamber|shaft|pit)|missing\s+(manhole\s+)?(cover|lid)|uncovered\s+(manhole|drain|hole)/,
      lead: 'An uncovered manhole is an immediate fall hazard on a public road.',
      findings: ['Open shaft without a cover', 'Fall hazard for pedestrians and two-wheelers']
    },
    {
      key: 'exposed_wire', label: 'Exposed live wire', short: 'Exposed wire', dept: 'ESL', base: 4, art: 'wire', tag: '#exposed-wire',
      re: /exposed\s+(live\s+)?(wire|cable)|live\s+wire|spark(s|ing)?|junction\s*box|transformer|short\s*circuit|electric\s+shock|hanging\s+(wire|cable)/,
      lead: 'A live electrical conductor within reach is a potential electrocution hazard.',
      findings: ['Live electrical conductor exposed', 'Risk of shock or fire']
    },
    {
      key: 'sewage', label: 'Sewage overflow', short: 'Sewage overflow', dept: 'WSB', base: 5, art: 'sewage', tag: '#sewage-overflow',
      re: /sewage|sewer|gutter\s+overflow|drain\s+overflow|overflowing\s+(manhole|drain|gutter)|waste\s*water\s+overflow|hazardous\s+water/,
      lead: 'Overflowing sewage is a direct public-health hazard.',
      findings: ['Sewage overflowing onto the street', 'Contamination and odour risk for nearby homes']
    },
    {
      key: 'pipeline_burst', label: 'Pipeline burst', short: 'Pipeline burst', dept: 'WSB', base: 6, art: 'pipeline', tag: '#pipeline-burst',
      re: /pipe(line)?\s*(burst|leak|broke|rupture)|burst\s+pipe|water\s+(gushing|leaking|flowing\s+out)|leaking\s+pipeline|main\s+(line|pipeline)/,
      lead: 'A burst water line wastes potable supply and can flood adjoining homes.',
      findings: ['Pressurised water line leaking', 'Road surface and nearby homes at risk of flooding']
    },
    {
      key: 'fallen_tree', label: 'Fallen tree', short: 'Fallen tree', dept: 'HOR', base: 4, art: 'tree', tag: '#fallen-tree',
      re: /\btrees?\b|\bbranch(?:es)?\b|\btrunks?\b|\buproot(?:ed|ing)?\b|\bfallen\s+(tree|branch)|\bneem\b|\bbanyan\b|\bpalm\s+fallen/,
      lead: 'A fallen tree can block movement and pull down overhead cables.',
      findings: ['Tree or large branch down', 'Route obstruction for pedestrians and vehicles']
    },
    {
      key: 'illegal_dumping', label: 'Illegal dumping', short: 'Debris dumping', dept: 'SSW', base: 2, art: 'dumping', tag: '#illegal-dumping',
      re: /dump(ing|ed)?|debris|malba|construction\s+(waste|material|rubble)|rubble|rubbish\s+pile/,
      lead: 'Unregulated debris dumping degrades public land and blocks movement.',
      findings: ['Debris dumped on public land', 'Obstruction and environmental nuisance']
    },
    {
      key: 'garbage_overflow', label: 'Garbage overflow', short: 'Garbage overflow', dept: 'SSW', base: 3, art: 'garbage', tag: '#garbage-overflow',
      re: /garbage|trash|waste\s+(bin|pile|not)|community\s+bin|kachra|rubbish|dustbin|bin\s+(not|overflow)/,
      lead: 'Uncollected solid waste creates a hygiene and nuisance problem.',
      findings: ['Solid waste piling up', 'Odour and vector-breeding risk']
    },
    {
      key: 'streetlight', label: 'Streetlight outage', short: 'Streetlight', dept: 'ESL', base: 3, art: 'streetlight', tag: '#streetlight',
      re: /street\s*light|streetlight|street\s*lamp|lamp\s*post|light\s*pole|no\s+light|lights?\s+(are|is|have been)?\s*(off|dead|not\s+working)|unlit|dark\s+at\s+night/,
      lead: 'An unlit lane reduces night-time safety for residents.',
      findings: ['Streetlight pole not working', 'Lane left dark after sunset']
    },
    {
      key: 'pothole', label: 'Pothole', short: 'Pothole', dept: 'PWD', base: 4, art: 'pothole', tag: '#pothole',
      re: /pothole|pot\s*hole|crater|road\s+(damage|broken|crack)|gaddha|sunken\s+road|road\s+sinking/,
      lead: 'A pothole on a moving carriageway is a skid hazard, especially for two-wheelers.',
      findings: ['Road surface cavity', 'Vehicles swerving to avoid it']
    },
    {
      key: 'footpath', label: 'Broken footpath', short: 'Broken footpath', dept: 'PWD', base: 4, art: 'footpath', tag: '#footpath',
      re: /foot\s*path|pavement|sidewalk|slab|kerb|curb|paver\s+block/,
      lead: 'A damaged footpath pushes pedestrians onto the carriageway.',
      findings: ['Footpath slabs broken or uplifted', 'Pedestrians forced onto the road']
    },
    {
      key: 'waterlogging', label: 'Waterlogging', short: 'Waterlogging', dept: 'WSB', base: 3, art: 'pipeline', tag: '#waterlogging',
      re: /water\s*log(ging)?|waterlog|flood(ed|ing)?|standing\s+water|logged\s+(road|street|lane)|rain\s*water\s+(accumul|stagnant)/,
      lead: 'Standing water disrupts movement and breeds mosquitoes.',
      findings: ['Water accumulated on the street', 'Drainage outlet appears blocked']
    },
    {
      key: 'general', label: 'General civic issue', short: 'Civic issue', dept: 'PWD', base: 3, art: 'manhole', tag: '#civic-issue',
      re: /$^/,
      lead: 'The complaint describes a civic amenity failure that needs a ward-level inspection.',
      findings: ['Civic amenity failure reported', 'Requires ward engineer verification']
    }
  ];

  const CAT_MAP = {};
  CATEGORIES.forEach(c => { CAT_MAP[c.key] = c; });

  const RE = {
    critical: /live\s+wire|live\s+cable|spark(s|ing)?|electrocut|electric\s+shock|collapse|sinkhole|open\s+manhole|uncovered\s+manhole|missing\s+(manhole\s+)?(cover|lid)|gushing|burst/,
    hazard: /danger|urgent|immediately|risk|fell|injur|accident|unsafe|hazard|severe|emergency|extreme|critical|sparking|precarious/,
    school: /school|children|kids|students|anganwadi|playground|nursery|tuition/,
    vulnerable: /hospital|clinic|dispensary|elderly|senior\s*citizen|senior\s+residents?|patient|pregnant|disabled|divyang|women|infants?|toddler/,
    night: /at\s+night|night[-\s]?time|after\s+dark|dark\s+at\s+night|unlit|every\s+night|evening/,
    transit: /bus\s*stop|main\s+road|highway|junction|turning|turn\b|market|metro|railway|station|foot\s*over|bridge|cycle\s+lane|walking\s+route|walk\s+to/,
    duration: /(for|since)\s+(the\s+)?(last\s+)?(a\s+)?(two|three|four|five|six|seven|ten|many|\d+)\s*(days?|weeks?|months?)|for\s+(a|one|two|three|four)\s+(day|week|month)|been\s+off|not\s+(been\s+)?(cleared|collected|working|repaired|fixed)|since\s+(yesterday|last\s+night|morning|two|three)/,
    repeat: /third\s+time|again\b|repeat|repeatedly|every\s+(year|month|week|day|monsoon)|this\s+month|same\s+(spot|place|problem)|recurring/,
    health: /sewage|sick|ill\b|illness|disease|infection|contaminat|stink|unbearable|smell|odour|odor|mosquito|breeding|stray\s+(cattle|dogs|animals)|cattle/,
    scale: /entire|whole\s+(lane|road|street|area)|several|many\s+|flood(ed|ing)?|three\s+homes|two\s+homes|200\s*m|half\s+the\s+(road|lane)|large\s+/,
    homes: /homes?|houses?|residen(ce|ts?)|ground\s+floor|family|families|indoors?|inside\s+(the\s+)?(house|home)/,
    lake: /lake|pond|river|recharge|water\s+body|nadi|talav/,
    waste: /gushing|wasted|wasting|continuous|potable|drinking\s+water/
  };

  function clamp(n, lo, hi) { return Math.max(lo, Math.min(hi, n)); }

  function detectCategory(text) {
    const t = String(text || '').toLowerCase();
    let best = null, hits = 0;
    for (const c of CATEGORIES) {
      if (c.key === 'general') continue;
      const m = t.match(new RegExp(c.re.source, 'g'));
      const n = m ? m.length : 0;
      if (n > hits) { hits = n; best = c; }
    }
    return { cat: best || CAT_MAP.general, hits };
  }
  CP.detectCategory = detectCategory;

  function makeTitle(catKey, f, givenTitle) {
    if (givenTitle && givenTitle.trim().length > 3) return givenTitle.trim().slice(0, 92);
    switch (catKey) {
      case 'open_manhole': return 'Open manhole' + (f.school ? ' near school zone' : f.night ? ' on unlit lane' : ' left uncovered on road');
      case 'pipeline_burst': return 'Pipeline burst' + (f.homes ? ' flooding residential lane' : ' leaking water on road');
      case 'exposed_wire': return 'Exposed live wire' + (f.transit ? ' beside busy stop' : f.school ? ' near school zone' : ' hanging at hand height');
      case 'sewage': return 'Sewage overflow' + (f.homes ? ' entering homes' : ' on residential lane');
      case 'fallen_tree': return 'Uprooted tree' + (f.transit ? ' blocking footpath near road' : ' fallen across lane');
      case 'illegal_dumping': return 'Construction debris dumped' + (f.lake ? ' near lake road' : ' on roadside');
      case 'garbage_overflow': return 'Garbage overflow' + (f.school ? ' near school lane' : f.duration ? ' uncollected for days' : ' at community bin');
      case 'streetlight': return 'Streetlight outage' + (f.duration ? ' leaving lane dark for days' : ' on residential lane');
      case 'pothole': return 'Deep pothole' + (f.transit ? ' at busy turn' : ' on carriageway');
      case 'footpath': return 'Broken footpath' + (f.school ? ' outside school gate' : ' on pedestrian route');
      case 'waterlogging': return 'Waterlogging' + (f.homes ? ' outside homes' : ' on road');
      default: return 'Civic complaint requiring ward inspection';
    }
  }

  /* The Smart Demo AI — deterministic, explainable, runs fully in the browser */
  CP.demoTriage = function (input) {
    const title = (input.title || '').trim();
    const description = (input.description || '').trim();
    const blob = (title + ' ' + description).toLowerCase();
    const ward = input.ward || CP.WARDS[0].name;
    const { cat, hits } = detectCategory(blob);
    const f = {
      critical: RE.critical.test(blob), hazard: RE.hazard.test(blob), school: RE.school.test(blob),
      vulnerable: RE.vulnerable.test(blob), night: RE.night.test(blob), transit: RE.transit.test(blob),
      duration: RE.duration.test(blob), repeat: RE.repeat.test(blob), health: RE.health.test(blob),
      scale: RE.scale.test(blob), homes: RE.homes.test(blob), lake: RE.lake.test(blob), waste: RE.waste.test(blob)
    };

    /* ---- priority score 1–10 ---- */
    let score = cat.base;
    const signals = [];
    if (f.critical) { score += 3; signals.push('immediate hazard language'); }
    if (f.hazard) { score += 2; signals.push('urgency / risk wording'); }
    if (f.school) { score += 2; signals.push('school or children nearby'); }
    if (f.vulnerable) { score += 2; signals.push('vulnerable residents affected'); }
    if (f.health) { score += 1; signals.push('health / hygiene risk'); }
    if (f.scale) { score += 1; signals.push('scale of impact'); }
    if (f.duration) { score += 1; signals.push('duration of the issue'); }
    if (f.repeat) { score += 1; signals.push('repeat occurrence'); }
    if (f.night) { score += 1; signals.push('night-time exposure'); }
    if (f.waste) { score += 1; signals.push('water wastage'); }
    if (f.homes) { score += 1; signals.push('homes affected'); }
    if (f.transit && score <= 8) { score += 1; signals.push('high-footfall location'); }
    score = clamp(score, 1, 10);

    const severity = CP.SEVERITY_BY_PRIORITY(score);
    const slaHours = CP.SLA_HOURS[severity];

    /* ---- findings ---- */
    const findings = [];
    const add = (s) => { if (s && findings.indexOf(s) === -1) findings.push(s); };
    if (f.critical) add(cat.key === 'exposed_wire' ? 'Live conductor within public reach' : cat.key === 'open_manhole' ? 'Open shaft with no cover or barricade' : 'Active hazard in progress');
    if (f.school) add('Located beside a school or child-heavy zone');
    if (f.vulnerable) add('Affects elderly or vulnerable residents');
    if (f.homes) add('Residential homes directly affected');
    if (f.health) add('Sanitation or health risk to residents');
    if (f.duration) add('Issue has persisted for days');
    if (f.repeat) add('Repeat complaint at or near this location');
    if (f.transit) add('High-footfall location (stop, turn or main road)');
    if (f.night) add('Hazard is aggravated after dark');
    if (f.scale) add('Impact spreads across a wide area');
    if (f.lake) add('Sensitive lake or water-body zone');
    if (f.waste) add('Potable water being lost continuously');
    cat.findings.forEach(add);
    if (findings.length < 3) add('Citizen description lacks photos — verify on site');
    if (findings.length < 3) add('Ward-level inspection recommended');
    const finalFindings = findings.slice(0, 5);

    /* ---- reasoning ---- */
    const clauseBits = [];
    if (f.school) clauseBits.push('a school zone is exposed');
    if (f.vulnerable) clauseBits.push('vulnerable residents are directly affected');
    if (f.critical) clauseBits.push('the hazard can cause injury on contact');
    if (f.homes) clauseBits.push('homes are already affected');
    if (f.duration) clauseBits.push('the problem has persisted for days');
    if (f.repeat) clauseBits.push('the same failure is repeating');
    if (f.health) clauseBits.push('a health and hygiene risk is present');
    if (f.transit) clauseBits.push('footfall at the location is high');
    if (f.lake) clauseBits.push('a lake buffer zone is involved');
    const clause = clauseBits.length
      ? 'Aggravating signals: ' + clauseBits.slice(0, 4).join('; ') + '.'
      : 'No aggravating signals were found in the citizen text.';
    const band = severity === 'Critical' ? 'a Critical rating and a 24-hour charter' : severity === 'High' ? 'a High rating and a 48-hour charter' : severity === 'Medium' ? 'a Medium rating and a 72-hour charter' : 'a Low rating and a 120-hour charter';
    const reasoning = cat.lead + ' ' + clause + ' Routed to ' + CP.DEPTS.find(d => d.code === cat.dept).full + ' with priority ' + score + '/10 — ' + band + '.';

    /* ---- tags ---- */
    const tags = [cat.tag];
    if (f.school) tags.push('#school-zone');
    if (f.vulnerable) tags.push('#vulnerable-zone');
    if (f.transit) tags.push('#high-footfall');
    if (f.repeat) tags.push('#repeat-failure');
    if (f.night) tags.push('#night-safety');
    if (f.homes) tags.push('#homes-affected');
    if (f.health) tags.push('#health-risk');
    if (f.lake) tags.push('#lake-zone');
    const uniqTags = tags.filter((t, i) => tags.indexOf(t) === i).slice(0, 5);

    const summary = cat.label + ' reported in ' + ward + '. ' + (finalFindings[0] || '') + (finalFindings[1] ? '; ' + finalFindings[1].toLowerCase() : '') + '.';

    const confidence = clamp(0.84 + Math.min(hits, 4) * 0.025 + (description.length > 120 ? 0.03 : 0), 0.84, 0.97);

    return {
      engine: 'demo', model: 'Smart Demo AI · rules v2',
      category: cat.key, categoryLabel: cat.label, dept: cat.dept, art: cat.art,
      title: makeTitle(cat.key, f, title),
      priority: score, severity, slaHours,
      summary, reasoning, findings: finalFindings, tags: uniqTags,
      confidence: +confidence.toFixed(2), signals
    };
  };

  /* ------------------------------------------------------------------ */
  /* Duplicate scan                                                     */
  /* ------------------------------------------------------------------ */
  const STOP = new Set(('the a an and or of to in on at for is are was were be been has have had it its this that with from by as not no there here near beside outside after before over under into onto very extremely please urgent urgently also been since last night morning evening day days week weeks month').split(' '));
  function tokens(s) {
    return String(s || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(w => w.length > 2 && !STOP.has(w));
  }
  function jaccard(a, b) {
    const A = new Set(tokens(a)), B = new Set(tokens(b));
    if (!A.size || !B.size) return 0;
    let inter = 0;
    A.forEach(w => { if (B.has(w)) inter++; });
    return inter / (A.size + B.size - inter);
  }

  CP.findDuplicates = function (cand, tickets) {
    const out = [];
    (tickets || []).forEach(t => {
      if (t.status === 'resolved') return;
      let score = 0;
      const reasons = [];
      const sameWard = t.ward === cand.ward;
      const sameCat = t.category === cand.category;
      const sameDept = t.dept === cand.dept;
      if (sameWard) { score += 20; reasons.push('Same ward · ' + t.ward); }
      if (sameCat) { score += 25; reasons.push('Same complaint type · ' + (CAT_MAP[cand.category] || CAT_MAP.general).label.toLowerCase()); }
      else if (sameDept) { score += 8; reasons.push('Same department · ' + t.dept); }
      const sim = jaccard((cand.title || '') + ' ' + (cand.description || ''), t.title + ' ' + t.description);
      score += Math.round(sim * 40);
      if (sim >= 0.28) reasons.push(Math.round(sim * 100) + '% wording overlap');
      const lm = jaccard(cand.landmark || '', t.landmark || '');
      if (lm > 0.2) { score += Math.round(lm * 15); reasons.push('Similar landmark'); }
      if (sameWard && sim >= 0.2) { score += 10; }
      score = Math.min(97, score);
      if (score >= 45) out.push({ ticketId: t.id, ticket: t, score, reasons: reasons.slice(0, 3) });
    });
    return out.sort((a, b) => b.score - a.score).slice(0, 3);
  };

  /* ------------------------------------------------------------------ */
  /* Gemini API (dual-mode, graceful fallback)                          */
  /* ------------------------------------------------------------------ */
  /* `gemini-flash-latest` is Google's rolling alias for the current Flash
     model, so it survives model retirements. The settings screen replaces
     this list with the models the visitor's own key can actually use. */
  CP.DEFAULT_GEMINI_MODEL = 'gemini-flash-latest';
  CP.GEMINI_MODELS = ['gemini-flash-latest', 'gemini-pro-latest'];
  /* Models Google has shut down; saved settings pointing at them are migrated. */
  CP.RETIRED_GEMINI_MODELS = ['gemini-2.0-flash', 'gemini-2.0-flash-lite', 'gemini-2.0-flash-001', 'gemini-1.5-flash', 'gemini-1.5-pro', 'gemini-1.5-flash-8b', 'gemini-pro'];
  const API = 'https://generativelanguage.googleapis.com/v1beta/';

  /* Ask Google which text models this key can call. */
  CP.listGeminiModels = async function (key) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 12000);
    try {
      const res = await fetch(API + 'models?pageSize=1000&key=' + encodeURIComponent(key.trim()), { signal: ctrl.signal });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error((data && data.error && data.error.message) || ('HTTP ' + res.status));
      return (data.models || [])
        .filter(m => (m.supportedGenerationMethods || []).indexOf('generateContent') >= 0)
        .map(m => String(m.name || '').replace(/^models\//, ''))
        .filter(n => /^gemini-/.test(n) && !/(embedding|tts|image|audio|live|native|vision|robotics|computer-use|aqa|transcribe|banana|customtools)/i.test(n));
    } finally {
      clearTimeout(timer);
    }
  };

  /* Rank models: Flash first (fast, cheap — right for triage), newest version,
     stable before preview/experimental. */
  function modelScore(name) {
    /* Only the documented families rank by version: gemini-<n>-flash/pro and
       the rolling *-latest aliases. Codenamed or special builds sink below. */
    const v = /^gemini-(\d+(?:\.\d+)?)-(flash|pro)/.exec(name);
    const version = v ? parseFloat(v[1]) : (/^gemini-(flash|pro|flash-lite)-latest$/.test(name) ? 50 : -10);
    let s = version * 100;
    if (/-flash(-|$)/.test(name) && !/lite/.test(name)) s += 40;
    else if (/flash-lite/.test(name)) s += 20;
    else if (/-pro(-|$)/.test(name)) s += 10;
    if (/preview|exp/.test(name)) s -= 30;
    if (/-\d{3}$|-\d{2}-\d{4}$/.test(name)) s -= 2; /* pinned builds after the plain alias */
    return s;
  }
  CP.sortGeminiModels = function (names) {
    return Array.from(new Set(names)).sort((a, b) => modelScore(b) - modelScore(a) || a.localeCompare(b));
  };
  CP.pickBestGeminiModel = function (names) {
    const flashLatest = names.indexOf('gemini-flash-latest') >= 0 ? 'gemini-flash-latest' : null;
    return flashLatest || CP.sortGeminiModels(names)[0] || null;
  };

  /* Errors that mean "this model id is gone or wrong", not "the key is bad". */
  function isModelGone(err) {
    const m = String((err && err.message) || '');
    return (err && err.status === 404) || /no longer available|not found|is not supported|unsupported model|deprecated|retired|update your code to use/i.test(m);
  }

  function geminiPrompt(input) {
    const catList = CATEGORIES.map(c => c.key).join(', ');
    return [
      'You are CivicPulse AI, the grievance triage engine for Ahmedabad Municipal Corporation (AMC).',
      'Analyse the citizen complaint and return ONLY a valid JSON object (no markdown) with exactly these keys:',
      '{',
      '  "category": one of [' + catList + '],',
      '  "title": "concise official complaint title, max 82 characters",',
      '  "department": one of ["PWD","WSB","ESL","SSW","HOR"],',
      '  "priority": integer 1-10,',
      '  "summary": "one sentence official summary, max 160 characters",',
      '  "reasoning": "2-3 crisp sentences explaining the routing and priority, max 300 characters",',
      '  "findings": ["3 to 5 short factual findings, each under 60 characters"],',
      '  "tags": ["3 to 4 lowercase hashtags"]',
      '}',
      'Department codes: PWD = Public Works (roads, footpaths, manholes, bridges); WSB = Water & Sewerage Board (pipelines, leaks, sewage, drainage, waterlogging); ESL = Electricity & Street Lighting (wires, junction boxes, streetlights); SSW = Sanitation & Solid Waste (garbage, bins, dumping, drains); HOR = Parks & Trees (fallen trees, gardens).',
      'Priority rubric: 9-10 = immediate danger to life or health (open manhole in school zone, live wire, sewage entering homes); 7-8 = high risk or large disruption; 5-6 = moderate nuisance with safety concerns; 1-4 = low-risk civic nuisance.',
      'Be decisive and grounded ONLY in the complaint text. Do not invent locations, injuries or facts that are not stated.',
      'Ward: ' + (input.ward || 'Unspecified'),
      'Landmark: ' + (input.landmark || 'Not provided'),
      'Citizen title: ' + (input.title || '(none supplied)'),
      'Citizen description: """' + (input.description || '') + '"""'
    ].join('\n');
  }

  function parseJsonLoose(text) {
    let s = String(text || '').trim();
    s = s.replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
    const start = s.indexOf('{'), end = s.lastIndexOf('}');
    if (start >= 0 && end > start) s = s.slice(start, end + 1);
    return JSON.parse(s);
  }

  async function callGemini(key, model, prompt, timeoutMs) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs || 16000);
    try {
      const url = API + 'models/' + encodeURIComponent(model) + ':generateContent?key=' + encodeURIComponent(key);
      const res = await fetch(url, {
        method: 'POST', signal: ctrl.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          /* Newer Gemini models "think" before answering and that budget
             counts toward the output limit, so leave generous headroom. */
          generationConfig: { temperature: 0.2, topP: 0.9, maxOutputTokens: 4096, responseMimeType: 'application/json' }
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const err = new Error((data && data.error && data.error.message) || ('HTTP ' + res.status));
        err.status = res.status;
        throw err;
      }
      const cand = data && data.candidates && data.candidates[0];
      const parts = cand && cand.content && cand.content.parts;
      const text = (parts || []).filter(p => !p.thought).map(p => p.text || '').join('');
      if (!text) throw new Error(cand && cand.finishReason && cand.finishReason !== 'STOP'
        ? 'Gemini stopped early (' + cand.finishReason + ')'
        : 'Gemini returned an empty response');
      return text;
    } catch (err) {
      if (err && err.name === 'AbortError') { const t = new Error('Gemini did not respond in time'); t.timeout = true; throw t; }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }

  /* Temporary capacity problems on Google's side ("high demand", 503, 429). */
  function isBusy(err) {
    const m = String((err && err.message) || '');
    return (err && (err.timeout || err.status === 503 || err.status === 429 || err.status === 500)) || /high demand|overloaded|try again later|unavailable|resource.?exhausted|rate limit/i.test(m);
  }

  /* Call Gemini and recover on its own:
     • retired model → switch to the best model this key can use and remember it;
     • busy / slow   → ask the next-best models at the same time and take the
                       first good answer (not saved: overloads are temporary). */
  async function callGeminiResilient(key, model, prompt, timeoutMs) {
    let firstErr;
    try {
      return { text: await callGemini(key, model, prompt, Math.min(timeoutMs, 14000)), model };
    } catch (err) {
      firstErr = err;
      if (!isModelGone(err) && !isBusy(err)) throw err;
    }
    let available = [];
    try { available = await CP.listGeminiModels(key); } catch (e) { throw firstErr; }
    const others = available.filter(n => n !== model);
    const preferred = CP.pickBestGeminiModel(others);
    const order = [preferred].concat(CP.sortGeminiModels(others).filter(n => n !== preferred)).filter(Boolean).slice(0, 4);
    if (!order.length) throw firstErr;
    let result;
    try {
      result = await Promise.any(order.map(m => callGemini(key, m, prompt, timeoutMs).then(text => ({ text, model: m }))));
    } catch (agg) {
      /* Every fallback failed: report the most useful error (a key problem beats "busy"). */
      const errs = (agg && agg.errors) || [];
      throw errs.find(e => !isBusy(e) && !isModelGone(e)) || firstErr;
    }
    if (isModelGone(firstErr)) {
      if (CP.store && CP.store.getSettings().apiKey === key) CP.store.saveSettings({ model: result.model });
      return Object.assign(result, { switchedFrom: model, reason: 'retired' });
    }
    return Object.assign(result, { switchedFrom: model, reason: 'busy' });
  }

  /* ------------------------------------------------------------------ */
  /* Gemini chat: streamed plain-text replies                            */
  /* ------------------------------------------------------------------ */
  /* Chat needs a fast first word more than deep reasoning: start with Flash-Lite. */
  CP.CHAT_GEMINI_MODEL = 'gemini-flash-lite-latest';

  CP.geminiKey = function (settings) {
    const s = settings || (CP.store && CP.store.getSettings()) || {};
    return String(s.apiKey || (CP.CONFIG && CP.CONFIG.geminiKey) || '').trim();
  };

  /* Stream one model's answer. `ctrl` is owned by the caller so a race can
     cancel the losers. Errors carry .status / .timeout / .gotDelta. */
  async function streamOnce(key, model, body, onDelta, ctrl) {
    let got = false, timedOut = false;
    const firstTimer = setTimeout(() => { timedOut = true; ctrl.abort(); }, 12000);
    const totalTimer = setTimeout(() => { timedOut = true; ctrl.abort(); }, 90000);
    try {
      const res = await fetch(API + 'models/' + encodeURIComponent(model) + ':streamGenerateContent?alt=sse&key=' + encodeURIComponent(key), {
        method: 'POST', signal: ctrl.signal, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
      });
      if (!res.ok || !res.body) {
        const data = await res.json().catch(() => ({}));
        const err = new Error((data && data.error && data.error.message) || ('HTTP ' + res.status));
        err.status = res.status;
        throw err;
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buf = '';
      const handle = (chunk) => {
        const payload = chunk.split(/\r?\n/).filter(l => l.startsWith('data:')).map(l => l.slice(5).trim()).join('');
        if (!payload || payload === '[DONE]') return;
        let data;
        try { data = JSON.parse(payload); } catch (e) { return; }
        if (data.error) { const err = new Error(data.error.message || 'Gemini stream error'); err.status = data.error.code; throw err; }
        if (data.promptFeedback && data.promptFeedback.blockReason) throw new Error('Gemini declined this message (' + data.promptFeedback.blockReason + ')');
        const cand = data.candidates && data.candidates[0];
        const parts = (cand && cand.content && cand.content.parts) || [];
        const text = parts.filter(p => !p.thought).map(p => p.text || '').join('');
        if (text) {
          if (!got) { got = true; clearTimeout(firstTimer); }
          onDelta(text);
        }
      };
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        const events = buf.split(/\r?\n\r?\n/);
        buf = events.pop();
        events.forEach(handle);
      }
      if (buf.trim()) handle(buf);
      if (!got) { const err = new Error('Gemini returned an empty response'); err.empty = true; throw err; }
    } catch (err) {
      if (err && err.name === 'AbortError') {
        const e = new Error(timedOut ? 'Gemini did not respond in time' : 'Stopped');
        e.timeout = timedOut; e.aborted = !timedOut; e.gotDelta = got;
        throw e;
      }
      if (err) err.gotDelta = got;
      throw err;
    } finally {
      clearTimeout(firstTimer); clearTimeout(totalTimer);
    }
  }

  /* Start several models at once; the first to produce text wins, the rest
     are cancelled. Resolves with the winning model id. */
  function raceStreams(key, models, body, onDelta, signal) {
    return new Promise((resolve, reject) => {
      let winner = -1, pending = models.length;
      const errors = [];
      const ctrls = models.map(() => new AbortController());
      const stopAll = () => ctrls.forEach(c => c.abort());
      if (signal) { if (signal.aborted) stopAll(); else signal.addEventListener('abort', stopAll); }
      const settleLoss = () => {
        if (--pending === 0 && winner < 0) reject(errors.find(e => !isBusy(e) && !isModelGone(e) && !e.empty && !e.aborted) || errors[0] || new Error('No model answered'));
      };
      models.forEach((m, i) => {
        streamOnce(key, m, body, (d) => {
          if (winner < 0) { winner = i; ctrls.forEach((c, j) => { if (j !== i) c.abort(); }); }
          if (winner === i) onDelta(d);
        }, ctrls[i]).then(
          () => { if (winner === i) resolve(m); else settleLoss(); },
          (e) => { if (winner === i) reject(e); else { errors.push(e); settleLoss(); } }
        );
      });
    });
  }

  /* A fallback model that just answered is reused for a few minutes, so an
     overloaded default does not slow down every message. */
  let chatSticky = { model: null, at: 0 };

  CP.geminiChatStream = async function (opts) {
    const { key, system, history, onDelta, signal } = opts;
    const model = opts.model || CP.DEFAULT_GEMINI_MODEL;
    const body = {
      systemInstruction: { parts: [{ text: system }] },
      contents: history.map(m => ({ role: m.role === 'user' ? 'user' : 'model', parts: [{ text: m.text }] })),
      generationConfig: { temperature: 0.55, topP: 0.95, maxOutputTokens: 4096 }
    };
    const primary = chatSticky.model && Date.now() - chatSticky.at < 5 * 60000 ? chatSticky.model : model;
    try {
      await raceStreams(key, [primary], body, onDelta, signal);
      return { model: primary };
    } catch (err) {
      if ((signal && signal.aborted) || err.gotDelta) throw err;
      if (!isModelGone(err) && !isBusy(err) && !err.empty) throw err;
      let available = [];
      try { available = await CP.listGeminiModels(key); } catch (e) { throw err; }
      const others = available.filter(n => n !== primary);
      const preferred = CP.pickBestGeminiModel(others);
      const order = [preferred].concat(CP.sortGeminiModels(others).filter(n => n !== preferred)).filter(Boolean).slice(0, 3);
      if (!order.length) throw err;
      const won = await raceStreams(key, order, body, onDelta, signal);
      chatSticky = { model: won, at: Date.now() };
      return { model: won, switchedFrom: primary };
    }
  };

  function normalizeGemini(raw, input, model) {
    const base = CP.demoTriage(input);
    const cat = CAT_MAP[raw.category] ? CAT_MAP[raw.category] : CAT_MAP[base.category];
    const dept = CP.DEPTS.some(d => d.code === raw.department) ? raw.department : cat.dept;
    const priority = clamp(Math.round(Number(raw.priority) || base.priority), 1, 10);
    const severity = CP.SEVERITY_BY_PRIORITY(priority);
    const findings = Array.isArray(raw.findings) ? raw.findings.filter(x => typeof x === 'string' && x.trim()).slice(0, 5) : base.findings;
    const tags = Array.isArray(raw.tags) ? raw.tags.filter(x => typeof x === 'string' && x.trim()).slice(0, 5).map(t => t.startsWith('#') ? t : '#' + t) : base.tags;
    return {
      engine: 'gemini', model: model,
      category: cat.key, categoryLabel: cat.label, dept: dept, art: cat.art,
      title: String(raw.title || base.title).slice(0, 96), priority, severity,
      slaHours: CP.SLA_HOURS[severity],
      summary: String(raw.summary || base.summary).slice(0, 220),
      reasoning: String(raw.reasoning || base.reasoning).slice(0, 380),
      findings: findings.length >= 2 ? findings : base.findings,
      tags: tags.length ? tags : base.tags,
      confidence: 0.93, signals: base.signals
    };
  }

  CP.engineStatus = function (settings) {
    const s = settings || {};
    const configured = s.engine === 'gemini' && !!(s.apiKey && s.apiKey.trim());
    const failed = !!(s.runtime && s.runtime.lastError);
    if (configured && !failed) return { mode: 'gemini', live: true, label: 'Live Gemini AI', detail: s.model || CP.DEFAULT_GEMINI_MODEL };
    return { mode: 'demo', live: false, label: 'Smart Demo AI', detail: failed ? 'Fallback active' : 'In-browser engine' };
  };

  /* master triage entry point — dual mode with fallback */
  CP.triage = async function (input, settings) {
    const s = settings || {};
    const st = CP.engineStatus(s);
    const demo = CP.demoTriage(input);
    if (st.mode === 'gemini') {
      try {
        const out = await callGeminiResilient(s.apiKey.trim(), s.model || CP.DEFAULT_GEMINI_MODEL, geminiPrompt(input), 30000);
        const raw = parseJsonLoose(out.text);
        const result = normalizeGemini(raw, input, out.model);
        return { result, engine: 'gemini', fallback: false, fallbackReason: null };
      } catch (err) {
        const reason = String((err && err.message) || err || 'Request failed').slice(0, 160);
        if (s.fallback !== false) {
          return { result: Object.assign({}, demo, { fallbackNote: reason }), engine: 'demo', fallback: true, fallbackReason: reason };
        }
        throw err;
      }
    }
    return { result: demo, engine: 'demo', fallback: false, fallbackReason: null };
  };

  /* Test connection from AI Settings modal */
  CP.testGemini = async function (key, model) {
    if (!key || !key.trim()) return { ok: false, message: 'Enter a Gemini API key first.' };
    try {
      const out = await callGeminiResilient(key.trim(), model || CP.DEFAULT_GEMINI_MODEL, 'Reply with only this JSON: {"ok": true, "service": "civicpulse"}', 25000);
      if (out.reason === 'busy') {
        return { ok: true, model: model || CP.DEFAULT_GEMINI_MODEL, message: 'Connected · ' + out.switchedFrom + ' is busy right now, so ' + out.model + ' answered instead. Live triage switches the same way automatically.' };
      }
      const note = out.reason === 'retired' ? ' (' + out.switchedFrom + ' is retired, so it was switched automatically)' : '';
      return { ok: true, model: out.model, message: 'Connected · ' + out.model + ' responded' + note + '.' };
    } catch (err) {
      return { ok: false, message: String((err && err.message) || err || 'Connection failed').slice(0, 200) };
    }
  };

  /* ------------------------------------------------------------------ */
  /* SLA & time helpers                                                 */
  /* ------------------------------------------------------------------ */
  CP.SIM_OFFSET_H = 48;
  CP.effectiveNow = function (state) { return Date.now() + (state && state.breachSim ? CP.SIM_OFFSET_H * H : 0); };
  CP.deadlineOf = function (t) { return new Date(t.createdAt).getTime() + (t.slaHours || 24) * H; };
  CP.isBreached = function (t, now) { return t.status !== 'resolved' && now > CP.deadlineOf(t); };
  CP.isEscalated = function (t, now) { return t.status !== 'resolved' && (!!t.escalated || CP.isBreached(t, now)); };

  CP.slaState = function (t, now) {
    const deadline = CP.deadlineOf(t);
    const remainingMs = deadline - now;
    const resolved = t.status === 'resolved';
    const breached = !resolved && remainingMs < 0;
    const total = (t.slaHours || 24) * H;
    const pct = resolved ? 0 : clamp(remainingMs / total, 0, 1);
    return { deadline, remainingMs, breached, resolved, pct };
  };

  CP.fmtDuration = function (ms) {
    const abs = Math.abs(ms);
    const mins = Math.floor(abs / 60000);
    const hrs = Math.floor(mins / 60);
    const h = hrs % 24, m = mins % 60;
    if (hrs >= 48) return Math.floor(hrs / 24) + 'd ' + String(h).padStart(2, '0') + 'h';
    if (hrs >= 1) return hrs + 'h ' + String(m).padStart(2, '0') + 'm';
    return Math.max(1, mins) + 'm';
  };

  /* ticket id generator */
  CP.newTicketId = function (tickets) {
    const used = new Set((tickets || []).map(t => t.id));
    let id;
    do { id = 'CP-2026-' + String(Math.floor(1000 + Math.random() * 9000)); } while (used.has(id));
    return id;
  };

  CP.CATEGORIES = CATEGORIES;
  CP.CAT_MAP = CAT_MAP;
})();
