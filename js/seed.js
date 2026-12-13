/* DEMO DATA. Every name, company and number here is sample data for demonstration only. */
export function seed() {
  const day = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
  const ts = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString(); };
  const H = (by, action, n) => ({ at: ts(n), by, action });

  // Fictional demo universities: one private, two public
  const universities = [
    { id: 'UN1', name: 'Horizon Private University (demo)', type: 'private', city: 'Alexandria' },
    { id: 'UN2', name: 'Sunrise Public University (demo)', type: 'public', city: 'Cairo' },
    { id: 'UN3', name: 'Coastline Public University (demo)', type: 'public', city: 'Matrouh' }
  ];
  // One curated Material Library per university (proposal: 'the university gives a small storage area').
  // Capacity is in units on the shelves; holdDays is how long an unclaimed part waits before recycling or return.
  const libraries = [
    { id: 'LB-1', universityId: 'UN1', name: 'Horizon Material Hub', points: ['Main Hall loading bay', 'Engineering workshop door'], place: 'Workshop building, room 12, Horizon campus', capacity: 150, holdDays: 60, keeper: 'RE:FORM Operations', hours: 'Sun–Thu, 10:00–14:00' },
    { id: 'LB-2', universityId: 'UN2', name: 'Sunrise Material Hub', points: ['Central Courtyard store', 'Fine Arts entrance'], place: 'Fine Arts store, basement, Sunrise campus', capacity: 100, holdDays: 60, keeper: 'RE:FORM Operations', hours: 'Sun–Wed, 11:00–15:00' },
    { id: 'LB-3', universityId: 'UN3', name: 'Coastline Material Hub', points: ['Applied Arts workshop'], place: 'Applied Arts workshop, Coastline campus', capacity: 60, holdDays: 45, keeper: 'Faculty of Applied Arts', hours: 'Mon & Wed, 12:00–14:00' }
  ];
  // Recycling partners: the last route, only for parts nobody can reuse. Demo names, no contracts.
  const recyclers = [
    { id: 'RC-1', name: 'GreenCycle (demo recycler)', accepts: 'Foam board, paper, cardboard, plastics', status: 'Proposed partner: no contract yet', contact: 'Operations team' },
    { id: 'RC-2', name: 'MetalBack (demo recycler)', accepts: 'Steel and aluminium frames, fixings', status: 'Proposed partner: no contract yet', contact: 'Operations team' }
  ];
  // Sponsorship pipeline. Fictional demo prospects only: no sponsor has signed anything.
  const sponsors = [
    { id: 'SP-1', company: 'Demo Sponsor A (fictional)', pkg: 'challenge', amount: 100000, status: 'Proposed', universityId: 'UN1', note: 'Would fund Challenge 001 prizes and the tote workshop.' },
    { id: 'SP-2', company: 'Demo Sponsor B (fictional)', pkg: 'hub', amount: 150000, status: 'In discussion', universityId: 'UN1', note: 'Shelving, labels and a preparation bench for the Hub.' },
    { id: 'SP-3', company: 'Demo Sponsor C (fictional)', pkg: 'workshop', amount: 50000, status: 'Prospect', universityId: 'UN2', note: 'Two design-for-disassembly workshops.' }
  ];
  // Student privileges are proposals until the named department approves them.
  const privileges = [
    { id: 'PV-1', title: 'Priority booking for selected Hub materials', level: 'designer', owner: 'Material Hub (university)', status: 'Proposed: needs Hub policy approval' },
    { id: 'PV-2', title: 'Extra laser-cutting hours', level: 'designer', owner: 'Fabrication Lab', status: 'Proposed: needs Fabrication Lab approval' },
    { id: 'PV-3', title: 'Extra 3D-printing hours', level: 'ambassador', owner: 'Fabrication Lab', status: 'Proposed: needs Fabrication Lab approval' },
    { id: 'PV-4', title: 'Mentorship from a faculty member', level: 'ambassador', owner: 'Faculty coordinators', status: 'Proposed: needs faculty agreement' },
    { id: 'PV-5', title: 'Recognition at the annual sustainability day', level: 'ambassador', owner: 'Student Affairs', status: 'Proposed: needs Student Affairs approval' }
  ];  const faculties = [
    { id: 'F1', universityId: 'UN1', name: 'Faculty of Engineering', students: 1200 },
    { id: 'F2', universityId: 'UN1', name: 'Faculty of Art & Design', students: 650 },
    { id: 'F3', universityId: 'UN1', name: 'Faculty of Architecture', students: 480 },
    { id: 'F4', universityId: 'UN1', name: 'Faculty of Business', students: 900 },
    { id: 'F5', universityId: 'UN2', name: 'Faculty of Fine Arts', students: 700 },
    { id: 'F6', universityId: 'UN2', name: 'Faculty of Engineering', students: 1500 },
    { id: 'F7', universityId: 'UN3', name: 'Faculty of Applied Arts', students: 400 }
  ];
  const users = [
    { id: 'U-0001', name: 'Dr. Hana Adel', email: 'admin@demo.reform', password: 'demo1234', role: 'admin', facultyId: null, org: 'University administration', active: true },
    { id: 'U-0002', name: 'Omar Nabil', email: 'organizer@demo.reform', password: 'demo1234', role: 'organizer', facultyId: null, org: 'Delta Expo Builders (demo company)', active: true },
    { id: 'U-0003', name: 'Dr. Mona Farid', email: 'faculty@demo.reform', password: 'demo1234', role: 'faculty', facultyId: 'F1', active: true },
    { id: 'U-0004', name: 'Youssef Ali', email: 'student@demo.reform', password: 'demo1234', role: 'student', facultyId: 'F2', studentId: '20230145', active: true },
    { id: 'U-0005', name: 'Sara Kamal', email: 'ops@demo.reform', password: 'demo1234', role: 'ops', facultyId: null, org: 'RE:FORM Operations', active: true },
    { id: 'U-0006', name: 'Laila Samir', email: 'student2@demo.reform', password: 'demo1234', role: 'student', facultyId: 'F3', studentId: '20230388', active: true },
    { id: 'U-0007', name: 'Dr. Karim Fouad', email: 'faculty2@demo.reform', password: 'demo1234', role: 'faculty', facultyId: 'F2', active: true },
    { id: 'U-0008', name: 'Dr. Amr Saleh', email: 'admin.public@demo.reform', password: 'demo1234', role: 'admin', facultyId: null, universityId: 'UN2', org: 'University administration', active: true },
    { id: 'U-0009', name: 'Dr. Nadia Hamed', email: 'faculty.public@demo.reform', password: 'demo1234', role: 'faculty', facultyId: 'F5', active: true },
    { id: 'U-0010', name: 'Mariam Adel', email: 'student.public@demo.reform', password: 'demo1234', role: 'student', facultyId: 'F6', studentId: '20241207', active: true },
    { id: 'U-0011', name: 'Nour Hassan', email: 'hub@demo.reform', password: 'demo1234', role: 'hub', facultyId: null, universityId: 'UN1', org: 'Horizon Material Hub', active: true },
    { id: 'U-0012', name: 'Heba Mostafa', email: 'reporter@demo.reform', password: 'demo1234', role: 'reporter', facultyId: null, universityId: 'UN1', org: 'Sustainability Office', active: true }
  ];
  users.forEach(u => { if (!u.universityId && u.facultyId) u.universityId = faculties.find(f => f.id === u.facultyId).universityId; });
  users[0].universityId = 'UN1';
  const events = [
    { id: 'EV-0001', universityId: 'UN1', name: 'Career Fair 2026', organizerId: 'U-0002', orgName: 'Delta Expo Builders (demo company)', location: 'Main Hall, Horizon campus', start: day(6), end: day(7), description: 'Annual career fair with 24 company booths. Pilot event for RE:FORM.', status: 'planning', createdAt: ts(-10), agreement: { transfer: true, logo: true, at: ts(-10), by: 'U-0002' }, history: [H('U-0002', 'Event created', -10), H('U-0002', 'Booth agreement accepted: declared parts pass to the host university at teardown', -10)] },
    { id: 'EV-0002', universityId: 'UN2', name: 'Open Day 2026', organizerId: 'U-0002', orgName: 'Delta Expo Builders (demo company)', location: 'Central Courtyard, Sunrise campus', start: day(-40), end: day(-39), description: 'Earlier demo event, already closed.', status: 'closed', createdAt: ts(-60), agreement: { transfer: true, logo: false, at: ts(-60), by: 'U-0002' }, history: [H('U-0002', 'Event created', -60), H('U-0005', 'Event closed', -30)] }
  ];
  const booths = [
    { id: 'BT-0001', eventId: 'EV-0001', code: 'B4', dims: '6 × 3 m', description: 'Corner booth with backdrop, counter and display wall', owner: 'Delta Expo Builders (demo company)', photos: [], status: 'planned' },
    { id: 'BT-0002', eventId: 'EV-0001', code: 'B5', dims: '3 × 3 m', description: 'Standard shell booth', owner: 'Delta Expo Builders (demo company)', photos: [], status: 'planned' },
    { id: 'BT-0003', eventId: 'EV-0002', code: 'A1', dims: '4 × 3 m', description: 'Information stand', owner: 'Delta Expo Builders (demo company)', photos: [], status: 'closed' }
  ];
  const insp = (status, by, n, notes, checks) => ({ status, checks: checks || (status === 'pending' ? null : { visual: 'Good', structural: 'Sound', safety: false, contamination: false, suitability: 'High', electrical: false }), notes: notes || '', by: status === 'pending' ? null : by, at: status === 'pending' ? null : ts(n), log: status === 'pending' ? [] : [{ at: ts(n), by, status, note: notes || '' }] });
  const M = (o) => ({ length: null, width: null, height: null, weightKg: null, unitValue: null, intendedUse: '', photos: [], createdBy: 'U-0002', createdAt: ts(-8), unit: 'pieces', owner: 'Delta Expo Builders (demo company)', source: 'company', prepCost: null, routes: [], inLibrary: null, ...o, locations: [{ at: ts(-8), place: o.location }], history: o.history || [H('U-0002', 'Declared and submitted for inspection', -8)] });
  const materials = [
    M({ id: 'RF-0001', name: 'Vinyl backdrop banner', category: 'exhibition', type: 'Backdrops', description: 'Printed PVC backdrop, 3.0 × 2.4 m each. Reusable as banner modules for totes or covers.', eventId: 'EV-0001', boothId: 'BT-0001', length: 300, width: 240, quantity: 4, weightKg: 4.3, condition: 'Good', location: 'Main Hall, booth B4', availableDate: day(7), unitValue: 2200, inspection: insp('approved', 'U-0005', -6, 'Clean, no tears. Not for food contact.') }),
    M({ id: 'RF-0002', name: 'MDF wall panels', category: 'wood', type: 'MDF', description: 'Laminated MDF panels, 18 mm, from the booth display wall.', eventId: 'EV-0001', boothId: 'BT-0001', length: 120, width: 60, height: 1.8, quantity: 12, weightKg: 9.5, condition: 'Good', location: 'Main Hall, booth B4', availableDate: day(7), unitValue: 650, inspection: insp('approved', 'U-0005', -6, 'Minor edge wear only.') }),
    M({ id: 'RF-0003', name: 'Aluminium truss frames', category: 'metal', type: 'Metal frames', description: 'Bolt-together aluminium truss sections, 2 m.', eventId: 'EV-0001', boothId: 'BT-0001', length: 200, width: 29, height: 29, quantity: 4, weightKg: 6, condition: 'Like new', location: 'Main Hall, booth B4', availableDate: day(7), unitValue: 2400, inspection: insp('approved', 'U-0005', -6, '') }),
    M({ id: 'RF-0004', name: 'Acrylic display boxes', category: 'plastic', type: 'Display components', description: 'Clear 5 mm acrylic cases, 30 × 30 × 40 cm.', eventId: 'EV-0001', boothId: 'BT-0001', length: 30, width: 30, height: 40, quantity: 6, condition: 'Good', location: 'Main Hall, booth B4', availableDate: day(7), unitValue: 600, inspection: insp('approved', 'U-0005', -5, 'Minor scratches.') }),
    M({ id: 'RF-0005', name: 'Event carpet tiles', category: 'textile', type: 'Carpets', description: 'Nylon carpet tiles, 50 × 50 cm, 96 tiles.', eventId: 'EV-0001', boothId: 'BT-0001', length: 50, width: 50, quantity: 96, condition: 'Fair', location: 'Main Hall, booth B4', availableDate: day(7), unitValue: 50, inspection: insp('restricted', 'U-0005', -5, 'Indoor use only after cleaning. Not for kids areas until washed.', { visual: 'Acceptable', structural: 'Sound', safety: false, contamination: false, suitability: 'Medium', electrical: false }) }),
    M({ id: 'RF-0006', name: 'LED light bars', category: 'electrical', type: 'Approved lighting components', description: 'Aluminium LED bars, 1 m, 220 V.', eventId: 'EV-0001', boothId: 'BT-0001', quantity: 8, condition: 'Good', location: 'Main Hall, booth B4', availableDate: day(7), unitValue: 500, inspection: insp('pending') }),
    M({ id: 'RF-0007', name: 'MDF reception counter', category: 'furniture', type: 'Counters', description: 'Laminated reception counter, 180 × 60 × 110 cm.', eventId: 'EV-0001', boothId: 'BT-0001', length: 180, width: 60, height: 110, quantity: 2, weightKg: 42, condition: 'Good', location: 'Main Hall, booth B4', availableDate: day(7), unitValue: 6100, inspection: insp('approved', 'U-0005', -4, '') }),
    M({ id: 'RF-0008', name: 'Plywood shelving units', category: 'furniture', type: 'Shelves', description: 'Birch plywood shelving, 120 × 40 × 180 cm.', eventId: 'EV-0001', boothId: 'BT-0002', length: 120, width: 40, height: 180, quantity: 3, weightKg: 18, condition: 'Like new', location: 'Main Hall, booth B5', availableDate: day(7), unitValue: 2500, inspection: insp('approved', 'U-0005', -4, '') }),
    M({ id: 'RF-0009', name: 'Corrugated packaging boxes', category: 'packaging', type: 'Boxes', description: 'Double-wall boxes used to ship booth parts.', eventId: 'EV-0001', boothId: 'BT-0002', length: 60, width: 40, height: 40, quantity: 15, condition: 'Good', location: 'Main Hall, booth B5', availableDate: day(7), unitValue: 40, inspection: insp('review', 'U-0005', -2, 'Inspection started') }),
    M({ id: 'RF-0010', name: 'Fabric table covers', category: 'textile', type: 'Fabric', description: 'Stretch polyester covers for 1.8 m tables.', eventId: 'EV-0002', boothId: 'BT-0003', quantity: 10, weightKg: 0.4, condition: 'Good', location: 'Student Activities store', availableDate: day(-38), unitValue: 150, createdAt: ts(-50), inspection: insp('approved', 'U-0005', -45, ''),
      history: [H('U-0002', 'Declared and submitted for inspection', -50), H('U-0005', 'Inspection: Approved', -45)] }),
    M({ id: 'RF-0011', name: 'Foam-board signs', category: 'exhibition', type: 'Signage', description: 'Printed foam boards, 70 × 100 cm.', eventId: 'EV-0002', boothId: 'BT-0003', length: 100, width: 70, quantity: 8, weightKg: 0.5, condition: 'Fair', location: 'Architecture studio', availableDate: day(-38), unitValue: 120, createdAt: ts(-50), inspection: insp('approved', 'U-0005', -45, 'Printed one side.'),
      history: [H('U-0002', 'Declared and submitted for inspection', -50), H('U-0005', 'Inspection: Approved', -45)] })
  ];
  // Real photos stored with the site (Wikimedia Commons, free licences; see assets/materials/credits.json)
  const px = (id, by, lic) => [`assets/materials/${id.toLowerCase()}.jpg`, `Photo: ${by} · ${lic} · Wikimedia Commons`];
  const PHOTO = { 'RF-0001': ['Largus', 'Public domain'], 'RF-0002': ['Downtowngal', 'CC BY-SA 4.0'], 'RF-0003': ['Acabashi', 'CC BY-SA 4.0'], 'RF-0004': ['Suyash.dwivedi', 'CC BY-SA 4.0'], 'RF-0005': ['Björn Bornhöft', 'GFDL'], 'RF-0006': ['Rintojiang', 'CC BY 3.0'], 'RF-0007': ['Andy Li', 'CC0'], 'RF-0008': ['Rotor DB', 'CC BY-SA 3.0'], 'RF-0009': ['Lordcolus', 'CC BY 2.0'], 'RF-0010': ['Radek Bartoš', 'CC BY-SA 3.0'], 'RF-0011': ['Helene.3160', 'CC BY-SA 4.0'], 'RF-0013': ['Pangalau', 'CC BY-SA 4.0'], 'RF-0014': ['Nino Barbieri', 'CC BY 2.5'] };
  const EXTRA = {
    'RF-0001': [40987443, 'Roll, do not fold. Keep away from heat.', ['Tote bags from 0.40 m² modules', 'Weather covers for outdoor equipment', 'Studio aprons']],
    'RF-0002': [27728636, 'Store flat and dry. Two people per panel.', ['Workshop benches and jigs', 'Exhibition plinths', 'Model bases for studios']],
    'RF-0003': [12787862, 'Keep bolts and connectors with each section.', ['Robotics test rigs', 'Graduation-show frames', 'Lighting rigs for events']],
    'RF-0004': [8015530, 'Protect surfaces with film; scratches easily.', ['Display cases for lab specimens', 'Model covers for juries', 'Library showcases']],
    'RF-0005': [7774245, 'Vacuum and wash before indoor reuse.', ['Practice mats for clubs', 'Quiet-zone flooring', 'Kids corners at open days']],
    'RF-0006': [976862, 'Electrical: qualified test required before reuse.', ['Photo studio lighting', 'Exhibition lighting', 'Workbench lights']],
    'RF-0007': [40987444, 'Heavy: move with a trolley. Keep laminate dry.', ['Help desk for student services', 'Club recruitment stand', 'Reception for open days']],
    'RF-0008': [7479035, 'Disassemble shelves before transport.', ['Material library racks', 'Club storage', 'Book-swap station']],
    'RF-0009': [4554242, 'Flat-pack and keep dry.', ['Dorm move-out boxes', 'Cardboard modelling class', 'Archive storage']],
    'RF-0010': [236748, 'Wash at 30°C before reuse.', ['Club fair table covers', 'Theatre costumes', 'Dust covers for machines']],
    'RF-0011': [6373306, 'Printed on one side; clean back side usable.', ['Architecture study models', 'Pin-up boards for crits', 'Wayfinding prototypes']]
  };
  // Open Day 2026 (closed): one part waiting in the library, one sent to a recycler, one still to route.
  materials.push(
    M({ id: 'RF-0012', name: 'Wooden display plinths', category: 'furniture', type: 'Display units', source: 'uniEvent', owner: 'Sunrise Public University (demo)', description: 'Painted plywood plinths, 40 × 40 × 90 cm, from the Open Day exhibition.', eventId: 'EV-0002', boothId: 'BT-0003', length: 40, width: 40, height: 90, quantity: 6, weightKg: 7, condition: 'Good', location: 'Sunrise Material Hub, T-B2', availableDate: day(-38), unitValue: 400, prepCost: 50, createdAt: ts(-50), inspection: insp('approved', 'U-0005', -45),
      inLibrary: { libraryId: 'LB-2', since: day(-30), until: day(30), stage: 'stored', shelf: 'T-B2', receivedAt: ts(-29), receivedBy: 'U-0005' }, routes: [{ route: 'library', qty: 6, at: ts(-30), by: 'U-0005', libraryId: 'LB-2', note: 'Unclaimed at teardown' }],
      history: [H('U-0002', 'Declared and submitted for inspection', -50), H('U-0005', 'Inspection: Approved', -45), H('U-0005', '6 pieces sent to Sunrise Material Hub (in transit). Claimable once shelved.', -30), H('U-0005', 'Received at Sunrise Material Hub and stored at T-B2. Available to request.', -29)] }),
    M({ id: 'RF-0013', name: 'Glued foam-core panels', category: 'exhibition', type: 'Exhibition walls', description: 'Foam-core wall panels with permanent adhesive and vinyl wrap.', eventId: 'EV-0002', boothId: 'BT-0003', length: 200, width: 100, quantity: 5, weightKg: 2.4, condition: 'Poor', location: 'Recycler: GreenCycle (demo recycler)', availableDate: day(-38), createdAt: ts(-50),
      inspection: insp('rejected', 'U-0005', -45, 'Permanent adhesive and wrap: not safe to cut in studios.', { visual: 'Poor', structural: 'Minor issues', safety: false, contamination: true, suitability: 'Low', electrical: false }),
      routes: [{ route: 'recycler', qty: 5, kg: 12, recycler: 'GreenCycle (demo recycler)', at: ts(-36), by: 'U-0005', note: 'Weighed at pickup' }],
      history: [H('U-0002', 'Declared and submitted for inspection', -50), H('U-0005', 'Inspection: Rejected (Permanent adhesive and wrap: not safe to cut in studios.)', -45), H('U-0005', '5 pieces (12 kg) sent to approved recycler GreenCycle (demo recycler)', -36)] }),
    M({ id: 'RF-0014', name: 'Plastic storage crates', category: 'packaging', type: 'Protective packaging', source: 'facilities', owner: 'Sunrise Public University (demo)', description: 'Stackable polypropylene crates used to move stand parts.', eventId: 'EV-0002', boothId: 'BT-0003', length: 60, width: 40, height: 30, quantity: 9, weightKg: 1.8, condition: 'Good', location: 'Central Courtyard, Sunrise campus', availableDate: day(-38), unitValue: 180, prepCost: 10, createdAt: ts(-50), inspection: insp('approved', 'U-0005', -45),
      history: [H('U-0002', 'Declared and submitted for inspection', -50), H('U-0005', 'Inspection: Approved', -45)] })
  );
  materials.find(m => m.id === 'RF-0010').prepCost = 20;
  materials.forEach(m => { const x = EXTRA[m.id], p = PHOTO[m.id]; if (p) { const [src, credit] = px(m.id, p[0], p[1]); m.photos = [src]; m.photoCredit = credit; } if (x) { m.handling = x[1]; m.ideas = x[2]; } });
  const CH = (id, materialId, userId, qty, status, facultyId, use, extra) => ({ id, materialId, userId, qty, intendedUse: use, facultyId, projectName: extra.projectName || '', preferredDate: extra.preferredDate || day(8), status, deadline: extra.deadline || null, backupUserId: null, createdAt: extra.createdAt || ts(-3), handover: extra.handover || null, history: extra.history, pickup: extra.pickup || 'hub', points: extra.points || 0 });
  const claims = [
    CH('CL-0001', 'RF-0004', 'U-0006', 2, 'approved', 'F3', 'Model cases for the architecture studio final review.', { deadline: day(10), pickup: 'hub', points: 40, history: [{ at: ts(-3), by: 'U-0006', status: 'approved', note: 'Reserved 2 pieces for 40 Points (Hub Pickup)' }] }),
    CH('CL-0002', 'RF-0008', 'U-0007', 2, 'approved', 'F2', 'Storage for the Art & Design material library.', { deadline: day(10), pickup: 'direct', points: 80, history: [{ at: ts(-4), by: 'U-0007', status: 'approved', note: 'Reserved 2 pieces for 80 Points (Direct Handover)' }] }),
    CH('CL-0003', 'RF-0010', 'U-0010', 10, 'completed', 'F6', 'Table covers for the student clubs fair.', { createdAt: ts(-42), deadline: day(-35), handover: { at: ts(-37), by: 'U-0005', receivedBy: 'Mariam Adel', newLocation: 'Student Activities store' },
      history: [{ at: ts(-42), by: 'U-0010', status: 'pending', note: 'Claim submitted for 10 pieces' }, { at: ts(-41), by: 'U-0005', status: 'approved', note: 'Approved' }, { at: ts(-38), by: 'U-0005', status: 'ready', note: 'Ready for collection' }, { at: ts(-37), by: 'U-0005', status: 'collected', note: 'Handed over to Mariam Adel' }, { at: ts(-30), by: 'U-0005', status: 'completed', note: 'Second life verified in project PR-0001' }] }),
    CH('CL-0004', 'RF-0011', 'U-0006', 8, 'completed', 'F3', 'Study models for the first-year studio.', { createdAt: ts(-42), deadline: day(-35), handover: { at: ts(-37), by: 'U-0005', receivedBy: 'Laila Samir', newLocation: 'Architecture studio' },
      history: [{ at: ts(-42), by: 'U-0006', status: 'pending', note: 'Claim submitted for 8 pieces' }, { at: ts(-41), by: 'U-0005', status: 'approved', note: 'Approved' }, { at: ts(-38), by: 'U-0005', status: 'ready', note: 'Ready for collection' }, { at: ts(-37), by: 'U-0005', status: 'collected', note: 'Handed over to Laila Samir' }, { at: ts(-29), by: 'U-0005', status: 'completed', note: 'Second life verified in project PR-0002' }] })
  ];
  const projects = [
    { id: 'PR-0001', title: 'Club fair table dressing', description: 'Covers reused for twelve student club tables at the activities fair, replacing a planned purchase.', transformation: 'Washed and resized two covers to fit 1.5 m tables.', claimIds: ['CL-0003'], materialIds: ['RF-0010'], userId: 'U-0010', facultyId: 'F6', challengeId: null, images: ['assets/materials/rf-0010.jpg'], status: 'verified', verifiedBy: 'U-0005', verifiedAt: ts(-30), verifiedSaving: 1500, evidence: 'Student Activities purchase request cancelled (demo reference)', createdAt: ts(-33), history: [{ at: ts(-33), by: 'U-0010', action: 'Submitted for verification' }, { at: ts(-30), by: 'U-0005', action: 'Second life verified, verified saving EGP 1500' }] },
    { id: 'PR-0002', title: 'Foam-board study models', description: 'First-year architecture students built massing models from the clean back side of the signs.', transformation: 'Cut into 2 mm-precision model parts with a laser cutter.', claimIds: ['CL-0004'], materialIds: ['RF-0011'], userId: 'U-0006', facultyId: 'F3', challengeId: null, images: ['assets/materials/rf-0011.jpg'], status: 'verified', verifiedBy: 'U-0005', verifiedAt: ts(-29), verifiedSaving: null, evidence: '', createdAt: ts(-32), history: [{ at: ts(-32), by: 'U-0006', action: 'Submitted for verification' }, { at: ts(-29), by: 'U-0005', action: 'Second life verified' }] }
  ];
  const needs = [
    { id: 'ND-0001', userId: 'U-0003', facultyId: 'F1', category: 'wood', type: 'MDF', qty: 10, minLength: 100, minWidth: null, minCondition: 'Fair', location: 'Main Hall', neededBy: day(14), use: 'Test rigs for the robotics lab', status: 'open', createdAt: ts(-5) },
    { id: 'ND-0002', userId: 'U-0003', facultyId: 'F1', category: 'metal', type: 'Metal frames', qty: 4, minLength: null, minWidth: null, minCondition: 'Good', location: '', neededBy: day(20), use: 'Frames for the senior project exhibition', status: 'open', createdAt: ts(-5) },
    { id: 'ND-0003', userId: 'U-0007', facultyId: 'F2', category: 'furniture', type: 'Counters', qty: 2, minLength: null, minWidth: null, minCondition: 'Good', location: '', neededBy: day(21), use: 'Reception desks for the graduation show', status: 'open', createdAt: ts(-4) }
  ];
  const challenges = [
    { id: 'CH-0001', title: 'Give the banner a second life', type: 'Design', brief: 'Turn the 4 vinyl backdrop banners from Career Fair 2026 (28.8 m²) into 72 numbered totes, one per 50 × 80 cm module of the planned cut grid (about 61 without a plan). Every tote has a named user before teardown. New material must stay at 20% or less.', materialIds: ['RF-0001'], deadline: day(21), reward: 'Showcase at the graduation exhibition (certificate pending official approval)', participants: ['U-0004'], createdBy: 'U-0005' },
    { id: 'CH-0002', title: 'Truss to test rig', type: 'Engineering', brief: 'Design a modular test rig for the robotics lab from aluminium truss frames, with drawings and a load test.', materialIds: ['RF-0003'], deadline: day(28), reward: 'Mentorship from engineering faculty', participants: [], createdBy: 'U-0005' },
    { id: 'CH-0003', title: 'Zero-new-material reading corner', type: 'Interdisciplinary', brief: 'Design a library reading corner using only carpet tiles, shelving and display boxes declared in RE:FORM.', materialIds: ['RF-0005', 'RF-0008', 'RF-0004'], deadline: day(35), reward: 'Portfolio feature on the RE:FORM site', participants: [], createdBy: 'U-0005' }
  ];
  const workshops = [
    { id: 'WS-0001', title: 'Design for disassembly', date: day(9), place: 'Art & Design studio 2', capacity: 25, attendees: ['U-0004'], status: 'upcoming', host: 'RE:FORM Operations' },
    { id: 'WS-0002', title: 'Safe reuse of electrical components', date: day(12), place: 'Engineering lab 1', capacity: 15, attendees: [], status: 'upcoming', host: 'Faculty of Engineering' },
    { id: 'WS-0003', title: 'From signage to study models', date: day(-34), place: 'Architecture studio', capacity: 20, attendees: ['U-0006'], status: 'completed', host: 'Faculty of Architecture' }
  ];
  const opportunities = [
    { id: 'OP-1', kind: 'Mentorship', title: 'Faculty mentorship for challenge teams', status: 'Available', note: 'Offered by participating faculty for each challenge.' },
    { id: 'OP-2', kind: 'Portfolio', title: 'Project showcase page', status: 'Available', note: 'Verified projects can be featured on the RE:FORM site.' },
    { id: 'OP-3', kind: 'Showcase', title: 'Graduation exhibition corner', status: 'Proposed', note: 'Subject to the event organizer’s approval.' },
    { id: 'OP-4', kind: 'Certificate', title: 'Certificate of participation', status: 'Pending official approval', note: 'Only issued once the university approves it.' },
    { id: 'OP-5', kind: 'Paid production', title: 'Paid production of approved products', status: 'Not confirmed', note: 'Only offered when funding and payment terms are confirmed in writing.' }
  ];
  const notifications = [
    { id: 'N-0001', userId: 'U-0005', type: 'material', text: 'New material to inspect: LED light bars (RF-0006)', link: '#/materials/RF-0006', read: false, at: ts(-1) },
    { id: 'N-0002', userId: 'U-0005', type: 'claim', text: 'Claim submitted: 2 pieces of Acrylic display boxes', link: '#/claims/CL-0001', read: false, at: ts(-3) },
    { id: 'N-0003', userId: 'U-0003', type: 'match', text: 'New matching material for your request: MDF wall panels', link: '#/materials/RF-0002', read: false, at: ts(-6) },
    { id: 'N-0004', userId: 'U-0004', type: 'challenge', text: 'You joined: Give the banner a second life', link: '#/lab/challenges', read: true, at: ts(-2) },
    { id: 'N-0005', userId: 'U-0007', type: 'claim', text: 'Claim approved: Plywood shelving units', link: '#/claims/CL-0002', read: false, at: ts(-3) },
    { id: 'N-0006', userId: 'U-0002', type: 'material', text: 'MDF wall panels (RF-0002): Approved', link: '#/materials/RF-0002', read: false, at: ts(-6) },
    { id: 'N-0007', userId: 'U-0001', type: 'event', text: 'New event planned: Career Fair 2026', link: '#/events/EV-0001', read: false, at: ts(-10) }
  ];
  return {
    version: 7, createdAt: new Date().toISOString(), counters: { U: 12, EV: 2, BT: 3, RF: 14, CL: 4, ND: 3, PR: 2, CH: 3, N: 7 },
    universities, libraries, recyclers, sponsors, privileges, faculties, users, events, booths, materials, claims, projects, needs, challenges, workshops, opportunities, notifications, audit: [], extraTypes: {}, reminded: []
  };
}
