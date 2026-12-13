/* RE:FORM LAB: challenges, second-life projects, workshops, opportunities */
import * as DB from './db.js';
import { esc, $, $$, fmtDate, fmtTime, today, modal, result, toast, options, empty, bindPhotos, art } from './ui.js';

const tabs = active => `<div class="actions" style="margin-bottom:16px">${[['challenges', 'Challenges'], ['projects', 'Projects'], ['workshops', 'Workshops'], ['opportunities', 'Opportunities']].map(([k, l]) => `<a class="btn btn-sm ${k === active ? 'btn-dark' : 'btn-secondary'}" href="#/lab/${k}">${l}</a>`).join('')}</div>`;
const head = (t, p, extra) => `<div class="page-h"><div><p class="small muted" style="font-weight:700">RE:FORM LAB</p><h1 class="wide">${t}</h1><p>${p}</p></div>${extra || ''}</div>`;

export function labHome(ctx) { location.replace('#/lab/challenges'); return { title: 'LAB', html: '' }; }

export function challenges(ctx) {
  const u = ctx.u, list = DB.data().challenges;
  const closed = c => c.deadline < today();
  return { title: 'Challenges',
    html: head('Challenges', 'Real materials, real constraints, a real user. A design only counts when its user receives it.', DB.can(u, 'challenge.manage') ? '<button class="btn btn-primary" id="nc">New challenge</button>' : '') + tabs('challenges') +
      (list.length ? `<div class="grid-3">${list.map(c => `<div class="card" style="display:flex;flex-direction:column">
        <div class="card-b" style="flex:1;display:flex;flex-direction:column;gap:10px"><div style="display:flex;gap:6px;flex-wrap:wrap"><span class="badge b-blue">${esc(c.type)}</span>${closed(c) ? '<span class="badge">Closed</span>' : `<span class="badge b-tag">Deadline ${fmtDate(c.deadline)}</span>`}</div>
          <h3 style="font-size:18px">${esc(c.title)}</h3><p class="small">${esc(c.brief)}</p>
          ${c.materialIds.length ? `<p class="small muted">Materials: ${c.materialIds.map(id => `<a href="#/materials/${id}">${id}</a>`).join(', ')}</p>` : ''}
          <p class="small"><b>Recognition:</b> ${esc(c.reward)}</p></div>
        <div class="card-h" style="border-top:1px solid var(--ink-100);border-bottom:0"><span class="small muted">${c.participants.length} participant${c.participants.length === 1 ? '' : 's'}</span>
          ${c.participants.includes(u.id) ? '<span class="badge b-green">Joined</span>' : DB.can(u, 'lab.join') && !closed(c) ? `<button class="btn btn-primary btn-sm" data-join="${c.id}">Join challenge</button>` : ''}</div></div>`).join('')}</div>` : `<div class="card">${empty('No challenges yet', 'Operations publishes challenges built around declared materials.')}</div>`),
    mount(el) {
      $$('[data-join]', el).forEach(b => b.addEventListener('click', () => { if (result(DB.joinChallenge(u, b.dataset.join), 'You joined the challenge.')) { DB.notify([u.id], 'challenge', `You joined: ${DB.data().challenges.find(c => c.id === b.dataset.join).title}`, '#/lab/challenges'); DB.save(); ctx.refresh(); } }));
      $('#nc', el)?.addEventListener('click', () => {
        const mats = DB.data().materials.filter(m => ['approved', 'restricted'].includes(m.inspection.status) && DB.availableQty(m) > 0);
        modal({ title: 'New challenge', submit: 'Publish challenge', wide: true,
          body: `<div class="grid-2"><div class="field"><label for="ct">Title</label><input class="input" id="ct" name="title" required></div><div class="field"><label for="cy">Type</label><select class="input" id="cy" name="type">${options(['Design', 'Engineering', 'Sustainability', 'Creative reuse', 'Interdisciplinary'])}</select></div></div>
            <div class="field"><label for="cb">Brief</label><textarea class="input" id="cb" name="brief" required></textarea></div>
            <div class="grid-2"><div class="field"><label for="cdl">Deadline</label><input class="input" id="cdl" type="date" name="deadline" min="${today()}" required></div><div class="field"><label for="cr">Recognition</label><input class="input" id="cr" name="reward" placeholder="Only what is officially confirmed"></div></div>
            <div class="field"><span class="lbl">Materials used (optional)</span><div style="max-height:160px;overflow:auto;border:1px solid var(--ink-200);border-radius:6px;padding:8px">${mats.map(m => `<label class="check"><input type="checkbox" name="materialIds[]" value="${m.id}"> ${m.id} · ${esc(m.name)}</label>`).join('') || '<span class="small muted">No available materials.</span>'}</div></div>`,
          onSubmit: v => DB.createChallenge(u, v) }).then(r => { if (r) { toast('Challenge published. Students and faculty were notified.'); ctx.refresh(); } });
      });
    } };
}

