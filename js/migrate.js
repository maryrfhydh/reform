/* Data updates applied to existing data (on this device and in the shared Supabase document) without
   wiping accounts or reservations. Each step runs once and is remembered in d.migrations. */

// Real Egyptian universities. Sample activity (events, hubs, sample materials) is placed only at
// Alamein International University, where RE:FORM is piloting; the others are there for sign-up.
const UNIVERSITIES = [
  { id: 'UN1', name: 'Alamein International University', type: 'private', city: 'New Alamein' },
  { id: 'UN2', name: 'Alexandria University', type: 'public', city: 'Alexandria' },
  { id: 'UN3', name: 'Helwan University', type: 'public', city: 'Cairo' },
  { id: 'UN4', name: 'Cairo University', type: 'public', city: 'Giza' },
  { id: 'UN5', name: 'Ain Shams University', type: 'public', city: 'Cairo' },
  { id: 'UN6', name: 'Mansoura University', type: 'public', city: 'Mansoura' },
  { id: 'UN7', name: 'The American University in Cairo', type: 'private', city: 'New Cairo' },
  { id: 'UN8', name: 'The German University in Cairo', type: 'private', city: 'New Cairo' },
  { id: 'UN9', name: 'The British University in Egypt', type: 'private', city: 'El Shorouk' }
];
const FAC = (id, universityId, name) => ({ id, universityId, name, students: null });
const NEW_FACULTIES = [
  FAC('F8', 'UN2', 'Faculty of Architecture'), FAC('F9', 'UN2', 'Faculty of Computers and Data Science'),
  FAC('F10', 'UN3', 'Faculty of Fine Arts'), FAC('F11', 'UN3', 'Faculty of Engineering'),
  FAC('F12', 'UN4', 'Faculty of Engineering'), FAC('F13', 'UN4', 'Faculty of Computers and Artificial Intelligence'),
  FAC('F14', 'UN5', 'Faculty of Engineering'), FAC('F15', 'UN5', 'Faculty of Computer and Information Sciences'),
  FAC('F16', 'UN6', 'Faculty of Engineering'), FAC('F17', 'UN6', 'Faculty of Specific Education'),
  FAC('F18', 'UN7', 'School of Sciences and Engineering'), FAC('F19', 'UN7', 'School of Humanities and Social Sciences'),
  FAC('F20', 'UN8', 'Faculty of Engineering and Materials Science'), FAC('F21', 'UN8', 'Faculty of Applied Sciences and Arts'),
  FAC('F22', 'UN9', 'Faculty of Engineering'), FAC('F23', 'UN9', 'Faculty of Art and Design'),
  FAC('F24', 'UN1', 'Faculty of Computer Science and Engineering')
];
// Fictional names from the first prototype, replaced everywhere they appear.
const RENAME = [
  ['Horizon Private University (demo)', 'Alamein International University'],
  ['Sunrise Public University (demo)', 'Alamein International University'],
  ['Coastline Public University (demo)', 'Alamein International University'],
  ['Horizon Material Hub', 'AIU Material Hub'],
  ['Sunrise Material Hub', 'AIU Art & Design Store'],
  ['Coastline Material Hub', 'AIU Architecture Workshop Shelf'],
  ['Horizon campus', 'AIU campus'], ['Sunrise campus', 'AIU campus'], ['Coastline campus', 'AIU campus']
];

export const ART_CATEGORY = { id: 'art', name: 'Art & Paper', types: ['Paper', 'Canvas', 'Paint', 'Brushes & tools', 'Frames', 'Easels', 'Cardboard'] };

