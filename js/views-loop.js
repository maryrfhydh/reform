/* The rest of the loop: the Material Hub (where unclaimed parts go), owners and recyclers,
   and what every party gives and gets (Value & return). */
import * as DB from './db.js';
import { esc, $$, fmtDate, fmtNum, inspBadge, empty, modal, toast, result } from './ui.js';
import { routeModal } from './views-materials.js';

const flow = () => `<div class="flow" aria-label="The RE:FORM operating cycle">
  <span>Declaration</span><em>→</em><span>Inspection</span><em>→</em><span>Classification</span><em>→</em><span class="k">Material Hub storage</span><em>→</em><span>Digital inventory</span><em>→</em><span>Request</span><em>→</em><span>Approval &amp; allocation</span><em>→</em><span>Collection</span><em>→</em><span class="k">Verified second life</span><em>→</em><span>Impact report</span></div>
  <div class="flow" style="margin-top:8px"><span>Already requested before the event?</span><em>→</em><span>Handed over at teardown</span><em>·</em><span>Not reusable?</span><em>→</em><span>Back to owner</span><em>or</em><span>Approved recycler, last</span></div>`;
const daysLeft = until => Math.round((new Date(until) - new Date(new Date().toISOString().slice(0, 10))) / 864e5);
export const STAGE = { transit: 'In Transit', received: 'Received at Hub', prep: 'Needs Preparation', stored: 'Available' };

