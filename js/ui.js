/* Shared UI helpers */
import { INSPECTION, CLAIM, EVENT } from './db.js';
import * as SND from './sound.js';

export const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const $ = (s, el) => (el || document).querySelector(s);
export const $$ = (s, el) => [...(el || document).querySelectorAll(s)];
const LOC = () => { try { return localStorage.getItem('reform-lang') === 'en' ? 'en-GB' : 'ar-EG-u-nu-latn'; } catch (e) { return 'en-GB'; } };
export const fmtDate = s => s ? new Date(s).toLocaleDateString(LOC(), { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
export const fmtTime = s => s ? new Date(s).toLocaleString(LOC(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—';
export const fmtNum = n => Math.round(n).toLocaleString('en-US');
export const today = () => new Date().toISOString().slice(0, 10);
export function ago(s) {
  const m = Math.round((Date.now() - new Date(s).getTime()) / 60000);
  if (m < 1) return 'just now'; if (m < 60) return m + ' min ago';
  const h = Math.round(m / 60); if (h < 24) return h + ' h ago';
  const d = Math.round(h / 24); return d < 30 ? d + ' days ago' : fmtDate(s);
}

const INSP_TONE = { pending: 'b-amber', review: 'b-blue', approved: 'b-green', rejected: 'b-red', restricted: 'b-pink' };
const CLAIM_TONE = { pending: 'b-amber', approved: 'b-blue', rejected: 'b-red', ready: 'b-tag', collected: 'b-green', completed: 'b-ink', expired: 'b-red', cancelled: '' };
const EVENT_TONE = { planning: 'b-blue', live: 'b-tag', completed: 'b-amber', teardown: 'b-pink', closed: '' };
const LIFE_TONE = { declared: 'b-amber', available: 'b-green', claimed: 'b-blue', ready: 'b-tag', collected: 'b-green', reused: 'b-ink', rejected: 'b-red' };
export const inspBadge = s => `<span class="badge ${INSP_TONE[s] || ''}">${esc(INSPECTION[s] || s)}</span>`;
export const claimBadge = s => `<span class="badge ${CLAIM_TONE[s] || ''}">${esc(CLAIM[s] || s)}</span>`;
export const eventBadge = s => `<span class="badge ${EVENT_TONE[s] || ''}">${esc(EVENT[s] || s)}</span>`;
export const lifeBadge = l => `<span class="badge ${LIFE_TONE[l.key] || ''}">${esc(l.label)}</span>`;

// category illustrations (used when a material has no photo; labelled as illustrations)
const ART = {
  wood: '<svg viewBox="0 0 64 64"><rect x="8" y="12" width="48" height="40" rx="2" fill="#E9C98E" stroke="#14162B" stroke-width="2.5"/><path d="M8 25h48M8 38h48" stroke="#14162B" stroke-width="2.5"/></svg>',
  metal: '<svg viewBox="0 0 64 64"><path d="M10 54V10h44v44" fill="none" stroke="#14162B" stroke-width="3.5"/><path d="M10 10l12 12M22 10 10 22M42 10l12 12M54 10 42 22M10 32l12 12M22 32 10 44M42 32l12 12M54 32 42 44" stroke="#2B3BFF" stroke-width="2.5"/></svg>',
  textile: '<svg viewBox="0 0 64 64"><path d="M8 20c8-6 16 6 24 0s16 6 24 0v28c-8 6-16-6-24 0s-16-6-24 0z" fill="#FF4FA3" stroke="#14162B" stroke-width="2.5" stroke-linejoin="round"/></svg>',
  plastic: '<svg viewBox="0 0 64 64"><path d="M14 22l18-10 18 10v22L32 54 14 44z" fill="#DDE1FF" stroke="#14162B" stroke-width="2.5" stroke-linejoin="round"/><path d="M14 22l18 10 18-10M32 32v22" fill="none" stroke="#14162B" stroke-width="2.5"/></svg>',
  furniture: '<svg viewBox="0 0 64 64"><rect x="8" y="22" width="48" height="30" rx="2" fill="#FFD400" stroke="#14162B" stroke-width="2.5"/><rect x="5" y="16" width="54" height="7" rx="2" fill="#14162B"/></svg>',
  electrical: '<svg viewBox="0 0 64 64"><rect x="8" y="26" width="48" height="10" rx="5" fill="#14162B"/><path d="M14 40l-4 10M26 40l-2 12M38 40l2 12M50 40l4 10" stroke="#FFD400" stroke-width="3.5" stroke-linecap="round"/></svg>',
  exhibition: '<svg viewBox="0 0 64 64"><rect x="8" y="10" width="48" height="34" rx="2" fill="#2B3BFF"/><path d="M8 34l14-10 10 8 10-6 14 10v6H8z" fill="#FF4FA3"/><path d="M14 44v12M50 44v12" stroke="#14162B" stroke-width="3" stroke-linecap="round"/></svg>',
  packaging: '<svg viewBox="0 0 64 64"><path d="M8 22l24-10 24 10v24L32 56 8 46z" fill="#E9C98E" stroke="#14162B" stroke-width="2.5" stroke-linejoin="round"/><path d="M8 22l24 10 24-10M32 32v24" fill="none" stroke="#14162B" stroke-width="2.5"/></svg>'
};
export const art = cat => ART[cat] || ART.packaging;
export function thumb(m) {
  // If a photo cannot load (offline, blocked), swap in the category illustration instead of showing broken-image text.
  return m.photos && m.photos[0] ? `<img src="${m.photos[0]}" alt="${esc(m.name)}" loading="lazy" onerror="this.outerHTML=this.nextElementSibling.innerHTML"><template>${art(m.category)}</template>` : `${art(m.category)}`;
}

export const ICON = {
  dash: '<path d="M3 13h8V3H3zM13 21h8V11h-8zM3 21h8v-6H3zM13 3v6h8V3z"/>',
  market: '<path d="M3 9l1.5-5h15L21 9M3 9v11h18V9M3 9h18M9 20v-6h6v6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  library: '<path d="M4 4h4v16H4zM10 4h4v16h-4zM16 5l3.5-1 3 15.5-3.5 1z"/>',
  value: '<path d="M12 3v18M17 7.5c0-1.9-2.2-3-5-3s-5 1.1-5 3 2.2 2.6 5 3.2 5 1.4 5 3.3-2.2 3-5 3-5-1.1-5-3"/>',
  claims: '<path d="M9 5h10a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H9l-6-6V11z"/><circle cx="9" cy="13" r="1.5"/>',
  check: '<path d="M4 12l5 5L20 6"/>',
  events: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4"/>',
  match: '<path d="M7 7h10M7 7l3-3M7 7l3 3M17 17H7M17 17l-3-3M17 17l-3 3"/>',
  qr: '<path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h-3zM20 14v7h-6"/>',
  lab: '<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3"/>',
  impact: '<path d="M4 20V10M10 20V4M16 20v-7M2 20h20"/>',
  bell: '<path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10 21a2 2 0 0 0 4 0"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
  admin: '<path d="M12 3l8 4v5c0 5-3.5 8-8 9-4.5-1-8-4-8-9V7z"/>',
  inspect: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>'
};
export const icon = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[n] || ''}</svg>`;

// ---------- toast ----------
export function toast(msg, isErr) {
  let box = $('.toasts'); if (!box) { box = document.createElement('div'); box.className = 'toasts'; box.setAttribute('role', 'status'); box.setAttribute('aria-live', 'polite'); document.body.appendChild(box); }
  const t = document.createElement('div'); t.className = 'toast' + (isErr ? ' err' : ''); t.textContent = msg; box.appendChild(t);
  // milestones (handover, verification, approval of a second life) get the fuller chime
  SND.play(isErr ? 'err' : /handed over|verified|collected|completed|Second life/i.test(msg) ? 'done' : 'ok');
  setTimeout(() => t.remove(), isErr ? 6000 : 3500);
}
export function result(r, okMsg) { if (r && r.ok) { if (okMsg) toast(okMsg); return true; } toast((r && r.error) || 'Something went wrong.', true); return false; }

// ---------- modal with a form; resolves with the form values or null ----------
export function modal({ title, body, submit = 'Save', danger = false, onSubmit, onOpen, wide = false }) {
  return new Promise(resolve => {
    const wrap = document.createElement('div'); wrap.className = 'modal-wrap';
    wrap.innerHTML = `<div class="modal-bg" data-x></div><form class="modal" role="dialog" aria-modal="true" aria-labelledby="mt" style="${wide ? 'width:min(760px,100%)' : ''}" novalidate>
      <div class="modal-h"><h3 id="mt">${esc(title)}</h3><button type="button" class="btn btn-ghost btn-sm" data-x aria-label="Close">${icon('x')}</button></div>
      <div class="modal-b">${body}<p class="err" data-err hidden></p></div>
      <div class="modal-f"><button type="button" class="btn btn-secondary" data-x>Cancel</button><button type="submit" class="btn ${danger ? 'btn-danger' : 'btn-primary'}">${esc(submit)}</button></div></form>`;
    const prev = document.activeElement; document.body.appendChild(wrap);
    const form = $('form', wrap), err = $('[data-err]', wrap);
    const close = v => { wrap.remove(); document.removeEventListener('keydown', onKey); if (prev && prev.focus) prev.focus(); resolve(v); };
    const onKey = e => { if (e.key === 'Escape') close(null); };
    document.addEventListener('keydown', onKey);
    wrap.addEventListener('click', e => { if (e.target.closest('[data-x]')) close(null); });
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const vals = formValues(form);
      if (onSubmit) {
        const r = await onSubmit(vals, form);
        if (!r || !r.ok) { err.textContent = (r && r.error) || 'Please check the form.'; err.hidden = false; err.style.cssText = 'color:var(--red-700);font-weight:600'; return; }
        close(r);
      } else close(vals);
    });
    if (onOpen) onOpen(form);
    const f = $('input:not([type=hidden]),select,textarea', form); if (f) f.focus(); else $('[type=submit]', form).focus();
  });
}
export function confirmBox(title, text, submit = 'Confirm', danger = false) {
  return modal({ title, body: `<p>${esc(text)}</p>`, submit, danger }).then(v => !!v);
}
export function formValues(form) {
  const o = {};
  new FormData(form).forEach((v, k) => { if (k.endsWith('[]')) { const kk = k.slice(0, -2); (o[kk] = o[kk] || []).push(v); } else o[k] = v; });
  $$('input[type=checkbox]', form).forEach(c => { if (!c.name.endsWith('[]')) o[c.name] = c.checked; });
  form._photos && (o.photos = form._photos);
  return o;
}

// ---------- photos: resized to keep the local database small ----------
export function readPhoto(file, max = 640) {
  return new Promise((resolve, reject) => {
    if (!/^image\/(jpeg|png|webp|gif)$/.test(file.type)) return reject(new Error('Use a JPG, PNG, WEBP or GIF image.'));
    if (file.size > 12 * 1024 * 1024) return reject(new Error('The image is larger than 12 MB.'));
    const fr = new FileReader();
    fr.onerror = () => reject(new Error('Could not read the image.'));
    fr.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('This image could not be opened.'));
      img.onload = () => {
        const s = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL('image/jpeg', 0.72));
      };
      img.src = fr.result;
    };
    fr.readAsDataURL(file);
  });
}
// wires a file input inside a form; keeps resized photos on form._photos and shows previews
export function bindPhotos(form, existing) {
  form._photos = (existing || []).slice();
  const input = $('input[type=file]', form), prev = $('[data-previews]', form);
  const draw = () => { prev.innerHTML = form._photos.map((p, i) => `<div style="position:relative"><img src="${p}" alt="Photo ${i + 1}" style="width:84px;height:84px;object-fit:cover;border-radius:6px"><button type="button" class="btn btn-secondary btn-sm" data-rm="${i}" style="position:absolute;top:2px;right:2px;height:22px;padding:0 6px" aria-label="Remove photo ${i + 1}">×</button></div>`).join(''); };
  prev.addEventListener('click', e => { const b = e.target.closest('[data-rm]'); if (b) { form._photos.splice(Number(b.dataset.rm), 1); draw(); } });
  input.addEventListener('change', async () => {
    for (const f of [...input.files]) {
      if (form._photos.length >= 3) { toast('Up to 3 photos per material.', true); break; }
      try { form._photos.push(await readPhoto(f)); } catch (e) { toast(e.message, true); }
    }
    input.value = ''; draw();
  });
  draw();
}

// ---------- QR ----------
export function qrImg(text, cell = 4) {
  if (!window.qrcode) return '';
  try { const q = window.qrcode(0, 'M'); q.addData(text); q.make(); return q.createDataURL(cell, 2); } catch (e) { return ''; }
}

// ---------- downloads ----------
export function download(name, text, type = 'text/csv;charset=utf-8') {
  const blob = new Blob(['﻿' + text], { type });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}
export function downloadDataURL(name, url) { const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); }

export function options(list, selected, ph) {
  return (ph ? `<option value="">${esc(ph)}</option>` : '') + list.map(o => { const v = typeof o === 'string' ? o : o.value, l = typeof o === 'string' ? o : o.label; return `<option value="${esc(v)}" ${String(v) === String(selected) ? 'selected' : ''}>${esc(l)}</option>`; }).join('');
}
export function empty(title, text, action) { return `<div class="empty"><h4>${esc(title)}</h4><p>${esc(text)}</p>${action || ''}</div>`; }
