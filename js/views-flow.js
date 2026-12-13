/* Claims, events & booths, demand matching */
import * as DB from './db.js';
import { esc, $, $$, fmtDate, fmtTime, today, inspBadge, claimBadge, eventBadge, lifeBadge, modal, confirmBox, result, toast, options, empty } from './ui.js';
import { claimModal } from './views-materials.js';

const rowsClickable = el => $$('[data-go]', el).forEach(r => r.addEventListener('click', e => { if (!e.target.closest('a,button')) location.hash = r.dataset.go; }));
const claimRow = (c, showUser) => { const m = DB.material(c.materialId); return `<tr class="click" data-go="#/claims/${c.id}"><td><a href="#/claims/${c.id}">${c.id}</a></td><td><b>${esc(m?.name || '')}</b><br><span class="small muted">${m?.id} · ${esc(DB.event(m?.eventId)?.name || '')}</span></td>${showUser ? `<td>${esc(DB.user(c.userId)?.name || '')}<br><span class="small muted">${esc(DB.ROLES[DB.user(c.userId)?.role]?.short || '')} · ${esc(DB.faculty(c.facultyId)?.name || '')}</span></td>` : ''}<td>${c.qty} ${esc(m?.unit || '')}</td><td>${claimBadge(c.status)}${c.backupUserId ? '<br><span class="small muted">Backup set</span>' : ''}</td><td>${fmtDate(c.deadline)}</td><td>${fmtDate(c.createdAt)}</td></tr>`; };

