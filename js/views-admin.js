/* Dashboards, impact, notifications, profile, administration, business overview */
import * as DB from './db.js';
import { esc, $, $$, fmtDate, fmtTime, fmtNum, ago, today, inspBadge, claimBadge, eventBadge, lifeBadge, modal, confirmBox, result, toast, options, empty, download } from './ui.js';
import { card } from './views-materials.js';
import { engagementCard } from './views-growth.js';
import * as FIN from './finance.js';

const kpi = (l, v, s, target) => `<div class="kpi ${target ? 'target' : ''}"><div class="l">${esc(l)}</div><div class="v">${v}</div>${s ? `<div class="s">${s}</div>` : ''}</div>`;
const go = el => $$('[data-go]', el).forEach(r => r.addEventListener('click', e => { if (!e.target.closest('a,button')) location.hash = r.dataset.go; }));
const listCard = (title, items, emptyText, action) => `<div class="card"><div class="card-h"><h3>${esc(title)}</h3>${action || ''}</div>${items.length ? items.join('') : `<div class="card-b small muted">${esc(emptyText)}</div>`}</div>`;
const li = (href, main, sub, right) => `<a class="rowlink" href="${href}"><span class="m"><b>${main}</b>${sub ? `<span>${sub}</span>` : ''}</span>${right || ''}</a>`;
// A "next action" tile: number first, what it is, what to do. `hot` marks work that is waiting on this user.
const todo = (href, n, t, d, tone) => `<a href="${href}" class="${tone ?? (n ? 'hot' : 'zero')}"><span class="n">${n}</span><span class="t">${esc(t)}</span><span class="d">${esc(d)}</span></a>`;
const todos = tiles => `<h2 class="section-title">What needs you now</h2><div class="todo">${tiles.join('')}</div>`;
const glance = cells => `<h2 class="section-title">At a glance</h2><div class="kpis">${cells.join('')}</div>`;
const claimLine = c => `${c.qty} × ${esc(DB.material(c.materialId)?.name)}`;