// ---------- Material Hub ----------
export function libraryView(ctx) {
  const u = ctx.u, d = DB.data();
  const mineFirst = (d.libraries || []).slice().sort((a, b) => (b.universityId === u.universityId) - (a.universityId === u.universityId));
  const libs = ['ops', 'organizer'].includes(u.role) || !u.universityId ? mineFirst : mineFirst.filter(l => l.universityId === u.universityId);
  const inHub = lib => d.materials.filter(m => m.inLibrary && m.inLibrary.libraryId === lib.id && DB.shelfQty(m) > 0);
  const staff = DB.can(u, 'hub.operate');
  const libIds = libs.map(l => l.id), uniIds = libs.map(l => l.universityId);
  const pending = staff ? d.materials.filter(m => DB.unrouted(m) && uniIds.includes(DB.event(m.eventId)?.universityId)) : [];
  const intake = staff ? d.materials.filter(m => m.inLibrary && libIds.includes(m.inLibrary.libraryId) && ['transit', 'received', 'prep'].includes(m.inLibrary.stage)) : [];
  const overdue = staff ? d.materials.filter(m => DB.libraryOverdue(m) && libIds.includes(m.inLibrary.libraryId)) : [];
  const left = d.materials.filter(m => uniIds.includes(DB.event(m.eventId)?.universityId)).flatMap(m => (m.routes || []).filter(r => r.route !== 'library').map(r => ({ m, r }))).sort((a, b) => b.r.at.localeCompare(a.r.at));
  const btn = (attr, id, label) => `<button class="btn btn-secondary btn-sm" ${attr}="${id}">${label}</button>`;
  const row = (m, sub, right) => `<a class="rowlink" href="#/materials/${m.id}"><span class="m"><b>${esc(m.name)}</b><span>${m.id} · ${sub}</span></span>${right || ''}</a>`;
  const queue = (id, title, items, empt, render) => `<div class="card" id="${id}"><div class="card-h"><h3>${title}</h3><span class="badge">${items.length}</span></div>${items.length ? items.map(render).join('') : `<div class="card-b small muted">${empt}</div>`}</div>`;
  const line = (m, sub, right, b) => `<div style="display:flex;align-items:center;gap:8px;padding-inline-end:16px">${row(m, sub, right)}${b}</div>`;
  return {
    title: 'Material Hub',
    html: `<div class="page-h"><div><h1 class="wide">Material Hub</h1><p>The physical centre of RE:FORM: a space the university provides, where leftover parts are received, inspected, sorted, stored, prepared and collected. Every shelf position is tracked in the digital inventory. The university keeps ownership of its materials.</p></div></div>
      <div class="card card-b" style="margin-bottom:24px">${flow()}</div>
      <h2 class="section-title">Six operating zones</h2>
      <div class="zones">${DB.HUB_ZONES.map(z => `<div class="zone"><span class="zc">${z.code}</span><b>${esc(z.name)}</b><p>${esc(z.does)}</p></div>`).join('')}</div>
      ${staff ? `<h2 class="section-title" style="margin-top:24px">What needs you now</h2><div class="todo">
        <a href="#/library" data-jump="q-route" class="${pending.length ? 'hot' : 'zero'}"><span class="n">${pending.length}</span><span class="t">Unclaimed after teardown</span><span class="d">Send to the Hub, back to the owner, or to a recycler.</span></a>
        <a href="#/library" data-jump="q-intake" class="${intake.length ? 'hot' : 'zero'}"><span class="n">${intake.length}</span><span class="t">Arriving at the Hub</span><span class="d">Receive, record the shelf, prepare if needed.</span></a>
        <a href="#/library" data-jump="q-over" class="${overdue.length ? 'hot' : 'zero'}"><span class="n">${overdue.length}</span><span class="t">Hold period ended</span><span class="d">Recycle or return what nobody requested.</span></a></div>
        <div class="grid-3" style="margin-bottom:24px">
          ${queue('q-route', 'Unclaimed after teardown', pending, 'Nothing waiting. Every part has a next user or a route.', m => line(m, `<span>${DB.availableQty(m)} ${esc(m.unit)} unclaimed</span>`, inspBadge(m.inspection.status), btn('data-route', m.id, 'Route')))}
          ${queue('q-intake', 'Arriving at the Hub', intake, 'No parts in transit or waiting for preparation.', m => line(m, `<span>${esc(STAGE[m.inLibrary.stage])}</span>${m.inLibrary.via ? ` · <span>${esc(m.inLibrary.via)}</span>` : ''}`, '', m.inLibrary.stage === 'prep' ? btn('data-prep', m.id, 'Prepared') : btn('data-recv', m.id, 'Receive')))}
          ${queue('q-over', 'Hold period ended', overdue, 'No overdue parts.', m => line(m, `<span>Ended ${fmtDate(m.inLibrary.until)}</span>`, '', btn('data-route', m.id, 'Route')))}
        </div>` : ''}
      <h2 class="section-title" style="margin-top:24px">${libs.length > 1 ? 'Hubs' : 'Your university’s Hub'}</h2>
      ${libs.length ? `<div class="libs">${libs.map(lib => {
        const used = DB.libraryUse(lib), pct = Math.min(100, Math.round(100 * used / lib.capacity)), items = inHub(lib), un = DB.university(lib.universityId);
        return `<div class="card lib"><div class="card-b">
          <p class="small muted" style="font-weight:700">${esc(un?.name || '')} · ${esc(un ? DB.UNI_TYPE[un.type] : '')}</p>
          <h3 style="font-size:20px;margin-top:4px">${esc(lib.name)}</h3>
          <div class="meter ${pct >= 90 ? 'full' : ''}" role="meter" aria-valuemin="0" aria-valuemax="${lib.capacity}" aria-valuenow="${used}" aria-label="Shelf space used"><i style="width:${pct}%"></i></div>
          <p class="small"><b>${used}</b> <span>of ${lib.capacity} units on the shelves</span> · <span>${lib.capacity - used} free</span></p>
          <dl><dt>Place</dt><dd>${esc(lib.place)}</dd><dt>Run by</dt><dd>${esc(lib.keeper)}</dd><dt>Collection hours</dt><dd>${esc(lib.hours)}</dd><dt>Hold period</dt><dd>${lib.holdDays} days, then recycler or owner</dd><dt>Collection points</dt><dd>${(lib.points || []).map(esc).join(' · ') || '—'}</dd></dl></div>
          ${items.length ? items.map(m => { const dl = daysLeft(m.inLibrary.until), st = m.inLibrary.stage || 'stored'; return `<a class="rowlink" href="#/materials/${m.id}"><span class="m"><b>${esc(m.name)}</b><span>${m.id}${m.inLibrary.shelf ? ` · <span class="mono">${esc(m.inLibrary.shelf)}</span>` : ''} · <span>${DB.shelfQty(m)} ${esc(m.unit)} on the shelf</span> · <span>${DB.availableQty(m)} claimable</span></span></span><span class="badge ${st !== 'stored' ? 'b-blue' : dl < 0 ? 'b-red' : dl <= 7 ? 'b-amber' : 'b-gray'}">${st !== 'stored' ? esc(STAGE[st]) : dl < 0 ? 'Hold ended' : dl + ' days left'}</span></a>`; }).join('') : '<div class="card-b small muted" style="border-top:1px solid var(--ink-100)">The shelves are empty. Parts arrive here only when nobody claimed them before teardown.</div>'}
        </div>`; }).join('')}</div>` : `<div class="card">${empty('No Hub set up yet', 'Your university has not set up a Material Hub yet.')}</div>`}
      <div class="grid-2" style="margin-top:24px">
        <div class="card"><div class="card-h"><h3>Recycling partners</h3><span class="small muted">The last route, only for parts nobody can reuse</span></div>
          ${(d.recyclers || []).map(r => `<div class="rowlink" style="cursor:default"><span class="m"><b>${esc(r.name)}</b><span>${esc(r.accepts)}</span></span><span class="badge b-amber">${esc(r.status)}</span></div>`).join('')}</div>
        <div class="card"><div class="card-h"><h3>Left the loop</h3><span class="small muted">Returned or recycled, never just thrown away</span></div>
          ${left.length ? `<div class="table-wrap"><table class="tbl"><thead><tr><th>Material</th><th>Where it went</th><th>Quantity</th><th>Weighed</th><th>Date</th></tr></thead><tbody>${left.map(({ m, r }) => `<tr><td><a href="#/materials/${m.id}">${esc(m.name)}</a><br><span class="small muted">${m.id}</span></td><td>${esc(DB.ROUTE[r.route])}${r.recycler ? `<br><span class="small muted">${esc(r.recycler)}</span>` : ''}</td><td>${r.qty} ${esc(m.unit)}</td><td>${r.kg ? r.kg + ' kg' : '—'}</td><td>${fmtDate(r.at)}</td></tr>`).join('')}</tbody></table></div>` : '<div class="card-b small muted">Nothing has left the loop yet.</div>'}</div>
      </div>`,
    mount(el) {
      $$('[data-jump]', el).forEach(a => a.addEventListener('click', e => { e.preventDefault(); document.getElementById(a.dataset.jump)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }));
      $$('[data-route]', el).forEach(b => b.addEventListener('click', e => { e.preventDefault(); routeModal(ctx, DB.material(b.dataset.route)); }));
      $$('[data-recv]', el).forEach(b => b.addEventListener('click', e => { e.preventDefault(); receiveModal(ctx, DB.material(b.dataset.recv)); }));
      $$('[data-prep]', el).forEach(b => b.addEventListener('click', e => { e.preventDefault(); if (result(DB.markPrepared(ctx.u, b.dataset.prep, ''), 'Preparation recorded. The part is now available.')) ctx.refresh(); }));
    }
  };
}
export function receiveModal(ctx, m) {
  const lib = DB.library(m.inLibrary?.libraryId);
  modal({
    title: `Receive ${m.id} at the Hub`, submit: 'Confirm receipt',
    body: `<p class="small muted"><span>${esc(m.name)}</span> · ${DB.availableQty(m)} ${esc(m.unit)} · <span>${esc(lib?.name || '')}</span></p>
      <div class="field"><label for="hs">Storage location (zone-rack-shelf)</label><input class="input mono" id="hs" name="shelf" placeholder="T-B2" required pattern="T-[A-Za-z][0-9]{1,2}"><span class="hint">T is the Storage Area. Rack letter, shelf number: for example T-B2.</span></div>
      <label class="check"><input type="checkbox" name="needsPrep" value="1"> <span>Needs preparation first (cleaning, cutting, simple repair). It will be offered after preparation.</span></label>`,
    onSubmit: v => DB.receiveAtHub(ctx.u, m.id, v)
  }).then(r => { if (r) { toast('Received and shelved.'); ctx.refresh(); } });
}
// ---------- Value & return ----------
export function valueView(ctx) {
  const u = ctx.u;
  const scopeUni = ['admin', 'faculty', 'student'].includes(u.role) ? u.universityId : null;
  const I = DB.impact(scopeUni ? { universityId: scopeUni } : null);
  const un = scopeUni ? DB.university(scopeUni) : null;
  const egp = n => 'EGP ' + fmtNum(Math.round(n));
  const party = (name, gives, gets, numLabel, num, note) => `<div class="party"><h3>${esc(name)}</h3>
    <div class="gv"><b>Gives</b><span>${esc(gives)}</span><b>Gets</b><span>${esc(gets)}</span></div>
    <div class="num"><span>${esc(numLabel)}</span><strong>${num}</strong></div>${note ? `<p class="small muted">${esc(note)}</p>` : ''}</div>`;
  return {
    title: 'Value & return',
    html: `<div class="page-h"><div><h1 class="wide">Value & return</h1><p><span>Small give, real return. What each party puts in, what it gets back, and what the records show so far.</span> ${un ? `<span>Scope:</span> <b>${esc(un.name)}</b>` : '<span>Scope: all universities</span>'}</p></div></div>
      <div class="card card-b" style="margin-bottom:24px">${flow()}</div>
      <h2 class="section-title">Who gives what, who gets what</h2>
      <div class="give-get">
        ${party('The university', 'Its own event materials, permissions, a small storage area for the library.', 'Outside funding from sponsors, avoided purchases, sustainability evidence it can report.', 'Verified savings', egp(I.verifiedSaving), `Estimated savings: ${egp(I.estimatedSaving)} (replacement price minus preparation cost). Target: EGP 20–30K a month in verified savings covers the EGP 240–360K yearly subscription.`)}
        ${party('Students', 'Design, prototyping and making.', 'Free material for real projects, a product with a real user, portfolio work, recognition in challenges.', 'Students taking part', fmtNum(I.studentsActive), `${I.projects} verified second-life project${I.projects === 1 ? '' : 's'} so far.`)}
        ${party('Faculties', 'A needs list, workshop time, clean offcuts.', 'Project material and real course briefs, matched before the event ends.', 'Units collected by faculties', fmtNum(I.collectedQty), `${I.faculties} faculties named on claims.`)}
        ${party('Exhibiting companies and sponsors', 'A parts list, the parts they do not want back, sponsorship.', 'A lighter teardown, their name in daily use on campus, traceable data for ESG reporting, contact with student talent.', 'Units handed over instead of discarded', fmtNum(I.collectedQty), 'EGX-listed companies must make ESG disclosures (FRA decrees 107 and 108 of 2021).')}
        ${party('Makers and recyclers', 'Finishing work, and the approved recycling route as the last option.', 'Sorted material with a known quantity, weight and pickup date.', 'Weighed and recycled', fmtNum(I.recycledKg) + ' kg', `${I.libraryQty} units are still in campus libraries, waiting for a next user.`)}
        ${party('RE:FORM (the business)', 'The platform, the operating playbook, coordination and impact reporting.', 'Setup fee EGP 250–350K, yearly subscription EGP 240–360K, sponsorship packages EGP 50–150K, 10–20% margin on products made.', 'Second-life rate', Math.round(I.secondLifePct * 100) + '%', 'Share of approved units with a verified second life.')}
      </div>
      <div class="grid-2" style="margin-top:24px">
        <div class="card"><div class="card-h"><h3>Who pays, and when</h3></div><div class="card-b">
          <ol class="vsteps"><li class="done">Sponsors cover the 6-month pilot: 3 × EGP 100K = EGP 300K.</li><li class="done">The pilot runs on one campus, one event, one booth.</li><li class="now">The university subscribes only after it sees measured results.</li></ol>
          <p class="small muted" style="margin-top:12px">Sponsor packages: material sponsor EGP 50K, challenge sponsor EGP 100K, circular booth EGP 150K. No sponsor is committed yet. Sponsorship is project income, so it is never counted as university savings.</p></div></div>
        <div class="card"><div class="card-h"><h3>Where the pilot money goes</h3></div><div class="card-b hbars">
          ${[['Coordinator and handling', 90], ['Prototyping and making', 75], ['Storage and fixtures (the library)', 60], ['Software and AI', 50], ['Events and contingency', 25]].map(([l, v]) => `<div class="hbar"><span>${esc(l)}</span><div class="bar"><i style="width:${Math.round(100 * v / 90)}%"></i></div><b class="mono">${v}K</b></div>`).join('')}
          <p class="small muted" style="margin-top:8px">Total EGP 300K. Planning figures, to be replaced with supplier quotes.</p></div></div>
      </div>
      <p class="small muted" style="margin-top:16px">Prices, costs and targets are planning assumptions, not results. Savings count only after Operations verifies them with evidence. ${['admin', 'ops'].includes(u.role) ? '<a href="#/admin/business">Full business overview</a>' : ''}</p>`
  };
}