function artMaterials(ts, day) {
  const insp = n => ({ status: 'approved', checks: { visual: 'Good', structural: 'Sound', safety: false, contamination: false, suitability: 'High', electrical: false }, notes: '', by: 'U-0005', at: ts(n), log: [{ at: ts(n), by: 'U-0005', status: 'approved', note: '' }] });
  const photo = (id, by, lic) => ({ photos: [`assets/materials/${id.toLowerCase()}.jpg`], photoCredit: `Photo: ${by} · ${lic} · Wikimedia Commons` });
  const M = o => ({ length: null, width: null, height: null, weightKg: null, unitValue: null, intendedUse: '', createdBy: 'U-0002', createdAt: ts(-3), unit: 'pieces', owner: 'Faculty of Art & Design, AIU', source: 'faculty', prepCost: null, routes: [], inLibrary: null, eventId: 'EV-0003', boothId: 'BT-0004', condition: 'Good', location: 'Art & Design gallery, AIU campus', availableDate: day(4), inspection: insp(-2), ...o, locations: [{ at: ts(-3), place: o.location || 'Art & Design gallery, AIU campus' }], history: [{ at: ts(-3), by: 'U-0002', action: 'Declared and submitted for inspection' }, { at: ts(-2), by: 'U-0005', action: 'Inspection: Approved' }] });
  return [
    M({ id: 'RF-0015', name: 'Kraft paper rolls', category: 'art', type: 'Paper', unit: 'rolls', description: 'Brown kraft paper used to cover exhibition tables. Clean, one end slightly creased.', quantity: 6, weightKg: 4, unitValue: 180, handling: 'Store upright and dry.', ideas: ['Large sketches and life drawing', 'Pattern making', 'Model wrapping'], ...photo('RF-0015', 'Tangerineduel', 'CC BY-SA 4.0') }),
    M({ id: 'RF-0016', name: 'A4 paper reams', category: 'art', type: 'Paper', unit: 'reams', description: 'Unused A4 paper left over from event registration desks.', quantity: 10, weightKg: 2.4, unitValue: 260, handling: 'Keep sealed and dry.', ideas: ['Sketchbooks', 'Portfolio printing', 'Paper models'], ...photo('RF-0016', 'R. Henrik Nilsson', 'CC BY 4.0') }),
    M({ id: 'RF-0017', name: 'Painted canvas boards', category: 'art', type: 'Canvas', description: 'Primed boards from the graduation show backdrop. Can be sanded and re-primed.', quantity: 8, length: 100, width: 70, unitValue: 350, prepCost: 40, handling: 'Stack flat with card between boards.', ideas: ['Painting practice', 'Mixed-media panels', 'Exhibition backdrops'], ...photo('RF-0017', 'Vadim Cole', 'CC BY-SA 4.0') }),
    M({ id: 'RF-0018', name: 'Wooden table easels', category: 'art', type: 'Easels', description: 'Foldable beech table easels used to display artworks.', quantity: 5, unitValue: 450, handling: 'Fold before carrying.', ideas: ['Studio painting', 'Displaying final projects', 'Jury presentations'], ...photo('RF-0018', 'W.carter', 'CC BY 4.0') }),
    M({ id: 'RF-0019', name: 'Wooden picture frames', category: 'art', type: 'Frames', description: 'Gilded and plain frames from the exhibition, glass removed.', quantity: 14, unitValue: 220, handling: 'Wrap corners when stacking.', ideas: ['Framing final works', 'Mirror and collage projects', 'Display props'], ...photo('RF-0019', 'Michael Möller', 'CC BY-SA 3.0') }),
    M({ id: 'RF-0020', name: 'Half-used paint tubes', category: 'art', type: 'Paint', unit: 'sets', description: 'Acrylic and oil tubes left after live-painting sessions. Most are over half full.', quantity: 7, unitValue: 300, handling: 'Keep caps closed; store away from heat.', ideas: ['Painting coursework', 'Murals', 'Colour studies'], ...photo('RF-0020', 'gordonplant', 'CC BY 2.0') }),
    M({ id: 'RF-0021', name: 'Paint brush sets', category: 'art', type: 'Brushes & tools', unit: 'sets', description: 'Cleaned brush sets from the painting workshop, mixed sizes.', quantity: 9, unitValue: 150, handling: 'Store bristles up.', ideas: ['Painting classes', 'Model finishing', 'Workshop kits'], ...photo('RF-0021', 'Si Griffiths', 'CC BY-SA 3.0') }),
    M({ id: 'RF-0022', name: 'Corrugated cardboard sheets', category: 'art', type: 'Cardboard', unit: 'sheets', description: 'Large flattened sheets from artwork packaging.', quantity: 30, length: 120, width: 80, unitValue: 40, handling: 'Store flat and dry.', ideas: ['Architecture study models', 'Prototyping', 'Protective packing'], ...photo('RF-0022', 'Richard Wheeler (Zephyris)', 'CC BY-SA 3.0') })
  ];
}