export function projects(ctx) {
  const u = ctx.u, all = DB.data().projects;
  const mine = all.filter(p => p.userId === u.id || (u.role === 'faculty' && p.facultyId === u.facultyId));
  const pending = all.filter(p => p.status === 'submitted');
  const verified = all.filter(p => p.status === 'verified');
  const pcard = p => `<a class="mcard" href="#/lab/projects/${p.id}"><div class="mthumb">${p.images[0] ? `<img src="${p.images[0]}" alt="">` : art(DB.material(p.materialIds[0])?.category)}</div><div class="mbody"><span class="id">${p.id} · ${esc(DB.faculty(p.facultyId)?.name || '')}</span><h4>${esc(p.title)}</h4><div>${p.status === 'verified' ? '<span class="badge b-green">Second life verified</span>' : p.status === 'rejected' ? '<span class="badge b-red">Needs changes</span>' : '<span class="badge b-amber">Awaiting verification</span>'}</div><p class="small muted">${esc(p.description.slice(0, 110))}${p.description.length > 110 ? '…' : ''}</p></div></a>`;
  return { title: 'Projects',
    html: head('Projects', 'Second-life projects connect each transformed material to its ID. Operations verifies each one before it counts as reuse.', DB.can(u, 'project.submit') ? '<a class="btn btn-primary" href="#/lab/projects/new">Submit a project</a>' : '') + tabs('projects') + `<div class="stack">
      ${u.role === 'ops' ? `<div class="card"><div class="card-h"><h3>Waiting for verification</h3><span class="badge b-amber">${pending.length}</span></div><div class="card-b">${pending.length ? `<div class="mgrid">${pending.map(pcard).join('')}</div>` : '<p class="small muted">Nothing to verify.</p>'}</div></div>` : ''}
      ${DB.can(u, 'project.submit') ? `<div class="card"><div class="card-h"><h3>${u.role === 'faculty' ? 'Your faculty’s projects' : 'My projects'}</h3></div><div class="card-b">${mine.length ? `<div class="mgrid">${mine.map(pcard).join('')}</div>` : '<p class="small muted">Collected a material? Record what it became.</p>'}</div></div>` : ''}
      <div class="card"><div class="card-h"><h3>Showcase: verified second lives</h3><span class="small muted">${verified.length}</span></div><div class="card-b">${verified.length ? `<div class="mgrid">${verified.map(pcard).join('')}</div>` : '<p class="small muted">No verified projects yet.</p>'}</div></div></div>` };
}
export function newProject(ctx) {
  const u = ctx.u;
  const linked = new Set(DB.data().projects.filter(p => p.status !== 'rejected').flatMap(p => p.claimIds));
  const eligible = DB.data().claims.filter(c => c.status === 'collected' && !linked.has(c.id) && (c.userId === u.id || (u.role === 'faculty' && c.facultyId === u.facultyId)));
  const pre = ctx.query.claim;
  const chs = DB.data().challenges.filter(c => c.participants.includes(u.id));
  return { title: 'Submit project', crumbs: [['Projects', '#/lab/projects'], ['Submit']],
    html: head('Record a second life', 'Link the collected materials, show what they became, and send it to Operations for verification.') +
      (eligible.length ? `<form class="card card-b stack" id="pf" style="max-width:820px" novalidate>
        <div class="field"><span class="lbl">Collected materials used</span>${eligible.map(c => { const m = DB.material(c.materialId); return `<label class="check"><input type="checkbox" name="claimIds[]" value="${c.id}" ${c.id === pre ? 'checked' : ''}> ${c.id}: ${c.qty} ${esc(m.unit)} of ${esc(m.name)} (${m.id})</label>`; }).join('')}</div>
        <div class="field"><label for="pt">Project title</label><input class="input" id="pt" name="title" required></div>
        <div class="field"><label for="pd">What is it and who uses it?</label><textarea class="input" id="pd" name="description" required></textarea></div>
        <div class="field"><label for="ptr">How was the material transformed?</label><textarea class="input" id="ptr" name="transformation" required></textarea></div>
        ${chs.length ? `<div class="field"><label for="pc">Challenge (optional)</label><select class="input" id="pc" name="challengeId">${options(chs.map(c => ({ value: c.id, label: c.title })), '', 'Not part of a challenge')}</select></div>` : ''}
        <div class="field"><span class="lbl">Photo of the finished project (required, up to 3)</span><input type="file" accept="image/*" multiple aria-label="Upload photos"><div data-previews style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px"></div></div>
        <p class="err" id="perr" style="color:var(--red-700);font-weight:600" hidden></p>
        <div class="actions"><button class="btn btn-primary btn-lg">Submit for verification</button><a class="btn btn-secondary btn-lg" href="#/lab/projects">Cancel</a></div></form>`
        : `<div class="card">${empty('No collected materials to link', 'A project can be recorded once a claimed material has been handed over to you.', '<a class="btn btn-secondary" href="#/claims">View my claims</a>')}</div>`),
    mount(el) {
      const f = $('#pf', el); if (!f) return;
      bindPhotos(f, []);
      f.addEventListener('submit', e => {
        e.preventDefault();
        const v = Object.fromEntries(new FormData(f)); v.claimIds = new FormData(f).getAll('claimIds[]'); v.images = f._photos;
        let r; try { r = DB.submitProject(u, v); } catch (err) { r = { ok: false, error: err.message }; }
        if (r.ok) { toast('Project submitted. Operations will verify it.'); location.hash = '#/lab/projects/' + r.id; } else { $('#perr').textContent = r.error; $('#perr').hidden = false; }
      });
    } };
}
export function projectDetail(ctx) {
  const p = DB.project(ctx.params.id), u = ctx.u;
  if (!p) return { title: 'Project', html: `<div class="card">${empty('Project not found', '', '<a class="btn btn-primary" href="#/lab/projects">Projects</a>')}</div>` };
  const canVerify = DB.can(u, 'project.verify') && p.status === 'submitted';
  return { title: p.title, crumbs: [['Projects', '#/lab/projects'], [p.id]],
    html: `<div class="page-h"><div><p class="small muted" style="font-weight:700">${p.id} · ${esc(DB.faculty(p.facultyId)?.name || '')}</p><h1 class="wide">${esc(p.title)}</h1><div style="margin-top:8px">${p.status === 'verified' ? '<span class="badge b-green">Second life verified</span>' : p.status === 'rejected' ? '<span class="badge b-red">Needs changes</span>' : '<span class="badge b-amber">Awaiting verification</span>'}</div></div>
      <div class="actions">${canVerify ? '<button class="btn btn-primary" id="vf">Verify second life</button><button class="btn btn-danger" id="rt">Return for changes</button>' : ''}</div></div>
      <div class="cols"><div class="stack">
        ${p.images.length ? `<div class="card card-b"><div class="gallery">${p.images.map((im, i) => `<img src="${im}" alt="${esc(p.title)}, photo ${i + 1}">`).join('')}</div></div>` : ''}
        <div class="card"><div class="card-h"><h3>Project</h3></div><div class="card-b stack" style="gap:12px"><p>${esc(p.description)}</p><p><b>Transformation:</b> ${esc(p.transformation)}</p>${p.note ? `<p class="small"><b>Operations note:</b> ${esc(p.note)}</p>` : ''}</div></div>
        <div class="card"><div class="card-h"><h3>Materials used</h3></div><div class="table-wrap"><table class="tbl"><thead><tr><th>Material</th><th>Claim</th><th>Quantity</th><th>Passport</th></tr></thead><tbody>${p.claimIds.map(cid => { const c = DB.claim(cid), m = DB.material(c.materialId); return `<tr><td><a href="#/materials/${m.id}">${esc(m.name)}</a><br><span class="small muted">${m.id}</span></td><td><a href="#/claims/${c.id}">${c.id}</a></td><td>${c.qty} ${esc(m.unit)}</td><td><a href="#/passport/${m.id}">Open</a></td></tr>`; }).join('')}</tbody></table></div></div>
      </div><div class="stack">
        <div class="card card-b"><dl class="dl" style="grid-template-columns:120px 1fr"><dt>By</dt><dd>${esc(DB.user(p.userId)?.name || '')}</dd><dt>Submitted</dt><dd>${fmtDate(p.createdAt)}</dd>${p.verifiedAt ? `<dt>Verified</dt><dd>${fmtDate(p.verifiedAt)} by ${esc(DB.user(p.verifiedBy)?.name || '')}</dd>` : ''}${p.status === 'verified' ? `<dt>Verified saving</dt><dd>${p.verifiedSaving != null ? 'EGP ' + p.verifiedSaving.toLocaleString('en-US') + '<br><span class="small muted">' + esc(p.evidence) + '</span>' : 'Not recorded'}</dd>` : ''}</dl></div>
        <div class="card"><div class="card-h"><h3>History</h3></div><div class="card-b"><ul class="timeline">${p.history.slice().reverse().map(h => `<li><b>${esc(h.action)}</b><span>${fmtTime(h.at)} · ${esc(DB.user(h.by)?.name || '')}</span></li>`).join('')}</ul></div></div>
      </div></div>`,
    mount(el) {
      $('#vf', el)?.addEventListener('click', () => modal({ title: 'Verify second life', submit: 'Verify',
        body: `<p class="small muted">Verification marks the linked claims as completed. Only then do the materials count as reused in impact reports.</p>
          <div class="field"><label for="vs">Verified saving in EGP (optional)</label><input class="input" id="vs" name="verifiedSaving" type="number" min="0"><span class="hint">Only enter a saving backed by evidence, such as a cancelled purchase order. Leave empty otherwise.</span></div>
          <div class="field"><label for="ve">Evidence reference</label><input class="input" id="ve" name="evidence" placeholder="Required if you enter a saving"></div>
          <div class="field"><label for="vn">Note (optional)</label><input class="input" id="vn" name="note"></div>`,
        onSubmit: v => DB.verifyProject(u, p.id, true, v) }).then(r => { if (r) { toast('Second life verified. Impact reports are updated.'); ctx.refresh(); } }));
      $('#rt', el)?.addEventListener('click', () => modal({ title: 'Return for changes', submit: 'Return', danger: true, body: '<div class="field"><label for="rn">What needs to change?</label><textarea class="input" id="rn" name="note" required></textarea></div>', onSubmit: v => DB.verifyProject(u, p.id, false, v) }).then(r => { if (r) { toast('Returned to the submitter.'); ctx.refresh(); } }));
    } };
}