// ---------- dashboards ----------
export function dashboard(ctx) {
  const u = ctx.u, d = DB.data();
  const un = DB.university(u.universityId);
  const intro = { admin: 'University-wide view of events, materials, reuse and reporting.', organizer: 'Declare your booth parts before setup, so their next users are found in time.', faculty: 'Post what your faculty needs and claim matching materials before teardown.', student: 'Find materials for your projects, claim them, and record what they become.', ops: 'Inspect, approve, coordinate collection and verify every second life.', hub: 'Receive, shelve, prepare and hand over parts at the Material Hub.', reporter: 'Follow verified indicators and prepare the university’s sustainability reports.' }[u.role] || '';
  const hi = `<div class="page-h"><div><div class="dash-ctx"><span>${esc(DB.ROLES[u.role].label)}</span>${u.studentId ? `<span aria-hidden="true">·</span><span class="mono">ID ${esc(u.studentId)}</span>` : ''}${un ? `<span aria-hidden="true">·</span><span>${esc(un.name)}</span><span class="badge ${un.type === 'public' ? 'b-blue' : 'b-gray'}">${esc(DB.UNI_TYPE[un.type])}</span>` : ''}</div><h1 class="wide">Welcome, ${esc(u.name.split(' ').slice(0, 2).join(' '))}</h1><p>${intro}</p></div>`;
  let head = '', body = '';
  if (u.role === 'admin') {
    const I = DB.impact({ universityId: u.universityId });
    const myEvents = d.events.filter(e => e.universityId === u.universityId);
    const inUni = c => DB.event(DB.material(c.materialId)?.eventId)?.universityId === u.universityId;
    const myPending = d.claims.filter(c => c.status === 'pending' && inUni(c));
    const live = myEvents.filter(e => ['setup', 'live', 'teardown'].includes(e.status));
    const unclaimed = d.materials.filter(m => DB.isClaimable(m) && DB.event(m.eventId)?.universityId === u.universityId && !d.claims.some(c => c.materialId === m.id && !['rejected', 'cancelled'].includes(c.status)));
    head = '<div class="actions"><a class="btn btn-secondary" href="#/impact">Impact report</a><a class="btn btn-primary" href="#/claims/manage">Manage claims</a></div>';
    body = todos([
      todo('#/claims/manage', myPending.length, 'Claims waiting for approval', 'Approve or reject requests from faculties.'),
      todo('#/events', live.length, 'Events in progress', 'Setup, live or teardown at your university.'),
      todo('#/marketplace?uni=' + u.universityId, unclaimed.length, 'Approved but not yet claimed', 'Share these with faculties before teardown.'),
      (() => { const lib = DB.libraryOf(u.universityId); const used = lib ? DB.libraryUse(lib) : 0; return todo('#/library', lib ? used + '/' + lib.capacity : '—', 'Material Library', lib ? `Units on the shelves at ${lib.name}.` : 'No library set up yet.', ''); })(),
    ]) + `<div class="dash-sec">${glance([kpi('Materials declared', I.declaredItems, `${fmtNum(I.declaredQty)} units in total`), kpi('Approved for reuse', I.approvedItems, 'after human inspection'), kpi('Units claimed', fmtNum(I.claimedQty), 'active and completed claims'), kpi('Units with verified second life', fmtNum(I.reusedQty), 'counted only after verification')])}
      <p class="small muted" style="margin-top:8px">Your university only. Other universities on RE:FORM have their own admins.</p></div>
      <div class="dash-sec"><h2 class="section-title">Proposed pilot targets</h2><div class="kpis">${kpi('Target: materials declared', 100, 'goal, not a result', 1)}${kpi('Target: pre-event claims', 60, 'goal, not a result', 1)}${kpi('Target: second-life transfers', 48, 'goal, not a result', 1)}${kpi('Faculties participating', I.faculties, 'actual, from claims')}</div></div>
      <div class="grid-2 dash-sec">
        ${listCard('Waiting for approval', myPending.map(c => li('#/claims/' + c.id, claimLine(c), `${esc(DB.user(c.userId)?.name)} · ${esc(DB.faculty(c.facultyId)?.name)}`, claimBadge(c.status))), 'Nothing waiting.', '<a class="btn btn-ghost btn-sm" href="#/claims/manage">Manage</a>')}
        ${listCard('Events at your university', myEvents.map(e => li('#/events/' + e.id, esc(e.name), `${fmtDate(e.start)} · ${esc(e.location)}`, eventBadge(e.status))), 'No events yet.', '<a class="btn btn-ghost btn-sm" href="#/events">All events</a>')}
      </div>`;
  } else if (u.role === 'organizer') {
    const evs = d.events.filter(e => e.organizerId === u.id), ids = evs.map(e => e.id);
    const mats = d.materials.filter(m => ids.includes(m.eventId));
    const cls = d.claims.filter(c => mats.some(m => m.id === c.materialId) && !['rejected', 'cancelled'].includes(c.status));
    const waiting = mats.filter(m => ['pending', 'review'].includes(m.inspection.status));
    const unclaimed = mats.filter(m => DB.isClaimable(m) && !cls.some(c => c.materialId === m.id));
    const handover = cls.filter(c => ['approved', 'ready'].includes(c.status));
    head = '<div class="actions"><a class="btn btn-secondary" href="#/events/new">Create event</a><a class="btn btn-primary" href="#/materials/new">Declare material</a></div>';
    body = todos([
      todo('#/materials/new', '+', 'Declare booth parts', 'Add every reusable part before setup day.', ''),
      todo('#/marketplace', unclaimed.length, 'Approved but not yet claimed', 'These still need a named next user.'),
      todo('#/events', handover.length, 'Handovers coming up', 'Claims to hand over at teardown.'),
      todo('#/events', waiting.length, 'Waiting for inspection', 'Operations will inspect these. Nothing for you to do.', 'zero'),
    ]) + `<div class="dash-sec">${glance([kpi('Your events', evs.length), kpi('Materials declared', mats.length, `${waiting.length} waiting for inspection`), kpi('Claimed', cls.length, 'claims on your materials'), kpi('Handed over', cls.filter(c => ['collected', 'completed'].includes(c.status)).length)])}</div>
      <div class="grid-2 dash-sec">${listCard('Your events', evs.map(e => li('#/events/' + e.id, esc(e.name), `${fmtDate(e.start)} – ${fmtDate(e.end)}`, eventBadge(e.status))), 'Create your first event.', '<a class="btn btn-ghost btn-sm" href="#/events">All events</a>')}
      ${listCard('Your materials', mats.slice(0, 8).map(m => li('#/materials/' + m.id, esc(m.name), `${m.id} · ${DB.availableQty(m)} of ${m.quantity} available`, inspBadge(m.inspection.status))), 'No materials declared yet.')}</div>`;
  } else if (u.role === 'faculty') {
    const needs = d.needs.filter(n => n.facultyId === u.facultyId && n.status === 'open');
    const cls = d.claims.filter(c => c.facultyId === u.facultyId);
    const ready = cls.filter(c => c.status === 'ready');
    const matched = needs.filter(n => DB.matchesFor(n).length);
    head = '<div class="actions"><a class="btn btn-secondary" href="#/marketplace">Browse marketplace</a><a class="btn btn-primary" href="#/matching">Post a need</a></div>';
    body = todos([
      todo('#/matching', matched.length, 'Needs with matches', 'Open needs that already have matching materials.'),
      todo('#/claims', ready.length, 'Ready to collect', 'Pick these up before the deadline.'),
      todo('#/claims', cls.filter(c => c.status === 'pending').length, 'Claims pending approval', 'Waiting for the university admin.'),
    ]) + `<div class="dash-sec">${glance([kpi('Open needs', needs.length), kpi('Faculty claims', cls.filter(c => !['rejected', 'cancelled'].includes(c.status)).length), kpi('Collected', cls.filter(c => ['collected', 'completed'].includes(c.status)).length), kpi('Verified projects', d.projects.filter(p => p.facultyId === u.facultyId && p.status === 'verified').length)])}</div>
      <div class="grid-2 dash-sec">${listCard('Your needs and their best match', needs.map(n => { const ms = DB.matchesFor(n), top = ms[0]; return li('#/matching?need=' + n.id, `${n.qty} × ${esc(n.type || DB.category(n.category)?.name)}`, top ? `Best match: ${esc(top.m.name)} (${top.score}/100)` : 'No match yet', `<span class="badge b-blue">${ms.length} matches</span>`); }), 'No open needs.', '<a class="btn btn-ghost btn-sm" href="#/matching">Matching</a>')}
      ${listCard('Faculty claims', cls.slice(0, 8).map(c => li('#/claims/' + c.id, claimLine(c), esc(DB.user(c.userId)?.name), claimBadge(c.status))), 'No claims yet.', '<a class="btn btn-ghost btn-sm" href="#/claims">All claims</a>')}</div>`;
  } else if (u.role === 'student') {
    const claimable = d.materials.filter(m => DB.isClaimable(m));
    const cls = d.claims.filter(c => c.userId === u.id);
    const chs = d.challenges.filter(c => c.participants.includes(u.id));
    const toRecord = cls.filter(c => c.status === 'collected' && !d.projects.some(p => p.claimId === c.id));
    head = `<div class="actions"><span class="btn btn-tag" style="pointer-events:none"><b>${DB.pointsBalance(u.id)}</b>&nbsp;<span>Points</span></span><a class="btn btn-secondary" href="#/lab">RE:FORM LAB</a><a class="btn btn-primary" href="#/marketplace">Find materials</a></div>`;
    body = todos([
      todo('#/claims', cls.filter(c => c.status === 'approved').length, 'Reserved', 'Show your QR code when you collect.'),
      todo('#/claims', cls.filter(c => c.status === 'ready').length, 'Ready to collect', 'Pick these up before the deadline.'),
      todo('#/lab/projects/new', toRecord.length, 'Record a second life', 'Tell us what your collected material became.'),
      todo('#/marketplace', claimable.length, 'Materials available now', 'Inspected and open for claims.', ''),
    ]) + `<div class="dash-sec"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px"><h2 class="section-title" style="margin:0">Recently approved materials</h2><a class="btn btn-ghost btn-sm" href="#/marketplace">See all</a></div>${claimable.length ? `<div class="mgrid">${claimable.slice(0, 4).map(card).join('')}</div>` : `<div class="card">${empty('Nothing available right now', 'New materials appear here after inspection.')}</div>`}</div>
      <div class="dash-sec">${engagementCard(u)}</div>
      <div class="dash-sec">${glance([kpi('Materials available now', claimable.length), kpi('My open claims', cls.filter(c => ['pending', 'approved', 'ready'].includes(c.status)).length), kpi('Challenges joined', chs.length), kpi('Verified projects', d.projects.filter(p => p.userId === u.id && p.status === 'verified').length)])}</div>
      <div class="grid-2 dash-sec">${listCard('My claims', cls.slice(0, 6).map(c => li('#/claims/' + c.id, claimLine(c), 'Collect by ' + fmtDate(c.deadline), claimBadge(c.status))), 'No claims yet.', '<a class="btn btn-ghost btn-sm" href="#/claims">All claims</a>')}
      ${listCard('My challenges', chs.map(c => li('#/lab/challenges', esc(c.title), 'Deadline ' + fmtDate(c.deadline), '')), 'Join a challenge in RE:FORM LAB.', '<a class="btn btn-ghost btn-sm" href="#/lab/challenges">LAB</a>')}</div>`;
  } else if (u.role === 'hub') {
    const lib = DB.libraryOf(u.universityId), used = lib ? DB.libraryUse(lib) : 0;
    const mine = m => DB.event(m.eventId)?.universityId === u.universityId;
    const intake = d.materials.filter(m => m.inLibrary && m.inLibrary.libraryId === lib?.id && ['transit', 'received', 'prep'].includes(m.inLibrary.stage));
    const leftovers = d.materials.filter(m => mine(m) && (DB.unrouted(m) || DB.libraryOverdue(m)));
    const toHand = d.claims.filter(c => mine(DB.material(c.materialId)) && c.status === 'ready');
    head = '<div class="actions"><a class="btn btn-primary" href="#/library">Open the Material Hub</a></div>';
    body = todos([
      todo('#/library', intake.length, 'Arriving at the Hub', 'Receive, shelve, prepare.'),
      todo('#/library', leftovers.length, 'Unclaimed after teardown', 'Route to the Hub, the owner or a recycler.'),
      todo('#/claims/manage', toHand.length, 'Waiting for collection', 'Hand over in the Collection Area.'),
      todo('#/library', lib ? used + '/' + lib.capacity : '—', 'Shelf space used', lib ? lib.name : 'No Hub set up yet.', '')
    ]) + `<div class="dash-sec">${glance([kpi('Units on the shelves', used), kpi('Free space', lib ? lib.capacity - used : 0, 'units'), kpi('Hold period', lib ? lib.holdDays + ' d' : '—'), kpi('Collection points', lib ? (lib.points || []).length : 0)])}</div>`;
  } else if (u.role === 'reporter') {
    const P = DB.periods()[0], R = DB.periodReport({ universityId: u.universityId }, P.from, P.to);
    head = '<div class="actions"><a class="btn btn-primary" href="#/reports">Open sustainability reports</a></div>';
    body = todos([
      todo('#/reports', fmtNum(R.reusedQty), 'Units with a verified second life', P.label + ', verified.', ''),
      todo('#/reports', Math.round(R.recycledKg) + ' kg', 'Recycled (weighed)', 'Kept apart from reuse.', ''),
      todo('#/reports', 'EGP ' + fmtNum(R.verifiedSaving), 'Documented avoided procurement', 'Verified with evidence.', '')
    ]) + `<div class="dash-sec">${glance([kpi('Units declared', fmtNum(R.declaredQty)), kpi('Units approved for reuse', fmtNum(R.approvedQty)), kpi('Units collected', fmtNum(R.collectedQty)), kpi('Students taking part', R.students)])}</div>`;
  } else {
    const insp = d.materials.filter(m => ['pending', 'review'].includes(m.inspection.status));
    const pend = d.claims.filter(c => c.status === 'pending');
    const toReady = d.claims.filter(c => c.status === 'approved' && ['teardown', 'closed'].includes(DB.event(DB.material(c.materialId).eventId).status));
    const toHand = d.claims.filter(c => c.status === 'ready');
    const toVerify = d.projects.filter(p => p.status === 'submitted');
    head = '<div class="actions"><a class="btn btn-primary" href="#/inspection">Open inspection queue</a></div>';
    const leftovers = d.materials.filter(m => DB.unrouted(m) || DB.libraryOverdue(m));
    body = todos([
      todo('#/library', leftovers.length, 'Unclaimed after teardown', 'Route to the library, the owner or a recycler.'),
      todo('#/inspection', insp.length, 'To inspect', 'Check condition, safety and reuse fitness.'),
      todo('#/claims/manage', pend.length, 'Claims to decide', 'Approve, reject or ask for changes.'),
      todo('#/claims/manage', toReady.length + toHand.length, 'To hand over', `${toReady.length} to mark ready · ${toHand.length} ready`),
      todo('#/lab/projects', toVerify.length, 'Second lives to verify', 'Only verified projects count in impact.'),
    ]) + `<div class="grid-2 dash-sec">
        ${listCard('Inspection queue', insp.map(m => li('#/materials/' + m.id, esc(m.name), `${m.id} · ${esc(DB.event(m.eventId)?.name)}`, inspBadge(m.inspection.status))), 'Nothing to inspect.', '<a class="btn btn-ghost btn-sm" href="#/inspection">Queue</a>')}
        ${listCard('Claims to decide', pend.map(c => li('#/claims/' + c.id, claimLine(c), esc(DB.user(c.userId)?.name), claimBadge(c.status))), 'No pending claims.', '<a class="btn btn-ghost btn-sm" href="#/claims/manage">Manage</a>')}
        ${listCard('Collection and handover', toReady.concat(toHand).map(c => li('#/claims/' + c.id, claimLine(c), `${esc(DB.user(c.userId)?.name)} · by ${fmtDate(c.deadline)}`, claimBadge(c.status))), 'Nothing to hand over. Approved claims appear here after teardown is confirmed.')}
        ${listCard('Second lives to verify', toVerify.map(p => li('#/lab/projects/' + p.id, esc(p.title), esc(DB.user(p.userId)?.name), '<span class="badge b-amber">Submitted</span>')), 'Nothing to verify.')}
      </div>`;
  }
  return { title: 'Dashboard', html: hi + head + '</div>' + body, mount: go };
}