export function migrate(d) {
  if (!d || !d.users) return false;
  d.migrations = d.migrations || {};
  let changed = false;
  const ts = n => { const x = new Date(); x.setDate(x.getDate() + n); return x.toISOString(); };
  const day = n => ts(n).slice(0, 10);

  if (!d.migrations.realUniversities) {
    let json = JSON.stringify(d);
    RENAME.forEach(([a, b]) => { json = json.split(a).join(b); });
    Object.keys(d).forEach(k => delete d[k]); Object.assign(d, JSON.parse(json));
    d.universities = UNIVERSITIES.map(u => ({ ...u }));
    d.faculties = (d.faculties || []).concat(NEW_FACULTIES.filter(f => !(d.faculties || []).some(x => x.id === f.id)));
    // Keep all sample activity at AIU so no real university is shown with events it never had.
    (d.libraries || []).forEach(l => { l.universityId = 'UN1'; });
    (d.events || []).forEach(e => { e.universityId = 'UN1'; });
    (d.sponsors || []).forEach(s => { s.universityId = 'UN1'; });
    const sampleFac = { F5: 'F2', F6: 'F1', F7: 'F2' };
    const demoIds = ['U-0001', 'U-0002', 'U-0003', 'U-0004', 'U-0005', 'U-0006', 'U-0007', 'U-0008', 'U-0009', 'U-0010', 'U-0011', 'U-0012'];
    d.users.forEach(u => { if (!demoIds.includes(u.id)) return; if (sampleFac[u.facultyId]) u.facultyId = sampleFac[u.facultyId]; if (u.universityId && u.universityId !== 'UN1') u.universityId = 'UN1'; });
    ['claims', 'projects', 'needs'].forEach(k => (d[k] || []).forEach(x => { if (demoIds.includes(x.userId) && sampleFac[x.facultyId]) x.facultyId = sampleFac[x.facultyId]; }));
    d.migrations.realUniversities = true; changed = true;
  }

  if (!d.migrations.artMaterials) {
    d.extraCategories = (d.extraCategories || []).filter(c => c.id !== 'art');
    if (!d.events.some(e => e.id === 'EV-0003')) d.events.push({ id: 'EV-0003', universityId: 'UN1', name: 'Art & Design Graduation Show 2026', organizerId: 'U-0002', orgName: 'Faculty of Art & Design, AIU', location: 'Art & Design gallery, AIU campus', start: day(2), end: day(3), description: 'Graduation exhibition of the Faculty of Art & Design.', status: 'planning', createdAt: ts(-5), agreement: { transfer: true, logo: true, at: ts(-5), by: 'U-0002' }, history: [{ at: ts(-5), by: 'U-0002', action: 'Event created' }] });
    if (!d.booths.some(b => b.id === 'BT-0004')) d.booths.push({ id: 'BT-0004', eventId: 'EV-0003', code: 'G1', dims: 'Gallery hall', description: 'Main gallery displays', owner: 'Faculty of Art & Design, AIU', photos: [], status: 'planned' });
    artMaterials(ts, day).forEach(m => { if (!d.materials.some(x => x.id === m.id)) d.materials.push(m); });
    d.counters = d.counters || {};
    d.counters.EV = Math.max(d.counters.EV || 0, 3); d.counters.BT = Math.max(d.counters.BT || 0, 4); d.counters.RF = Math.max(d.counters.RF || 0, 22);
    d.migrations.artMaterials = true; changed = true;
  }
  if (!d.migrations.realEvents) {
    // Real AIU events with a published source. They are over, so their leftovers sit in the Material Hub,
    // where students can still reserve them. Listed materials stay examples until organizers log real ones.
    const NOTE = ' Materials listed here are examples until the organizers log the real leftovers.';
    const REAL = {
      'EV-0001': { name: 'AIU Job Fair 2026 “Find Your Path”', orgName: 'University Center for Career Development (UCCD)', location: 'AIU campus', start: '2026-05-05', end: '2026-05-05', description: 'Second annual AIU Job Fair, 10am to 4pm, connecting students and graduates with employers.' + NOTE, source: 'https://ti.to/uccd-aiu/aiu-job-fair-2026' },
      'EV-0002': { name: 'AI Educathon 2026', orgName: 'Alamein International University', location: 'AIU campus', start: '2026-11-28', end: '2026-11-28', description: 'AIU competition for AI-based education solutions.' + NOTE, source: 'https://www.cairo24.com/2528474' },
      'EV-0003': { name: 'Faculty of Art & Design Graduation Projects Exhibition', orgName: 'Faculty of Art & Design, AIU', location: 'Art & Design gallery, AIU campus', start: '2026-06-01', end: '2026-06-30', description: 'Graduation projects of the Graphic Design & Branding and Interior Design programmes (June 2026).' + NOTE, source: 'https://www.dostor.org/5595358' }
    };
    (d.events || []).forEach(e => { const r = REAL[e.id]; if (r) Object.assign(e, r, { universityId: 'UN1', status: 'closed' }); });
    const since = '2026-12-01', until = '2027-03-31', at = new Date('2026-12-01T09:00:00Z').toISOString();
    let shelf = 0;
    (d.materials || []).forEach(m => {
      if (m.inLibrary || !['approved', 'restricted'].includes(m.inspection?.status)) return;
      if ((m.routes || []).some(r => r.route !== 'library')) return;
      const lib = m.category === 'art' ? 'LB-2' : 'LB-1', hub = lib === 'LB-2' ? 'AIU Art & Design Store' : 'AIU Material Hub';
      const code = 'T-' + 'ABCDEF'[Math.floor(shelf / 6)] + ((shelf % 6) + 1); shelf++;
      m.inLibrary = { libraryId: lib, since, until, stage: 'stored', shelf: code, receivedAt: at, receivedBy: 'U-0011' };
      m.location = `${hub}, ${code}`;
      m.availableDate = since;
      m.routes = (m.routes || []).concat([{ route: 'library', qty: m.quantity, at, by: 'U-0011', libraryId: lib, note: 'Collected after the event' }]);
      m.locations = (m.locations || []).concat([{ at, place: m.location }]);
      m.history = (m.history || []).concat([{ at, by: 'U-0011', action: `Received at ${hub} and stored at ${code}. Available to request.` }]);
    });
    d.migrations.realEvents = true; changed = true;
  }
  if (!d.migrations.moreEvents) {
    // More real events on the AIU campus, each with its published source. No materials are invented for them:
    // they appear once organizers log what was left.
    const E = (id, name, orgName, location, start, end, description, source) => ({ id, universityId: 'UN1', name, organizerId: 'U-0002', orgName, location, start, end, description, source, status: 'closed', createdAt: start + 'T08:00:00.000Z', agreement: null, history: [{ at: start + 'T08:00:00.000Z', by: 'U-0002', action: 'Event added from the AIU news page' }] });
    [
      E('EV-0004', 'Faculty of Engineering Applied Projects Showcase', 'Faculty of Engineering, AIU', 'AIU campus', '2026-06-15', '2026-06-15', 'Applied student projects that improve campus infrastructure and accessibility for students and people with disabilities (June 2026).', 'https://aiu.edu.eg/faculty-of-engineering-excels-with-innovative-applied-projects-supporting-aius-infrastructure-and-enhancing-accessibility-for-students-and-people-with-disabilities/'),
      E('EV-0005', 'Joint Meeting of the Councils of Private and National Universities', 'Alamein International University', 'AIU campus', '2026-08-16', '2026-08-16', 'Joint council meeting chaired by the Minister of Higher Education, hosted on the AIU campus.', 'https://aiu.edu.eg/aiu-hosts-joint-meeting-of-the-councils-of-private-and-national-universities-chaired-by-the-minister-of-higher-education/')
    ].forEach(e => { if (!d.events.some(x => x.id === e.id)) d.events.push(e); });
    d.counters.EV = Math.max(d.counters.EV || 0, 5);
    d.migrations.moreEvents = true; changed = true;
  }
  return changed;
}
