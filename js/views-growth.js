/* Student engagement (points, levels, badges, Circular Portfolio, inter-faculty league),
   sustainability reporting (dashboard + annual report), and sponsorship management. */
import * as DB from './db.js';
import { esc, $, $$, fmtDate, fmtNum, empty, options, modal, toast, download } from './ui.js';

// ---------- engagement card (used on dashboards) ----------
export function engagementCard(u) {
  const s = DB.scoreOf(u.id), pct = s.next ? Math.min(100, Math.round(100 * s.points / s.next.min)) : 100;
  return `<div class="card engage"><div class="card-b">
    <div class="eg-top"><div><p class="section-title" style="margin:0">Your level</p><h3>${esc(s.level.name)}</h3></div><div class="eg-pts"><b>${s.points}</b><span>verified points</span></div></div>
    <div class="meter"><i style="width:${pct}%"></i></div>
    <p class="small muted">${s.next ? `<span>Next: ${esc(s.next.name)}</span> · <span>${esc(s.next.need)}</span>` : '<span>Highest level reached.</span>'}</p>
    <div class="badges">${s.badges.map(b => `<span class="bdg ${b.got ? 'got' : ''}" title="${esc(b.why)}">${esc(b.name)}</span>`).join('')}</div>
    <div class="actions" style="margin-top:14px"><a class="btn btn-secondary btn-sm" href="#/portfolio">My Circular Portfolio</a><a class="btn btn-ghost btn-sm" href="#/lab/league">Faculty league</a></div>
  </div></div>`;
}

// ---------- Circular Portfolio ----------
export function portfolio(ctx) {
  const id = ctx.params.id || ctx.u.id, p = DB.user(id);
  if (!p || !['student', 'faculty'].includes(p.role)) return { title: 'Portfolio', html: `<div class="card">${empty('No portfolio here', 'Circular Portfolios belong to students and faculty members.', '<a class="btn btn-primary" href="#/">Dashboard</a>')}</div>` };
  const s = DB.scoreOf(id), un = DB.university(p.universityId), fac = DB.faculty(p.facultyId), mine = id === ctx.u.id;
  const privs = (DB.data().privileges || []);
  const order = DB.LEVELS.map(l => l.key), have = order.indexOf(s.level.key);
  return { title: 'Circular Portfolio',
    html: `<div class="page-h"><div><p class="small muted" style="font-weight:700">Circular Portfolio</p><h1 class="wide">${esc(p.name)}</h1><p>${esc(fac?.name || '')}${un ? ' · ' + esc(un.name) : ''}</p></div>
      <div class="actions no-print"><button class="btn btn-secondary" id="prt">Print or save as PDF</button></div></div>
      <div class="notice info" style="margin-bottom:20px">Only verified records appear here: collections confirmed by staff and projects verified by Operations. It can support a CV or portfolio. It is not an academic credential unless the university approves one.</div>
      <div class="kpis"><div class="kpi"><div class="l">Level</div><div class="v" style="font-size:22px">${esc(s.level.name)}</div></div><div class="kpi"><div class="l">Verified points</div><div class="v">${s.points}</div></div><div class="kpi"><div class="l">Verified projects</div><div class="v">${s.projects.length}</div></div><div class="kpi"><div class="l">Units reused</div><div class="v">${s.units}</div><div class="s">verified second life</div></div></div>
      <div class="grid-2" style="margin-top:20px">
        <div class="card"><div class="card-h"><h3>Verified projects</h3></div>${s.projects.length ? s.projects.map(pr => `<a class="rowlink" href="#/lab/projects/${pr.id}"><span class="m"><b>${esc(pr.title)}</b><span>${esc(pr.transformation || '')}</span></span><span class="badge b-green">Verified</span></a>`).join('') : `<div class="card-b small muted">No verified projects yet. Collect a part, make something, and submit it in RE:FORM LAB.</div>`}</div>
        <div class="card"><div class="card-h"><h3>Badges</h3></div><div class="card-b"><div class="badges big">${s.badges.map(b => `<div class="bdg ${b.got ? 'got' : ''}"><b>${esc(b.name)}</b><span>${esc(b.why)}</span></div>`).join('')}</div></div></div>
      </div>
      <div class="grid-2" style="margin-top:20px">
        <div class="card"><div class="card-h"><h3>Points record</h3><span class="small muted">Every point traces to a verified record</span></div>${s.events.length ? `<div class="table-wrap"><table class="tbl"><thead><tr><th>Record</th><th>Points</th><th>Date</th></tr></thead><tbody>${s.events.map(e => `<tr><td><a href="${e.ref}">${esc(e.t)}</a></td><td class="mono">+${e.p}</td><td>${fmtDate(e.at)}</td></tr>`).join('')}</tbody></table></div>` : '<div class="card-b small muted">No verified activity yet.</div>'}</div>
        <div class="card"><div class="card-h"><h3>How levels and points work</h3></div><div class="card-b">
          <dl class="dl">${DB.LEVELS.map(l => `<dt>${esc(l.name)}</dt><dd>${esc(l.need)}</dd>`).join('')}</dl>
          <p class="section-title" style="margin-top:14px">Points</p><dl class="dl">${DB.POINT_RULES.map(([t, n]) => `<dt>${esc(t)}</dt><dd class="mono">+${n}</dd>`).join('')}</dl>
          <p class="small muted" style="margin-top:10px">Requesting or collecting alone never counts as reuse. Points for reuse are added only after Operations verifies the project.</p></div></div>
      </div>
      ${mine ? `<div class="card" style="margin-top:20px"><div class="card-h"><h3>University privileges</h3><span class="small muted">Proposals: each needs approval from the department named</span></div><div class="table-wrap"><table class="tbl"><thead><tr><th>Privilege</th><th>From level</th><th>Department</th><th>Status</th></tr></thead><tbody>${privs.map(v => `<tr><td><b>${esc(v.title)}</b></td><td>${esc(DB.LEVELS.find(l => l.key === v.level)?.name || '')}${order.indexOf(v.level) <= have ? ' <span class="badge b-green">level reached</span>' : ''}</td><td>${esc(v.owner)}</td><td><span class="badge b-amber">${esc(v.status)}</span></td></tr>`).join('')}</tbody></table></div></div>` : ''}`,
    mount(el) { $('#prt', el)?.addEventListener('click', () => window.print()); } };
}