// ---------- claims ----------
export function myClaims(ctx) {
  const mine = DB.data().claims.filter(c => c.userId === ctx.u.id || (ctx.u.role === 'faculty' && c.facultyId === ctx.u.facultyId));
  const open = mine.filter(c => ['pending', 'approved', 'ready'].includes(c.status));
  const rest = mine.filter(c => !open.includes(c));
  const table = list => `<div class="table-wrap"><table class="tbl"><thead><tr><th>Claim</th><th>Material</th>${ctx.u.role === 'faculty' ? '<th>Claimant</th>' : ''}<th>Qty</th><th>Status</th><th>Collect by</th><th>Submitted</th></tr></thead><tbody>${list.map(c => claimRow(c, ctx.u.role === 'faculty')).join('')}</tbody></table></div>`;
  return { title: 'My claims',
    html: `<div class="page-h"><div><h1 class="wide">${ctx.u.role === 'faculty' ? 'Faculty claims' : 'My claims'}</h1><p>${ctx.u.role === 'faculty' ? 'Claims by you and by students of your faculty.' : 'Track every material you have claimed, from request to second life.'}</p></div><a class="btn btn-primary" href="#/marketplace">Find materials</a></div>
      <div class="stack"><div class="card"><div class="card-h"><h3>Open</h3><span class="small muted">${open.length}</span></div>${open.length ? table(open) : empty('No open claims', 'Claim a material from the marketplace.', '<a class="btn btn-secondary" href="#/marketplace">Open marketplace</a>')}</div>
      <div class="card"><div class="card-h"><h3>History</h3><span class="small muted">${rest.length}</span></div>${rest.length ? table(rest) : '<div class="card-b small muted">Nothing here yet.</div>'}</div></div>`,
    mount: rowsClickable };
}
export function manageClaims(ctx) {
  const st = ctx.query.status || 'pending';
  const all = DB.data().claims.filter(c => ctx.u.role !== 'admin' || DB.event(DB.material(c.materialId)?.eventId)?.universityId === ctx.u.universityId);
  const tabs = ['pending', 'approved', 'ready', 'collected', 'completed', 'rejected', 'expired', 'all'];
  const list = st === 'all' ? all : all.filter(c => c.status === st);
  const count = s => s === 'all' ? all.length : all.filter(c => c.status === s).length;
  return { title: 'Claim management',
    html: `<div class="page-h"><div><h1 class="wide">Claim management</h1><p>${ctx.u.role === 'admin' ? `Claims on materials from events at <b>${esc(DB.university(ctx.u.universityId)?.name || '')}</b>.` : 'Claims across all universities.'} Approve or reject requests, assign backups, mark collections and confirm handovers. You cannot approve your own claims.</p></div><button class="btn btn-secondary" id="exp">Run expiry check</button></div>
      <div class="actions" style="margin-bottom:12px">${tabs.map(t => `<a class="btn btn-sm ${t === st ? 'btn-dark' : 'btn-secondary'}" href="#/claims/manage?status=${t}">${t === 'all' ? 'All' : DB.CLAIM[t]} <span class="muted" style="${t === st ? 'color:#C9CCE0' : ''}">${count(t)}</span></a>`).join('')}</div>
      <div class="card">${list.length ? `<div class="table-wrap"><table class="tbl"><thead><tr><th>Claim</th><th>Material</th><th>Claimant</th><th>Qty</th><th>Status</th><th>Collect by</th><th>Submitted</th></tr></thead><tbody>${list.map(c => claimRow(c, true)).join('')}</tbody></table></div>` : empty('No claims here', 'Claims in this status will appear here.')}</div>`,
    mount(el) { rowsClickable(el); $('#exp', el).addEventListener('click', () => { const n = DB.runExpiry(); toast(n ? `${n} claim(s) expired. Backups were offered where assigned.` : 'No claims are past their deadline.'); ctx.refresh(); }); } };
}
export function claimDetail(ctx) {
  const c = DB.claim(ctx.params.id), u = ctx.u;
  if (!c) return { title: 'Claim', html: `<div class="card">${empty('Claim not found', '', '<a class="btn btn-primary" href="#/">Dashboard</a>')}</div>` };
  const m = DB.material(c.materialId), ev = DB.event(m.eventId), claimant = DB.user(c.userId);
  const allowed = c.userId === u.id || ['ops', 'admin'].includes(u.role) || (ev && ev.organizerId === u.id) || (u.role === 'faculty' && u.facultyId === c.facultyId) || c.backupUserId === u.id;
  if (!allowed) return { title: 'Claim', html: `<div class="card">${empty('You cannot view this claim', 'Only the claimant, their faculty, the organizer and Operations can see it.', '<a class="btn btn-primary" href="#/">Dashboard</a>')}</div>` };
  const order = c.pickup ? ['approved', 'ready', 'collected', 'completed'] : ['pending', 'approved', 'ready', 'collected', 'completed'];
  const idx = order.indexOf(c.status);
  const canDecide = DB.can(u, 'claim.decide', c) && c.status === 'pending';
  const op = DB.can(u, 'claim.operate');
  const proj = DB.data().projects.find(p => p.claimIds.includes(c.id) && p.status !== 'rejected');
  const btns = [];
  if (canDecide) btns.push('<button class="btn btn-primary" id="appr">Approve</button>', '<button class="btn btn-danger" id="rej">Reject</button>');
  if (c.status === 'pending' && c.userId === u.id && !DB.can(u, 'claim.decide', c) && ['ops', 'admin'].includes(u.role)) btns.push('<span class="small muted">You cannot approve your own claim.</span>');
  if (op && ['pending', 'approved', 'ready'].includes(c.status)) btns.push('<button class="btn btn-secondary" id="bk">Assign backup</button>');
  if (op && c.status === 'approved') btns.push(`<button class="btn btn-primary" id="rdy" ${['teardown', 'closed'].includes(ev.status) ? '' : 'title="Confirm teardown first"'}>Mark ready for collection</button>`);
  if (op && c.status === 'ready') btns.push('<button class="btn btn-primary" id="ho">Confirm handover</button>');
  if (op && ['approved', 'ready'].includes(c.status)) btns.push('<button class="btn btn-danger" id="xp">Expire</button>');
  if (DB.can(u, 'claim.cancel', c)) btns.push('<button class="btn btn-danger" id="cn">Cancel claim</button>');
  if (c.status === 'collected' && !proj && (c.userId === u.id || (u.role === 'faculty' && c.facultyId === u.facultyId))) btns.push(`<a class="btn btn-tag" href="#/lab/projects/new?claim=${c.id}">Record second life</a>`);
  return { title: 'Claim ' + c.id,
    crumbs: [[['ops', 'admin'].includes(u.role) ? 'Claim management' : 'My claims', ['ops', 'admin'].includes(u.role) ? '#/claims/manage' : '#/claims'], [c.id]],
    html: `<div class="page-h"><div><p class="small muted" style="font-weight:700">${c.id}</p><h1 class="wide"><span>${c.qty} ${esc(m.unit)}</span> · <span>${esc(m.name)}</span></h1><div style="margin-top:8px">${claimBadge(c.status)}</div></div><div class="actions">${btns.join('')}</div></div>
      ${['rejected', 'expired', 'cancelled'].includes(c.status) ? '' : `<div class="card card-b" style="margin-bottom:16px"><div class="steps">${order.map((s, i) => `<div class="step ${i < idx ? 'done' : i === idx ? 'now' : ''}"><b>${esc(DB.CLAIM[s])}</b>${i <= idx ? 'Done' : 'Next'}</div>`).join('')}</div>
        ${c.status === 'approved' && !['teardown', 'closed'].includes(ev.status) ? `<p class="small muted" style="margin-top:10px"><span>Next: the event must be completed and teardown confirmed before this material can be collected.</span> <span>Event status:</span> <span>${esc(DB.EVENT[ev.status])}</span></p>` : ''}
        ${c.status === 'collected' ? `<p class="small muted" style="margin-top:10px">Next: ${proj ? `project ${proj.id} is waiting for verification by Operations.` : 'the claimant records the second-life project. Collection alone does not count as reuse.'}</p>` : ''}</div>`}
      <div class="cols"><div class="stack">
        <div class="card"><div class="card-h"><h3>Request</h3></div><div class="card-b"><dl class="dl">
          <dt>Material</dt><dd><a href="#/materials/${m.id}">${esc(m.name)} (${m.id})</a> ${inspBadge(m.inspection.status)}</dd>
          <dt>Event</dt><dd><a href="#/events/${ev.id}">${esc(ev.name)}</a> ${eventBadge(ev.status)}</dd>
          <dt>Claimant</dt><dd>${esc(claimant?.name || '')} · ${esc(DB.ROLES[claimant?.role]?.label || '')}</dd>
          <dt>Responsible faculty</dt><dd>${esc(DB.faculty(c.facultyId)?.name || '')}</dd>
          <dt>Project</dt><dd>${esc(c.projectName || '—')}</dd>
          <dt>Intended use</dt><dd>${esc(c.intendedUse)}</dd>
          ${c.pickup ? `<dt>Pickup</dt><dd><span>${esc(DB.PICKUP[c.pickup])}</span></dd><dt>Points</dt><dd>${c.points || 0}</dd>` : ''}
          <dt>Preferred collection</dt><dd>${fmtDate(c.preferredDate)}</dd>
          <dt>Collection deadline</dt><dd>${fmtDate(c.deadline)}</dd>
          <dt>Backup claimant</dt><dd>${c.backupUserId ? esc(DB.user(c.backupUserId)?.name) : 'None'}</dd>
          ${c.handover ? `<dt>Handover</dt><dd>${fmtTime(c.handover.at)} to ${esc(c.handover.receivedBy)}${c.handover.newLocation ? ', moved to ' + esc(c.handover.newLocation) : ''}</dd>` : ''}
          ${proj ? `<dt>Second life</dt><dd><a href="#/lab/projects/${proj.id}">${esc(proj.title)}</a> <span class="badge ${proj.status === 'verified' ? 'b-green' : 'b-amber'}">${proj.status === 'verified' ? 'Verified' : 'Awaiting verification'}</span></dd>` : ''}
        </dl></div></div></div>
        <div class="card"><div class="card-h"><h3>Status history</h3></div><div class="card-b"><ul class="timeline">${c.history.slice().reverse().map(h => `<li><b>${esc(DB.CLAIM[h.status] || h.status)}${h.note ? ': ' + esc(h.note) : ''}</b><span>${fmtTime(h.at)} · ${esc(DB.user(h.by)?.name || 'System')}</span></li>`).join('')}</ul></div></div>
      </div>`,
    mount(el) {
      const after = (r, msg) => { if (result(r, msg)) ctx.refresh(); };
      $('#appr', el)?.addEventListener('click', () => modal({ title: 'Approve claim', submit: 'Approve',
        body: `<p class="small muted">${c.qty} ${esc(m.unit)} of ${esc(m.name)} for ${esc(claimant.name)}. ${DB.availableQty(m)} more remain unclaimed.</p><div class="field"><label for="dl">Collection deadline</label><input class="input" id="dl" type="date" name="deadline" min="${today()}" value="${(() => { const d = new Date(Math.max(new Date(ev.end).getTime(), new Date(c.preferredDate).getTime(), Date.now())); d.setDate(d.getDate() + 3); return d.toISOString().slice(0, 10); })()}"></div><div class="field"><label for="nt">Note to claimant (optional)</label><input class="input" id="nt" name="note"></div>`,
        onSubmit: v => DB.decideClaim(u, c.id, true, v.note, v.deadline) }).then(r => { if (r) { toast('Claim approved.'); ctx.refresh(); } }));
      $('#rej', el)?.addEventListener('click', () => modal({ title: 'Reject claim', submit: 'Reject', danger: true, body: '<div class="field"><label for="rn">Reason (sent to the claimant)</label><textarea class="input" id="rn" name="note" required></textarea></div>', onSubmit: v => DB.decideClaim(u, c.id, false, v.note) }).then(r => { if (r) { toast('Claim rejected. The quantity is available again.'); ctx.refresh(); } }));
      $('#bk', el)?.addEventListener('click', () => {
        const people = DB.data().users.filter(x => ['student', 'faculty'].includes(x.role) && x.id !== c.userId && x.active !== false);
        modal({ title: 'Assign backup claimant', submit: 'Save', body: `<p class="small muted">If this claim expires, the backup automatically receives a new claim for the same quantity.</p><div class="field"><label for="bu">Backup</label><select class="input" id="bu" name="backup">${options(people.map(p => ({ value: p.id, label: `${p.name} · ${DB.ROLES[p.role].short} · ${DB.orgOf(p)}` })), c.backupUserId, 'No backup')}</select></div>`, onSubmit: v => DB.setBackup(u, c.id, v.backup) }).then(r => { if (r) { toast('Backup claimant saved.'); ctx.refresh(); } });
      });
      $('#rdy', el)?.addEventListener('click', () => after(DB.markReady(u, c.id), 'Marked ready for collection. The claimant was notified.'));
      $('#ho', el)?.addEventListener('click', () => modal({ title: 'Confirm physical handover', submit: 'Confirm handover', body: `<div class="field"><label for="rb">Received by</label><input class="input" id="rb" name="receivedBy" value="${esc(claimant.name)}" required></div><div class="field"><label for="nl">New location (optional)</label><input class="input" id="nl" name="newLocation" placeholder="e.g. Robotics lab, building C"></div>`, onSubmit: v => DB.confirmHandover(u, c.id, v) }).then(r => { if (r) { toast('Handover confirmed.'); ctx.refresh(); } }));
      $('#xp', el)?.addEventListener('click', async () => { if (await confirmBox('Expire this claim?', 'The reserved quantity is released. If a backup is assigned, they get a new claim automatically.', 'Expire claim', true)) after(DB.expireClaim(u, c.id, 'Expired by Operations'), 'Claim expired.'); });
      $('#cn', el)?.addEventListener('click', async () => { if (await confirmBox('Cancel this claim?', 'The quantity becomes available to others again.', 'Cancel claim', true)) after(DB.cancelClaim(u, c.id), 'Claim cancelled.'); });
    } };
}

