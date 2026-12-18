/* CivicPulse AI — custom editorial SVG evidence plates (Limestone / Spruce / Terracotta / Teal / Saffron) */
(function () {
  window.CP = window.CP || {};
  const html = htm.bind(React.createElement);
  const C = {
    bg: '#EAE6DC', card: '#FDFCFA', spruce: '#123C35', pine: '#112220', wash: '#C9DAD4',
    terra: '#C85A32', terraDark: '#B54822', terraWash: '#F0D2C5', teal: '#1E5F74',
    tealWash: '#B9D7E0', saffron: '#D99A3C', saffronDark: '#B45309', stone: '#A9A294', ink: '#161E1C'
  };

  const LABEL = {
    manhole: 'Illustration: open manhole on a city road with a lone traffic cone',
    pipeline: 'Illustration: burst water pipeline spraying into a flooded lane',
    wire: 'Illustration: exposed live wire hanging from a junction box',
    garbage: 'Illustration: overflowing garbage bin with scattered waste',
    streetlight: 'Illustration: unlit streetlight on a dark residential lane',
    pothole: 'Illustration: deep pothole on a road with a warning sign',
    sewage: 'Illustration: overflowing sewage drain beside homes',
    tree: 'Illustration: uprooted tree blocking a footpath',
    footpath: 'Illustration: broken footpath slabs outside a school gate',
    dumping: 'Illustration: construction debris dumped beside a lake road'
  };

  function Frame(props) {
    const { children, kind } = props;
    return html`
      <svg viewBox="0 0 400 215" className="art-svg" role="img" aria-label=${LABEL[kind] || 'Complaint evidence illustration'} preserveAspectRatio="xMidYMid slice">
        <rect width="400" height="215" fill=${C.bg} />
        <g stroke="#D8D2C5" strokeWidth="1">
          <line x1="0" y1="54" x2="400" y2="54" /><line x1="0" y1="108" x2="400" y2="108" />
          <line x1="0" y1="162" x2="400" y2="162" /><line x1="100" y1="0" x2="100" y2="215" />
          <line x1="200" y1="0" x2="200" y2="215" /><line x1="300" y1="0" x2="300" y2="215" />
        </g>
        ${children}
      </svg>`;
  }

  function Buildings(props) {
    // backdrop skyline shapes
    const { x = 0, y = 60, fill = C.wash } = props;
    return html`
      <g>
        <rect x=${x + 6} y=${y + 34} width="52" height="90" fill=${fill} />
        <rect x=${x + 64} y=${y} width="44" height="124" fill=${fill} opacity="0.85" />
        <rect x=${x + 114} y=${y + 20} width="62" height="104" fill=${fill} opacity="0.7" />
        <g fill=${C.card} opacity="0.9">
          <rect x=${x + 16} y=${y + 46} width="10" height="12" /><rect x=${x + 36} y=${y + 46} width="10" height="12" />
          <rect x=${x + 16} y=${y + 68} width="10" height="12" /><rect x=${x + 36} y=${y + 68} width="10" height="12" />
          <rect x=${x + 76} y=${y + 16} width="10" height="12" /><rect x=${x + 94} y=${y + 16} width="8" height="12" />
          <rect x=${x + 76} y=${y + 40} width="10" height="12" /><rect x=${x + 94} y=${y + 40} width="8" height="12" />
          <rect x=${x + 76} y=${y + 64} width="10" height="12" /><rect x=${x + 94} y=${y + 64} width="8" height="12" />
          <rect x=${x + 128} y=${y + 34} width="9" height="11" /><rect x=${x + 146} y=${y + 34} width="9" height="11" />
        </g>
      </g>`;
  }

  const ART = {
    /* 1 — Open manhole */
    manhole: () => html`
      <${Frame} kind="manhole">
        <${Buildings} x=${4} y=${48} />
        <circle cx="338" cy="42" r="16" fill=${C.card} />
        <path d="M300 58 h34 M322 44 h26 M312 70 h22" stroke=${C.stone} strokeWidth="3" strokeLinecap="round" />
        <rect x="0" y="146" width="400" height="69" fill=${C.spruce} />
        <path d="M0 186 H400" stroke=${C.card} strokeWidth="3" strokeDasharray="20 18" opacity="0.55" />
        <ellipse cx="176" cy="168" rx="74" ry="24" fill=${C.terraWash} />
        <ellipse cx="176" cy="166" rx="64" ry="19" fill=${C.card} />
        <ellipse cx="176" cy="167" rx="50" ry="13.5" fill=${C.pine} />
        <ellipse cx="176" cy="173" rx="40" ry="8" fill=${C.teal} opacity="0.65" />
        <ellipse className="art-pulse-ring" cx="176" cy="166" rx="58" ry="17" fill="none" stroke=${C.terra} strokeWidth="2" opacity="0.6" />
        <path d="M128 160 A64 19 0 0 1 224 158" stroke=${C.terra} strokeWidth="4" fill="none" strokeLinecap="round" />
        <g>
          <path d="M318 110 L338 116 L350 162 L296 162 Z" fill=${C.terra} />
          <path d="M311 132 L343 132 L346 144 L306 144 Z" fill=${C.card} />
          <rect x="286" y="162" width="74" height="10" rx="2" fill=${C.terraDark} />
        </g>
        <g transform="translate(64 92)">
          <rect x="0" y="0" width="22" height="50" fill=${C.saffron} />
          <path d="M0 12 h22 M0 26 h22 M0 40 h22" stroke=${C.pine} strokeWidth="4" />
          <rect x="-8" y="48" width="38" height="7" fill=${C.pine} />
        </g>
      </${Frame}>`,

    /* 2 — Pipeline burst */
    pipeline: () => html`
      <${Frame} kind="pipeline">
        <rect x="0" y="0" width="400" height="215" fill=${C.bg} />
        <rect x="0" y="148" width="400" height="67" fill=${C.inset || '#DCD6C8'} />
        <rect x="0" y="148" width="400" height="67" fill="#D8D2C4" />
        <path d="M0 104 H164 M236 104 H400" stroke=${C.spruce} strokeWidth="40" />
        <path d="M0 96 H164 M236 96 H400" stroke=${C.wash} strokeWidth="3" opacity="0.5" />
        <rect x="146" y="80" width="14" height="48" rx="3" fill=${C.card} />
        <rect x="236" y="80" width="14" height="48" rx="3" fill=${C.card} />
        <path d="M170 86 L198 60 L204 84 L232 70 L232 136 L204 122 L196 144 L172 120 Z" fill=${C.terra} />
        <g fill="none" stroke=${C.teal} strokeWidth="5" strokeLinecap="round" className="art-spray">
          <path d="M196 64 C 180 34, 154 30, 142 12" />
          <path d="M204 58 C 210 30, 236 24, 244 6" />
          <path d="M214 70 C 240 52, 262 54, 286 36" />
        </g>
        <g fill=${C.teal} className="art-float">
          <circle cx="130" cy="16" r="5" /><circle cx="252" cy="8" r="5" /><circle cx="298" cy="42" r="4" />
          <circle cx="172" cy="18" r="3.5" /><circle cx="272" cy="24" r="3" /><circle cx="116" cy="40" r="3" />
        </g>
        <ellipse cx="210" cy="182" rx="138" ry="22" fill=${C.tealWash} />
        <ellipse cx="210" cy="180" rx="104" ry="14" fill=${C.teal} opacity="0.8" />
        <path className="art-ripple" d="M126 178 q12 -6 24 0 M262 184 q12 -6 24 0 M196 188 q12 -6 24 0" stroke=${C.card} strokeWidth="3" fill="none" strokeLinecap="round" />
        <g transform="translate(348 92)">
          <g className="art-spin-slow">
            <circle cx="0" cy="0" r="20" fill="none" stroke=${C.terra} strokeWidth="6" />
            <path d="M-20 0 H20 M0 -20 V20" stroke=${C.terra} strokeWidth="5" />
          </g>
          <circle cx="0" cy="0" r="5" fill=${C.terraDark} />
        </g>
      </${Frame}>`,

    /* 3 — Exposed wire */
    wire: () => html`
      <${Frame} kind="wire">
        <${Buildings} x=${252} y=${72} />
        <rect x="0" y="182" width="400" height="33" fill=${C.wash} />
        <rect x="62" y="16" width="16" height="166" fill=${C.spruce} />
        <rect x="34" y="34" width="74" height="8" fill=${C.spruce} />
        <path d="M48 42 v10 M100 42 v10" stroke=${C.spruce} strokeWidth="5" />
        <rect x="52" y="84" width="42" height="50" rx="4" fill=${C.saffron} stroke=${C.saffronDark} strokeWidth="3" />
        <path d="M80 92 L64 110 h12 l-5 16 17 -20 h-12 z" fill=${C.pine} />
        <path d="M94 124 C 128 156, 168 150, 204 170 C 226 182, 250 176, 268 184" fill="none" stroke=${C.pine} strokeWidth="5" strokeLinecap="round" />
        <path d="M84 96 C 112 60, 152 64, 178 44" fill="none" stroke=${C.pine} strokeWidth="4" strokeLinecap="round" />
        <g fill=${C.saffron} className="art-spark">
          <path d="M272 184 l16 -9 l-3 13 z" /><path d="M276 190 l14 8 l-15 4 z" /><path d="M266 178 l4 -16 l10 12 z" />
        </g>
        <g fill=${C.terra} className="art-spark art-spark--alt">
          <path d="M282 170 l9 -12 l2 13 z" /><path d="M290 192 l13 -2 l-7 11 z" /><path d="M180 50 l-6 -14 l14 4 z" />
        </g>
        <g transform="translate(320 160)">
          <path d="M0 -22 L24 20 H-24 Z" fill=${C.card} stroke=${C.terra} strokeWidth="4" />
          <rect x="-2.5" y="-9" width="5" height="16" fill=${C.terra} />
          <rect x="-2.5" y="10" width="5" height="5" fill=${C.terra} />
        </g>
        <path d="M140 22 h44 M152 10 h20" stroke=${C.stone} strokeWidth="3" strokeLinecap="round" />
      </${Frame}>`,

    /* 4 — Garbage overflow */
    garbage: () => html`
      <${Frame} kind="garbage">
        <${Buildings} x=${216} y=${66} />
        <rect x="0" y="170" width="400" height="45" fill="#D8D2C4" />
        <path d="M0 186 H400" stroke=${C.stone} strokeWidth="2" strokeDasharray="3 6" />
        <g>
          <path d="M104 100 L136 84 L176 96 L204 86 L228 108 L210 126 L168 118 L132 130 L108 118 Z" fill=${C.wash} />
          <path d="M124 96 L150 76 L178 90 L166 112 L136 114 Z" fill=${C.tealWash} />
          <path d="M176 70 L202 60 L222 78 L208 100 L182 94 Z" fill=${C.terraWash} />
          <path d="M86 112 L112 104 L120 132 L92 136 Z" fill=${C.card} />
          <path d="M214 100 L240 94 L248 118 L222 124 Z" fill=${C.saffron} />
        </g>
        <g>
          <path d="M112 112 L280 102 L268 184 L126 190 Z" fill=${C.saffron} />
          <path d="M112 112 L280 102 L278 122 L114 130 Z" fill=${C.saffronDark} />
          <rect x="150" y="142" width="12" height="38" rx="2" fill=${C.card} opacity="0.55" />
          <rect x="206" y="138" width="12" height="38" rx="2" fill=${C.card} opacity="0.55" />
          <path d="M96 96 L298 86 L302 102 L94 114 Z" fill=${C.spruce} />
          <rect x="240" y="84" width="34" height="9" rx="3" transform="rotate(-8 240 84)" fill=${C.spruce} />
        </g>
        <g fill=${C.terra}>
          <circle cx="92" cy="184" r="7" /><circle cx="242" cy="190" r="6" /><circle cx="304" cy="184" r="8" />
        </g>
        <g fill=${C.teal}>
          <circle cx="72" cy="174" r="4" /><circle cx="322" cy="170" r="5" /><circle cx="282" cy="192" r="4" />
        </g>
        <g fill="none" stroke=${C.stone} strokeWidth="2.5" strokeLinecap="round" className="art-fume">
          <path d="M300 70 q8 -8 0 -16 q-8 -8 0 -16" /><path d="M318 78 q8 -8 0 -16 q-8 -8 0 -16" />
        </g>
        <g fill=${C.ink}><circle cx="70" cy="120" r="2.5" /><circle cx="82" cy="104" r="2" /><circle cx="318" cy="112" r="2.5" /></g>
      </${Frame}>`,

    /* 5 — Streetlight dead */
    streetlight: () => html`
      <${Frame} kind="streetlight">
        <rect x="0" y="0" width="400" height="215" fill=${C.bg} />
        <rect x="0" y="0" width="400" height="132" fill=${C.pine} />
        <g fill=${C.pine} opacity="0.55">
          <rect x="28" y="44" width="62" height="88" /><rect x="102" y="62" width="48" height="70" />
          <rect x="268" y="34" width="56" height="98" /><rect x="336" y="56" width="48" height="76" />
        </g>
        <g fill=${C.saffron} opacity="0.85">
          <rect x="44" y="62" width="10" height="14" /><rect x="66" y="62" width="10" height="14" /><rect x="44" y="90" width="10" height="14" />
          <rect x="284" y="54" width="10" height="14" /><rect x="304" y="78" width="10" height="14" />
        </g>
        <g fill="none" stroke=${C.pine} strokeWidth="2.5" strokeLinecap="round" opacity="0.5">
          <path d="M44 132 v-8 M44 140 v-4 M44 150 v-3" /><path d="M216 132 v-6 M216 140 v-3" />
        </g>
        <rect x="0" y="132" width="400" height="83" fill="#D8D2C4" />
        <path d="M0 168 H400" stroke=${C.stone} strokeWidth="2" strokeDasharray="4 7" opacity="0.7" />
        <circle cx="344" cy="32" r="15" fill=${C.card} opacity="0.92" />
        <circle cx="338" cy="28" r="13" fill=${C.pine} />
        <g fill=${C.card} opacity="0.8"><circle cx="206" cy="26" r="2" /><circle cx="240" cy="48" r="1.6" /><circle cx="120" cy="20" r="1.8" /></g>
        <rect x="150" y="54" width="12" height="134" fill=${C.card} />
        <rect x="141" y="182" width="30" height="8" rx="2" fill=${C.spruce} />
        <path d="M156 58 C 182 34, 224 40, 246 60" fill="none" stroke=${C.card} strokeWidth="9" strokeLinecap="round" />
        <path d="M232 58 H274 L266 74 H238 Z" fill=${C.spruce} />
        <rect x="240" y="74" width="24" height="7" rx="2" fill=${C.terra} className="art-flicker" />
        <g stroke=${C.terra} strokeWidth="3" strokeLinecap="round" className="art-flicker">
          <path d="M252 90 v8 M238 86 l-6 6 M266 86 l6 6" /><path d="M238 96 l-4 3 M270 96 l4 3" opacity="0.7" />
        </g>
        <g transform="translate(70 160)">
          <rect x="0" y="0" width="46" height="16" rx="3" fill=${C.card} stroke=${C.spruce} strokeWidth="2" />
          <text x="23" y="12" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="9" fontWeight="600" fill=${C.spruce}>LAMP 07</text>
        </g>
      </${Frame}>`,

    /* 6 — Pothole */
    pothole: () => html`
      <${Frame} kind="pothole">
        <${Buildings} x=${196} y=${30} />
        <circle cx="56" cy="42" r="15" fill=${C.card} />
        <rect x="0" y="122" width="400" height="93" fill=${C.spruce} />
        <path d="M0 156 H400" stroke=${C.card} strokeWidth="3" strokeDasharray="22 20" opacity="0.5" />
        <path d="M118 154 L152 138 L204 142 L242 130 L288 146 L300 166 L262 186 L214 180 L176 192 L132 178 Z" fill=${C.pine} />
        <path d="M128 152 L152 138 L170 141 L150 158 Z" fill=${C.terra} />
        <path d="M242 132 L288 146 L274 160 L248 146 Z" fill=${C.terraDark} />
        <path d="M136 156 L286 150 L268 176 L160 178 Z" fill=${C.teal} opacity="0.75" />
        <g stroke=${C.card} strokeWidth="2.5" fill="none" opacity="0.55" strokeLinecap="round">
          <path d="M116 146 l-18 -10 M300 144 l18 -10 M196 132 l-4 -14 M236 190 l6 12" />
        </g>
        <g fill=${C.stone}>
          <path d="M92 176 l14 -6 l6 10 l-14 4 z" /><path d="M306 168 l14 -4 l4 10 l-12 2 z" />
        </g>
        <g transform="translate(64 96)">
          <path d="M16 0 L40 42 H-8 Z" fill=${C.saffron} stroke=${C.pine} strokeWidth="3" />
          <rect x="14" y="12" width="4" height="16" fill=${C.pine} /><rect x="14" y="32" width="4" height="4" fill=${C.pine} />
          <rect x="16" y="42" width="0.1" height="46" stroke=${C.pine} strokeWidth="4" />
        </g>
      </${Frame}>`,

    /* 7 — Sewage overflow */
    sewage: () => html`
      <${Frame} kind="sewage">
        <${Buildings} x=${236} y=${52} />
        <rect x="0" y="140" width="400" height="75" fill=${C.spruce} />
        <path d="M0 140 H400" stroke=${C.stone} strokeWidth="3" />
        <path d="M40 150 H150 L164 170 H54 Z" fill=${C.card} opacity="0.6" />
        <ellipse cx="176" cy="160" rx="82" ry="22" fill=${C.pine} />
        <path d="M176 156 C 222 156, 250 168, 296 160 C 330 154, 356 170, 392 164 L400 190 C 350 200, 318 182, 280 192 C 236 204, 196 186, 152 190 C 118 192, 96 184, 72 190 L 72 168 C 108 172, 140 160, 176 156 Z" fill=${C.teal} />
        <path className="art-ripple" d="M112 170 q16 -7 32 0 M220 176 q18 -8 36 0 M300 172 q14 -6 28 0" stroke=${C.tealWash} strokeWidth="3" fill="none" strokeLinecap="round" />
        <g fill=${C.tealWash} className="art-float">
          <circle cx="150" cy="182" r="6" /><circle cx="262" cy="186" r="8" /><circle cx="352" cy="178" r="5" />
          <circle cx="204" cy="196" r="4" /><circle cx="322" cy="194" r="5" />
        </g>
        <g fill="none" stroke=${C.stone} strokeWidth="2.5" strokeLinecap="round" className="art-fume">
          <path d="M96 106 q9 -9 0 -18 q-9 -9 0 -18" /><path d="M114 112 q9 -9 0 -18 q-9 -9 0 -18" />
        </g>
        <g transform="translate(330 92)">
          <circle cx="0" cy="0" r="24" fill=${C.terraWash} stroke=${C.terra} strokeWidth="4" />
          <circle cx="0" cy="0" r="6" fill="none" stroke=${C.terraDark} strokeWidth="4" />
          <circle cx="0" cy="-12" r="5" fill=${C.terraDark} /><circle cx="-11" cy="7" r="5" fill=${C.terraDark} /><circle cx="11" cy="7" r="5" fill=${C.terraDark} />
        </g>
      </${Frame}>`,

    /* 8 — Fallen tree */
    tree: () => html`
      <${Frame} kind="tree">
        <rect x="0" y="0" width="400" height="150" fill=${C.bg} />
        <rect x="300" y="58" width="86" height="94" fill=${C.wash} />
        <rect x="318" y="78" width="14" height="18" fill=${C.card} /><rect x="346" y="78" width="14" height="18" fill=${C.card} />
        <rect x="0" y="150" width="400" height="65" fill="#D8D2C4" />
        <path d="M0 176 H400" stroke=${C.card} strokeWidth="8" strokeDasharray="26 6" opacity="0.75" />
        <g fill=${C.spruce}>
          <circle cx="86" cy="74" r="34" opacity="0.9" /><circle cx="134" cy="58" r="28" />
          <circle cx="182" cy="82" r="32" /><circle cx="228" cy="66" r="26" opacity="0.9" /><circle cx="272" cy="92" r="30" />
        </g>
        <g fill=${C.wash}>
          <circle cx="108" cy="62" r="16" /><circle cx="164" cy="74" r="14" /><circle cx="214" cy="58" r="12" /><circle cx="256" cy="82" r="14" />
        </g>
        <g fill=${C.teal}><circle cx="128" cy="86" r="10" opacity="0.8" /><circle cx="242" cy="98" r="9" opacity="0.8" /></g>
        <path d="M24 190 L60 150 L74 156 L40 196 Z" fill=${C.terraDark} />
        <ellipse cx="28" cy="190" rx="28" ry="12" fill=${C.terra} />
        <ellipse cx="28" cy="186" rx="18" ry="7" fill=${C.card} opacity="0.7" />
        <path d="M60 170 C 118 146, 196 142, 288 150" fill="none" stroke=${C.terraDark} strokeWidth="16" strokeLinecap="round" />
        <path d="M120 160 l-6 24 M182 150 l-2 22 M244 148 l6 22" stroke=${C.terraDark} strokeWidth="8" strokeLinecap="round" />
        <g fill=${C.saffron}><path d="M84 118 l12 -6 l2 10 z" /><path d="M300 120 l14 2 l-8 8 z" /><path d="M50 128 l10 -4 l0 9 z" /></g>
        <g transform="translate(150 186)">
          <rect x="0" y="0" width="92" height="24" rx="4" fill=${C.card} stroke=${C.terra} strokeWidth="2.5" />
          <text x="46" y="16" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="10" fontWeight="600" fill=${C.terraDark}>FOOTPATH BLOCKED</text>
        </g>
      </${Frame}>`,

    /* 9 — Broken footpath */
    footpath: () => html`
      <${Frame} kind="footpath">
        <rect x="0" y="0" width="400" height="215" fill=${C.bg} />
        <rect x="30" y="34" width="300" height="106" fill=${C.wash} />
        <path d="M30 34 L180 14 L330 34 Z" fill=${C.terra} />
        <rect x="62" y="62" width="40" height="42" fill=${C.card} /><rect x="122" y="62" width="40" height="42" fill=${C.card} />
        <rect x="182" y="62" width="40" height="42" fill=${C.card} /><rect x="242" y="62" width="40" height="42" fill=${C.card} />
        <path d="M180 14 V140 M82 62 V104 M142 62 V104 M202 62 V104 M262 62 V104" stroke=${C.spruce} strokeWidth="2.5" opacity="0.55" />
        <rect x="150" y="108" width="64" height="32" fill=${C.spruce} />
        <text x="182" y="128" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="9.5" fontWeight="600" fill=${C.card}>SCHOOL</text>
        <rect x="0" y="140" width="400" height="75" fill="#D8D2C4" />
        <g stroke=${C.stone} strokeWidth="2">
          <path d="M-20 196 L130 142 H400 M40 215 L160 152 M160 215 L250 146 M300 215 L342 140" fill="none" />
          <path d="M0 168 H400 M0 192 H400" opacity="0.6" />
        </g>
        <g>
          <path d="M150 164 L222 152 L246 170 L168 184 Z" fill=${C.card} stroke=${C.stone} strokeWidth="2" />
          <path d="M196 158 l14 6 l-8 10 l-16 -4 z" fill=${C.terraWash} />
          <path d="M170 160 l6 16 M212 156 l8 14" stroke=${C.terra} strokeWidth="3" />
        </g>
        <g>
          <path d="M258 150 L322 140 L344 156 L276 168 Z" fill=${C.card} stroke=${C.stone} strokeWidth="2" />
          <path d="M288 146 l10 5 l-10 6 z" fill=${C.spruce} />
        </g>
        <g transform="translate(44 160)">
          <path d="M0 0 H64 L72 14 H-8 Z" fill=${C.saffron} />
          <rect x="-8" y="14" width="80" height="7" fill=${C.saffronDark} />
        </g>
        <g fill=${C.stone}><path d="M96 196 l12 -5 l5 8 l-12 3 z" /><path d="M362 186 l14 -4 l3 9 l-13 2 z" /></g>
      </${Frame}>`,

    /* 10 — Illegal dumping */
    dumping: () => html`
      <${Frame} kind="dumping">
        <rect x="0" y="0" width="400" height="215" fill=${C.bg} />
        <circle cx="332" cy="44" r="18" fill=${C.card} />
        <rect x="0" y="122" width="400" height="40" fill=${C.tealWash} />
        <path className="art-wave" d="M0 132 q18 -6 36 0 t36 0 t36 0 t36 0 t36 0 t36 0 t36 0 t36 0 t36 0 t36 0 t36 0" fill="none" stroke=${C.teal} strokeWidth="2.5" opacity="0.7" />
        <path className="art-wave art-wave--slow" d="M0 146 q18 -6 36 0 t36 0 t36 0 t36 0 t36 0 t36 0 t36 0 t36 0 t36 0 t36 0 t36 0" fill="none" stroke=${C.card} strokeWidth="2.5" opacity="0.8" />
        <g fill=${C.spruce}>
          <path d="M352 162 v-40 M352 140 q-16 -12 -22 -2 M352 132 q14 -14 22 -4 M352 150 q-14 -8 -22 2" stroke=${C.spruce} strokeWidth="4" fill="none" strokeLinecap="round" />
        </g>
        <rect x="0" y="162" width="400" height="53" fill="#D8D2C4" />
        <path d="M0 176 H400" stroke=${C.stone} strokeWidth="2" strokeDasharray="4 7" />
        <g>
          <path d="M56 190 L92 130 L128 150 L164 108 L204 142 L238 124 L276 190 Z" fill=${C.stone} />
          <path d="M92 130 L120 148 L104 168 L72 160 Z" fill=${C.terra} />
          <path d="M140 160 L164 108 L192 140 L170 166 Z" fill=${C.card} />
          <path d="M184 150 L214 128 L244 154 L226 178 L196 176 Z" fill=${C.terraWash} />
          <path d="M128 152 L164 112 M150 178 L186 142 M110 140 L132 162" stroke=${C.pine} strokeWidth="2.5" fill="none" />
        </g>
        <g transform="translate(250 150)">
          <ellipse cx="20" cy="28" rx="22" ry="22" fill=${C.card} stroke=${C.stone} strokeWidth="3" />
          <ellipse cx="20" cy="28" rx="12" ry="12" fill=${C.spruce} />
          <ellipse cx="48" cy="36" rx="18" ry="18" fill=${C.card} stroke=${C.stone} strokeWidth="3" />
          <ellipse cx="48" cy="36" rx="9" ry="9" fill=${C.spruce} />
        </g>
        <g transform="translate(36 74)">
          <rect x="0" y="0" width="112" height="30" rx="4" fill=${C.card} stroke=${C.terra} strokeWidth="2.5" />
          <text x="56" y="19" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="10" fontWeight="600" fill=${C.terraDark}>NO DUMPING · AMC</text>
        </g>
      </${Frame}>`
  };

  function Art(props) {
    const { kind, className } = props;
    const fn = ART[kind] || ART.manhole;
    const svg = fn();
    if (!className) return svg;
    return html`<div className=${className}>${svg}</div>`;
  }

  CP.ART_KINDS = Object.keys(ART);
  CP.Art = Art;
})();