// ---------- inter-faculty league (normalised by faculty size) ----------
export function league(ctx) {
  const u = ctx.u, d = DB.data();
  const uniId = ctx.query.uni || u.universityId || 'UN1';
  const facs = d.faculties.filter(f => f.universityId === uniId);
  const rows = facs.map(f => {
    const members = d.users.filter(x => x.facultyId === f.id && ['student', 'faculty'].includes(x.role));
    const scores = members.map(x => DB.scoreOf(x.id));
    const points = scores.reduce((a, s) => a + s.points, 0), active = scores.filter(s => s.points > 0).length;
    const projects = d.projects.filter(p => p.facultyId === f.id && p.status === 'verified').length;
    const units = d.claims.filter(c => c.facultyId === f.id && c.status === 'completed').reduce((a, c) => a + c.qty, 0);
    const per100 = f.students ? points / f.students * 100 : 0;
    return { f, points, active, projects, units, per100 };
  }).sort((a, b) => b.per100 - a.per100 || b.projects - a.projects);
  return { title: 'Faculty league',
    html: `<div class="page-h"><div><p class="small muted" style="font-weight:700">RE:FORM LAB</p><h1 class="wide">Inter-faculty league</h1><p>Faculties compete on verified reuse, not on how many students they have. Ranking uses verified points per 100 enrolled students, so small and large faculties compete fairly.</p></div>
      <form id="lg"><select class="input" name="uni" aria-label="University" style="min-width:260px">${options((d.universities || []).map(x => ({ value: x.id, label: x.name })), uniId)}</select></form></div>
      <div class="card"><div class="table-wrap"><table class="tbl"><thead><tr><th>#</th><th>Faculty</th><th>Enrolled (demo)</th><th>Points per 100 students</th><th>Verified points</th><th>Verified projects</th><th>Units reused</th><th>Active members</th></tr></thead>
        <tbody>${rows.map((r, i) => `<tr><td class="mono">${i + 1}</td><td><b>${esc(r.f.name)}</b></td><td>${fmtNum(r.f.students || 0)}</td><td class="mono"><b>${r.per100.toFixed(1)}</b></td><td class="mono">${r.points}</td><td>${r.projects}</td><td>${r.units}</td><td>${r.active}</td></tr>`).join('')}</tbody></table></div>
        <div class="card-b small muted" style="border-top:1px solid var(--ink-100)">Points come only from verified records (see a Circular Portfolio for the rules). Project quality and material use are judged in each challenge by its jury; this table does not replace that judgement. Enrolment figures are demo numbers to be replaced by the registrar’s data.</div></div>`,
    mount(el) { $('#lg', el).addEventListener('change', e => { location.hash = '#/lab/league?uni=' + e.target.value; }); } };
}