// ---------- events ----------
export function eventsList(ctx) {
  const u = ctx.u;
  const list = DB.data().events.filter(e => u.role !== 'organizer' || e.organizerId === u.id);
  const stats = e => { const ms = DB.data().materials.filter(m => m.eventId === e.id); return { booths: DB.data().booths.filter(b => b.eventId === e.id).length, mats: ms.length, claims: DB.data().claims.filter(c => ms.some(m => m.id === c.materialId) && !['rejected', 'cancelled'].includes(c.status)).length }; };
  return { title: 'Events & booths',
    html: `<div class="page-h"><div><h1 class="wide">Events & booths</h1><p>Every material is linked to the event and booth it came from.${u.role === 'organizer' ? ' You see your own events.' : ''}</p></div>${DB.can(u, 'event.create') ? '<a class="btn btn-primary" href="#/events/new">Create event</a>' : ''}</div>
      <div class="card">${list.length ? `<div class="table-wrap"><table class="tbl"><thead><tr><th>Event</th><th>Host university</th><th>Organizer</th><th>Dates</th><th>Status</th><th>Booths</th><th>Materials</th><th>Claims</th></tr></thead><tbody>${list.map(e => { const s = stats(e), un = DB.university(e.universityId); return `<tr class="click" data-go="#/events/${e.id}"><td><a href="#/events/${e.id}"><b>${esc(e.name)}</b></a><br><span class="small muted">${e.id} · ${esc(e.location)}</span></td><td>${esc(un ? un.name : '—')}<br><span class="small muted">${esc(un ? DB.UNI_TYPE[un.type] : '')}</span></td><td>${esc(e.orgName)}</td><td>${fmtDate(e.start)} – ${fmtDate(e.end)}</td><td>${eventBadge(e.status)}</td><td>${s.booths}</td><td>${s.mats}</td><td>${s.claims}</td></tr>`; }).join('')}</tbody></table></div>` : empty('No events yet', 'Create an event, add booths and declare materials before setup.', DB.can(u, 'event.create') ? '<a class="btn btn-primary" href="#/events/new">Create event</a>' : '')}</div>`,
    mount: rowsClickable };
}
const eventFields = e => `<div class="field"><label for="en">Event name</label><input class="input" id="en" name="name" value="${esc(e.name || '')}" required></div>
  <div class="grid-2"><div class="field"><label for="es">Start date</label><input class="input" id="es" name="start" type="date" value="${esc(e.start || '')}" required></div><div class="field"><label for="ee">End date</label><input class="input" id="ee" name="end" type="date" value="${esc(e.end || '')}" required></div></div>
  <div class="field"><label for="el">Location</label><input class="input" id="el" name="location" value="${esc(e.location || '')}" required></div>
  <div class="field"><label for="ed">Description</label><textarea class="input" id="ed" name="description">${esc(e.description || '')}</textarea></div>`;
