/* CivicPulse AI — static civic data, wards, departments & 10 seeded Ahmedabad tickets */
(function () {
  window.CP = window.CP || {};

  CP.HOUR = 3600 * 1000;
  CP.DAY = 24 * CP.HOUR;

  CP.WARDS = [
    { name: 'Chandkheda',   code: 'CHD', zone: 'North-West', x: 16,  y: 16,  w: 158, h: 92,  lat: 23.1090, lng: 72.5860, landmark: 'Visat–Chandkheda corridor' },
    { name: 'Gota',         code: 'GTA', zone: 'North-West', x: 182, y: 16,  w: 142, h: 92,  lat: 23.1000, lng: 72.5400, landmark: 'Gota Lake Road' },
    { name: 'SG Highway',   code: 'SGH', zone: 'West',      x: 16,  y: 118, w: 92,  h: 102, lat: 23.0300, lng: 72.5100, landmark: 'SG Highway service road' },
    { name: 'Vastrapur',    code: 'VST', zone: 'West',      x: 116, y: 118, w: 94,  h: 102, lat: 23.0380, lng: 72.5280, landmark: 'Vastrapur Lake Garden' },
    { name: 'Navrangpura',  code: 'NVR', zone: 'West',      x: 218, y: 118, w: 106, h: 102, lat: 23.0360, lng: 72.5620, landmark: 'Commerce Six Roads' },
    { name: 'Bopal',        code: 'BPL', zone: 'South-West',x: 16,  y: 230, w: 92,  h: 114, lat: 23.0300, lng: 72.4700, landmark: 'Bopal Cross Road' },
    { name: 'Prahlad Nagar',code: 'PRN', zone: 'West',      x: 116, y: 230, w: 102, h: 114, lat: 23.0120, lng: 72.5080, landmark: 'Prahlad Nagar Garden Road' },
    { name: 'Satellite',    code: 'SAT', zone: 'West',      x: 226, y: 230, w: 98,  h: 114, lat: 23.0250, lng: 72.5350, landmark: 'Satellite Road' },
    { name: 'Nikol',        code: 'NKL', zone: 'East',      x: 382, y: 16,  w: 242, h: 92,  lat: 23.0500, lng: 72.6600, landmark: 'Nikol Gam Road' },
    { name: 'Maninagar',    code: 'MNM', zone: 'East',      x: 382, y: 118, w: 242, h: 102, lat: 22.9960, lng: 72.6020, landmark: 'Kankaria East Road' }
  ];

  CP.DEPTS = [
    { code: 'PWD', name: 'Public Works', full: 'Public Works Department', desc: 'Roads, footpaths, manholes, bridges and civic structures.', tags: 'Roads · Manholes · Footpaths' },
    { code: 'WSB', name: 'Water & Sewerage', full: 'Water & Sewerage Board', desc: 'Pipelines, leaks, drainage, sewage overflow and water supply.', tags: 'Pipelines · Leaks · Sewage' },
    { code: 'ESL', name: 'Electricity & Lighting', full: 'Electricity & Street Lighting', desc: 'Exposed wires, junction boxes, transformers and streetlights.', tags: 'Wires · Streetlights · Boxes' },
    { code: 'SSW', name: 'Sanitation & Waste', full: 'Sanitation & Solid Waste', desc: 'Garbage collection, public bins, drain cleaning and illegal dumping.', tags: 'Garbage · Dumping · Drains' },
    { code: 'HOR', name: 'Parks & Horticulture', full: 'Parks, Trees & Horticulture', desc: 'Fallen trees, garden upkeep, pruning and neighbourhood green cover.', tags: 'Trees · Gardens · Pruning' }
  ];

  CP.STATUSES = [
    { key: 'submitted',   label: 'Filed',      desc: 'Grievance received from the citizen.' },
    { key: 'triaged',     label: 'AI Triaged', desc: 'Classified, scored and screened for duplicates.' },
    { key: 'assigned',    label: 'Assigned',   desc: 'Routed to the ward engineer with an SLA clock.' },
    { key: 'in_progress', label: 'In Field',   desc: 'Field crew on site; work order in progress.' },
    { key: 'resolved',    label: 'Resolved',   desc: 'Fix verified and the ticket is closed.' }
  ];

  CP.SEVERITY_BY_PRIORITY = function (p) {
    if (p >= 9) return 'Critical';
    if (p >= 7) return 'High';
    if (p >= 5) return 'Medium';
    return 'Low';
  };
  CP.SLA_HOURS = { Critical: 24, High: 48, Medium: 72, Low: 120 };

  /* Six one-tap citizen scenarios for the Report Issue desk */
  CP.DEMO_SCENARIOS = [
    {
      key: 'manhole', chip: 'Open Manhole', art: 'manhole', ward: 'Navrangpura',
      title: 'Open manhole without barricade near school gate',
      landmark: 'Commerce Six Roads, outside school gate',
      citizen: 'Rohan Mehta', phone: '+91 98250 44127',
      description: 'There is an open manhole right outside the school gate on Commerce Six Roads. The cover has been missing since yesterday evening and children walk past it every morning. There is no barricade and no warning sign. Please cover it urgently.'
    },
    {
      key: 'pipeline', chip: 'Pipe Burst', art: 'pipeline', ward: 'Satellite',
      title: 'Pipeline burst flooding service lane',
      landmark: 'Satellite Garden service lane, opposite Block C',
      citizen: 'Priya Desai', phone: '+91 98980 21364',
      description: 'A main water pipeline burst at 6 am near the Satellite Garden service lane. Water has been gushing out for the last two hours and the lane is flooded up to ankle height. Two elderly residents are unable to step out of their homes.'
    },
    {
      key: 'wire', chip: 'Exposed Wire', art: 'wire', ward: 'Maninagar',
      title: 'Exposed live wire beside bus stop',
      landmark: 'Bus stop, Kankaria East Road',
      citizen: 'Imran Shaikh', phone: '+91 97250 88310',
      description: 'Sparks are coming from an open junction box beside the bus stop on Kankaria East Road. The live wire is hanging at hand height and the box cover is broken. Morning commuters are standing right next to it. Extremely dangerous in this rain!'
    },
    {
      key: 'garbage', chip: 'Garbage Overflow', art: 'garbage', ward: 'Nikol',
      title: 'Garbage not collected for four days',
      landmark: 'Nikol Gam Road, near Shanti Nagar',
      citizen: 'Kavita Patel', phone: '+91 98240 55198',
      description: 'The community bin near Nikol Gam Road has not been cleared for four days. Garbage has spilled onto the road and stray cattle are scattering it everywhere. The smell is unbearable after the rain and stray dogs are gathering near the school lane.'
    },
    {
      key: 'streetlight', chip: 'Streetlight Dead', art: 'streetlight', ward: 'Vastrapur',
      title: 'Streetlight pole dead on entire lane',
      landmark: 'Vastrapur Lake Garden, Road 4',
      citizen: 'Meera Joshi', phone: '+91 99090 77342',
      description: 'The streetlight on our lane near Vastrapur Lake garden has been off for a week. It is very dark at night and senior citizens and women returning from work are scared to walk to the main road.'
    },
    {
      key: 'tree', chip: 'Fallen Tree', art: 'tree', ward: 'Prahlad Nagar',
      title: 'Uprooted neem tree blocking footpath',
      landmark: 'Prahlad Nagar Garden Road, near AUDA garden',
      citizen: 'Devang Trivedi', phone: '+91 98255 30916',
      description: 'A large neem tree fell during last night\'s storm and is blocking the entire footpath near Prahlad Nagar Garden Road. Branches are touching the overhead electric wire and pedestrians are forced to walk on the main road.'
    }
  ];

  /* Three live scenarios for the landing-page triage preview */
  CP.HERO_SCENARIOS = [
    {
      key: 'manhole', label: 'Open Manhole', deptHint: 'PWD', ward: 'Navrangpura',
      raw: 'Open manhole outside the school gate on Commerce Six Roads — no cover, no barricade, children walking past.',
      landmark: 'Commerce Six Roads, school gate'
    },
    {
      key: 'pipeline', label: 'Pipe Burst', deptHint: 'WSB', ward: 'Satellite',
      raw: 'Main water pipeline burst on the Satellite Garden service lane. Lane flooded, water flowing into two homes.',
      landmark: 'Satellite Garden service lane'
    },
    {
      key: 'wire', label: 'Exposed Wire', deptHint: 'ESL', ward: 'Maninagar',
      raw: 'Live wire hanging from a broken junction box beside the bus stop. Sparks flying, people standing close.',
      landmark: 'Kankaria East Road bus stop'
    }
  ];

  /* ------------------------------------------------------------------ */
  /* 10 seeded tickets — realistic, live-clock relative timestamps       */
  /* ------------------------------------------------------------------ */
  CP.buildSeedTickets = function (now) {
    const H = CP.HOUR;
    const iso = (hAgo) => new Date(now - hAgo * H).toISOString();
    const mk = (hAgo, type, label, actor, text) => ({ at: iso(hAgo), type, label, actor, text });

    const seeds = [
      {
        id: 'CP-2026-4821', art: 'manhole', ward: 'Navrangpura', dept: 'PWD', category: 'open_manhole',
        title: 'Open manhole without barricade near school gate',
        description: 'There is an open manhole right outside the school gate on Commerce Six Roads. The cover has been missing since yesterday evening and children walk past it every morning. There is no barricade and no warning sign. Please cover it urgently.',
        landmark: 'Commerce Six Roads, outside school gate', citizen: 'Rohan Mehta', phone: '+91 98250 44127',
        priority: 10, status: 'in_progress', ageH: 6, upvotes: 34, escalated: true, escalatedAt: iso(4.6), escalatedBySim: false,
        ai: {
          summary: 'Uncovered manhole beside an active school gate with no barricade or warning sign.',
          reasoning: 'A missing cover in a school zone, with no barricade, is a direct fall hazard to children. Priority capped at 10 with a 24-hour charter and flagged for proactive escalation.',
          findings: ['Missing cover with open shaft', 'Adjacent to a school gate', 'No barricade or warning signage', 'High footfall during morning drop-off'],
          tags: ['#open-manhole', '#school-zone', '#fall-hazard'], confidence: 0.96
        },
        notes: [{ id: 'n-4821-1', at: iso(1.2), author: 'A. Solanki · Ward Engineer, NVR', text: 'Site cordoned off with barricades. Replacement cover reaches the ward store by 16:00; fitting is scheduled before evening school dispersal.' }],
        audit: [
          mk(6, 'created', 'Filed', 'Citizen', 'Grievance filed from the Citizen Desk · Navrangpura.'),
          mk(5.98, 'ai', 'AI Triage', 'Smart Demo AI', 'Classified as open manhole → Public Works · priority 10/10 · 24h charter · no duplicate found.'),
          mk(5.4, 'assign', 'Assigned', 'Zonal Desk', 'Auto-routed to PWD ward engineer, Navrangpura zone.'),
          mk(4.6, 'escalate', 'Escalated', 'Zonal Commissioner', 'Proactively escalated: open fall hazard beside a school gate with no barricade.'),
          mk(3.2, 'status', 'In Field', 'A. Solanki · Ward Engineer', 'Field crew dispatched; barricades placed and a steel cover ordered from the ward store.'),
          mk(1.2, 'note', 'Officer Note', 'A. Solanki · Ward Engineer', 'Site cordoned off. Replacement cover reaches the ward store by 16:00; fitting is scheduled before evening school dispersal.')
        ]
      },
      {
        id: 'CP-2026-4834', art: 'pipeline', ward: 'Satellite', dept: 'WSB', category: 'pipeline_burst',
        title: 'Pipeline burst flooding service lane',
        description: 'A main water pipeline burst at 6 am near the Satellite Garden service lane. Water has been gushing out for the last two hours and the lane is flooded up to ankle height. Two elderly residents are unable to step out of their homes.',
        landmark: 'Satellite Garden service lane, opposite Block C', citizen: 'Priya Desai', phone: '+91 98980 21364',
        priority: 9, status: 'assigned', ageH: 3, upvotes: 21,
        ai: {
          summary: 'Burst main water line flooding a residential service lane and trapping elderly residents indoors.',
          reasoning: 'An active main-line burst with flooding near homes is an immediate public-health risk. Routed to the Water & Sewerage Board on a priority 9 with a 24-hour charter.',
          findings: ['Main pipeline burst', 'Flooding up to ankle height', 'Elderly residents unable to leave homes', 'Potable water being wasted continuously'],
          tags: ['#pipeline-burst', '#flooding', '#senior-zone'], confidence: 0.94
        },
        notes: [{ id: 'n-4834-1', at: iso(1.6), author: 'H. Chauhan · Asst. Engineer, WSB', text: 'Main valve at Satellite Garden isolated at 07:40. Repair crew mobilised and a water tanker is scheduled for the affected lane.' }],
        audit: [
          mk(3, 'created', 'Filed', 'Citizen', 'Grievance filed from the Citizen Desk · Satellite.'),
          mk(2.97, 'ai', 'AI Triage', 'Smart Demo AI', 'Classified as pipeline burst → Water & Sewerage · priority 9/10 · 24h charter · no duplicate found.'),
          mk(2.4, 'assign', 'Assigned', 'Zonal Desk', 'Auto-routed to WSB shift engineer, Satellite zone.'),
          mk(1.6, 'note', 'Officer Note', 'H. Chauhan · Asst. Engineer, WSB', 'Main valve at Satellite Garden isolated at 07:40. Repair crew mobilised and a water tanker is scheduled for the affected lane.')
        ]
      },
      {
        id: 'CP-2026-4847', art: 'wire', ward: 'Maninagar', dept: 'ESL', category: 'exposed_wire',
        title: 'Sparks from exposed live wire beside bus stop',
        description: 'Sparks are coming from an open junction box beside the bus stop on Kankaria East Road. The live wire is hanging at hand height and the box cover is broken. Morning commuters are standing right next to it. Extremely dangerous in this rain!',
        landmark: 'Bus stop, Kankaria East Road', citizen: 'Imran Shaikh', phone: '+91 97250 88310',
        priority: 9, status: 'triaged', ageH: 1.5, upvotes: 17,
        ai: {
          summary: 'Live electrical wire hanging at hand height from a broken junction box at a busy bus stop.',
          reasoning: 'Active sparking beside a commuter stop, compounded by rain, creates an electrocution risk. Emergency routing to Electricity & Lighting at priority 9 with a 24-hour charter.',
          findings: ['Live wire at hand height', 'Sparks near a commuter bus stop', 'Broken junction-box cover', 'Rain increases electrocution risk'],
          tags: ['#exposed-wire', '#live-hazard', '#transit-stop'], confidence: 0.95
        },
        notes: [],
        audit: [
          mk(1.5, 'created', 'Filed', 'Citizen', 'Grievance filed from the Citizen Desk · Maninagar.'),
          mk(1.47, 'ai', 'AI Triage', 'Smart Demo AI', 'Classified as exposed wire → Electricity & Street Lighting · priority 9/10 · 24h charter · no duplicate found.'),
          mk(1.44, 'status', 'AI Triaged', 'Smart Demo AI', 'Queued for auto-assignment to the ESL emergency lineman, Maninagar zone.')
        ]
      },
      {
        id: 'CP-2026-4852', art: 'garbage', ward: 'Nikol', dept: 'SSW', category: 'garbage_overflow',
        title: 'Garbage not collected for four days; stray cattle on pile',
        description: 'The community bin near Nikol Gam Road has not been cleared for four days. Garbage has spilled onto the road and stray cattle are scattering it everywhere. The smell is unbearable after the rain and stray dogs are gathering near the school lane.',
        landmark: 'Nikol Gam Road, near Shanti Nagar', citizen: 'Kavita Patel', phone: '+91 98240 55198',
        priority: 7, status: 'in_progress', ageH: 28, upvotes: 12,
        ai: {
          summary: 'Community bin uncollected for four days; waste spilling onto the road with stray animals nearby.',
          reasoning: 'A four-day collection failure with spillover onto a carriageway and animal scattering raises hygiene and traffic risk. Routed to Sanitation & Solid Waste at priority 7 with a 48-hour charter.',
          findings: ['Four days without pickup', 'Waste spilled onto the carriageway', 'Stray cattle and dogs near a school lane', 'Odour complaint after rainfall'],
          tags: ['#garbage-overflow', '#stray-cattle', '#school-lane'], confidence: 0.92
        },
        notes: [{ id: 'n-4852-1', at: iso(21), author: 'R. Vaghela · Sanitation Supervisor', text: 'Tipper reached the site at 08:15. Overflow cleared and the cattle-nuisance cell has been informed about the stray herd.' }],
        audit: [
          mk(28, 'created', 'Filed', 'Citizen', 'Grievance filed from the Citizen Desk · Nikol.'),
          mk(27.97, 'ai', 'AI Triage', 'Smart Demo AI', 'Classified as garbage overflow → Sanitation & Solid Waste · priority 7/10 · 48h charter · no duplicate found.'),
          mk(27.2, 'assign', 'Assigned', 'Zonal Desk', 'Auto-routed to the Sanitation Supervisor, Nikol zone.'),
          mk(22, 'status', 'In Field', 'Sanitation Supervisor', 'Tipper and loader scheduled for the first clearing cycle.'),
          mk(21, 'note', 'Officer Note', 'R. Vaghela · Sanitation Supervisor', 'Tipper reached the site at 08:15. Overflow cleared and the cattle-nuisance cell has been informed about the stray herd.')
        ]
      },
      {
        id: 'CP-2026-4858', art: 'streetlight', ward: 'Vastrapur', dept: 'ESL', category: 'streetlight',
        title: 'Streetlight pole dead on entire lane near garden',
        description: 'The streetlight on our lane near Vastrapur Lake garden has been off for a week. It is very dark at night and senior citizens and women returning from work are scared to walk to the main road.',
        landmark: 'Vastrapur Lake Garden, Road 4', citizen: 'Meera Joshi', phone: '+91 99090 77342',
        priority: 5, status: 'assigned', ageH: 20, upvotes: 8,
        ai: {
          summary: 'Unlit streetlight pole leaving a residential lane near the lake garden dark for seven nights.',
          reasoning: 'A week-long outage on a walking route used by senior citizens and women raises night-safety risk, but there is no immediate hazard. Routed to Electricity & Lighting at priority 5 with a 72-hour charter.',
          findings: ['Entire lane unlit for 7 nights', 'Near a lake-garden walking route', 'Senior citizens and night-shift women affected'],
          tags: ['#streetlight', '#night-safety', '#walking-route'], confidence: 0.9
        },
        notes: [],
        audit: [
          mk(20, 'created', 'Filed', 'Citizen', 'Grievance filed from the Citizen Desk · Vastrapur.'),
          mk(19.97, 'ai', 'AI Triage', 'Smart Demo AI', 'Classified as streetlight outage → Electricity & Street Lighting · priority 5/10 · 72h charter · no duplicate found.'),
          mk(19.2, 'assign', 'Assigned', 'Zonal Desk', 'Auto-routed to the ESL maintenance lineman, Vastrapur zone.')
        ]
      },
      {
        id: 'CP-2026-4863', art: 'pothole', ward: 'SG Highway', dept: 'PWD', category: 'pothole',
        title: 'Deep pothole at SG Highway service road turn',
        description: 'A deep pothole has opened up at the SG Highway service road turn near the metro pillar. Two-wheelers are swerving suddenly to avoid it and it fills with water after every shower so nobody can judge the depth.',
        landmark: 'SG Highway service road turn, near metro pillar 118', citizen: 'Harshad Panchal', phone: '+91 99250 66401',
        priority: 8, status: 'triaged', ageH: 10, upvotes: 15,
        ai: {
          summary: 'Deep water-filled pothole at a busy service-road turn causing two-wheelers to swerve.',
          reasoning: 'A hidden pothole at a turning point on a high-speed service road creates a serious skid risk for two-wheelers. Routed to Public Works at priority 8 with a 48-hour charter.',
          findings: ['Deep pothole at a service-road turn', 'Water pooling hides the cavity', 'Two-wheeler skid risk at speed', 'Near metro-pillar traffic merge'],
          tags: ['#pothole', '#two-wheeler-risk', '#service-road'], confidence: 0.93
        },
        notes: [],
        audit: [
          mk(10, 'created', 'Filed', 'Citizen', 'Grievance filed from the Citizen Desk · SG Highway.'),
          mk(9.97, 'ai', 'AI Triage', 'Smart Demo AI', 'Classified as pothole → Public Works · priority 8/10 · 48h charter · no duplicate found.'),
          mk(9.94, 'status', 'AI Triaged', 'Smart Demo AI', 'Queued for auto-assignment to the PWD ward engineer, SG Highway zone.')
        ]
      },
      {
        id: 'CP-2026-4871', art: 'sewage', ward: 'Bopal', dept: 'WSB', category: 'sewage',
        title: 'Sewage overflow entering homes on Bopal cross road',
        description: 'Sewage has been overflowing from the manhole on Bopal cross road since yesterday night and is entering the ground floor of three homes. The smell is terrible and children in the lane are falling sick. This is the third time this month.',
        landmark: 'Bopal cross road, near Aakruti township gate', citizen: 'Nirali Shah', phone: '+91 98245 19208',
        priority: 9, status: 'in_progress', ageH: 14, upvotes: 26, escalated: true, escalatedAt: iso(11.5), escalatedBySim: false,
        ai: {
          summary: 'Raw sewage overflowing into ground-floor homes from a repeatedly failing 300 mm lateral.',
          reasoning: 'Sewage entering living spaces is a serious health hazard, and a third overflow in 30 days signals a structural line failure. Routed to Water & Sewerage at priority 9 and escalated to the Zonal Commissioner for a permanent fix.',
          findings: ['Raw sewage entering residences', 'Third repeat overflow in 30 days', 'Children reporting illness in the lane', 'Suspected collapsed 300 mm lateral'],
          tags: ['#sewage-overflow', '#health-hazard', '#repeat-failure'], confidence: 0.95
        },
        notes: [{ id: 'n-4871-1', at: iso(5), author: 'H. Chauhan · Asst. Engineer, WSB', text: 'Tanker and jetting machine are on site. The collapsed lateral has been marked for replacement; pumping continues overnight.' }],
        audit: [
          mk(14, 'created', 'Filed', 'Citizen', 'Grievance filed from the Citizen Desk · Bopal.'),
          mk(13.97, 'ai', 'AI Triage', 'Smart Demo AI', 'Classified as sewage overflow → Water & Sewerage · priority 9/10 · 24h charter · no duplicate found.'),
          mk(13.3, 'assign', 'Assigned', 'Zonal Desk', 'Auto-routed to the WSB shift engineer, Bopal zone.'),
          mk(11.5, 'escalate', 'Escalated', 'Zonal Commissioner', 'Escalated: sewage entering homes and a third overflow on the same lateral in 30 days.'),
          mk(10, 'status', 'In Field', 'WSB Field Crew', 'Suction tanker deployed; collapsed 300 mm lateral located.'),
          mk(5, 'note', 'Officer Note', 'H. Chauhan · Asst. Engineer, WSB', 'Tanker and jetting machine are on site. The collapsed lateral has been marked for replacement; pumping continues overnight.')
        ]
      },
      {
        id: 'CP-2026-4876', art: 'tree', ward: 'Prahlad Nagar', dept: 'HOR', category: 'fallen_tree',
        title: 'Uprooted neem tree blocking footpath after rain',
        description: 'A large neem tree fell during last night\'s storm and is blocking the entire footpath near Prahlad Nagar Garden Road. Branches are touching the overhead electric wire and pedestrians are forced to walk on the main road.',
        landmark: 'Prahlad Nagar Garden Road, near AUDA garden', citizen: 'Devang Trivedi', phone: '+91 98255 30916',
        priority: 6, status: 'assigned', ageH: 30, upvotes: 9,
        ai: {
          summary: 'Uprooted neem tree blocking a footpath, with branches resting on an overhead cable.',
          reasoning: 'A fallen tree forcing pedestrians onto the carriageway is a traffic risk, and contact with an overhead line warrants care. Routed to Parks & Horticulture at priority 6 with a 72-hour charter and a note to coordinate with ESL.',
          findings: ['Uprooted tree blocking the footpath', 'Branches resting on an overhead cable', 'Pedestrians forced onto the main road'],
          tags: ['#fallen-tree', '#footpath-blocked', '#cable-contact'], confidence: 0.91
        },
        notes: [],
        audit: [
          mk(30, 'created', 'Filed', 'Citizen', 'Grievance filed from the Citizen Desk · Prahlad Nagar.'),
          mk(29.97, 'ai', 'AI Triage', 'Smart Demo AI', 'Classified as fallen tree → Parks & Horticulture · priority 6/10 · 72h charter · no duplicate found.'),
          mk(29.2, 'assign', 'Assigned', 'Zonal Desk', 'Auto-routed to the Horticulture Supervisor with an advisory to coordinate with ESL for cable isolation.')
        ]
      },
      {
        id: 'CP-2026-4882', art: 'footpath', ward: 'Chandkheda', dept: 'PWD', category: 'footpath',
        title: 'Broken footpath slabs outside school gate',
        description: 'Several footpath slabs outside the school gate in Chandkheda are broken and one has tilted up after the rain. Children are tripping on it while walking to assembly and some are stepping onto the main road to avoid it.',
        landmark: 'Chandkheda school gate, Visat corridor', citizen: 'Bhavna Rathod', phone: '+91 98790 43250',
        priority: 6, status: 'triaged', ageH: 4, upvotes: 5,
        ai: {
          summary: 'Broken and uplifted footpath slabs outside a school gate causing children to trip.',
          reasoning: 'A trip hazard on a school approach affects a vulnerable group but is not an immediate life threat. Routed to Public Works at priority 6 with a 72-hour charter.',
          findings: ['Broken and uplifted slabs', 'Outside a school gate', 'Children stepping onto the carriageway to avoid it'],
          tags: ['#footpath', '#school-zone', '#trip-hazard'], confidence: 0.9
        },
        notes: [],
        audit: [
          mk(4, 'created', 'Filed', 'Citizen', 'Grievance filed from the Citizen Desk · Chandkheda.'),
          mk(3.97, 'ai', 'AI Triage', 'Smart Demo AI', 'Classified as broken footpath → Public Works · priority 6/10 · 72h charter · 1 possible duplicate screened.'),
          mk(3.94, 'status', 'AI Triaged', 'Smart Demo AI', 'Queued for auto-assignment to the PWD ward engineer, Chandkheda zone.')
        ]
      },
      {
        id: 'CP-2026-4890', art: 'dumping', ward: 'Gota', dept: 'SSW', category: 'dumping',
        title: 'Construction debris dumped on Gota lake road',
        description: 'Someone has dumped broken concrete slabs and bricks along the Gota lake road early this morning. It is right next to the lake side and blocks half the road for cyclists. There is no signboard warning against dumping here.',
        landmark: 'Gota Lake Road, near the lake promenade', citizen: 'Jignesh Prajapati', phone: '+91 99045 28713',
        priority: 4, status: 'resolved', ageH: 120, upvotes: 11, resolvedAtAgeH: 64,
        ai: {
          summary: 'Construction debris dumped along Gota lake road, partially blocking the cycling lane.',
          reasoning: 'Debris near a lake edge carries an environmental concern, though there is no immediate danger to people. Routed to Sanitation & Solid Waste at priority 4 with a 120-hour charter.',
          findings: ['Construction debris on the lake road', 'Close to the Gota lake recharge zone', 'Half the cycling lane blocked', 'No warning signboard at the spot'],
          tags: ['#illegal-dumping', '#lake-zone', '#construction-debris'], confidence: 0.89
        },
        notes: [{ id: 'n-4890-1', at: iso(66), author: 'R. Vaghela · Sanitation Supervisor', text: 'Debris shifted to the Pirana authorised site. A no-dumping board has been requested for the lake road turn.' }],
        audit: [
          mk(120, 'created', 'Filed', 'Citizen', 'Grievance filed from the Citizen Desk · Gota.'),
          mk(119.97, 'ai', 'AI Triage', 'Smart Demo AI', 'Classified as illegal dumping → Sanitation & Solid Waste · priority 4/10 · 120h charter · no duplicate found.'),
          mk(119.2, 'assign', 'Assigned', 'Zonal Desk', 'Auto-routed to the Sanitation Supervisor, Gota zone.'),
          mk(116, 'status', 'In Field', 'Sanitation Supervisor', 'Debris removal scheduled with the ward loader.'),
          mk(66, 'note', 'Officer Note', 'R. Vaghela · Sanitation Supervisor', 'Debris shifted to the Pirana authorised site. A no-dumping board has been requested for the lake road turn.'),
          mk(64, 'resolve', 'Resolved', 'R. Vaghela · Sanitation Supervisor', 'Spot cleared and verified by the ward marshall; ticket closed.')
        ]
      }
    ];

    return seeds.map(function (s) {
      const ward = CP.WARDS.find(w => w.name === s.ward);
      const sev = CP.SEVERITY_BY_PRIORITY(s.priority);
      const createdAt = iso(s.ageH);
      const resolvedAt = s.resolvedAtAgeH != null ? iso(s.resolvedAtAgeH) : null;
      const lastAudit = s.audit[s.audit.length - 1];
      return {
        id: s.id, title: s.title, description: s.description, category: s.category,
        dept: s.dept, ward: s.ward, landmark: s.landmark,
        lat: +(ward.lat + (s.latOffset || 0)).toFixed(5), lng: +(ward.lng + (s.latOffset ? 0.004 : 0)).toFixed(5),
        citizen: s.citizen, phone: s.phone, channel: 'Citizen Desk',
        art: s.art, photo: null,
        priority: s.priority, severity: sev, slaHours: CP.SLA_HOURS[sev],
        status: s.status, escalated: !!s.escalated, escalatedAt: s.escalatedAt || null, escalatedBySim: !!s.escalatedBySim,
        upvotes: s.upvotes, upvoted: false,
        createdAt: createdAt, updatedAt: lastAudit ? lastAudit.at : createdAt, resolvedAt: resolvedAt,
        ai: Object.assign({ engine: 'demo' }, s.ai),
        duplicates: [],
        notes: s.notes || [],
        audit: s.audit
      };
    });
  };
})();
