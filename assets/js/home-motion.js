/* CivicPulse — atmospheric hero graphics and interactive ward intelligence. */
(function () {
  const html = CP.html;
  const { useState, useEffect, useMemo, useRef } = React;
  const Icon = CP.Icon;
  const pad = n => String(n).padStart(2, '0');

  function useVisible() {
    const ref = useRef(null);
    const [visible, setVisible] = useState(true);
    useEffect(() => {
      if (!ref.current || !window.IntersectionObserver) return;
      const observer = new IntersectionObserver(entries => setVisible(entries[0].isIntersecting), {threshold:0.04});
      observer.observe(ref.current);
      return () => observer.disconnect();
    }, []);
    return [ref, visible];
  }

  CP.HeroMotion = function HeroMotion({paused}) {
    const [ref, visible] = useVisible();
    return html`
      <div ref=${ref} className=${'city-atmosphere' + (paused || !visible ? ' is-motion-paused' : '')} aria-hidden="true">
        <div className="city-aurora city-aurora--mint"></div>
        <div className="city-aurora city-aurora--amber"></div>
        <div className="city-aurora city-aurora--blue"></div>
        <div className="city-atmosphere-grid"></div>
        <svg className="city-network" viewBox="0 0 1440 640" preserveAspectRatio="xMidYMid slice" fill="none">
          <defs>
            <linearGradient id="hero-network-ink" x1="0" x2="1">
              <stop stopColor="#a0dcca" stopOpacity=".05"/>
              <stop offset=".47" stopColor="#9bcab6" stopOpacity=".4"/>
              <stop offset="1" stopColor="#ffce9c" stopOpacity=".68"/>
            </linearGradient>
          </defs>
          <g className="network-threads" stroke="url(#hero-network-ink)" strokeWidth="1.05">
            <path d="M490 510 C620 470 682 362 770 340 S940 356 1030 260 S1230 190 1418 162"/>
            <path d="M642 77 C768 88 859 148 945 228 S1130 343 1384 320"/>
            <path d="M727 520 C816 472 904 493 1029 426 S1235 420 1424 530"/>
            <path d="M770 340 L945 228 L1030 260 L1029 426 L1177 385 L1384 320"/>
          </g>
          <g className="network-travel" stroke="#c2efda" strokeWidth="1.8" strokeLinecap="round">
            <path pathLength="100" d="M490 510 C620 470 682 362 770 340 S940 356 1030 260 S1230 190 1418 162"/>
            <path pathLength="100" className="network-travel--warm" d="M642 77 C768 88 859 148 945 228 S1130 343 1384 320"/>
            <path pathLength="100" className="network-travel--low" d="M727 520 C816 472 904 493 1029 426 S1235 420 1424 530"/>
          </g>
          ${[[770,340],[945,228],[1030,260],[1029,426],[1177,385],[1384,320]].map(([x,y],i)=>html`
            <g key=${i} transform=${'translate('+x+' '+y+')'} className="network-beacon" style=${{'--delay':(-i*.72)+'s'}}>
              <circle className="network-halo" r="5" stroke=${i===2?'#ffc18e':'#a9dec9'} strokeWidth="1"/>
              <circle r="3" fill=${i===2?'#ffce9c':'#c5efdc'}/>
            </g>`)}
        </svg>
        <svg className="city-radar" viewBox="0 0 400 400" fill="none">
          <circle cx="200" cy="200" r="186" stroke="#d6e9cf" strokeOpacity=".27" strokeDasharray="2 7"/>
          <circle cx="200" cy="200" r="155" stroke="#c4dfce" strokeOpacity=".25"/>
          <circle cx="200" cy="200" r="116" stroke="#c4dfce" strokeOpacity=".19" strokeDasharray="5 6"/>
          <circle cx="200" cy="200" r="71" stroke="#f0c59a" strokeOpacity=".27"/>
          <path d="M200 14V386M14 200H386" stroke="#c6e8d7" strokeOpacity=".13"/>
          <g className="city-orbit">
            <path d="M200 45 A155 155 0 0 1 348 154" stroke="#f6c699" strokeWidth="1.6" strokeLinecap="round" strokeOpacity=".85"/>
            <circle cx="200" cy="45" r="3.4" fill="#ffd6ac"/>
            <circle cx="200" cy="355" r="2.8" fill="#b3e1cd"/>
          </g>
          <g className="city-orbit city-orbit--reverse">
            <path d="M200 84 A116 116 0 0 0 89 165" stroke="#a8e3d0" strokeWidth="1.7" strokeLinecap="round" strokeOpacity=".66"/>
            <circle cx="89" cy="165" r="2.5" fill="#b7e4d1"/>
          </g>
          <path d="M200 186V214M186 200H214" stroke="#f8d3ae" strokeOpacity=".7"/>
          <circle cx="200" cy="200" r="6" stroke="#fbd4ae" strokeOpacity=".7"/>
        </svg>
      </div>`;
  };

  // The point layout is deliberately schematic rather than ward boundaries
  // or a navigational map. Its positions approximately follow the city layout.
  const PINS = {
    CHD:[394,53], GTA:[258,87], SGH:[146,162], VST:[250,204],
    NVR:[386,181], BPL:[78,276], PRN:[213,342], SAT:[337,286],
    NKL:[653,153], MNM:[571,333]
  };
  const COLORS = {
    clear:'#9bb6aa', normal:'#79d7ba', high:'#f5be80', critical:'#ff908a'
  };
  const ROADS = [
    'M-10 86 L89 98 142 63 244 44 346 76 436 57 545 85 780 72',
    'M-15 180 L86 182 146 162 250 204 386 181 462 173 535 168 653 153 790 183',
    'M-10 274 L78 276 169 251 250 204 337 286 472 263 571 333 765 352',
    'M-15 369 L106 357 213 342 337 286 395 380 490 390 646 361 765 385',
    'M98 -20 L112 80 146 162 122 221 78 276 108 357 132 430',
    'M232 -20 L258 87 223 153 250 204 213 342 241 430',
    'M365 -20 L394 53 369 118 386 181 337 286 395 380 398 430',
    'M577 -20 L545 85 535 168 570 238 571 333 549 430',
    'M678 -20 L665 85 653 153 691 234 646 361 670 430',
    'M-5 119 Q98 102 184 125 T340 125 M83 312 Q170 298 215 284 T376 229 M536 110 Q620 100 764 110 M497 286 Q620 245 765 270',
    'M16 28 Q74 159 44 216 T13 426 M306 0 Q286 129 307 184 T306 418 M732 -6 Q710 136 733 247 T713 425'
  ];
  function statsFor(state, now) {
    return CP.WARDS.map(ward => {
      const tickets = state.tickets.filter(t => t.ward === ward.name);
      const active = tickets.filter(t => t.status !== 'resolved');
      const urgent = active.filter(t => CP.isEscalated(t,now) || t.severity === 'Critical');
      const high = active.filter(t => t.severity === 'High');
      const esc = active.filter(t => CP.isEscalated(t,now));
      const tone = urgent.length ? 'critical' : high.length ? 'high' : active.length ? 'normal' : 'clear';
      const label = esc.length ? 'Escalated' : urgent.length ? 'Critical' : high.length ? 'High' : active.length ? 'Normal' : 'No active reports';
      const peak = [...active].sort((a,b) => Number(CP.isEscalated(b,now))-Number(CP.isEscalated(a,now)) || b.priority-a.priority)[0];
      return {ward, tickets, active, urgent, tone, label, peak};
    });
  }
  CP.WardIntelligence = function WardIntelligence({state,now,paused,onToggleMotion}) {
    const [ref, visible] = useVisible();
    const rows = useMemo(() => statsFor(state,now),[state,now]);
    const ranked = [...rows].sort((a,b)=>b.active.length-a.active.length || b.urgent.length-a.urgent.length || a.ward.name.localeCompare(b.ward.name));
    const attention = [...rows].sort((a,b)=>b.urgent.length-a.urgent.length || b.active.length-a.active.length)[0];
    const [selected, setSelected] = useState(attention.ward.code);
    const [hover, setHover] = useState(null);
    const current = rows.find(r=>r.ward.code===(hover||selected))||attention;
    const selectedRow = rows.find(r=>r.ward.code===selected)||attention;
    const total = rows.reduce((n,r)=>n+r.active.length,0);
    const urgentWards = rows.filter(r=>r.urgent.length).length;
    const max = Math.max(1,...rows.map(r=>r.active.length));
    const choose = code => { setSelected(code);setHover(null); };
    const [cx,cy] = PINS[current.ward.code];
    const riverEdge = cy<200 ? (cx<450?439:471) : cy<270 ? (cx<450?438:470) : (cx<480?474:506);
    const trace = 'M'+cx+' '+cy+' C'+(cx+(riverEdge-cx)*.45)+' '+cy+' '+(riverEdge-(riverEdge-cx)*.16)+' '+(cy-6)+' '+riverEdge+' '+cy;
    const signal = COLORS[current.tone];
    const keySelect = (e,code) => { if(e.key==='Enter'||e.key===' '){e.preventDefault();choose(code);} };
    return html`
      <div ref=${ref} className=${'intelligence-console'+(paused||!visible?' is-motion-paused':'')}>
        <div className="intelligence-main">
          <header className="intel-map-head">
            <div><div className="intel-kicker"><span></span> Live demo ledger</div><h3>Ahmedabad ward activity</h3></div>
            <div className="intel-summary"><div><b>${pad(total)}</b><span>Open</span></div><div><b>${pad(urgentWards)}</b><span>Urgent wards</span></div></div>
          </header>
          <div className="intel-map-stage">
            <svg className="intel-map" viewBox="0 0 760 420" role="group" aria-label="Interactive schematic map of ten Ahmedabad wards">
              <defs>
                <pattern id="intel-blocks" width="37" height="31" patternUnits="userSpaceOnUse" patternTransform="rotate(-12)"><rect x="3" y="3" width="12" height="8" rx="1.5" fill="#9ec8b1" opacity=".055"/><rect x="19" y="4" width="14" height="18" rx="2" fill="#a8cfbf" opacity=".046"/><path d="M2 25H35" stroke="#6b998a" strokeOpacity=".07"/></pattern>
                <linearGradient id="intel-river" x1="0" y1="0" x2="1" y2="0"><stop stopColor="#1c534d"/><stop offset=".5" stopColor="#2b736b"/><stop offset="1" stopColor="#214945"/></linearGradient>
                <radialGradient id="intel-spot"><stop stopColor="#78b9a7" stopOpacity=".2"/><stop offset="1" stopColor="#78b9a7" stopOpacity="0"/></radialGradient>
              </defs>
              <rect width="760" height="420" fill="url(#intel-blocks)"/>
              <g className="intel-road-minor">${ROADS.slice(9).map((d,i)=>html`<path key=${i} d=${d}/>`)}</g>
              <g className="intel-road-edge">${ROADS.slice(0,9).map((d,i)=>html`<path key=${i} d=${d}/>`)}</g>
              <g className="intel-road-major">${ROADS.slice(0,9).map((d,i)=>html`<path key=${i} d=${d}/>`)}</g>
              <path d="M453 -30 C410 37 477 91 455 158 S420 248 473 291 S514 367 479 449" fill="none" stroke="#80c2ad" strokeOpacity=".28" strokeWidth="37"/>
              <path d="M453 -30 C410 37 477 91 455 158 S420 248 473 291 S514 367 479 449" fill="none" stroke="url(#intel-river)" strokeWidth="32"/>
              <path className="intel-river-stream" d="M453 -30 C410 37 477 91 455 158 S420 248 473 291 S514 367 479 449" fill="none" stroke="#a1dfcf" strokeOpacity=".65" strokeWidth="1.4" strokeDasharray="3 13"/>
              <path d="M435 175l38-3M444 265l32-9M477 338l36-12" stroke="#c6ceaa" strokeWidth="2.5" strokeLinecap="round" strokeOpacity=".5"/>
              <text x="485" y="232" transform="rotate(72 485 232)" className="intel-water-label">SABARMATI RIVER</text>
              <g className="intel-ambient-sweep"><ellipse cx="380" cy="210" rx="280" ry="210" fill="url(#intel-spot)"/></g>
              <g className="intel-focus-trace" key=${current.ward.code}>
                <path d=${trace} stroke=${signal} strokeWidth="1.5" strokeOpacity=".45" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
                <path className="intel-signal-travel" pathLength="100" d=${trace} stroke=${signal} strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
              </g>
              ${rows.map((r,i)=>{
                const [x,y]=PINS[r.ward.code], active=current.ward.code===r.ward.code, ink=COLORS[r.tone];
                return html`<g key=${r.ward.code} transform=${'translate('+x+' '+y+')'} className=${'intel-pin pin-'+r.tone+(active?' is-focused':'')} style=${{'--pin':ink,'--pin-delay':(-.41*i)+'s'}} role="button" tabIndex="0" aria-label=${r.ward.name+', '+r.active.length+' open, '+r.label} aria-pressed=${selected===r.ward.code}
                  onMouseEnter=${()=>setHover(r.ward.code)} onMouseLeave=${()=>setHover(null)} onFocus=${()=>setHover(r.ward.code)} onBlur=${()=>setHover(null)} onClick=${()=>choose(r.ward.code)} onKeyDown=${e=>keySelect(e,r.ward.code)}>
                  <circle className="intel-pin-hit" r="30" fill="transparent"/>
                  <circle className="intel-pin-glow" r="23" fill=${ink} opacity=".095"/>
                  ${r.tone==='critical'||active?html`<circle className="intel-pin-ring" r="18" stroke=${ink} fill="none" strokeWidth="1.3"/>`:null}
                  <circle className="intel-pin-outer" r="18" stroke=${ink} strokeOpacity=".6" fill="#102c28" strokeWidth="1"/>
                  <circle className="intel-pin-core" r="13.5" fill=${ink} />
                  <text className="intel-pin-value" y=".6" textAnchor="middle" dominantBaseline="central">${r.active.length}</text>
                  <text className="intel-pin-label intel-pin-full" y="34" textAnchor="middle">${r.ward.name}</text>
                  <text className="intel-pin-label intel-pin-code" y="34" textAnchor="middle">${r.ward.code}</text>
                </g>`;
              })}
              <g className="intel-compass" transform="translate(724 32)"><path d="M0-12L6 5 0 1-6 5Z" fill="#b4d0bd"/><text y="17" textAnchor="middle">N</text></g>
            </svg>
            <button className="intel-map-motion" type="button" aria-label=${paused?'Resume map animation':'Pause map animation'} title=${paused?'Resume map animation':'Pause map animation'} aria-pressed=${paused} onClick=${onToggleMotion}>
              ${paused?html`<svg viewBox="0 0 16 16" width="13" height="13" fill="currentColor" aria-hidden="true"><path d="M5 3l8 5-8 5z"/></svg>`:html`<svg viewBox="0 0 16 16" width="13" height="13" fill="currentColor" aria-hidden="true"><rect x="4" y="3" width="2.5" height="10" rx="1"/><rect x="9.5" y="3" width="2.5" height="10" rx="1"/></svg>`}
            </button>
            <div className="intel-map-caption">Schematic • not to scale</div>
          </div>
          <div className="intel-legend" aria-label="Map legend">
            <span><i style=${{'--legend':COLORS.critical}}></i>Critical / escalated</span>
            <span><i style=${{'--legend':COLORS.high}}></i>High</span>
            <span><i style=${{'--legend':COLORS.normal}}></i>Normal</span>
            <span><i style=${{'--legend':COLORS.clear}}></i>Clear</span>
          </div>
          <div className="intel-selection" style=${{'--focus-color':COLORS[selectedRow.tone]}}>
            <span className="intel-selection-icon"><${Icon} name="mapPin" size=${22}/></span>
            <div className="intel-selection-copy">
              <div><strong>${selectedRow.ward.name}</strong><span className="intel-selection-pill">${selectedRow.label}</span></div>
              <span>${pad(selectedRow.active.length)} open · ${pad(selectedRow.tickets.length)} total${selectedRow.peak?' · Highest priority '+selectedRow.peak.priority+'/10':''}</span>
            </div>
            <a className="intel-open" href=${'#/officer?ward='+encodeURIComponent(selectedRow.ward.name)} aria-label=${'Open '+selectedRow.ward.name+' filtered queue'}>Open ward queue <${Icon} name="arrowRight" size=${17}/></a>
          </div>
        </div>
        <aside className="intel-index" aria-label="Ward activity index">
          <div className="intel-index-head"><h3>Ward pulse</h3><p>Ranked by open reports</p></div>
          <div className="intel-index-list">
            ${ranked.map((r,i)=>html`
              <button key=${r.ward.code} type="button" className=${'intel-index-row'+(current.ward.code===r.ward.code?' is-linked':'')} style=${{'--row-tone':COLORS[r.tone],'--row-fill':(r.active.length/max*100)+'%'}} aria-pressed=${selected===r.ward.code}
                onMouseEnter=${()=>setHover(r.ward.code)} onMouseLeave=${()=>setHover(null)} onFocus=${()=>setHover(r.ward.code)} onBlur=${()=>setHover(null)} onClick=${()=>choose(r.ward.code)}>
                <span className="intel-index-dot"></span><span className="intel-index-name">${r.ward.name}<span className="intel-index-track"><i></i></span></span><b>${pad(r.active.length)}</b><${Icon} name="chevronRight" size=${14}/>
              </button>`)}
          </div>
          <div className="intel-index-foot"><span>${rows.length} wards</span><a href="#/analytics">City analytics <${Icon} name="arrowRight" size=${14}/></a></div>
        </aside>
      </div>`;
  };
})();