export function newEvent(ctx) {
  const u = ctx.u;
  const orgs = DB.data().users.filter(x => x.role === 'organizer');
  return { title: 'Create event', crumbs: [['Events & booths', '#/events'], ['Create event']],
    html: `<div class="page-h"><div><h1 class="wide">Create an event</h1><p>Register the event early. Booths and materials are declared before setup so their next users can be found in time.</p></div></div>
      <form class="card card-b stack" id="ef" style="max-width:760px" novalidate>
        <div class="field"><label for="eu">Host university</label><select class="input" id="eu" name="universityId" required>${options((DB.data().universities || []).map(x => ({ value: x.id, label: `${x.name} · ${DB.UNI_TYPE[x.type]}` })), '', 'Choose the university hosting the event')}</select><span class="hint">Public and private universities are both supported.</span></div>
        ${eventFields({})}
        ${u.role === 'ops' ? `<div class="field"><label for="eo">Organizer account</label><select class="input" id="eo" name="organizerId">${options(orgs.map(o => ({ value: o.id, label: `${o.name} · ${o.org}` })), orgs[0]?.id)}</select></div>` : `<div class="field"><label for="eg">Organizer</label><input class="input" id="eg" name="orgName" value="${esc(u.org || '')}"></div>`}
        <fieldset class="card card-b" style="background:var(--ink-50);border:1px solid var(--ink-150)"><legend class="section-title" style="padding:0 6px">Booth agreement</legend>
          <label class="check"><input type="checkbox" name="agreeTransfer" value="1" required> <span><b>Ownership transfer (required).</b> Parts declared on RE:FORM pass to the host university at teardown, so they can be handed to their named next user, the campus library, or an approved recycler.</span></label>
          <label class="check" style="margin-top:10px"><input type="checkbox" name="agreeLogo" value="1"> <span><b>Logo use (optional).</b> The brand approves its logo staying on remade products, for example numbered totes. If not ticked, logos are removed or covered.</span></label></fieldset>
        <p class="err" id="eerr" style="color:var(--red-700);font-weight:600" hidden></p>
        <div class="actions"><button class="btn btn-primary btn-lg">Create event</button><a class="btn btn-secondary btn-lg" href="#/events">Cancel</a></div></form>`,
    mount(el) { $('#ef', el).addEventListener('submit', e => { e.preventDefault(); const r = DB.createEvent(u, Object.fromEntries(new FormData(e.target))); if (r.ok) { toast('Event created. Now add its booths.'); location.hash = '#/events/' + r.id; } else { $('#eerr').textContent = r.error; $('#eerr').hidden = false; } }); } };
}
export function eventDetail(ctx) {
  const e = DB.event(ctx.params.id), u = ctx.u;
  if (!e) return { title: 'Event', html: `<div class="card">${empty('Event not found', '', '<a class="btn btn-primary" href="#/events">All events</a>')}</div>` };
  if (u.role === 'organizer' && e.organizerId !== u.id) return { title: 'Event', html: `<div class="card">${empty('This is another organizer’s event', 'Organizers can only open their own events.', '<a class="btn btn-primary" href="#/events">Your events</a>')}</div>` };
  const edit = DB.can(u, 'event.edit', e);
  const booths = DB.data().booths.filter(b => b.eventId === e.id);
  const mats = DB.data().materials.filter(m => m.eventId === e.id);
  const cls = DB.data().claims.filter(c => mats.some(m => m.id === c.materialId));
  const order = ['planning', 'live', 'completed', 'teardown', 'closed'], idx = order.indexOf(e.status);
  const nextLabel = { planning: 'Start event', live: 'Complete event', completed: 'Confirm teardown', teardown: 'Close event' }[e.status];
  const openCl = cls.filter(c => ['approved', 'ready'].includes(c.status));
  return { title: e.name, crumbs: [['Events & booths', '#/events'], [e.id]],
    html: `<div class="page-h"><div><p class="small muted" style="font-weight:700">${e.id} · ${esc(e.orgName)}</p><h1 class="wide">${esc(e.name)}</h1><p>${esc(DB.university(e.universityId)?.name || '')} · ${fmtDate(e.start)} – ${fmtDate(e.end)} · ${esc(e.location)}</p><p class="small" style="margin-top:6px">${e.agreement?.transfer ? '<span class="badge b-green">Booth agreement signed</span> Parts pass to the host university at teardown.' + (e.agreement.logo ? ' Logo use approved.' : ' Logos to be removed or covered.') : '<span class="badge b-amber">No booth agreement</span> Ownership must be agreed in writing before setup.'}</p>${e.description ? `<p class="small muted" style="margin-top:6px">${esc(e.description)}</p>` : ''}${String(e.source || '').startsWith('https://') ? `<p class="small" style="margin-top:4px"><a href="${esc(e.source)}" target="_blank" rel="noopener">Source</a></p>` : ''}</div>
      <div class="actions">${edit && e.status !== 'closed' ? '<button class="btn btn-secondary" id="ed">Edit event</button>' : ''}${edit && nextLabel ? `<button class="btn btn-primary" id="adv">${nextLabel}</button>` : ''}</div></div>
      <div class="card card-b" style="margin-bottom:16px"><div class="steps">${order.map((s, i) => `<div class="step ${i < idx ? 'done' : i === idx ? 'now' : ''}"><b>${esc(DB.EVENT[s])}</b>${i < idx ? 'Done' : i === idx ? 'Current' : ''}</div>`).join('')}</div>
        ${e.status === 'teardown' && openCl.length ? `<p class="small" style="margin-top:10px"><b>${openCl.length} claim(s)</b> still need to be marked ready, handed over or expired before the event can be closed.</p>` : ''}</div>
      <div class="kpis" style="margin-bottom:16px"><div class="kpi"><div class="l">Booths</div><div class="v">${booths.length}</div></div><div class="kpi"><div class="l">Materials declared</div><div class="v">${mats.length}</div><div class="s">${mats.filter(m => ['approved', 'restricted'].includes(m.inspection.status)).length} approved</div></div><div class="kpi"><div class="l">Claims</div><div class="v">${cls.filter(c => !['rejected', 'cancelled'].includes(c.status)).length}</div><div class="s">${cls.filter(c => c.status === 'pending').length} pending</div></div><div class="kpi"><div class="l">Handed over</div><div class="v">${cls.filter(c => ['collected', 'completed'].includes(c.status)).length}</div><div class="s">${cls.filter(c => c.status === 'completed').length} second life verified</div></div></div>
      ${clearanceCard(e, u)}
      <div class="stack">
        <div class="card"><div class="card-h"><h3>Booths</h3>${edit && !['teardown', 'closed'].includes(e.status) ? '<button class="btn btn-secondary btn-sm" id="ab">Add booth</button>' : ''}</div>
          ${booths.length ? `<div class="table-wrap"><table class="tbl"><thead><tr><th>Booth</th><th>Dimensions</th><th>Owner</th><th>Description</th><th>Materials</th><th></th></tr></thead><tbody>${booths.map(b => `<tr><td><b>${esc(b.code)}</b><br><span class="small muted">${b.id}</span></td><td>${esc(b.dims || '—')}</td><td>${esc(b.owner)}</td><td>${esc(b.description || '—')}</td><td>${mats.filter(m => m.boothId === b.id).length}</td><td>${DB.can(u, 'material.declare', e) && e.status !== 'closed' ? `<a class="btn btn-secondary btn-sm" href="#/materials/new?event=${e.id}&booth=${b.id}">Declare material</a>` : ''}</td></tr>`).join('')}</tbody></table></div>` : empty('No booths yet', 'Add the booths of this event, then declare their materials.')}</div>
        <div class="card"><div class="card-h"><h3>Declared materials</h3>${DB.can(u, 'material.declare', e) && e.status !== 'closed' && booths.length ? `<a class="btn btn-primary btn-sm" href="#/materials/new?event=${e.id}">Declare material</a>` : ''}</div>
          ${mats.length ? `<div class="table-wrap"><table class="tbl"><thead><tr><th>ID</th><th>Material</th><th>Booth</th><th>Qty</th><th>Available</th><th>Inspection</th><th>Lifecycle</th></tr></thead><tbody>${mats.map(m => `<tr class="click" data-go="#/materials/${m.id}"><td><a href="#/materials/${m.id}">${m.id}</a></td><td>${esc(m.name)}</td><td>${esc(DB.booth(m.boothId)?.code || '')}</td><td>${m.quantity}</td><td>${DB.availableQty(m)}</td><td>${inspBadge(m.inspection.status)}</td><td>${lifeBadge(DB.lifecycle(m))}</td></tr>`).join('')}</tbody></table></div>` : empty('No materials declared', 'Declare booth materials before setup so they can be matched with future users.')}</div>
        ${cls.length ? `<div class="card"><div class="card-h"><h3>Claims on this event’s materials</h3></div><div class="table-wrap"><table class="tbl"><thead><tr><th>Claim</th><th>Material</th><th>Claimant</th><th>Qty</th><th>Status</th><th>Collect by</th><th>Submitted</th></tr></thead><tbody>${cls.map(c => claimRow(c, true)).join('')}</tbody></table></div></div>` : ''}
        <div class="card"><div class="card-h"><h3>Event history</h3></div><div class="card-b"><ul class="timeline">${e.history.slice().reverse().map(h => `<li><b>${esc(h.action)}</b><span>${fmtTime(h.at)} · ${esc(DB.user(h.by)?.name || 'System')}</span></li>`).join('')}</ul></div></div>
      </div>`,
    mount(el) {
      rowsClickable(el);
      $('#ed', el)?.addEventListener('click', () => modal({ title: 'Edit event', body: eventFields(e), onSubmit: v => DB.updateEvent(u, e.id, v) }).then(r => { if (r) { toast('Event updated. Claimants were notified.'); ctx.refresh(); } }));
      $('#adv', el)?.addEventListener('click', async () => {
        const msgs = { planning: ['Start the event?', 'Claims stay open while the event runs.'], live: ['Mark the event completed?', 'Next you confirm teardown, then approved materials can be collected.'], completed: ['Confirm teardown?', 'This confirms booth parts are separated and approved materials can be prepared for collection.'], teardown: ['Close the event?', 'Closing locks the event. All open claims must be resolved first.'] }[e.status];
        if (await confirmBox(msgs[0], msgs[1], nextLabel)) { if (result(DB.advanceEvent(u, e.id), 'Event status updated.')) ctx.refresh(); }
      });
      $('#clr', el)?.addEventListener('click', () => modal({ title: 'Close the event material record', submit: 'Approve clearance', body: `<p class="small muted">This confirms that every leftover part of ${esc(e.name)} was recorded, inspected, and handed over, stored in the Material Hub, returned or recycled. The record is then locked for reporting.</p><div class="field"><label for="cn">Note (optional)</label><input class="input" id="cn" name="note"></div>`, onSubmit: v => DB.clearEvent(u, e.id, v.note) }).then(r => { if (r) { toast('Event material record closed.'); ctx.refresh(); } }));
      $('#rep', el)?.addEventListener('click', () => window.print());
      $('#ab', el)?.addEventListener('click', () => modal({ title: 'Add booth', submit: 'Add booth',
        body: `<div class="grid-2"><div class="field"><label for="bc">Booth code</label><input class="input" id="bc" name="code" placeholder="e.g. B6" required></div><div class="field"><label for="bd">Dimensions</label><input class="input" id="bd" name="dims" placeholder="e.g. 6 × 3 m"></div></div><div class="field"><label for="bo">Owner</label><input class="input" id="bo" name="owner" value="${esc(e.orgName)}"></div><div class="field"><label for="bde">Description</label><textarea class="input" id="bde" name="description"></textarea></div>`,
        onSubmit: v => DB.addBooth(u, e.id, v) }).then(r => { if (r) { toast('Booth added.'); ctx.refresh(); } }));
    } };
}