// ---------- sustainability dashboard + annual report ----------
const IND = [
  ['declaredQty', 'Units declared after events', 'Units on material records created in the period', 'Material register', 'Measured', 'Counts parts declared on RE:FORM only, not all campus waste.'],
  ['inspectedItems', 'Parts inspected', 'Records with an inspection decision dated in the period', 'Inspection records', 'Measured', 'A record is one part type; quantities vary.'],
  ['approvedQty', 'Units approved for reuse', 'Units on records approved or approved with restrictions', 'Inspection records', 'Measured', 'Approval is a human judgement at the time of inspection.'],
  ['hubUnits', 'Units moved into the Material Hub', 'Units routed to the Hub in the period', 'Hub route records', 'Measured', 'Includes parts later requested or recycled.'],
  ['collectedQty', 'Units collected', 'Units with a handover confirmed by staff', 'Handover records', 'Measured', 'Collection alone is not counted as reuse.'],
  ['reusedQty', 'Units with a verified second life', 'Units in claims linked to a project verified by Operations', 'Verified projects', 'Verified', 'Counted in the period the project was verified.'],
  ['reusedKg', 'Weight reused (kg)', 'Measured weight per unit × reused units, only where weight was measured', 'Material register', 'Measured, partial', 'Covers only parts that were weighed.'],
  ['recycledKg', 'Weight sent to approved recycling (kg)', 'Weighed at pickup by the recycler', 'Route records', 'Measured', 'Kept separate from reuse. Disposal is not counted here.'],
  ['students', 'Students taking part', 'Students with a request or a verified project in the period', 'Claims and LAB', 'Measured', 'Counts people, not hours.'],
  ['faculties', 'Faculties taking part', 'Faculties named on active claims', 'Claim register', 'Measured', ''],
  ['projects', 'Verified second-life projects', 'Projects verified by Operations', 'LAB projects', 'Verified', ''],
  ['verifiedSaving', 'Documented avoided procurement (EGP)', 'Savings entered by Operations with evidence on verified projects', 'Verified projects', 'Verified', 'Only where a cancelled or avoided purchase is documented.'],
  ['estimatedSaving', 'Estimated savings (EGP)', '(Replacement price − preparation cost) × collected units', 'Material register', 'Estimate', 'An estimate, never added to verified savings.']
];
const MAP = [
  ['UI GreenMetric 2026', 'WS1 · 3R (Reduce, Reuse, Recycle) program for university waste', 'Evidence that a 3R program runs, and how much of it is implemented: declarations, Hub inventory, verified reuse, recycling records.'],
  ['UI GreenMetric 2026', 'WS4 · Inorganic waste treatment', 'Share of inorganic event leftovers that were reused or recycled rather than discarded, for the declared stream only.'],
  ['UI GreenMetric 2026', 'ED4 / ED5 · Sustainability events and student-organization activities', 'Challenges, workshops and student activities run through RE:FORM LAB.'],
  ['UI GreenMetric 2026', 'GD3 · Sustainability report · GD6 · ICT for sustainability programs', 'The annual RE:FORM report as one input; the platform as an ICT tool for planning and monitoring.'],
  ['THE Sustainability Impact Ratings 2026', '12.3.1 Waste tracking · 12.3.2 Proportion of waste recycled', 'Measured tonnes recycled for the declared stream. Note: reuse is not recycling in THE’s definition, so reuse is reported separately; university-wide totals need the facilities team’s data.'],
  ['THE Sustainability Impact Ratings 2026', '12.2.4 Policy on waste disposal (landfill)', 'Event clearance procedure and Hub SOP as evidence of a practice that measures what is recycled.'],
  ['THE Sustainability Impact Ratings 2026', '12.4.1 Publication of a sustainability report · 17.3 SDG reports', 'The annual report can feed the university’s own sustainability or SDG 12 report.'],
  ['UN SDGs', 'SDG 12 (responsible consumption), SDG 4 (quality education), SDG 11 (sustainable campuses)', 'Mapping only where the indicators above give evidence.']
];
export function reports(ctx) {
  const u = ctx.u, d = DB.data(), P = DB.periods();
  const per = P.find(p => p.key === ctx.query.p) || P[0];
  const prev = per.key === 'ay' ? P[3] : per.key === 'spring' ? P[1] : null;
  const uniId = ctx.query.uni != null ? ctx.query.uni : (u.role === 'ops' ? '' : u.universityId || '');
  const un = DB.university(uniId);
  const R = DB.periodReport(uniId ? { universityId: uniId } : null, per.from, per.to);
  const Q = prev ? DB.periodReport(uniId ? { universityId: uniId } : null, prev.from, prev.to) : null;
  const val = (k, r) => k.endsWith('Saving') ? 'EGP ' + fmtNum(Math.round(r[k])) : k.endsWith('Kg') ? (Math.round(r[k] * 10) / 10) + ' kg' : fmtNum(r[k]);
  const tone = s => s === 'Verified' ? 'b-green' : s === 'Estimate' ? 'b-amber' : 'b-blue';
  const csv = () => DB.toCSV([['Indicator', 'Value', 'Previous period', 'Definition', 'Data source', 'Status', 'Limitations', 'Reporting period', 'Scope']].concat(IND.map(i => [i[1], val(i[0], R), Q ? val(i[0], Q) : '', i[2], i[3], i[4], i[5], `${per.label} (${per.from} to ${per.to})`, un ? un.name : 'All universities'])));
  return { title: 'Sustainability reports',
    html: `<div class="report-cover print-only"><p>RE:FORM</p><h1>University Sustainability &amp; Circularity Report</h1><p><span>${esc(un ? un.name : 'All participating universities')}</span> · <span>${esc(per.label)}</span></p></div>
      <div class="page-h"><div><h1 class="wide">Sustainability dashboard</h1><p>Indicators the university can use in its own sustainability reporting. Verified results, measured counts and estimates are always shown apart. RE:FORM provides evidence; it does not promise any ranking result.</p></div>
      <div class="actions no-print"><form id="rf" style="display:flex;gap:8px;flex-wrap:wrap"><select class="input" name="p" aria-label="Reporting period" style="width:auto">${options(P.map(p => ({ value: p.key, label: p.label })), per.key)}</select>${u.role === 'ops' ? `<select class="input" name="uni" aria-label="University" style="width:auto">${options((d.universities || []).map(x => ({ value: x.id, label: x.name })), uniId, 'All universities')}</select>` : ''}</form>
        ${DB.can(u, 'impact.export') ? '<button class="btn btn-secondary" id="csv">Export CSV</button><button class="btn btn-primary" id="pdf">Annual report (PDF)</button>' : ''}</div></div>
      <p class="small muted" style="margin-bottom:12px">Reporting period: <b>${esc(per.label)}</b> (${fmtDate(per.from)} – ${fmtDate(per.to)}) · Scope: <b>${esc(un ? un.name : 'All universities')}</b> · <span class="demo-flag">DEMO DATA</span></p>
      <div class="kpis"><div class="kpi"><div class="l">Units with verified second life</div><div class="v">${fmtNum(R.reusedQty)}</div><div class="s">verified</div></div><div class="kpi"><div class="l">Units collected</div><div class="v">${fmtNum(R.collectedQty)}</div><div class="s">handover confirmed</div></div><div class="kpi"><div class="l">Recycled (weighed)</div><div class="v">${Math.round(R.recycledKg * 10) / 10} kg</div><div class="s">kept apart from reuse</div></div><div class="kpi"><div class="l">Documented avoided procurement</div><div class="v">EGP ${fmtNum(R.verifiedSaving)}</div><div class="s">verified with evidence</div></div></div>
      <div class="card" style="margin-top:20px"><div class="card-h"><h3>Material flow and engagement indicators</h3>${Q ? `<span class="small muted">Compared with ${esc(prev.label)}</span>` : ''}</div><div class="table-wrap"><table class="tbl"><thead><tr><th>Indicator</th><th>Value</th>${Q ? '<th>Previous</th>' : ''}<th>Definition and method</th><th>Source</th><th>Status</th><th>Limitations</th></tr></thead>
        <tbody>${IND.map(i => `<tr><td><b>${esc(i[1])}</b></td><td class="mono">${val(i[0], R)}</td>${Q ? `<td class="mono">${val(i[0], Q)}</td>` : ''}<td class="small">${esc(i[2])}</td><td class="small">${esc(i[3])}</td><td><span class="badge ${tone(i[4])}">${esc(i[4])}</span></td><td class="small">${esc(i[5] || '—')}</td></tr>`).join('')}</tbody></table></div></div>
      <div class="card" style="margin-top:20px"><div class="card-h"><div><h3>Where this data may support university reporting</h3><p class="small muted">Checked against the UI GreenMetric 2026 guideline and the THE Sustainability Impact Ratings 2026 methodology (v1.1). Frameworks change every year: re-check before each submission.</p></div></div><div class="table-wrap"><table class="tbl"><thead><tr><th>Framework</th><th>Indicator</th><th>What RE:FORM data can contribute</th></tr></thead><tbody>${MAP.map(m => `<tr><td><b>${esc(m[0])}</b></td><td>${esc(m[1])}</td><td class="small">${esc(m[2])}</td></tr>`).join('')}</tbody></table></div>
        <div class="card-b small muted" style="border-top:1px solid var(--ink-100)">Data quality: counts come from platform records; weights exist only where parts were weighed; savings count only with evidence. No CO₂ figure is given because no defensible conversion method is configured. Universities submit to rankings themselves, and RE:FORM data is one input among many.</div></div>`,
    mount(el) {
      $('#rf', el).addEventListener('change', () => { const v = Object.fromEntries(new FormData($('#rf', el))); const p = new URLSearchParams(); p.set('p', v.p); if (v.uni != null) p.set('uni', v.uni); location.hash = '#/reports?' + p; });
      $('#pdf', el)?.addEventListener('click', () => window.print());
      $('#csv', el)?.addEventListener('click', () => download(`RE-FORM-sustainability-${per.key}-${uniId || 'all'}.csv`, csv()));
    } };
}