export function workshops(ctx) {
  const u = ctx.u, list = DB.data().workshops;
  const up = list.filter(w => w.status === 'upcoming'), past = list.filter(w => w.status !== 'upcoming');
  const row = w => `<tr><td><b>${esc(w.title)}</b><br><span class="small muted">${esc(w.host)}</span></td><td>${fmtDate(w.date)}</td><td>${esc(w.place)}</td><td>${w.attendees.length} / ${w.capacity}</td><td>${w.status === 'upcoming' ? (w.attendees.includes(u.id) ? '<span class="badge b-green">Registered</span>' : w.attendees.length >= w.capacity ? '<span class="badge">Full</span>' : `<button class="btn btn-primary btn-sm" data-reg="${w.id}">Register</button>`) : '<span class="badge">Completed</span>'}</td></tr>`;
  const tbl = l => `<div class="table-wrap"><table class="tbl"><thead><tr><th>Workshop</th><th>Date</th><th>Place</th><th>Seats</th><th></th></tr></thead><tbody>${l.map(row).join('')}</tbody></table></div>`;
  return { title: 'Workshops',
    html: head('Workshops', 'Hands-on sessions on designing for reuse, safety and transformation.') + tabs('workshops') + `<div class="stack"><div class="card"><div class="card-h"><h3>Upcoming</h3></div>${up.length ? tbl(up) : empty('No upcoming workshops', '')}</div><div class="card"><div class="card-h"><h3>Completed activities</h3></div>${past.length ? tbl(past) : empty('Nothing yet', '')}</div></div>`,
    mount(el) { $$('[data-reg]', el).forEach(b => b.addEventListener('click', () => { if (result(DB.registerWorkshop(u, b.dataset.reg), 'You are registered.')) ctx.refresh(); })); } };
}
export function opportunities(ctx) {
  const list = DB.data().opportunities;
  const tone = s => s === 'Available' ? 'b-green' : s === 'Proposed' ? 'b-blue' : 'b-amber';
  return { title: 'Opportunities',
    html: head('Opportunities', 'Only opportunities that are confirmed are marked available. Nothing here is a promised financial reward.') + tabs('opportunities') +
      `<div class="card"><div class="table-wrap"><table class="tbl"><thead><tr><th>Type</th><th>Opportunity</th><th>Status</th><th>Details</th></tr></thead><tbody>${list.map(o => `<tr><td>${esc(o.kind)}</td><td><b>${esc(o.title)}</b></td><td><span class="badge ${tone(o.status)}">${esc(o.status)}</span></td><td class="small">${esc(o.note)}</td></tr>`).join('')}</tbody></table></div></div>` };
}