// Event clearance: a proposed step in the university's event close-out checklist.
function clearanceCard(e, u) {
  const c = DB.clearanceOf(e), canClear = (u.role === 'ops' || (u.role === 'admin' && u.universityId === e.universityId)) && !c.done;
  const sum = (arr, f) => arr.reduce((a, x) => a + f(x), 0);
  const hubbed = sum(c.mats, m => (m.routes || []).filter(r => r.route === 'library').reduce((a, r) => a + r.qty, 0));
  const out = r => sum(c.mats, m => (m.routes || []).filter(x => x.route === r).reduce((a, x) => a + x.qty, 0));
  const handed = sum(DB.data().claims.filter(x => c.mats.some(m => m.id === x.materialId) && ['collected', 'completed'].includes(x.status)), x => x.qty);
  return `<div class="card" style="margin-bottom:16px"><div class="card-h"><div><h3>Event material clearance</h3><p class="small muted">Proposed step for the university’s event close-out checklist. Not mandatory unless the university adopts it.</p></div>
    <div class="actions no-print">${canClear ? `<button class="btn ${c.ready ? 'btn-primary' : 'btn-secondary'} btn-sm" id="clr" ${c.ready ? '' : 'disabled'}>Approve clearance</button>` : ''}<button class="btn btn-ghost btn-sm" id="rep">Print event material report</button></div></div>
    <div class="card-b"><ol class="vsteps">${c.steps.map(s => `<li class="${s.ok ? 'done' : ''}">${esc(s.t)}</li>`).join('')}</ol>
    <div class="spec" style="margin-top:14px"><div><span class="k">Units declared</span><span class="v">${sum(c.mats, m => m.quantity)}</span></div><div><span class="k">Handed over to users</span><span class="v">${handed}</span></div><div><span class="k">Sent to the Material Hub</span><span class="v">${hubbed}</span></div><div><span class="k">Returned to owners</span><span class="v">${out('owner')}</span></div><div><span class="k">Recycled (weighed)</span><span class="v">${out('recycler')}</span></div><div><span class="k">Clearance</span><span class="v">${c.done ? 'Approved ' + fmtDate(e.clearance.at) + ' · ' + esc(DB.user(e.clearance.by)?.name || '') : c.ready ? 'Ready for approval' : 'Open'}</span></div></div></div></div>`;
}