// ---------- sponsorship management ----------
export const PACKAGES = [
  { key: 'hub', name: 'Material Hub Sponsor', range: 'EGP 100–150K', supports: 'Shelving, fixtures, labels, preparation tools', deliverables: 'Equipped Hub zones; inventory capacity added', visibility: 'Approved plaque in the Hub; annual report acknowledgement', reporting: 'Annual Hub use report', duration: '12 months' },
  { key: 'challenge', name: 'Circular Design Challenge Sponsor', range: 'EGP 50–100K', supports: 'One challenge: brief, prizes, workshop, fabrication costs', deliverables: 'Challenge run with a jury; winning projects verified', visibility: 'Challenge naming where approved; event branding', reporting: 'Challenge outcome report', duration: 'One semester' },
  { key: 'program', name: 'Annual Sustainability Program Sponsor', range: 'EGP 150K', supports: 'Year-round engagement, awareness, impact reporting', deliverables: 'Two challenges, four workshops, annual report', visibility: 'Recognition in approved communications', reporting: 'Semester and annual reports', duration: '12 months' },
  { key: 'workshop', name: 'Workshop Sponsor', range: 'EGP 25–50K', supports: 'Hands-on workshops (design for disassembly, safe reuse)', deliverables: 'Workshops delivered with attendance records', visibility: 'Named on workshop materials', reporting: 'Attendance and feedback summary', duration: 'Per workshop series' },
  { key: 'lab', name: 'Equipment & Lab Sponsor', range: 'EGP 100–200K', supports: 'Fabrication equipment, approved lab-access programs', deliverables: 'Equipment installed; access hours logged', visibility: 'Approved recognition at the lab', reporting: 'Usage report', duration: '12–24 months' }
];
export function sponsors(ctx) {
  const d = DB.data(), u = ctx.u;
  const list = (d.sponsors || []).filter(s => u.role === 'ops' || s.universityId === u.universityId);
  const pkg = k => PACKAGES.find(p => p.key === k);
  return { title: 'Sponsorships',
    html: `<div class="page-h"><div><h1 class="wide">Sponsorships</h1><p>Structured packages that fund the Hub, challenges and workshops. Sponsorship is complementary income: it is never counted as university savings, and RE:FORM must stay viable without it. Every benefit needs university approval.</p></div></div>
      <div class="notice warn" style="margin-bottom:20px"><b>No sponsor has signed.</b> The records below are fictional demo prospects that show how the pipeline is tracked.</div>
      <h2 class="section-title">Packages</h2>
      <div class="card"><div class="table-wrap"><table class="tbl"><thead><tr><th>Package</th><th>Contribution</th><th>Supports</th><th>Deliverables</th><th>Visibility (after approval)</th><th>Reporting</th><th>Duration</th></tr></thead><tbody>${PACKAGES.map(p => `<tr><td><b>${esc(p.name)}</b></td><td class="mono">${esc(p.range)}</td><td class="small">${esc(p.supports)}</td><td class="small">${esc(p.deliverables)}</td><td class="small">${esc(p.visibility)}</td><td class="small">${esc(p.reporting)}</td><td>${esc(p.duration)}</td></tr>`).join('')}</tbody></table></div>
        <div class="card-b small muted" style="border-top:1px solid var(--ink-100)">Approval requirements for every package: university sponsorship policy, brand approval for any logo, no access to student personal data, and a written agreement before any activity starts.</div></div>
      <h2 class="section-title" style="margin-top:24px">Pipeline</h2>
      <div class="card">${list.length ? `<div class="table-wrap"><table class="tbl"><thead><tr><th>Prospect</th><th>Package</th><th>Amount</th><th>Status</th><th>University</th><th>Note</th></tr></thead><tbody>${list.map(s => `<tr><td><b>${esc(s.company)}</b></td><td>${esc(pkg(s.pkg)?.name || s.pkg)}</td><td class="mono">EGP ${fmtNum(s.amount)}</td><td><span class="badge ${s.status === 'Signed' ? 'b-green' : 'b-amber'}">${esc(s.status)}</span></td><td class="small">${esc(DB.university(s.universityId)?.name || '')}</td><td class="small">${esc(s.note)}</td></tr>`).join('')}</tbody></table></div>` : empty('No prospects yet', 'Add prospects when talks start.')}
        <div class="card-b small muted" style="border-top:1px solid var(--ink-100)">Pipeline value is not revenue. The financial model counts sponsorship as probability-weighted and separate from university contracts.</div></div>`
  };
}