// ---------- impact ----------
export function impactView(ctx) {
  const u = ctx.u, d = DB.data();
  const evId = ctx.query.event || '';
  const uniId = ctx.query.uni || (u.role === 'admin' && !ctx.query.all ? u.universityId : '');
  const utype = ctx.query.utype || '';
  const I = DB.impact({ eventId: evId || null, universityId: uniId || null, uniType: utype || null });
  const ev = evId ? DB.event(evId) : null;
  const uni = uniId ? DB.university(uniId) : null;
  const period = ev ? `${fmtDate(ev.start)} – ${fmtDate(ev.end)}` : `${fmtDate(d.events.map(e => e.start).sort()[0])} – ${fmtDate(today())}`;
  const rows = [
    ['Materials declared', I.declaredItems + ' items (' + fmtNum(I.declaredQty) + ' units)', 'Count of material records declared by organizers', 'Material register', 'Recorded'],
    ['Materials approved', I.approvedItems + ' items', 'Items with an Approved or Restricted-use inspection by Operations', 'Inspection records', 'Human-inspected'],
    ['Units claimed', fmtNum(I.claimedQty), 'Units in pending, approved, ready, collected or completed claims', 'Claim register', 'Recorded'],
    ['Pre-event claims', I.preClaimed + ' claims', 'Claims submitted on or before the event’s end date', 'Claim timestamps', 'Recorded'],
    ['Units collected', fmtNum(I.collectedQty), 'Units with a confirmed physical handover', 'Handover records', 'Confirmed by Operations'],
    ['Units reused (second life)', fmtNum(I.reusedQty), 'Units in claims linked to a verified second-life project. Collection alone is not counted', 'Verified projects', 'Verified'],
    ['Weight reused', I.reusedWeight ? I.reusedWeight.toFixed(1) + ' kg' : '—', `Measured weight × reused units, only where weight was measured (${Math.round(I.weighedShare * 100)}% of reused claims)`, 'Material register', I.reusedWeight ? 'Partial: measured items only' : 'Not available'],
    ['Second-life rate', Math.round(I.secondLifePct * 100) + '%', 'Units with a verified second life ÷ units approved for reuse', 'Claims + inspection records', 'Verified'],
    ['In campus libraries', I.libraryQty + ' units', 'Unclaimed units held in a Material Library, still claimable', 'Library records', 'Recorded'],
    ['Recycled (approved route)', I.recycledKg ? I.recycledKg + ' kg (' + I.recycledQty + ' units)' : '—', 'Weighed at pickup by an approved recycler. Counted apart from reuse', 'Route records', I.recycledKg ? 'Weighed' : 'Not available'],
    ['Returned to owners', I.returnedQty + ' units', 'Unclaimed units given back to the company that owned them', 'Route records', 'Recorded'],
    ['Students taking part', String(I.studentsActive), 'Students with an active claim or a submitted project', 'Claims + LAB projects', 'Recorded'],
    ['Participating events', String(I.events), 'Events with at least one declared material', 'Event register', 'Recorded'],
    ['Participating faculties', String(I.faculties), 'Faculties named on active or completed claims', 'Claim register', 'Recorded'],
    ['Student projects', `${I.projects} verified of ${I.projectsSubmitted}`, 'Second-life projects verified by Operations', 'LAB projects', 'Verified'],
    ['Participating partners', String(I.partners), 'Distinct organizer companies with declared materials', 'Event register', 'Recorded']
  ];
  const byCat = DB.CATEGORIES.map(c => ({ c, q: d.claims.filter(x => x.status === 'completed' && DB.material(x.materialId)?.category === c.id && (!evId || DB.material(x.materialId).eventId === evId) && (!uniId || DB.event(DB.material(x.materialId).eventId)?.universityId === uniId) && (!utype || DB.eventUni(DB.material(x.materialId))?.type === utype)).reduce((a, x) => a + x.qty, 0) })).filter(x => x.q > 0);
  const maxQ = Math.max(1, ...byCat.map(x => x.q));
  const funnel = [['Declared units', I.declaredQty], ['Claimed units', I.claimedQty], ['Collected units', I.collectedQty], ['Verified second life', I.reusedQty]];
  const maxF = Math.max(1, I.declaredQty);
  // Faculty leaderboard (real records in scope): verified second-life units first, then units claimed.
  const inScope = x => { const m = DB.material(x.materialId); return m && (!evId || m.eventId === evId) && (!uniId || DB.event(m.eventId)?.universityId === uniId) && (!utype || DB.eventUni(m)?.type === utype); };
  const board = d.faculties.map(f => { const cs = d.claims.filter(x => x.facultyId === f.id && !['rejected', 'cancelled'].includes(x.status) && inScope(x)); return { f, claimed: cs.reduce((s, x) => s + x.qty, 0), reused: cs.filter(x => x.status === 'completed').reduce((s, x) => s + x.qty, 0) }; }).filter(x => x.claimed).sort((p, q) => q.reused - p.reused || q.claimed - p.claimed).slice(0, 6);
  return { title: 'Impact reports',
    html: `<div class="page-h"><div><h1 class="wide">Impact report</h1><p>Every figure is calculated from platform records. Each metric shows how it is measured and whether it is verified.</p></div>
      <div class="actions no-print"><form id="evf" style="display:flex;gap:8px;flex-wrap:wrap"><select class="input" name="uni" aria-label="Filter by university" style="width:230px">${options((d.universities || []).map(x => ({ value: x.id, label: x.name })), uniId, 'All universities')}</select><select class="input" name="utype" aria-label="Public or private" style="width:170px">${options([{ value: 'public', label: 'Public only' }, { value: 'private', label: 'Private only' }], utype, 'Public and private')}</select><select class="input" name="event" aria-label="Filter by event" style="width:200px">${options(d.events.filter(e => !uniId || e.universityId === uniId).map(e => ({ value: e.id, label: e.name })), evId, 'All events')}</select></form>${DB.can(u, 'impact.export') ? '<button class="btn btn-secondary" id="csv">Export CSV</button><button class="btn btn-secondary" id="reg">Export registers</button><button class="btn btn-primary" id="pdf">Save as PDF</button>' : ''}</div></div>
      <p class="small muted" style="margin-bottom:12px">Reporting period: <b>${esc(period)}</b> · Scope: <b>${esc(uni ? uni.name : utype ? (utype === 'public' ? 'Public universities' : 'Private universities') : 'All universities')}</b> · <b>${esc(ev ? ev.name : 'All events')}</b> · <span class="demo-flag">DEMO DATA</span></p>
      <div class="kpis">${kpi('Units with verified second life', fmtNum(I.reusedQty), 'verified only')}${kpi('Units collected', fmtNum(I.collectedQty), 'handover confirmed')}${kpi('Verified savings', 'EGP ' + fmtNum(I.verifiedSaving), 'backed by evidence')}${kpi('Estimated savings', 'EGP ' + fmtNum(I.estimatedSaving), 'estimate, not a result')}</div>
      <div class="grid-2" style="margin-top:16px">
        <div class="card"><div class="card-h"><h3>From declaration to second life</h3></div><div class="card-b hbars">${funnel.map(([l, v]) => `<div class="hbar"><span>${l}</span><div class="bar"><i style="width:${Math.round(100 * v / maxF)}%"></i></div><b class="mono">${fmtNum(v)}</b></div>`).join('')}</div></div>
        <div class="card"><div class="card-h"><h3>Verified reuse by category</h3></div><div class="card-b hbars">${byCat.length ? byCat.map(x => `<div class="hbar"><span>${esc(x.c.name)}</span><div class="bar"><i style="width:${Math.round(100 * x.q / maxQ)}%;background:var(--green-700)"></i></div><b class="mono">${x.q}</b></div>`).join('') : '<p class="small muted">No verified reuse yet in this scope.</p>'}</div></div>
      </div>
      <div class="card" style="margin-top:16px"><div class="card-h"><div><h3>Faculty leaderboard</h3><p class="small muted">Ranked by units with a verified second life, then units claimed.</p></div></div>${board.length ? `<div class="table-wrap"><table class="tbl"><thead><tr><th>#</th><th>Faculty</th><th>University</th><th>Units claimed</th><th>Verified second life</th></tr></thead><tbody>${board.map((x, i) => `<tr><td class="mono">${i + 1}</td><td><b>${esc(x.f.name)}</b></td><td class="small">${esc(DB.university(x.f.universityId)?.name || '')}</td><td class="mono">${x.claimed}</td><td class="mono">${x.reused}</td></tr>`).join('')}</tbody></table></div>` : '<div class="card-b small muted">No faculty activity yet.</div>'}</div>
      <div class="card" style="margin-top:16px"><div class="card-h"><h3>Savings: estimated vs verified</h3></div><div class="card-b grid-2">
        <div><p class="small muted" style="font-weight:700">Estimated savings</p><p class="wide" style="font-size:28px">EGP ${fmtNum(I.estimatedSaving)}</p><p class="small">(Replacement price − preparation cost) × collected units. An estimate, not a financial result.</p></div>
        <div><p class="small muted" style="font-weight:700">Verified savings</p><p class="wide" style="font-size:28px">EGP ${fmtNum(I.verifiedSaving)}</p><p class="small">Only savings entered by Operations with evidence, such as a cancelled purchase order, on a verified project.</p></div>
      </div></div>
      <div class="card" style="margin-top:16px"><div class="card-h"><h3>Metrics, methods and verification</h3></div><div class="table-wrap"><table class="tbl"><thead><tr><th>Metric</th><th>Value</th><th>Measurement method</th><th>Data source</th><th>Verification</th></tr></thead><tbody>${rows.map(r => `<tr><td><b>${esc(r[0])}</b></td><td class="mono">${esc(r[1])}</td><td class="small">${esc(r[2])}</td><td class="small">${esc(r[3])}</td><td><span class="badge ${/Verified|Confirmed|Human/.test(r[4]) ? 'b-green' : /Partial|Not/.test(r[4]) ? 'b-amber' : 'b-blue'}">${esc(r[4])}</span></td></tr>`).join('')}</tbody></table></div>
        <div class="card-b small muted" style="border-top:1px solid var(--ink-100)">CO₂ savings are not calculated: no documented, defensible conversion method is configured. Weight is reported only where it was measured.</div></div>`,
    mount(el) {
      $('#evf', el).addEventListener('change', e => { const v = Object.fromEntries(new FormData($('#evf', el))); if (e.target.name !== 'event') v.event = ''; const p = new URLSearchParams(); Object.entries(v).forEach(([k, x]) => { if (x) p.set(k, x); }); if (!v.uni) p.set('all', '1'); location.hash = '#/impact?' + p; });
      $('#pdf', el)?.addEventListener('click', () => window.print());
      $('#csv', el)?.addEventListener('click', () => download(`RE-FORM-impact-${evId || 'all'}-${today()}.csv`, DB.toCSV([['Metric', 'Value', 'Measurement method', 'Data source', 'Verification', 'Reporting period', 'Scope']].concat(rows.map(r => r.concat([period, ev ? ev.name : 'All events']))).concat([['Estimated savings (EGP)', I.estimatedSaving, '(Replacement price − preparation cost) × collected units', 'Material register', 'Estimate', period, ''], ['Verified savings (EGP)', I.verifiedSaving, 'Evidence-backed savings on verified projects', 'Verified projects', 'Verified', period, '']]))));
      $('#reg', el)?.addEventListener('click', () => {
        download(`RE-FORM-materials-${today()}.csv`, DB.toCSV([['ID', 'Name', 'Category', 'Type', 'Event', 'Booth', 'Owner', 'Quantity', 'Unit', 'Available', 'Reused (verified)', 'Weight kg/unit', 'Condition', 'Inspection', 'Lifecycle', 'Location', 'Available from']].concat(d.materials.map(m => [m.id, m.name, DB.category(m.category)?.name, m.type, DB.event(m.eventId)?.name, DB.booth(m.boothId)?.code, m.owner, m.quantity, m.unit, DB.availableQty(m), DB.reusedQty(m), m.weightKg ?? '', m.condition, DB.INSPECTION[m.inspection.status], DB.lifecycle(m).label, m.location, m.availableDate]))));
        setTimeout(() => download(`RE-FORM-claims-${today()}.csv`, DB.toCSV([['Claim', 'Material', 'Claimant', 'Role', 'Faculty', 'Quantity', 'Status', 'Submitted', 'Deadline', 'Handover', 'Received by']].concat(d.claims.map(c => [c.id, c.materialId, DB.user(c.userId)?.name, DB.user(c.userId)?.role, DB.faculty(c.facultyId)?.name, c.qty, DB.CLAIM[c.status], c.createdAt.slice(0, 10), c.deadline || '', c.handover ? c.handover.at.slice(0, 10) : '', c.handover ? c.handover.receivedBy : ''])))), 400);
      });
    } };
}

// ---------- notifications ----------
export function notifications(ctx) {
  const list = DB.notificationsFor(ctx.u);
  const unread = list.filter(n => !n.read).length;
  return { title: 'Notifications',
    html: `<div class="page-h"><div><h1 class="wide">Notifications</h1><p>${unread} unread</p></div>${unread ? '<button class="btn btn-secondary" id="all">Mark all as read</button>' : ''}</div>
      <div class="card">${list.length ? list.map(n => `<a class="notif ${n.read ? '' : 'unread'}" href="${n.link || '#/notifications'}" data-n="${n.id}"><span class="ic"></span><span><b style="font-weight:${n.read ? 500 : 700}">${esc(n.text)}</b><br><span class="small muted">${ago(n.at)} · ${esc(n.type)}</span></span></a>`).join('') : empty('No notifications', 'Updates about materials, claims, events and challenges will appear here.')}</div>`,
    mount(el) {
      $('#all', el)?.addEventListener('click', () => { DB.markAllRead(ctx.u); ctx.refresh(); });
      $$('[data-n]', el).forEach(a => a.addEventListener('click', () => DB.markRead(ctx.u, a.dataset.n)));
    } };
}

// ---------- profile ----------
export function profile(ctx) {
  const u = ctx.u;
  return { title: 'Profile & settings',
    html: `<div class="page-h"><div><h1 class="wide">Profile & settings</h1><p>${esc(DB.ROLES[u.role].label)} · ${esc(DB.orgOf(u))}</p></div></div>
      <form class="card card-b stack" id="pf" style="max-width:640px" novalidate>
        <div class="field"><label for="pn">Name</label><input class="input" id="pn" name="name" value="${esc(u.name)}" required></div>
        <div class="field"><span class="lbl">Email</span><p>${esc(u.email)}</p></div>
        <div class="field"><label for="pp">Phone (optional)</label><input class="input" id="pp" name="phone" value="${esc(u.phone || '')}"></div>
        <div class="field"><label for="pb">About (optional)</label><textarea class="input" id="pb" name="bio">${esc(u.bio || '')}</textarea></div>
        <div class="field"><label for="pw">New password</label><input class="input" id="pw" name="password" type="password" autocomplete="new-password"><span class="hint">Leave empty to keep the current password.</span></div>
        <p class="err" id="perr" style="color:var(--red-700);font-weight:600" hidden></p>
        <div class="actions"><button class="btn btn-primary">Save profile</button></div></form>`,
    mount(el) { $('#pf', el).addEventListener('submit', e => { e.preventDefault(); const r = DB.updateProfile(u, Object.fromEntries(new FormData(e.target))); if (r.ok) { toast('Profile saved.'); ctx.refresh(); } else { $('#perr').textContent = r.error; $('#perr').hidden = false; } }); } };
}

// ---------- administration ----------
export function admin(ctx) {
  const u = ctx.u, d = DB.data(), tab = ctx.query.tab || 'users';
  const T = [['users', 'Users & permissions'], ['categories', 'Categories'], ['audit', 'Audit log'], ['data', 'Data']];
  let body = '';
  if (tab === 'users') body = `<div class="card"><div class="table-wrap"><table class="tbl"><thead><tr><th>User</th><th>Email</th><th>Organisation</th><th>Role</th><th>Status</th></tr></thead><tbody>${d.users.map(x => `<tr><td><b>${esc(x.name)}</b></td><td class="small">${esc(x.email)}</td><td class="small">${esc(DB.orgOf(x))}</td><td>${x.id === u.id ? esc(DB.ROLES[x.role].label) : `<select class="input" data-role="${x.id}" style="width:220px" aria-label="Role for ${esc(x.name)}">${options(Object.keys(DB.ROLES).filter(r => u.role === 'ops' || r !== 'ops' || x.role === 'ops').map(r => ({ value: r, label: DB.ROLES[r].label })), x.role)}</select>`}</td><td>${x.id === u.id ? '<span class="badge b-green">You</span>' : `<button class="btn btn-sm ${x.active === false ? 'btn-secondary' : 'btn-danger'}" data-act="${x.id}">${x.active === false ? 'Enable' : 'Disable'}</button>`}</td></tr>`).join('')}</tbody></table></div></div>
    <div class="card card-b" style="margin-top:16px"><b>Permission summary</b><div class="table-wrap" style="margin-top:8px"><table class="tbl"><thead><tr><th>Action</th>${Object.keys(DB.ROLES).map(r => `<th>${DB.ROLES[r].short}</th>`).join('')}</tr></thead><tbody>${[['Create events and declare materials', ['organizer', 'ops']], ['Inspect and approve materials', ['ops']], ['Claim materials', ['student', 'faculty']], ['Approve claims (never their own)', ['ops', 'admin']], ['Mark ready, hand over, expire, assign backups', ['ops']], ['Post material needs', ['faculty', 'admin']], ['Verify second-life projects', ['ops']], ['Export reports', ['ops', 'admin']], ['Manage users', ['ops', 'admin']]].map(([a, rs]) => `<tr><td>${a}</td>${Object.keys(DB.ROLES).map(r => `<td>${rs.includes(r) ? '✓' : '—'}</td>`).join('')}</tr>`).join('')}</tbody></table></div></div>`;
  if (tab === 'categories') body = `<div class="grid-2">${DB.allCategories().map(c => `<div class="card"><div class="card-h"><h3>${esc(c.name)}</h3>${DB.can(u, 'categories.manage') ? `<button class="btn btn-secondary btn-sm" data-cat="${c.id}">Add type</button>` : ''}</div><div class="card-b" style="display:flex;gap:6px;flex-wrap:wrap">${c.types.map(t => `<span class="badge">${esc(t)}</span>`).join('')}</div></div>`).join('')}</div>${c_note(u)}`;
  if (tab === 'audit') body = `<div class="card"><div class="table-wrap"><table class="tbl"><thead><tr><th>When</th><th>Who</th><th>Action</th><th>Target</th><th>Note</th></tr></thead><tbody>${d.audit.slice(0, 200).map(a => `<tr><td class="small">${fmtTime(a.at)}</td><td>${esc(DB.user(a.by)?.name || a.by)}</td><td><code>${esc(a.action)}</code></td><td>${esc(a.target)}</td><td class="small">${esc(a.note)}</td></tr>`).join('') || '<tr><td colspan="5" class="small muted">No actions recorded yet.</td></tr>'}</tbody></table></div></div>`;
  if (tab === 'data') body = `<div class="grid-2"><div class="card card-b stack" style="gap:10px"><b>Where the data lives</b><p class="small">This demo stores the whole database in this browser (localStorage). Every role signed in on this browser shares it. It is not a shared cloud database: other devices do not see these records.</p><button class="btn btn-secondary" id="bk">Download a full backup (JSON)</button></div>
    <div class="card card-b stack" style="gap:10px"><b>Reset the demo</b><p class="small">Deletes every change made in this browser and restores the demo data. Useful before presenting to a committee.</p><button class="btn btn-danger" id="rs">Reset demo data</button></div></div>`;
  return { title: 'Administration',
    html: `<div class="page-h"><div><h1 class="wide">Administration</h1><p>Users, permissions, categories, audit trail and data.</p></div><a class="btn btn-secondary" href="#/admin/business">Business overview</a></div>
      <div class="actions" style="margin-bottom:16px">${T.map(([k, l]) => `<a class="btn btn-sm ${k === tab ? 'btn-dark' : 'btn-secondary'}" href="#/admin?tab=${k}">${l}</a>`).join('')}</div>${body}`,
    mount(el) {
      $$('[data-role]', el).forEach(s => s.addEventListener('change', () => { if (!result(DB.setUserRole(u, s.dataset.role, s.value), 'Role updated.')) ctx.refresh(); }));
      $$('[data-act]', el).forEach(b => b.addEventListener('click', () => { const t = DB.user(b.dataset.act); if (result(DB.setUserActive(u, t.id, t.active === false), t.active === false ? 'Account enabled.' : 'Account disabled.')) ctx.refresh(); }));
      $$('[data-cat]', el).forEach(b => b.addEventListener('click', () => modal({ title: 'Add material type', submit: 'Add', body: '<div class="field"><label for="tn">Type name</label><input class="input" id="tn" name="name" required></div>', onSubmit: v => DB.addType(u, b.dataset.cat, v.name) }).then(r => { if (r) { toast('Type added.'); ctx.refresh(); } })));
      $('#bk', el)?.addEventListener('click', () => download(`RE-FORM-backup-${today()}.json`, JSON.stringify(DB.data(), null, 2), 'application/json'));
      $('#rs', el)?.addEventListener('click', async () => { if (await confirmBox('Reset all demo data?', 'Every event, material, claim and account change made in this browser will be deleted and the demo data restored.', 'Reset', true)) { DB.resetDemo(); DB.logout(); toast('Demo data restored.'); location.hash = '#/login'; } });
    } };
}
const c_note = u => DB.can(u, 'categories.manage') ? '' : '<p class="small muted" style="margin-top:12px">Only Operations can add material types.</p>';

// ---------- business overview (admin & ops) ----------
export function business(ctx) {
  const k = FIN.SCENARIOS[ctx.query.s] ? ctx.query.s : 'base';
  const S = JSON.parse(JSON.stringify(FIN.SCENARIOS[k])), C = { ...FIN.COSTS }, U = { ...FIN.UNI_DEFAULTS };
  const n = v => fmtNum(Math.round(v));
  const inp = (path, v, step = 10) => `<input class="input mono fin-in" data-p="${path}" type="number" step="${step}" value="${v}" aria-label="${path}">`;
  const tri = key => [0, 1, 2].map(y => `<td>${inp(key + '.' + y, S[key][y], 1)}</td>`).join('');
  const results = () => {
    const R = FIN.run(S, C), A = FIN.ALLOCATION[k], Y = R.years, uv = FIN.universityValue(U);
    const row = (label, f, cls = '') => `<tr class="${cls}"><td>${label}</td>${Y.map(y => `<td class="mono">${n(f(y))}</td>`).join('')}</tr>`;
    const allocSum = A.tech + A.ops + A.growth + A.reserve + A.profit;
    const y3 = Y[2], costShare = y3.r.total ? (y3.k.total + y3.opex) / y3.r.total : 0;
    return `<div class="card" style="margin-top:20px"><div class="card-h"><h3>Profit and loss (EGP thousands)</h3><span class="badge b-amber">Planning model</span></div><div class="table-wrap"><table class="tbl fin"><thead><tr><th></th><th>Year 1</th><th>Year 2</th><th>Year 3</th></tr></thead><tbody>
        ${row('Universities under contract', y => y.active)}${row('of which new (setup)', y => y.fresh)}${row('of which renewing', y => y.renew)}${row('Universities buying Hub management', y => y.hub)}
        ${row('Setup &amp; implementation fees', y => y.r.setup)}${row('Annual subscriptions', y => y.r.subscription)}${row('Hub management fees', y => y.r.hub)}${row('Additional services', y => y.r.services)}
        ${row('<b>Core revenue (university contracts)</b>', y => y.r.core, 'sub')}${row('Sponsorship (conditional, probability-weighted)', y => y.r.sponsorship)}${row('<b>Total revenue</b>', y => y.r.total, 'sub')}
        ${row('Onboarding costs', y => -y.k.onboarding)}${row('Service delivery (hosting, support, reporting)', y => -y.k.delivery)}${row('Hub operations', y => -y.k.hubOps)}${row('Additional services delivery', y => -y.k.services)}${row('Pilot (Y1) / sponsored programs', y => -y.k.sponsored)}
        ${row('<b>Gross profit</b>', y => y.gross, 'sub')}${row('Operating expenses (team, development, sales, admin)', y => -y.opex)}${row('<b>Operating result</b>', y => y.op, 'sub')}
        ${row('Operating result if no sponsor signs', y => y.opNoSponsor)}${row('Cumulative cash from operations', y => y.cum)}
      </tbody></table></div></div>
      <div class="kpis" style="margin-top:20px"><div class="kpi"><div class="l">Funding needed before break-even</div><div class="v">EGP ${n(R.fundingNeed)}K</div><div class="s">lowest cumulative cash</div></div><div class="kpi"><div class="l">Break-even (steady state)</div><div class="v">${R.breakEvenUnis} universities</div><div class="s">renewing, no setup fees, no sponsors</div></div><div class="kpi"><div class="l">Contribution per renewing university</div><div class="v">EGP ${n(R.perUni)}K</div><div class="s">per year, after delivery cost</div></div><div class="kpi"><div class="l">Year 3 operating margin</div><div class="v">${Math.round(y3.margin * 100)}%</div><div class="s">operating result ÷ total revenue</div></div></div>
      <div class="grid-2" style="margin-top:20px">
        <div class="card"><div class="card-h"><h3>Revenue allocation policy (${esc(S.name)})</h3><span class="badge ${allocSum === 100 ? 'b-green' : 'b-red'}">Total ${allocSum}%</span></div><div class="card-b">
          <p class="small muted" style="margin-bottom:10px">Share of <b>total revenue</b> budgeted to each area. Profit and reserve together are the target operating result. The reserve is retained cash, not an expense.</p>
          <div class="hbars">${[['Technology &amp; platform', A.tech], ['Operations &amp; logistics', A.ops], ['Expansion &amp; marketing', A.growth], ['Cash reserve (retained)', A.reserve], ['Distributable profit', A.profit]].map(([l, v]) => `<div class="hbar"><span>${l}</span><div class="bar"><i style="width:${v * 2.5}%"></i></div><b class="mono">${v}%</b></div>`).join('')}</div>
          <p class="small" style="margin-top:10px">Model check, Year 3: costs are <b>${Math.round(costShare * 100)}%</b> of revenue against a budget of <b>${A.tech + A.ops + A.growth}%</b>. ${y3.margin * 100 >= A.reserve + A.profit ? 'The target operating result is reached.' : 'The target is <b>not</b> reached by Year 3 in this scenario.'}</p></div></div>
        <div class="card"><div class="card-h"><h3>University value (separate from RE:FORM profit)</h3></div><div class="card-b">
          <p class="small muted" style="margin-bottom:10px">Per university per year, EGP thousands. Enter only documented, avoided costs.</p>
          <div class="grid-2" style="gap:10px">${[['avoidedProcurement', 'Verified avoided procurement'], ['avoidedWaste', 'Verified avoided waste-handling'], ['fees', 'RE:FORM contract fees'], ['uniCosts', 'University’s own operating costs'], ['prepLogistics', 'Preparation &amp; logistics']].map(([key, l]) => `<div class="field"><label>${l}</label><input class="input mono uni-in" data-u="${key}" type="number" step="5" value="${U[key]}"></div>`).join('')}</div>
          <div class="notice ${uv.net >= 0 ? 'info' : 'warn'}" style="margin-top:12px"><b>Net institutional financial value: EGP ${n(uv.net)}K</b><br>Financial break-even needs about <b>EGP ${n(uv.monthlyNeeded)}K a month</b> in documented avoided costs. Reporting evidence and student learning are extra value, not counted here.</div></div></div>
      </div>`;
  };
  return { title: 'Financial analytics', crumbs: [['Administration', '#/admin'], ['Financial analytics']],
    html: `<div class="page-h"><div><h1 class="wide">Business model &amp; financial analytics</h1><p>B2B / B2G circular resource management service. The university is the paying customer; students and faculties are the main beneficiaries; sponsors fund programs. <b>All figures are planning assumptions, not contracts or results.</b></p></div>
      <div class="seg no-print" role="radiogroup" aria-label="Scenario">${Object.entries(FIN.SCENARIOS).map(([key, v]) => `<label><input type="radio" name="sc" value="${key}" ${key === k ? 'checked' : ''}><span>${v.name}</span></label>`).join('')}</div></div>
      <div class="card"><div class="card-h"><h3>Revenue streams</h3><span class="badge b-amber">Proposed prices</span></div><div class="table-wrap"><table class="tbl"><thead><tr><th>Stream</th><th>Who pays</th><th>Proposed price</th><th>What it covers</th></tr></thead><tbody>
        <tr><td><b>A. University pilot</b></td><td>University</td><td>EGP 50–75K</td><td>Platform set up for one campus, the inspection and Hub process, and a verified impact report.</td></tr>
        <tr><td><b>B. Annual subscription</b></td><td>University</td><td>EGP 120–180K / year</td><td>Full platform and role dashboards, ongoing Hub operation support, reports mapped to GreenMetric.</td></tr>
        <tr><td><b>C. Sponsorship</b></td><td>Companies</td><td>Split: ~60% student prizes and materials, 20–25% RE:FORM management, 15–20% university activity fund</td><td>When the university brings the sponsor, it receives a 15–25% commission.</td></tr>
        <tr><td><b>D. Material partners</b></td><td>Partners</td><td>Expansion phase</td><td>Not included in the Year 1 figures.</td></tr>
      </tbody></table></div></div>
      <div class="card" style="margin-top:20px"><div class="card-h"><h3>Editable assumptions: ${esc(S.name)}</h3><span class="small muted">Change any value: results update below</span></div><div class="table-wrap"><table class="tbl fin"><thead><tr><th>Assumption</th><th>Year 1</th><th>Year 2</th><th>Year 3</th></tr></thead><tbody>
        <tr><td>New universities</td>${tri('newUnis')}</tr><tr><td>Universities buying Hub management</td>${tri('hubUnis')}</tr><tr><td>Sponsorship expected (EGP K)</td>${tri('sponsorship')}</tr><tr><td>Operating expenses (EGP K)</td>${tri('opex')}</tr></tbody></table></div>
        <div class="card-b grid-4" style="border-top:1px solid var(--ink-100)">
          <div class="field"><label>Setup price (EGP K)</label>${inp('setupPrice', S.setupPrice)}</div><div class="field"><label>Subscription (EGP K / year)</label>${inp('subPrice', S.subPrice)}</div><div class="field"><label>Hub management (EGP K / year)</label>${inp('hubPrice', S.hubPrice)}</div><div class="field"><label>Services per university (EGP K)</label>${inp('servicesPerUni', S.servicesPerUni, 5)}</div>
          <div class="field"><label>Onboarding cost per new university</label>${inp('C.onboardCost', C.onboardCost)}</div><div class="field"><label>Delivery cost per university / year</label>${inp('C.deliveryCost', C.deliveryCost)}</div><div class="field"><label>Hub operations cost per university</label>${inp('C.hubCost', C.hubCost)}</div><div class="field"><label>Pilot cost (Year 1)</label>${inp('C.pilotCost', C.pilotCost)}</div></div></div>
      <div id="finres">${results()}</div>
      <p class="small muted" style="margin-top:16px">Base case, Year 1: 3 universities, about EGP 450K revenue, 270K costs and 180K profit (about 40%). Years 2 and 3 are planning assumptions toward 15–20 universities. Students never pay.</p>`,
    mount(el) {
      el.querySelectorAll('[name=sc]').forEach(r => r.addEventListener('change', () => { location.hash = '#/admin/business?s=' + r.value; }));
      el.querySelectorAll('.fin-in').forEach(i => i.addEventListener('input', () => {
        const [a, b] = i.dataset.p.split('.'), v = Number(i.value) || 0;
        if (a === 'C') C[b] = v; else if (b != null) S[a][Number(b)] = v; else S[a] = v;
        $('#finres', el).innerHTML = results(); bindUni();
      }));
      const bindUni = () => el.querySelectorAll('.uni-in').forEach(i => i.addEventListener('change', () => { U[i.dataset.u] = Number(i.value) || 0; $('#finres', el).innerHTML = results(); bindUni(); }));
      bindUni();
    } };
}