// ---------- demand matching ----------
export function matching(ctx) {
  const u = ctx.u;
  const needs = DB.data().needs.filter(n => u.role !== 'faculty' || n.facultyId === u.facultyId);
  const open = needs.filter(n => n.status === 'open');
  const sel = DB.need(ctx.query.need) || open[0];
  const ms = sel ? DB.matchesFor(sel) : [];
  const cats = DB.allCategories();
  return { title: 'Demand matching',
    html: `<div class="page-h"><div><h1 class="wide">Demand matching</h1><p>Post what your faculty needs. RE:FORM compares it with available and expected materials, before the event ends.</p></div>${DB.can(u, 'need.create') ? '<button class="btn btn-primary" id="nn">Post a material need</button>' : ''}</div>
      <p class="small" style="background:var(--blue-50);border:1px solid var(--blue-100);padding:10px 14px;border-radius:8px;margin-bottom:16px"><b>Rule-based matching.</b> Scores come from category, type, quantity, dimensions, condition, availability date and location. AI recommendations are a planned future feature, not used here.</p>
      <div class="cols" style="grid-template-columns:1fr 2fr">
        <div class="card"><div class="card-h"><h3>Needs</h3><span class="small muted">${open.length} open</span></div>
          ${needs.length ? needs.map(n => `<a href="#/matching?need=${n.id}" style="display:block;padding:14px 20px;border-bottom:1px solid var(--ink-100);text-decoration:none;color:inherit;${sel && sel.id === n.id ? 'background:var(--blue-50);box-shadow:inset 3px 0 0 var(--blue-600)' : ''}"><b>${n.qty} × ${esc(n.type || DB.category(n.category)?.name)}</b> ${n.status === 'closed' ? '<span class="badge">Closed</span>' : ''}<br><span class="small muted">${esc(DB.faculty(n.facultyId)?.name)} · by ${fmtDate(n.neededBy)}</span><br><span class="small">${esc(n.use)}</span></a>`).join('') : empty('No needs posted', 'Post what your faculty needs to see matches.')}
        </div>
        <div class="card">${sel ? `<div class="card-h"><div><h3>Matches for: ${sel.qty} × ${esc(sel.type || DB.category(sel.category)?.name)}</h3><p class="small muted">${esc(sel.use)} · needed by ${fmtDate(sel.neededBy)}${sel.minLength ? ` · min. length ${sel.minLength} cm` : ''} · min. condition ${esc(sel.minCondition)}</p></div>${sel.status === 'open' && (sel.userId === u.id || ['admin', 'ops'].includes(u.role)) ? '<button class="btn btn-secondary btn-sm" id="cls">Mark fulfilled</button>' : ''}</div>
          ${ms.length ? ms.map(x => `<div class="match"><div class="score ${x.score >= 75 ? 'hi' : x.score < 50 ? 'lo' : ''}" title="Match score out of 100">${x.score}</div>
            <div><a href="#/materials/${x.m.id}"><b>${esc(x.m.name)}</b></a> <span class="small muted">${x.m.id} · ${DB.availableQty(x.m)} ${esc(x.m.unit)} available · ${esc(DB.event(x.m.eventId)?.name)}</span><div class="why">${x.why.map(w => `<span class="${w.ok ? 'ok' : 'no'}">${w.ok ? '✓' : '✕'} ${esc(w.t)}</span>`).join('')}</div></div>
            <div>${DB.can(u, 'claim.submit', x.m) && DB.isClaimable(x.m) ? `<button class="btn btn-primary btn-sm" data-claim="${x.m.id}">Claim</button>` : `<span class="small muted">${['pending', 'review'].includes(x.m.inspection.status) ? 'Expected' : ''}</span>`}</div></div>`).join('') : empty('No matching materials yet', 'You will be notified when a matching material is approved.')}` : empty('Select or post a need', 'Matches appear here.')}</div>
      </div>`,
    mount(el) {
      $('#nn', el)?.addEventListener('click', () => modal({ title: 'Post a material need', submit: 'Post need', wide: true,
        body: `<div class="grid-3"><div class="field"><label for="nc">Category</label><select class="input" id="nc" name="category" required>${options(cats.map(c => ({ value: c.id, label: c.name })), '', 'Choose…')}</select></div><div class="field"><label for="nt">Type (optional)</label><select class="input" id="nt" name="type"><option value="">Any type</option></select></div><div class="field"><label for="nq">Quantity</label><input class="input" id="nq" name="qty" type="number" min="1" step="1" required></div></div>
          <div class="grid-3"><div class="field"><label for="nl">Min. length (cm)</label><input class="input" id="nl" name="minLength" type="number" min="1"></div><div class="field"><label for="nw">Min. width (cm)</label><input class="input" id="nw" name="minWidth" type="number" min="1"></div><div class="field"><label for="nm">Min. condition</label><select class="input" id="nm" name="minCondition">${options(DB.CONDITIONS, 'Fair')}</select></div></div>
          <div class="grid-2"><div class="field"><label for="nb">Needed by</label><input class="input" id="nb" name="neededBy" type="date" min="${today()}" required></div><div class="field"><label for="nlo">Preferred location (optional)</label><input class="input" id="nlo" name="location"></div></div>
          ${u.role === 'admin' ? `<div class="field"><label for="nf">Faculty</label><select class="input" id="nf" name="facultyId">${options(DB.data().faculties.map(f => ({ value: f.id, label: f.name })), 'F1')}</select></div>` : ''}
          <div class="field"><label for="nu">What is it for?</label><textarea class="input" id="nu" name="use" required></textarea></div>`,
        onSubmit: v => DB.createNeed(u, v) }).then(r => { if (r) { toast('Need posted. Matches are shown now.'); location.hash = '#/matching?need=' + r.id; } }));
      // dependent type list inside the modal
      document.addEventListener('change', function dep(ev) { if (ev.target.id === 'nc') { const c = cats.find(x => x.id === ev.target.value); const t = document.getElementById('nt'); if (t) t.innerHTML = '<option value="">Any type</option>' + (c ? c.types.map(x => `<option>${esc(x)}</option>`).join('') : ''); } if (!document.getElementById('nc')) document.removeEventListener('change', dep); });
      $('#cls', el)?.addEventListener('click', () => { if (result(DB.closeNeed(u, sel.id), 'Need marked as fulfilled.')) ctx.refresh(); });
      $$('[data-claim]', el).forEach(b => b.addEventListener('click', () => claimModal(ctx, DB.material(b.dataset.claim))));
    } };
}
