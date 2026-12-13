/* RE:FORM data layer.
   Storage: browser localStorage (one database per browser). Every write goes through an action below,
   which checks permissions, validates, records history, sends notifications and saves.
   To move to a cloud database later, replace load()/save() and keep the action API. */
import { seed } from './seed.js';
import * as CLOUD from './cloud.js';
import { migrate, ART_CATEGORY } from './migrate.js';

const KEY = 'reform-db-v1';
const SESSION = 'reform-session-v1';

export const ROLES = {
  admin: { label: 'University Admin', short: 'Admin' },
  organizer: { label: 'Company / Event Organizer', short: 'Organizer' },
  faculty: { label: 'Faculty Coordinator', short: 'Faculty' },
  student: { label: 'Student / Maker', short: 'Student' },
  ops: { label: 'RE:FORM Operations / Inspection', short: 'Operations' },
  hub: { label: 'Material Hub Manager', short: 'Hub' },
  reporter: { label: 'Reporting User (sustainability office)', short: 'Reports' },
  guest: { label: 'Guest', short: 'Guest' }
};

export const CATEGORIES = [
  { id: 'wood', name: 'Wood & Boards', types: ['MDF', 'Plywood', 'Wooden panels', 'Timber', 'Wooden frames'] },
  { id: 'metal', name: 'Metal', types: ['Metal frames', 'Steel profiles', 'Aluminium structures', 'Metal supports'] },
  { id: 'textile', name: 'Textiles', types: ['Fabric', 'Banners', 'Carpets', 'Curtains', 'Textile panels'] },
  { id: 'plastic', name: 'Acrylic & Plastics', types: ['Acrylic sheets', 'Plastic panels', 'Display components'] },
  { id: 'furniture', name: 'Furniture', types: ['Counters', 'Tables', 'Chairs', 'Shelves', 'Display units'] },
  { id: 'electrical', name: 'Lighting & Electrical', types: ['Approved lighting components', 'Approved cables', 'Electrical fixtures'] },
  { id: 'exhibition', name: 'Exhibition Materials', types: ['Backdrops', 'Signage', 'Booth structures', 'Exhibition walls', 'Display units', 'Decorative elements'] },
  { id: 'packaging', name: 'Packaging', types: ['Cardboard', 'Boxes', 'Protective packaging'] },
  ART_CATEGORY
];
export const CONDITIONS = ['New', 'Like new', 'Good', 'Fair', 'Poor'];
export const INSPECTION = { pending: 'Pending inspection', review: 'Under review', approved: 'Approved', rejected: 'Rejected', restricted: 'Restricted use' };
export const CLAIM = { pending: 'Pending approval', approved: 'Reserved', rejected: 'Rejected', ready: 'Ready for collection', collected: 'Collected', completed: 'Completed', expired: 'Expired', cancelled: 'Cancelled' };
export const EVENT = { planning: 'Planning', live: 'Event running', completed: 'Event completed', teardown: 'Teardown confirmed', closed: 'Closed' };
const EVENT_NEXT = { planning: 'live', live: 'completed', completed: 'teardown', teardown: 'closed' };
const HOLD = ['pending', 'approved', 'ready'];
const GONE = ['collected', 'completed'];
// Where a part came from, and what happens to quantity nobody claimed (final proposal, page 3:
// 'What nobody claims goes back to its owner, to the campus library, or to an approved recycler.')
export const SOURCES = { company: 'Exhibiting company booth', uniEvent: 'University event', faculty: 'Faculty workshop offcuts', facilities: 'Campus facilities surplus' };
export const ROUTE = { library: 'Moved to the campus Material Library', owner: 'Returned to its owner', recycler: 'Sent to an approved recycler' };

let db = null;

// ---------- storage: the shared Supabase document, with a copy on this device ----------
// Passwords live only in Supabase Auth, never in the shared data.
const noPasswords = d => { (d.users || []).forEach(u => { delete u.password; }); return d; };
function load() {
  try { db = JSON.parse(localStorage.getItem(KEY)); } catch (e) { db = null; }
  if (!db || db.version !== 7) { db = noPasswords(seed()); persist(); }
  if (migrate(db)) persist();
}
function persist() {
  try { localStorage.setItem(KEY, JSON.stringify(db)); return true; }
  catch (e) { return false; }
}
let pushTimer = null, pendingPush = false;
export function save() {
  if (!persist()) throw new Error('Storage is full. Remove some photos or reset the demo data.');
  clearTimeout(pushTimer);
  pushTimer = setTimeout(pushNow, 250);
}
async function pushNow() {
  const r = await CLOUD.pushState(db);
  if (r === 'conflict') {
    // Someone else saved first: take their version so nobody's change is lost, and tell the page.
    const remote = await CLOUD.fetchState();
    if (remote) { db = noPasswords(remote.data); persist(); }
    window.dispatchEvent(new CustomEvent('reform:remote', { detail: { conflict: true } }));
  }
}
export function data() { if (!db) load(); return db; }
export function resetDemo() { db = noPasswords(seed()); persist(); }

// Load the shared data and the signed-in account before the first screen is drawn.
export async function init() {
  const remote = await CLOUD.fetchState();
  if (remote && remote.data && remote.data.version === 7) { db = noPasswords(remote.data); if (migrate(db)) pendingPush = true; persist(); }
  else load();
  const email = await CLOUD.authEmail();
  if (email) await linkAccount(email); else localStorage.removeItem(SESSION);
  if (email && (!remote || pendingPush)) save(); // first signed-in visitor creates (or updates) the shared document
  CLOUD.watch(d => { db = noPasswords(d); migrate(db); persist(); window.dispatchEvent(new CustomEvent('reform:remote', { detail: {} })); });
}
export const isOnline = () => CLOUD.online;

const now = () => new Date().toISOString();
const clean = s => String(s == null ? '' : s).trim();
function nextId(prefix) {
  const d = data();
  d.counters[prefix] = (d.counters[prefix] || 0) + 1;
  return prefix + '-' + String(d.counters[prefix]).padStart(4, '0');
}
function audit(user, action, target, note) {
  data().audit.unshift({ at: now(), by: user ? user.id : 'system', action, target, note: note || '' });
  if (db.audit.length > 500) db.audit.length = 500;
}
function fail(error) { return { ok: false, error }; }

// ---------- lookups ----------
export const user = id => data().users.find(u => u.id === id);
export const event = id => data().events.find(e => e.id === id);
export const booth = id => data().booths.find(b => b.id === id);
export const material = id => data().materials.find(m => m.id === id);
export const claim = id => data().claims.find(c => c.id === id);
export const need = id => data().needs.find(n => n.id === id);
export const project = id => data().projects.find(p => p.id === id);
export const faculty = id => data().faculties.find(f => f.id === id);
export const university = id => (data().universities || []).find(x => x.id === id);
export const library = id => (data().libraries || []).find(x => x.id === id);
export const libraryOf = uniId => (data().libraries || []).find(x => x.universityId === uniId);
export const UNI_TYPE = { public: 'Public university', private: 'Private university' };
export const eventUni = m => university(event(m.eventId)?.universityId);
export const category = id => CATEGORIES.concat(data().extraCategories || []).find(c => c.id === id);
export function allCategories() {
  const d = data();
  return CATEGORIES.map(c => ({ ...c, types: c.types.concat((d.extraTypes || {})[c.id] || []) }));
}
export function displayName(u) { return u ? u.name : 'Unknown'; }
export function orgOf(u) { if (!u) return ''; const un = university(u.universityId); if (u.facultyId) return (faculty(u.facultyId)?.name || '') + (un ? ', ' + un.name : ''); return u.org ? u.org + (un ? ', ' + un.name : '') : (un ? un.name : ''); }

// ---------- session ----------
export function currentUser() {
  const id = localStorage.getItem(SESSION);
  const u = id ? user(id) : null;
  return u && u.active !== false ? u : null;
}
// The signed-in Supabase account becomes the RE:FORM profile with the same email.
// A profile filled in at sign-up but waiting for email confirmation is created on the first sign-in.
const PENDING = 'reform-pending-profile';
async function linkAccount(email) {
  email = clean(email).toLowerCase();
  let u = data().users.find(x => x.email.toLowerCase() === email);
  if (!u) {
    let p = null; try { p = JSON.parse(localStorage.getItem(PENDING)); } catch (e) { }
    if (p && p.email === email) { u = makeProfile(p); localStorage.removeItem(PENDING); }
  }
  if (!u) { localStorage.removeItem(SESSION); return fail('This account has no RE:FORM profile yet. Create an account first.'); }
  if (u.active === false) { localStorage.removeItem(SESSION); return fail('This account is disabled. Ask an administrator.'); }
  localStorage.setItem(SESSION, u.id); sessionStorage.removeItem(GUEST);
  return { ok: true, user: u };
}
export async function login(email, password) {
  const r = await CLOUD.authSignIn(clean(email), password);
  if (!r.ok) return r;
  const l = await linkAccount(r.email);
  if (!l.ok) { await CLOUD.authSignOut(); return l; }
  audit(l.user, 'login', l.user.id); save();
  return l;
}
export async function logout() { localStorage.removeItem(SESSION); sessionStorage.removeItem(GUEST); await CLOUD.authSignOut(); }
// Guests can look around (materials, events, projects) but cannot reserve or post anything until they sign up.
const GUEST = 'reform-guest';
export const GUEST_USER = Object.freeze({ id: 'guest', role: 'guest', name: 'Guest', email: '', active: true });
export function startGuest() { localStorage.removeItem(SESSION); sessionStorage.setItem(GUEST, '1'); }
export const isGuest = () => !currentUser() && sessionStorage.getItem(GUEST) === '1';
function makeProfile({ name, email, role, facultyId, org, universityId, studentId }) {
  const u = { id: nextId('U'), name, email, role, universityId: role === 'organizer' ? null : universityId, facultyId: role === 'organizer' ? null : facultyId, org: role === 'organizer' ? clean(org) : null, studentId: role === 'student' ? studentId : null, active: true, joined: now() };
  data().users.push(u); audit(u, 'signup', u.id, role); save();
  return u;
}
export async function signup({ name, email, password, role, facultyId, org, universityId, studentId }) {
  const d = data();
  name = clean(name); email = clean(email).toLowerCase();
  if (name.length < 2) return fail('Enter your full name.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail('Enter a valid email address.');
  if (String(password || '').length < 6) return fail('Use a password of at least 6 characters.');
  if (!['student', 'faculty', 'organizer'].includes(role)) return fail('Choose Student, Faculty coordinator or Company.');
  if (d.users.some(u => u.email === email)) return fail('An account with this email already exists.');
  if ((role === 'student' || role === 'faculty') && !university(universityId)) return fail('Choose your university.');
  if ((role === 'student' || role === 'faculty') && (!faculty(facultyId) || faculty(facultyId).universityId !== universityId)) return fail('Choose your faculty.');
  if (role === 'organizer' && clean(org).length < 2) return fail('Enter your company or organisation name.');
  const sid = clean(studentId);
  if (role === 'student' && !/^[A-Za-z0-9-]{4,20}$/.test(sid)) return fail('Enter your student ID (4 to 20 letters or digits).');
  if (role === 'student' && d.users.some(u => u.studentId === sid && u.universityId === universityId)) return fail('This student ID is already registered at your university.');
  const profile = { name, email, role, facultyId, org, universityId, studentId: sid };
  const r = await CLOUD.authSignUp(email, password);
  if (!r.ok) return fail(/registered|already/i.test(r.error) ? 'An account with this email already exists.' : r.error);
  if (r.needsConfirm) {
    // Supabase sends a confirmation email; the profile is created on the first sign-in after confirming.
    localStorage.setItem(PENDING, JSON.stringify(profile));
    return { ok: true, needsConfirm: true };
  }
  const u = makeProfile(profile);
  localStorage.setItem(SESSION, u.id); sessionStorage.removeItem(GUEST);
  return { ok: true, user: u };
}

// ---------- permissions ----------
export function can(u, perm, obj) {
  if (!u) return false;
  const r = u.role;
  switch (perm) {
    case 'event.create': return r === 'organizer' || r === 'ops';
    case 'event.edit': return r === 'ops' || (r === 'organizer' && obj && obj.organizerId === u.id);
    case 'material.declare': return r === 'ops' || (r === 'organizer' && obj && obj.organizerId === u.id);
    case 'material.edit': return r === 'ops' || (r === 'organizer' && obj && obj.createdBy === u.id && ['pending', 'review'].includes(obj.inspection.status));
    case 'material.inspect': return r === 'ops';
    case 'categories.manage': return r === 'ops';
    case 'claim.submit': return (r === 'student' || r === 'faculty') && obj && ['approved', 'restricted'].includes(obj.inspection.status);
    case 'claim.decide': return !!obj && obj.userId !== u.id && (r === 'ops' || (r === 'admin' && event(material(obj.materialId)?.eventId)?.universityId === u.universityId));
    case 'claim.operate': return r === 'ops' || r === 'hub';
    case 'claim.cancel': return obj && obj.userId === u.id && obj.status === 'pending';
    case 'need.create': return r === 'faculty' || r === 'admin';
    case 'project.submit': return r === 'student' || r === 'faculty';
    case 'project.verify': return r === 'ops';
    case 'challenge.manage': return r === 'ops' || r === 'admin';
    case 'lab.join': return r === 'student' || r === 'faculty';
    case 'impact.view': return true;
    case 'impact.export': return r === 'ops' || r === 'admin' || r === 'reporter';
    case 'reports.view': return ['ops', 'admin', 'reporter', 'hub'].includes(r);
    case 'sponsors.manage': return r === 'ops' || r === 'admin';
    case 'hub.operate': return r === 'ops' || r === 'hub';
    case 'business.view': return r === 'ops' || r === 'admin';
    case 'users.manage': return r === 'ops' || r === 'admin';
    case 'admin.view': return r === 'ops' || r === 'admin';
    default: return false;
  }
}

// ---------- notifications ----------
export function notify(userIds, type, text, link) {
  const d = data();
  [...new Set(userIds.filter(Boolean))].forEach(uid => d.notifications.unshift({ id: nextId('N'), userId: uid, type, text, link: link || '', read: false, at: now() }));
  if (d.notifications.length > 800) d.notifications.length = 800;
}
const roleIds = role => data().users.filter(u => u.role === role && u.active !== false).map(u => u.id);
export function notificationsFor(u) { return data().notifications.filter(n => n.userId === u.id); }
export function unreadCount(u) { return u ? data().notifications.filter(n => n.userId === u.id && !n.read).length : 0; }
export function markRead(u, id) { const n = data().notifications.find(x => x.id === id && x.userId === u.id); if (n) { n.read = true; save(); } }
export function markAllRead(u) { data().notifications.forEach(n => { if (n.userId === u.id) n.read = true; }); save(); }

// ---------- events & booths ----------
function validDate(s) { return s && !isNaN(new Date(s).getTime()); }
export function createEvent(u, f) {
  if (!can(u, 'event.create')) return fail('You do not have permission to create events.');
  const name = clean(f.name), location = clean(f.location);
  if (name.length < 3) return fail('Enter an event name.');
  if (location.length < 2) return fail('Enter a location.');
  if (!validDate(f.start) || !validDate(f.end)) return fail('Enter start and end dates.');
  if (new Date(f.end) < new Date(f.start)) return fail('The end date must be on or after the start date.');
  if (!university(f.universityId)) return fail('Choose the host university.');
  if (!(f.agreeTransfer === true || f.agreeTransfer === '1' || f.agreeTransfer === 'on')) return fail('Accept the booth agreement: declared parts pass to the host university at teardown.');
  const organizerId = u.role === 'organizer' ? u.id : (f.organizerId || u.id);
  const ev = { id: nextId('EV'), universityId: f.universityId, name, organizerId, orgName: clean(f.orgName) || orgOf(user(organizerId)), location, start: f.start, end: f.end, description: clean(f.description), status: 'planning', createdAt: now(),
    agreement: { transfer: true, logo: f.agreeLogo === true || f.agreeLogo === '1' || f.agreeLogo === 'on', at: now(), by: u.id },
    history: [{ at: now(), by: u.id, action: 'Event created' }, { at: now(), by: u.id, action: 'Booth agreement accepted: declared parts pass to the host university at teardown' }] };
  data().events.unshift(ev);
  audit(u, 'event.create', ev.id);
  notify(roleIds('ops').concat(data().users.filter(x => x.role === 'admin' && x.universityId === ev.universityId).map(x => x.id)), 'event', `New event planned at ${university(ev.universityId).name}: ${ev.name}`, `#/events/${ev.id}`);
  save();
  return { ok: true, id: ev.id };
}
export function updateEvent(u, id, f) {
  const ev = event(id); if (!ev) return fail('Event not found.');
  if (!can(u, 'event.edit', ev)) return fail('You can only edit your own events.');
  if (ev.status === 'closed') return fail('Closed events cannot be edited.');
  const name = clean(f.name), location = clean(f.location);
  if (name.length < 3 || location.length < 2) return fail('Name and location are required.');
  if (!validDate(f.start) || !validDate(f.end) || new Date(f.end) < new Date(f.start)) return fail('Check the event dates.');
  Object.assign(ev, { name, location, start: f.start, end: f.end, description: clean(f.description) });
  ev.history.push({ at: now(), by: u.id, action: 'Event updated' });
  notifyEventParties(ev, `Event updated: ${ev.name}`);
  audit(u, 'event.update', id);
  save();
  return { ok: true };
}
function eventClaimants(ev) {
  const mats = data().materials.filter(m => m.eventId === ev.id).map(m => m.id);
  return data().claims.filter(c => mats.includes(c.materialId) && !['rejected', 'cancelled', 'expired'].includes(c.status)).map(c => c.userId);
}
function notifyEventParties(ev, text) { notify(eventClaimants(ev).concat([ev.organizerId]), 'event', text, `#/events/${ev.id}`); }
export function advanceEvent(u, id) {
  const ev = event(id); if (!ev) return fail('Event not found.');
  if (!can(u, 'event.edit', ev)) return fail('Only the organizer or Operations can change the event status.');
  const next = EVENT_NEXT[ev.status]; if (!next) return fail('This event is already closed.');
  if (next === 'closed') {
    const open = data().claims.filter(c => material(c.materialId)?.eventId === id && ['pending', 'approved', 'ready'].includes(c.status));
    if (open.length) return fail(`${open.length} claim(s) are still open. Hand them over, reject or expire them before closing the event.`);
  }
  ev.status = next;
  const label = { live: 'Event started', completed: 'Event completed', teardown: 'Teardown confirmed', closed: 'Event closed' }[next];
  ev.history.push({ at: now(), by: u.id, action: label });
  notifyEventParties(ev, `${label}: ${ev.name}`);
  if (next === 'teardown') notify(roleIds('ops'), 'event', `Teardown confirmed for ${ev.name}. Approved claims can be marked ready for collection.`, `#/events/${ev.id}`);
  audit(u, 'event.status', id, next);
  save();
  return { ok: true, status: next };
}
export function addBooth(u, eventId, f) {
  const ev = event(eventId); if (!ev) return fail('Event not found.');
  if (!can(u, 'event.edit', ev)) return fail('Only the organizer or Operations can add booths.');
  if (['teardown', 'closed'].includes(ev.status)) return fail('Booths cannot be added after teardown.');
  const code = clean(f.code); if (code.length < 1) return fail('Enter a booth code, for example B4.');
  if (data().booths.some(b => b.eventId === eventId && b.code.toLowerCase() === code.toLowerCase())) return fail('This booth code already exists in the event.');
  const b = { id: nextId('BT'), eventId, code, dims: clean(f.dims), description: clean(f.description), owner: clean(f.owner) || ev.orgName, photos: f.photos || [], status: 'planned', createdAt: now() };
  data().booths.push(b);
  ev.history.push({ at: now(), by: u.id, action: `Booth ${code} added` });
  audit(u, 'booth.add', b.id);
  save();
  return { ok: true, id: b.id };
}

// ---------- materials ----------
export function heldQty(m) { return data().claims.filter(c => c.materialId === m.id && HOLD.includes(c.status)).reduce((a, c) => a + c.qty, 0); }
export function goneQty(m) { return data().claims.filter(c => c.materialId === m.id && GONE.includes(c.status)).reduce((a, c) => a + c.qty, 0); }
export function outQty(m) { return (m.routes || []).filter(r => r.route !== 'library').reduce((a, r) => a + r.qty, 0); }
export function availableQty(m) { return Math.max(0, m.quantity - heldQty(m) - goneQty(m) - outQty(m)); }
// Units physically on the library shelves: everything not yet collected and not routed out (held claims wait there until handover).
export function shelfQty(m) { return m.inLibrary ? Math.max(0, m.quantity - goneQty(m) - outQty(m)) : 0; }
export function libraryUse(lib) { return data().materials.filter(m => m.inLibrary && m.inLibrary.libraryId === lib.id).reduce((a, m) => a + shelfQty(m), 0); }
export function libraryOverdue(m) { return !!(m.inLibrary && availableQty(m) > 0 && m.inLibrary.until < new Date().toISOString().slice(0, 10)); }
// Quantity still unclaimed after teardown, not yet moved to the library or routed out.
export function unrouted(m) { const ev = event(m.eventId); return !m.inLibrary && !!ev && ['teardown', 'closed'].includes(ev.status) && !['pending', 'review'].includes(m.inspection.status) && availableQty(m) > 0; }
export function reusedQty(m) { return data().claims.filter(c => c.materialId === m.id && c.status === 'completed').reduce((a, c) => a + c.qty, 0); }
export const onShelf = m => !!m.inLibrary && (!m.inLibrary.stage || m.inLibrary.stage === 'stored');
export function isClaimable(m) { return ['approved', 'restricted'].includes(m.inspection.status) && availableQty(m) > 0 && (m.inLibrary ? onShelf(m) : event(m.eventId)?.status !== 'closed'); }
// The material statuses of the operating model (declaration → inspection → Hub → request → collection → verified reuse).
// One status per record: the most advanced thing that has happened to it. Requested or collected is never "Verified Reused".
export const STATUS = { declared: 'Declared', pending: 'Pending Inspection', approved: 'Approved for Reuse', prep: 'Needs Preparation', transit: 'In Transit', received: 'Received at Hub', available: 'Available', requested: 'Pending Request', allocated: 'Approved Allocation', ready: 'Ready for Collection', collected: 'Collected', reused: 'Verified Reused', recycled: 'Transferred to Recycling', rejected: 'Rejected', returned: 'Returned to owner' };
export function lifecycle(m) {
  const cl = data().claims.filter(c => c.materialId === m.id);
  const routes = m.routes || [], a = availableQty(m), hub = m.inLibrary;
  const S = key => ({ key, label: STATUS[key] });
  if (cl.some(c => c.status === 'completed')) return S('reused');
  if (m.inspection.status === 'rejected') return routes.some(r => r.route === 'recycler') ? S('recycled') : S('rejected');
  if (cl.some(c => c.status === 'collected')) return S('collected');
  if (cl.some(c => c.status === 'ready')) return S('ready');
  if (cl.some(c => c.status === 'approved')) return S('allocated');
  if (cl.some(c => c.status === 'pending')) return S('requested');
  if (hub && a > 0) return S(hub.stage === 'transit' ? 'transit' : hub.stage === 'received' ? 'received' : hub.stage === 'prep' ? 'prep' : 'available');
  if (a === 0 && routes.some(r => r.route === 'recycler')) return S('recycled');
  if (a === 0 && routes.some(r => r.route === 'owner')) return S('returned');
  if (['approved', 'restricted'].includes(m.inspection.status)) return S('approved');
  if (m.inspection.status === 'review') return S('pending');
  return S(m.inspection.status === 'pending' ? 'pending' : 'declared');
}
function readMaterialFields(f) {
  const q = Number(f.quantity);
  const out = {
    name: clean(f.name), category: f.category, type: clean(f.type), description: clean(f.description),
    length: f.length === '' || f.length == null ? null : Number(f.length), width: f.width === '' || f.width == null ? null : Number(f.width), height: f.height === '' || f.height == null ? null : Number(f.height),
    quantity: q, unit: clean(f.unit) || 'pieces', weightKg: f.weightKg === '' || f.weightKg == null ? null : Number(f.weightKg),
    condition: f.condition, owner: clean(f.owner), location: clean(f.location), availableDate: f.availableDate,
    intendedUse: clean(f.intendedUse), handling: clean(f.handling), ideas: f.ideasText != null ? String(f.ideasText).split('\n').map(clean).filter(Boolean).slice(0, 6) : (f.ideas || []), unitValue: f.unitValue === '' || f.unitValue == null ? null : Number(f.unitValue), prepCost: f.prepCost === '' || f.prepCost == null ? null : Number(f.prepCost), source: SOURCES[f.source] ? f.source : 'company', photos: f.photos || []
  };
  if (out.name.length < 2) return { error: 'Enter a material name.' };
  if (!category(out.category)) return { error: 'Choose a category.' };
  if (!out.type) return { error: 'Choose a material type.' };
  if (!Number.isInteger(q) || q < 1 || q > 100000) return { error: 'Quantity must be a whole number of at least 1.' };
  for (const k of ['length', 'width', 'height']) if (out[k] != null && (!(out[k] > 0) || out[k] > 100000)) return { error: 'Dimensions must be positive numbers in centimetres.' };
  if (out.weightKg != null && !(out.weightKg > 0)) return { error: 'Weight must be a positive number, or leave it empty if not measured.' };
  if (out.unitValue != null && !(out.unitValue >= 0)) return { error: 'Replacement price must be a positive number.' };
  if (out.prepCost != null && !(out.prepCost >= 0)) return { error: 'Preparation cost must be zero or a positive number.' };
  if (!CONDITIONS.includes(out.condition)) return { error: 'Choose the expected condition.' };
  if (out.owner.length < 2) return { error: 'Enter the current owner.' };
  if (out.location.length < 2) return { error: 'Enter the current location.' };
  if (!validDate(out.availableDate)) return { error: 'Enter the expected availability date.' };
  if (out.photos.length > 3) return { error: 'Add up to 3 photos.' };
  return { out };
}
export function declareMaterial(u, f) {
  const ev = event(f.eventId), b = booth(f.boothId);
  if (!ev) return fail('Choose an event.');
  if (!b || b.eventId !== ev.id) return fail('Choose a booth in this event.');
  if (!can(u, 'material.declare', ev)) return fail('You can only declare materials for your own events.');
  if (ev.status === 'closed') return fail('This event is closed.');
  const r = readMaterialFields(f); if (r.error) return fail(r.error);
  const m = { id: nextId('RF'), ...r.out, eventId: ev.id, boothId: b.id, createdBy: u.id, createdAt: now(), locations: [{ at: now(), place: r.out.location }],
    inspection: { status: 'pending', checks: null, notes: '', by: null, at: null, log: [] }, history: [{ at: now(), by: u.id, action: 'Declared and submitted for inspection' }] };
  data().materials.unshift(m);
  audit(u, 'material.declare', m.id);
  notify(roleIds('ops'), 'material', `New material to inspect: ${m.name} (${m.id})`, `#/materials/${m.id}`);
  save();
  return { ok: true, id: m.id };
}
export function updateMaterial(u, id, f) {
  const m = material(id); if (!m) return fail('Material not found.');
  if (!can(u, 'material.edit', m)) return fail('This material can no longer be edited by you.');
  const r = readMaterialFields({ ...f, photos: f.photos || m.photos }); if (r.error) return fail(r.error);
  const held = heldQty(m) + goneQty(m);
  if (r.out.quantity < held) return fail(`Quantity cannot go below ${held}, the amount already claimed.`);
  if (r.out.location !== m.location) m.locations.push({ at: now(), place: r.out.location });
  Object.assign(m, r.out);
  m.history.push({ at: now(), by: u.id, action: 'Details updated' });
  audit(u, 'material.update', id);
  save();
  return { ok: true };
}
export function startReview(u, id) {
  const m = material(id); if (!m) return fail('Material not found.');
  if (!can(u, 'material.inspect')) return fail('Only Operations can inspect materials.');
  if (m.inspection.status !== 'pending') return fail('This material is not waiting for inspection.');
  m.inspection.status = 'review';
  m.inspection.log.push({ at: now(), by: u.id, status: 'review', note: 'Inspection started' });
  m.history.push({ at: now(), by: u.id, action: 'Inspection started' });
  save();
  return { ok: true };
}
export function inspectMaterial(u, id, f) {
  const m = material(id); if (!m) return fail('Material not found.');
  if (!can(u, 'material.inspect')) return fail('Only Operations can inspect materials.');
  if (!['pending', 'review', 'restricted', 'approved', 'rejected'].includes(m.inspection.status)) return fail('Unknown inspection state.');
  if (heldQty(m) + goneQty(m) > 0 && f.decision === 'rejected') return fail('This material already has active claims. Reject or cancel them first.');
  const checks = { visual: f.visual, structural: f.structural, safety: !!f.safetyConcern, contamination: !!f.contaminationConcern, suitability: f.suitability, electrical: !!f.electricalTested };
  const notes = clean(f.notes);
  if (!['Good', 'Acceptable', 'Poor'].includes(checks.visual) || !['Sound', 'Minor issues', 'Unsafe'].includes(checks.structural)) return fail('Complete the visual and structural checks.');
  if (!['High', 'Medium', 'Low'].includes(checks.suitability)) return fail('Rate the reuse suitability.');
  if (!['approved', 'restricted', 'rejected'].includes(f.decision)) return fail('Choose a decision.');
  if (f.decision !== 'rejected') {
    if (checks.safety || checks.contamination) return fail('Materials with safety or contamination concerns cannot be approved. Reject them or resolve the concern first.');
    if (checks.structural === 'Unsafe') return fail('Structurally unsafe materials cannot be approved.');
    if (m.category === 'electrical' && !checks.electrical) return fail('Electrical items need a recorded test by a qualified person before approval.');
  }
  if (f.decision === 'restricted' && notes.length < 5) return fail('Describe the restriction in the inspector notes.');
  if (f.decision === 'rejected' && notes.length < 5) return fail('Explain the rejection in the inspector notes.');
  m.inspection = { ...m.inspection, status: f.decision, checks, notes, by: u.id, at: now() };
  m.inspection.log.push({ at: now(), by: u.id, status: f.decision, note: notes });
  m.history.push({ at: now(), by: u.id, action: `Inspection: ${INSPECTION[f.decision]}` + (notes ? ` (${notes})` : '') });
  const ev = event(m.eventId);
  notify([m.createdBy, ev && ev.organizerId], 'material', `${m.name} (${m.id}): ${INSPECTION[f.decision]}`, `#/materials/${m.id}`);
  if (f.decision !== 'rejected') {
    const interested = data().needs.filter(n => n.status === 'open' && n.category === m.category).map(n => n.userId);
    notify(interested, 'match', `New matching material for your request: ${m.name}`, `#/materials/${m.id}`);
    notify(roleIds('student').concat(roleIds('faculty')).filter(x => !interested.includes(x)), 'material', `New material available: ${m.name}`, `#/materials/${m.id}`);
  }
  audit(u, 'material.inspect', id, f.decision);
  save();
  return { ok: true };
}

// ---------- claims ----------
export function submitClaim(u, f) {
  const m = material(f.materialId); if (!m) return fail('Material not found.');
  if (!can(u, 'claim.submit', m)) return fail('Only students and faculty coordinators can claim approved materials.');
  const ev = event(m.eventId);
  if (ev && ev.status === 'closed' && !m.inLibrary) return fail('This event is closed.');
  if (m.inLibrary && !onShelf(m)) return fail('This part is on its way into the Material Hub. It can be requested once it is on a shelf.');
  const qty = Number(f.qty);
  if (!Number.isInteger(qty) || qty < 1) return fail('Enter a whole quantity of at least 1.');
  const avail = availableQty(m); // computed at submit time, so two reservations cannot take the same remaining quantity
  if (qty > avail) return fail(avail === 0 ? 'No quantity is left for this material.' : `Only ${avail} ${m.unit} are still available.`);
  const use = clean(f.intendedUse); if (use.length < 10) return fail('Describe the intended use (at least 10 characters).');
  const fac = faculty(f.facultyId); if (!fac) return fail('Choose the responsible faculty.');
  if (!validDate(f.preferredDate)) return fail('Choose a preferred collection date.');
  const pickup = f.pickup === 'direct' ? 'direct' : 'hub';
  const cost = pointsPrice(m) * qty, bal = pointsBalance(u.id);
  if (cost > bal) return fail(`Not enough Points: this needs ${cost} and you have ${bal}. Upload a project photo to earn more.`);
  // Reservations are paid in Points and confirmed at once: there is no approval queue.
  const c = { id: nextId('CL'), materialId: m.id, userId: u.id, qty, intendedUse: use, facultyId: fac.id, projectName: clean(f.projectName), preferredDate: f.preferredDate, pickup, points: cost,
    status: 'approved', deadline: null, backupUserId: null, createdAt: now(), history: [{ at: now(), by: u.id, status: 'approved', note: `Reserved ${qty} ${m.unit} for ${cost} Points (${PICKUP[pickup]})` }] };
  c.deadline = defaultDeadline(event(m.eventId), c);
  data().claims.unshift(c);
  m.history.push({ at: now(), by: u.id, action: `Reservation ${c.id}: ${qty} ${m.unit}, ${PICKUP[pickup]}` });
  notify(roleIds('ops').concat(roleIds('hub')), 'claim', `New reservation: ${qty} ${m.unit} of ${m.name} (${PICKUP[pickup]})`, `#/claims/${c.id}`);
  notify([u.id], 'claim', `Reserved: ${m.name}. Show your QR code when you collect.`, `#/claims/${c.id}`);
  audit(u, 'claim.submit', c.id);
  save();
  return { ok: true, id: c.id };
}
// ---------- Points: reservations are paid in Points; Points are earned from verified records ----------
export const PICKUP = { hub: 'Hub Pickup', direct: 'Direct Handover' };
export const WELCOME_POINTS = 100;
const POINTS_PRICE = { wood: 20, metal: 25, plastic: 20, textile: 10, furniture: 40, electrical: 30, exhibition: 10, packaging: 5, art: 8 };
export const pointsPrice = m => POINTS_PRICE[m?.category] || 10;
// Spent = Points held by live reservations and those already collected; cancelled, rejected or expired ones are refunded.
export function pointsSpent(userId) { return data().claims.filter(c => c.userId === userId && !['rejected', 'cancelled', 'expired'].includes(c.status)).reduce((a, c) => a + (c.points || 0), 0); }
export function pointsBalance(userId) { return WELCOME_POINTS + scoreOf(userId).points - pointsSpent(userId); }
function setClaim(u, c, status, note) {
  c.status = status;
  c.history.push({ at: now(), by: u ? u.id : 'system', status, note: note || '' });
  const m = material(c.materialId);
  if (m) m.history.push({ at: now(), by: u ? u.id : 'system', action: `Claim ${c.id}: ${CLAIM[status]}` });
}
export function decideClaim(u, id, approve, note, deadline) {
  const c = claim(id); if (!c) return fail('Claim not found.');
  if (!can(u, 'claim.decide', c)) return fail(c.userId === u.id ? 'You cannot approve your own claim.' : 'Only Operations or the University Admin can decide claims.');
  if (c.status !== 'pending') return fail('Only pending claims can be approved or rejected.');
  const m = material(c.materialId), ev = event(m.eventId);
  if (approve) {
    if (!['approved', 'restricted'].includes(m.inspection.status)) return fail('The material is no longer approved for reuse.');
    const dl = deadline || defaultDeadline(ev, c);
    if (!validDate(dl)) return fail('Set a valid collection deadline.');
    c.deadline = dl;
    setClaim(u, c, 'approved', clean(note) || 'Approved');
    notify([c.userId], 'claim', `Claim approved: ${m.name}. Collect by ${new Date(dl).toLocaleDateString('en-GB')}.`, `#/claims/${c.id}`);
  } else {
    if (clean(note).length < 3) return fail('Give a short reason for the rejection.');
    setClaim(u, c, 'rejected', clean(note));
    notify([c.userId], 'claim', `Claim rejected: ${m.name}. Reason: ${clean(note)}`, `#/claims/${c.id}`);
  }
  audit(u, approve ? 'claim.approve' : 'claim.reject', id);
  save();
  return { ok: true };
}
function defaultDeadline(ev, c) {
  const base = new Date(Math.max(new Date(ev ? ev.end : now()).getTime(), new Date(c.preferredDate).getTime() || 0, Date.now()));
  base.setDate(base.getDate() + 3);
  return base.toISOString().slice(0, 10);
}
export function cancelClaim(u, id) {
  const c = claim(id); if (!c) return fail('Claim not found.');
  if (!can(u, 'claim.cancel', c)) return fail('Only your own pending claims can be cancelled.');
  setClaim(u, c, 'cancelled', 'Cancelled by claimant');
  audit(u, 'claim.cancel', id);
  save();
  return { ok: true };
}
export function setBackup(u, id, backupUserId) {
  const c = claim(id); if (!c) return fail('Claim not found.');
  if (!can(u, 'claim.operate')) return fail('Only Operations can assign a backup claimant.');
  if (!['pending', 'approved', 'ready'].includes(c.status)) return fail('A backup can only be set on an open claim.');
  const b = user(backupUserId);
  if (backupUserId && (!b || !['student', 'faculty'].includes(b.role))) return fail('Choose a student or faculty coordinator.');
  if (backupUserId === c.userId) return fail('The backup must be a different person.');
  c.backupUserId = backupUserId || null;
  c.history.push({ at: now(), by: u.id, status: c.status, note: b ? `Backup claimant: ${b.name}` : 'Backup removed' });
  if (b) notify([b.id], 'claim', `You are the backup claimant for ${material(c.materialId).name}. You will get it if the first claimant does not collect.`, `#/claims/${c.id}`);
  save();
  return { ok: true };
}
export function markReady(u, id) {
  const c = claim(id); if (!c) return fail('Claim not found.');
  if (!can(u, 'claim.operate')) return fail('Only Operations can mark claims ready.');
  if (c.status !== 'approved') return fail('Only approved claims can be marked ready for collection.');
  const ev = event(material(c.materialId).eventId);
  if (!['teardown', 'closed'].includes(ev.status)) return fail('Confirm teardown for the event first. Materials are still in use at the booth.');
  setClaim(u, c, 'ready', 'Separated at teardown and ready for collection');
  notify([c.userId], 'claim', `Ready for collection: ${material(c.materialId).name}. Deadline ${new Date(c.deadline).toLocaleDateString('en-GB')}.`, `#/claims/${c.id}`);
  audit(u, 'claim.ready', id);
  save();
  return { ok: true };
}
export function confirmHandover(u, id, f) {
  const c = claim(id); if (!c) return fail('Claim not found.');
  if (!can(u, 'claim.operate')) return fail('Only Operations can confirm a handover.');
  if (c.status !== 'ready') return fail('The claim must be ready for collection first.');
  const receivedBy = clean(f.receivedBy); if (receivedBy.length < 2) return fail('Enter the name of the person who received the material.');
  const place = clean(f.newLocation);
  c.handover = { at: now(), by: u.id, receivedBy, newLocation: place };
  setClaim(u, c, 'collected', `Handed over to ${receivedBy}` + (place ? `, moved to ${place}` : ''));
  const m = material(c.materialId);
  if (place) m.locations.push({ at: now(), place });
  notify([c.userId], 'claim', `Handover completed: ${m.name}. Record its second life in RE:FORM LAB to complete the loop.`, `#/claims/${c.id}`);
  notify([event(m.eventId).organizerId], 'claim', `Handover completed for ${m.name} (${c.qty} ${m.unit}).`, `#/materials/${m.id}`);
  audit(u, 'claim.handover', id);
  save();
  return { ok: true };
}
export function expireClaim(u, id, reason) {
  const c = claim(id); if (!c) return fail('Claim not found.');
  if (u && !can(u, 'claim.operate')) return fail('Only Operations can expire claims.');
  if (!['approved', 'ready'].includes(c.status)) return fail('Only approved or ready claims can expire.');
  setClaim(u, c, 'expired', reason || 'Not collected before the deadline');
  const m = material(c.materialId);
  notify([c.userId], 'claim', `Claim expired: ${m.name} was not collected in time.`, `#/claims/${c.id}`);
  if (c.backupUserId) {
    const qty = Math.min(c.qty, availableQty(m));
    if (qty > 0) {
      const b = { id: nextId('CL'), materialId: m.id, userId: c.backupUserId, qty, intendedUse: `Backup for ${c.id}: ${c.intendedUse}`, facultyId: user(c.backupUserId)?.facultyId || c.facultyId, projectName: c.projectName, preferredDate: c.preferredDate, status: 'pending', deadline: null, backupUserId: null, createdAt: now(),
        history: [{ at: now(), by: 'system', status: 'pending', note: `Created automatically because ${c.id} expired` }] };
      data().claims.unshift(b);
      notify([c.backupUserId], 'claim', `You moved up: ${m.name} is now offered to you as backup claimant. Waiting for approval.`, `#/claims/${b.id}`);
      notify(roleIds('ops'), 'claim', `Backup claim ${b.id} created for ${m.name}.`, `#/claims/${b.id}`);
    }
  }
  audit(u, 'claim.expire', id);
  save();
  return { ok: true };
}
export function runExpiry() {
  const today = new Date().toISOString().slice(0, 10); let n = 0;
  data().claims.filter(c => ['approved', 'ready'].includes(c.status) && c.deadline && c.deadline < today).forEach(c => { expireClaim(null, c.id, 'Deadline passed'); n++; });
  return n;
}

// ---------- what nobody claimed: library, owner or recycler ----------
// Operations routes the whole unclaimed quantity of a part after teardown (or when a library hold ends).
export function routeUnclaimed(u, id, f) {
  const m = material(id); if (!m) return fail('Material not found.');
  if (!isHubStaff(u)) return fail('Only Operations or the Hub manager can route unclaimed materials.');
  const ev = event(m.eventId);
  if (!ownsHub(u, ev?.universityId)) return fail('This part belongs to another university.');
  if (!m.inLibrary && !['teardown', 'closed'].includes(ev?.status)) return fail('Wait until teardown is confirmed. Before that, the part can still be claimed at the booth.');
  const qty = availableQty(m);
  if (qty < 1) return fail('Nothing is left to route: every unit is claimed or already routed.');
  const route = f.route, note = clean(f.note), d = now(), today = d.slice(0, 10);
  if (!ROUTE[route]) return fail('Choose where the unclaimed quantity goes.');
  m.routes = m.routes || [];
  if (route === 'library') {
    if (m.inLibrary) return fail('This part is already in the library.');
    if (!['approved', 'restricted'].includes(m.inspection.status)) return fail('Only inspected and approved parts can enter the library. Return it to its owner or send it to a recycler.');
    const lib = libraryOf(ev.universityId); if (!lib) return fail('This university has no Material Library set up yet.');
    const free = lib.capacity - libraryUse(lib);
    if (qty > free) return fail(`The library has room for ${free} more units, and this part has ${qty}. Free space first or send part of it to a recycler.`);
    const until = new Date(Date.now() + lib.holdDays * 864e5).toISOString().slice(0, 10);
    m.inLibrary = { libraryId: lib.id, since: today, until, stage: 'transit', shelf: null, via: clean(f.point) || null };
    m.location = `${lib.name} (in transit)`;
    m.locations.push({ at: d, place: `${lib.name}, ${lib.place}` });
    m.routes.push({ route, qty, at: d, by: u.id, libraryId: lib.id, note });
    m.history.push({ at: d, by: u.id, action: `${qty} ${m.unit} sent to ${lib.name} (in transit). Claimable once shelved, until ${until}.` });
    notify(data().users.filter(x => (x.role === 'student' || x.role === 'faculty') && x.universityId === ev.universityId).map(x => x.id), 'material', `In the campus library now: ${m.name} (${qty} ${m.unit})`, `#/materials/${m.id}`);
  } else {
    if (route === 'recycler') {
      const kg = Number(f.kg), who = clean(f.recycler);
      if (!(kg > 0)) return fail('Enter the weighed amount in kg. Recycling is only counted when it is weighed.');
      if (who.length < 2) return fail('Enter the name of the approved recycler.');
      m.routes.push({ route, qty, kg, recycler: who, at: d, by: u.id, note });
      m.history.push({ at: d, by: u.id, action: `${qty} ${m.unit} (${kg} kg) sent to approved recycler ${who}` });
    } else {
      m.routes.push({ route, qty, at: d, by: u.id, note });
      m.history.push({ at: d, by: u.id, action: `${qty} ${m.unit} returned to ${m.owner}` });
    }
    m.locations.push({ at: d, place: route === 'recycler' ? `Recycler: ${clean(f.recycler)}` : `Returned to ${m.owner}` });
    if (m.inLibrary && heldQty(m) === 0) m.inLibrary = null; // shelf is empty once nothing is waiting for collection
  }
  notify([ev?.organizerId, m.createdBy].concat(data().users.filter(x => x.role === 'admin' && x.universityId === ev?.universityId).map(x => x.id)), 'material', `${m.name} (${m.id}): ${ROUTE[route]}`, `#/materials/${m.id}`);
  audit(u, 'material.route', id, route);
  save();
  return { ok: true };
}

// ---------- Material Hub: six operating zones, receiving and storage locations ----------
export const HUB_ZONES = [
  { code: 'R', name: 'Receiving Area', does: 'Parts arrive from events and collection points; quantity is checked against the declaration.' },
  { code: 'I', name: 'Inspection Area', does: 'Condition, safety and contamination checks by trained staff.' },
  { code: 'S', name: 'Sorting Area', does: 'Parts are classified by category and type and labelled with their QR tag.' },
  { code: 'T', name: 'Storage Area', does: 'Shelved at a recorded location (zone, rack, shelf), visible in the digital inventory.' },
  { code: 'P', name: 'Preparation Area', does: 'Cleaning, cutting or simple repair before a part is offered.' },
  { code: 'C', name: 'Collection Area', does: 'Allocated parts wait here for the named student or department.' }
];
const isHubStaff = u => u && (u.role === 'ops' || u.role === 'hub');
// A Hub manager works only at their own university's Hub; Operations works everywhere.
const ownsHub = (u, uniId) => u.role === 'ops' || (u.role === 'hub' && u.universityId === uniId);
export function receiveAtHub(u, id, f) {
  const m = material(id); if (!m) return fail('Material not found.');
  if (!isHubStaff(u)) return fail('Only the Hub manager or Operations can receive parts at the Hub.');
  if (!m.inLibrary) return fail('This part was not sent to the Material Hub.');
  if (!ownsHub(u, library(m.inLibrary.libraryId)?.universityId)) return fail('This part belongs to another university’s Hub.');
  const shelf = clean(f.shelf).toUpperCase(), prep = f.needsPrep === true || f.needsPrep === '1' || f.needsPrep === 'on';
  if (!/^T-[A-Z]\d{1,2}$/.test(shelf)) return fail('Enter the storage location as zone-rack-shelf, for example T-B2.');
  if (!['transit', 'received', 'prep'].includes(m.inLibrary.stage)) return fail('This part is already on a shelf.');
  const d = now(), lib = library(m.inLibrary.libraryId);
  m.inLibrary = { ...m.inLibrary, stage: prep ? 'prep' : 'stored', shelf, receivedAt: d, receivedBy: u.id };
  m.location = `${lib?.name || 'Material Hub'}, ${shelf}`;
  m.locations.push({ at: d, place: m.location });
  m.history.push({ at: d, by: u.id, action: `Received at ${lib?.name || 'the Hub'} and stored at ${shelf}` + (prep ? '. Needs preparation before it is offered.' : '. Available to request.') });
  if (!prep) notify(data().users.filter(x => (x.role === 'student' || x.role === 'faculty') && x.universityId === lib?.universityId).map(x => x.id), 'material', `Now in the Material Hub: ${m.name}`, `#/materials/${m.id}`);
  audit(u, 'hub.receive', id, shelf); save(); return { ok: true };
}
export function markPrepared(u, id, note) {
  const m = material(id); if (!m) return fail('Material not found.');
  if (!isHubStaff(u)) return fail('Only the Hub manager or Operations can record preparation.');
  if (m.inLibrary?.stage !== 'prep') return fail('This part is not waiting for preparation.');
  if (!ownsHub(u, library(m.inLibrary.libraryId)?.universityId)) return fail('This part belongs to another university’s Hub.');
  m.inLibrary.stage = 'stored';
  m.history.push({ at: now(), by: u.id, action: 'Preparation done' + (clean(note) ? `: ${clean(note)}` : '') + '. Available to request.' });
  save(); return { ok: true };
}

// ---------- Event clearance (proposed addition to the university's event close-out checklist) ----------
export function clearanceOf(ev) {
  const mats = data().materials.filter(m => m.eventId === ev.id);
  const open = data().claims.filter(c => mats.some(m => m.id === c.materialId) && ['pending', 'approved', 'ready'].includes(c.status));
  const steps = [
    { k: 'recorded', t: 'Leftover materials recorded', ok: mats.length > 0 || !!ev.noLeftovers },
    { k: 'declared', t: 'Material declaration submitted', ok: mats.length > 0 || !!ev.noLeftovers },
    { k: 'inspected', t: 'Every part inspected', ok: mats.every(m => !['pending', 'review'].includes(m.inspection.status)) },
    { k: 'placed', t: 'Approved parts handed over or sent to the Material Hub', ok: ['teardown', 'closed'].includes(ev.status) && open.length === 0 && mats.every(m => !unrouted(m) || m.inspection.status === 'rejected') },
    { k: 'routes', t: 'Recycling or disposal routes documented', ok: mats.filter(m => m.inspection.status === 'rejected').every(m => availableQty(m) === 0) },
    { k: 'closed', t: 'Event material record closed by the university', ok: !!ev.clearance }
  ];
  return { steps, ready: steps.slice(0, 5).every(s => s.ok), done: !!ev.clearance, mats, open };
}
export function clearEvent(u, id, note) {
  const ev = event(id); if (!ev) return fail('Event not found.');
  if (!(u.role === 'ops' || (u.role === 'admin' && u.universityId === ev.universityId))) return fail('Only the host university’s administrator or Operations can close the event material record.');
  if (ev.clearance) return fail('This event material record is already closed.');
  const c = clearanceOf(ev);
  if (!c.ready) return fail('Finish the open clearance steps first: ' + c.steps.filter(s => !s.ok && s.k !== 'closed').map(s => s.t.toLowerCase()).join('; ') + '.');
  ev.clearance = { at: now(), by: u.id, note: clean(note) };
  ev.history.push({ at: now(), by: u.id, action: 'Event material record closed (clearance approved)' });
  notify([ev.organizerId], 'event', `Material clearance approved for ${ev.name}.`, `#/events/${ev.id}`);
  audit(u, 'event.clearance', id); save(); return { ok: true };
}

// ---------- Student points, levels and badges: earned only from verified records ----------
export const LEVELS = [
  { key: 'maker', name: 'Maker', min: 0, need: 'Join RE:FORM.' },
  { key: 'designer', name: 'Circular Designer', min: 100, projects: 1, need: '100 points and 1 verified second-life project.' },
  { key: 'ambassador', name: 'Sustainability Ambassador', min: 250, projects: 3, workshops: 1, need: '250 points, 3 verified projects and 1 workshop.' }
];
export const POINT_RULES = [
  ['Collection completed (handover confirmed by staff)', 10], ['Second-life project verified, with evidence', 60], ['Verified project linked to an approved challenge', 30], ['Workshop attended (marked completed)', 15], ['Each unit with a verified second life (max 30 per project)', 1]
];
export function scoreOf(userId) {
  const d = data(), ev = [];
  d.claims.filter(c => c.userId === userId && ['collected', 'completed'].includes(c.status)).forEach(c => ev.push({ t: `Collected ${material(c.materialId)?.name || c.materialId}`, p: 10, at: c.handover?.at || c.createdAt, ref: '#/claims/' + c.id }));
  const projects = d.projects.filter(p => p.userId === userId && p.status === 'verified');
  projects.forEach(p => {
    ev.push({ t: `Verified second life: ${p.title}`, p: 60, at: p.verifiedAt || p.createdAt, ref: '#/lab/projects/' + p.id });
    if (p.challengeId) ev.push({ t: `Challenge entry verified: ${d.challenges.find(c => c.id === p.challengeId)?.title || p.challengeId}`, p: 30, at: p.verifiedAt || p.createdAt, ref: '#/lab/projects/' + p.id });
    const units = p.claimIds.reduce((a, cid) => a + (claim(cid)?.qty || 0), 0);
    if (units) ev.push({ t: `${units} units reused (${p.title})`, p: Math.min(30, units), at: p.verifiedAt || p.createdAt, ref: '#/lab/projects/' + p.id });
  });
  const workshops = d.workshops.filter(w => w.status === 'completed' && w.attendees.includes(userId));
  workshops.forEach(w => ev.push({ t: `Workshop: ${w.title}`, p: 15, at: w.date, ref: '#/lab/workshops' }));
  const points = ev.reduce((a, e) => a + e.p, 0);
  const level = LEVELS.slice().reverse().find(l => points >= l.min && projects.length >= (l.projects || 0) && workshops.length >= (l.workshops || 0)) || LEVELS[0];
  const next = LEVELS[LEVELS.indexOf(level) + 1] || null;
  const units = projects.reduce((a, p) => a + p.claimIds.reduce((b, cid) => b + (claim(cid)?.qty || 0), 0), 0);
  const u = user(userId);
  const badges = [
    ['First collection', 'Collected a part after a confirmed handover.', ev.some(e => e.p === 10)],
    ['First second life', 'A project was verified by staff.', projects.length >= 1],
    ['Challenge finisher', 'A verified project inside an approved challenge.', projects.some(p => p.challengeId)],
    ['Workshop graduate', 'Completed a RE:FORM workshop.', workshops.length >= 1],
    ['Ten units saved', '10 or more units with a verified second life.', units >= 10],
    ['Across campuses', 'Collected a part from another university.', d.claims.some(c => c.userId === userId && ['collected', 'completed'].includes(c.status) && eventUni(material(c.materialId))?.id !== u?.universityId)]
  ].map(([name, why, got]) => ({ name, why, got }));
  return { points, level, next, events: ev.sort((a, b) => String(b.at).localeCompare(String(a.at))), projects, workshops, units, badges };
}

// ---------- Reporting periods and indicators (measured vs estimated kept apart) ----------
export function periods() {
  const y = new Date().getFullYear(), m = new Date().getMonth();
  const ay = m >= 8 ? y : y - 1; // academic year starts in September
  const P = (key, label, from, to) => ({ key, label, from, to });
  return [
    P('ay', `Academic year ${ay}–${ay + 1}`, `${ay}-09-01`, `${ay + 1}-08-31`),
    P('fall', `Fall semester ${ay}`, `${ay}-09-01`, `${ay + 1}-01-31`),
    P('spring', `Spring semester ${ay + 1}`, `${ay + 1}-02-01`, `${ay + 1}-06-30`),
    P('prev', `Academic year ${ay - 1}–${ay}`, `${ay - 1}-09-01`, `${ay}-08-31`)
  ];
}
export function periodReport(filter, from, to) {
  const d = data(), inP = t => t && t.slice(0, 10) >= from && t.slice(0, 10) <= to;
  const inUni = m => !filter?.universityId || event(m.eventId)?.universityId === filter.universityId;
  const mats = d.materials.filter(inUni), ids = new Set(mats.map(m => m.id));
  const cls = d.claims.filter(c => ids.has(c.materialId));
  const declared = mats.filter(m => inP(m.createdAt));
  const inspected = mats.filter(m => m.inspection.at && inP(m.inspection.at));
  const approved = inspected.filter(m => ['approved', 'restricted'].includes(m.inspection.status));
  const collected = cls.filter(c => c.handover && inP(c.handover.at));
  const projects = d.projects.filter(p => p.status === 'verified' && p.claimIds.some(cid => cls.some(c => c.id === cid)) && inP(p.verifiedAt || (p.history || []).slice(-1)[0]?.at));
  const reusedClaims = cls.filter(c => c.status === 'completed' && projects.some(p => p.claimIds.includes(c.id)));
  const routes = mats.flatMap(m => (m.routes || []).filter(r => inP(r.at)).map(r => ({ ...r, m })));
  const recycled = routes.filter(r => r.route === 'recycler'), hubIn = routes.filter(r => r.route === 'library');
  const sum = (a, f) => a.reduce((s, x) => s + f(x), 0);
  const weighed = reusedClaims.filter(c => material(c.materialId)?.weightKg != null);
  const students = new Set(cls.filter(c => inP(c.createdAt) && user(c.userId)?.role === 'student').map(c => c.userId).concat(projects.map(p => p.userId)));
  const faculties = new Set(cls.filter(c => inP(c.createdAt) && !['rejected', 'cancelled'].includes(c.status)).map(c => c.facultyId));
  const evs = new Set(declared.map(m => m.eventId));
  return {
    declaredItems: declared.length, declaredQty: sum(declared, m => m.quantity), events: evs.size,
    inspectedItems: inspected.length, approvedItems: approved.length, approvedQty: sum(approved, m => m.quantity),
    hubUnits: sum(hubIn, r => r.qty), collectedQty: sum(collected, c => c.qty),
    reusedQty: sum(reusedClaims, c => c.qty), reusedKg: sum(weighed, c => material(c.materialId).weightKg * c.qty), reusedWeighedShare: reusedClaims.length ? weighed.length / reusedClaims.length : 0,
    recycledQty: sum(recycled, r => r.qty), recycledKg: sum(recycled, r => r.kg || 0),
    projects: projects.length, students: students.size, faculties: faculties.size,
    verifiedSaving: sum(projects, p => p.verifiedSaving || 0),
    estimatedSaving: sum(collected, c => { const m = material(c.materialId); return m.unitValue != null ? Math.max(0, m.unitValue - (m.prepCost || 0)) * c.qty : 0; })
  };
}

// Planned cut grid for banner/fabric modules (final proposal, page 5): how many whole modules a planned
// grid gives, compared with cutting without a plan at an assumed 85% yield (an assumption to be tested).
export function cutPlan(m, mw = 50, mh = 80, yieldPct = 0.85) {
  if (m.length == null || m.width == null) return null;
  const fit = (a, b) => Math.floor(a / mw) * Math.floor(b / mh);
  const per = Math.max(fit(m.length, m.width), fit(m.width, m.length));
  const area = m.length * m.width / 1e4 * m.quantity, mod = mw * mh / 1e4;
  const planned = per * m.quantity, unplanned = Math.floor(area * yieldPct / mod + 1e-9);
  return { mw, mh, per, planned, unplanned, gain: planned - unplanned, gainPct: unplanned ? Math.round(100 * (planned - unplanned) / unplanned) : 0, area: Math.round(area * 10) / 10, mod };
}

// ---------- demand matching (rule-based, explained) ----------
export function createNeed(u, f) {
  if (!can(u, 'need.create')) return fail('Only faculty coordinators and the University Admin can post needs.');
  const qty = Number(f.qty);
  if (!category(f.category)) return fail('Choose a category.');
  if (!Number.isInteger(qty) || qty < 1) return fail('Enter a whole quantity.');
  const use = clean(f.use); if (use.length < 5) return fail('Describe what the material is for.');
  if (!validDate(f.neededBy)) return fail('Choose when you need it.');
  const fid = u.facultyId || f.facultyId; if (!faculty(fid)) return fail('Choose a faculty.');
  const n = { id: nextId('ND'), userId: u.id, facultyId: fid, category: f.category, type: clean(f.type), qty, minLength: f.minLength ? Number(f.minLength) : null, minWidth: f.minWidth ? Number(f.minWidth) : null, minCondition: f.minCondition || 'Fair', location: clean(f.location), neededBy: f.neededBy, use, status: 'open', createdAt: now() };
  data().needs.unshift(n);
  audit(u, 'need.create', n.id);
  save();
  return { ok: true, id: n.id };
}
export function closeNeed(u, id) {
  const n = need(id); if (!n) return fail('Request not found.');
  if (!(u.id === n.userId || u.role === 'admin' || u.role === 'ops')) return fail('You cannot close this request.');
  n.status = 'closed'; save(); return { ok: true };
}
export function matchesFor(n) {
  const condRank = c => CONDITIONS.length - CONDITIONS.indexOf(c); // New=5 … Poor=1
  return data().materials
    .filter(m => ['approved', 'restricted', 'pending', 'review'].includes(m.inspection.status) && m.category === n.category && availableQty(m) > 0 && (event(m.eventId)?.status !== 'closed' || !!m.inLibrary))
    .map(m => {
      const why = []; let score = 30; why.push({ ok: true, t: 'Same category' });
      if (n.type) { if (m.type === n.type) { score += 25; why.push({ ok: true, t: `Type: ${m.type}` }); } else why.push({ ok: false, t: `Different type (${m.type})` }); } else score += 10;
      const a = availableQty(m), cover = Math.min(1, a / n.qty); score += Math.round(20 * cover);
      why.push({ ok: cover >= 1, t: cover >= 1 ? `Quantity covered (${a} available)` : `Partial quantity: ${a} of ${n.qty}` });
      if (n.minLength || n.minWidth) {
        const okL = !n.minLength || (m.length != null && m.length >= n.minLength), okW = !n.minWidth || (m.width != null && m.width >= n.minWidth);
        if (okL && okW) { score += 10; why.push({ ok: true, t: 'Dimensions fit' }); } else why.push({ ok: false, t: 'Smaller than required or not measured' });
      }
      if (condRank(m.condition) >= condRank(n.minCondition)) { score += 5; why.push({ ok: true, t: `Condition ${m.condition}` }); } else why.push({ ok: false, t: `Condition below ${n.minCondition}` });
      if (new Date(m.availableDate) <= new Date(n.neededBy)) { score += 5; why.push({ ok: true, t: 'Available in time' }); } else why.push({ ok: false, t: 'Available after your date' });
      if (n.location && m.location.toLowerCase().includes(n.location.toLowerCase())) { score += 5; why.push({ ok: true, t: 'Same location' }); }
      if (!['approved', 'restricted'].includes(m.inspection.status)) { score -= 15; why.push({ ok: false, t: 'Inspection not finished yet (expected material)' }); }
      return { m, score: Math.max(0, Math.min(100, score)), why };
    })
    .sort((a, b) => b.score - a.score);
}

// ---------- LAB: projects, challenges, workshops ----------
export function submitProject(u, f) {
  if (!can(u, 'project.submit')) return fail('Only students and faculty coordinators can submit projects.');
  const title = clean(f.title), description = clean(f.description), transformation = clean(f.transformation);
  if (title.length < 3) return fail('Enter a project title.');
  if (description.length < 20) return fail('Describe the project (at least 20 characters).');
  if (transformation.length < 10) return fail('Explain how the material was transformed.');
  const claimIds = (f.claimIds || []).filter(Boolean);
  if (!claimIds.length) return fail('Link at least one collected material claim.');
  if (!(f.images || []).length) return fail('Add a photo of the finished project. Verified Reused needs photo evidence.');
  for (const cid of claimIds) {
    const c = claim(cid);
    if (!c || c.status !== 'collected') return fail('Only collected materials can be linked to a second-life project.');
    if (!(c.userId === u.id || (u.role === 'faculty' && c.facultyId === u.facultyId))) return fail('You can only link claims from you or your faculty.');
    if (data().projects.some(p => p.status !== 'rejected' && p.claimIds.includes(cid))) return fail(`Claim ${cid} is already linked to a project.`);
  }
  const p = { id: nextId('PR'), title, description, transformation, claimIds, materialIds: claimIds.map(cid => claim(cid).materialId), userId: u.id, facultyId: u.facultyId, challengeId: f.challengeId || null, images: f.images || [], status: 'submitted', createdAt: now(), history: [{ at: now(), by: u.id, action: 'Submitted for verification' }] };
  data().projects.unshift(p);
  claimIds.forEach(cid => claim(cid).history.push({ at: now(), by: u.id, status: 'collected', note: `Second-life project ${p.id} submitted` }));
  notify(roleIds('ops'), 'project', `Second-life project to verify: ${p.title}`, `#/lab/projects/${p.id}`);
  audit(u, 'project.submit', p.id);
  save();
  return { ok: true, id: p.id };
}
export function verifyProject(u, id, approve, f) {
  const p = project(id); if (!p) return fail('Project not found.');
  if (!can(u, 'project.verify')) return fail('Only Operations can verify second-life use.');
  if (p.status !== 'submitted') return fail('This project has already been reviewed.');
  const note = clean(f.note);
  if (approve) {
    if (!(p.images || []).length) return fail('This project has no photo. Ask the student to upload a photo of the finished project first.');
    const saving = f.verifiedSaving === '' || f.verifiedSaving == null ? null : Number(f.verifiedSaving);
    if (saving != null && !(saving >= 0)) return fail('Verified saving must be a positive number, or leave it empty.');
    if (saving != null && clean(f.evidence).length < 5) return fail('A verified saving needs evidence, for example a procurement quote reference.');
    p.status = 'verified'; p.verifiedBy = u.id; p.verifiedAt = now(); p.verifiedSaving = saving; p.evidence = clean(f.evidence); p.note = note;
    p.claimIds.forEach(cid => { const c = claim(cid); setClaim(u, c, 'completed', `Second life verified in project ${p.id}`); });
    p.history.push({ at: now(), by: u.id, action: 'Second life verified' + (saving != null ? `, verified saving EGP ${saving}` : '') });
    notify([p.userId], 'project', `Project verified: ${p.title}. The material now counts as reused.`, `#/lab/projects/${p.id}`);
  } else {
    if (note.length < 3) return fail('Give a short reason.');
    p.status = 'rejected'; p.note = note;
    p.history.push({ at: now(), by: u.id, action: `Returned: ${note}` });
    notify([p.userId], 'project', `Project needs changes: ${p.title}. ${note}`, `#/lab/projects/${p.id}`);
  }
  audit(u, 'project.verify', id, approve ? 'verified' : 'rejected');
  save();
  return { ok: true };
}
export function joinChallenge(u, id) {
  const ch = data().challenges.find(c => c.id === id); if (!ch) return fail('Challenge not found.');
  if (!can(u, 'lab.join')) return fail('Only students and faculty can join challenges.');
  if (ch.participants.includes(u.id)) return fail('You already joined this challenge.');
  if (new Date(ch.deadline) < new Date(new Date().toISOString().slice(0, 10))) return fail('This challenge is closed.');
  ch.participants.push(u.id); save(); return { ok: true };
}
export function createChallenge(u, f) {
  if (!can(u, 'challenge.manage')) return fail('Only Operations or the Admin can create challenges.');
  const title = clean(f.title); if (title.length < 4) return fail('Enter a title.');
  if (!validDate(f.deadline)) return fail('Choose a deadline.');
  const brief = clean(f.brief); if (brief.length < 20) return fail('Write a short brief (at least 20 characters).');
  const ch = { id: nextId('CH'), title, type: f.type || 'Design', brief, materialIds: f.materialIds || [], deadline: f.deadline, reward: clean(f.reward) || 'Recognition and portfolio showcase', participants: [], createdBy: u.id };
  data().challenges.unshift(ch);
  const ids = data().users.filter(x => ['student', 'faculty'].includes(x.role)).map(x => x.id);
  notify(ids, 'challenge', `New challenge: ${title}. Deadline ${new Date(f.deadline).toLocaleDateString('en-GB')}.`, '#/lab/challenges');
  save();
  return { ok: true, id: ch.id };
}
export function registerWorkshop(u, id) {
  const w = data().workshops.find(x => x.id === id); if (!w) return fail('Workshop not found.');
  if (w.status !== 'upcoming') return fail('This workshop already took place.');
  if (w.attendees.includes(u.id)) return fail('You are already registered.');
  if (w.attendees.length >= w.capacity) return fail('This workshop is full.');
  w.attendees.push(u.id); save(); return { ok: true };
}
export function challengeDeadlineReminders(u) {
  // reminder once per challenge per user, when 3 days or fewer remain
  const d = data(); const soon = Date.now() + 3 * 864e5; let n = 0;
  d.challenges.forEach(ch => {
    if (!ch.participants.includes(u.id)) return;
    const t = new Date(ch.deadline).getTime(); const key = ch.id + ':' + u.id;
    if (t >= Date.now() - 864e5 && t <= soon && !(d.reminded || []).includes(key)) { d.reminded = (d.reminded || []).concat(key); notify([u.id], 'challenge', `Challenge deadline approaching: ${ch.title}`, '#/lab/challenges'); n++; }
  });
  d.claims.filter(c => c.userId === u.id && c.status === 'ready' && c.deadline).forEach(c => {
    const t = new Date(c.deadline).getTime(); const key = c.id + ':collect';
    if (t <= soon && !(d.reminded || []).includes(key)) { d.reminded = (d.reminded || []).concat(key); notify([u.id], 'claim', `Collection deadline approaching for ${material(c.materialId).name}`, `#/claims/${c.id}`); n++; }
  });
  if (n) save();
}

// ---------- admin ----------
export function setUserRole(u, id, role) {
  if (!can(u, 'users.manage')) return fail('You cannot manage users.');
  const t = user(id); if (!t) return fail('User not found.');
  if (!ROLES[role]) return fail('Unknown role.');
  if (t.id === u.id) return fail('You cannot change your own role.');
  if (u.role === 'admin' && role === 'ops') return fail('Only Operations can assign the Operations role.');
  t.role = role; audit(u, 'user.role', id, role); save(); return { ok: true };
}
export function setUserActive(u, id, active) {
  if (!can(u, 'users.manage')) return fail('You cannot manage users.');
  const t = user(id); if (!t) return fail('User not found.');
  if (t.id === u.id) return fail('You cannot disable your own account.');
  t.active = !!active; audit(u, 'user.active', id, String(active)); save(); return { ok: true };
}
export function addType(u, catId, name) {
  if (!can(u, 'categories.manage')) return fail('Only Operations can manage categories.');
  const c = category(catId); name = clean(name); if (!c) return fail('Category not found.');
  if (name.length < 2) return fail('Enter a type name.');
  const d = data(); d.extraTypes = d.extraTypes || {}; d.extraTypes[catId] = d.extraTypes[catId] || [];
  if (allCategories().find(x => x.id === catId).types.some(t => t.toLowerCase() === name.toLowerCase())) return fail('This type already exists.');
  d.extraTypes[catId].push(name); audit(u, 'category.type', catId, name); save(); return { ok: true };
}
export function updateProfile(u, f) {
  const name = clean(f.name); if (name.length < 2) return fail('Enter your name.');
  if (f.password && String(f.password).length < 6) return fail('Use at least 6 characters for the password.');
  u.name = name; u.bio = clean(f.bio); u.phone = clean(f.phone);
  if (f.password) CLOUD.authChangePassword(String(f.password)); // stored by Supabase Auth only
  save(); return { ok: true };
}

// ---------- impact ----------
export function impact(filter) {
  const d = data();
  const evs = filter && filter.eventId ? [filter.eventId] : null;
  const inUni = m => { const e = event(m.eventId), un = e && university(e.universityId); if (filter && filter.universityId && (!e || e.universityId !== filter.universityId)) return false; if (filter && filter.uniType && (!un || un.type !== filter.uniType)) return false; return true; };
  const mats = d.materials.filter(m => (!evs || evs.includes(m.eventId)) && inUni(m));
  const ids = mats.map(m => m.id);
  const cls = d.claims.filter(c => ids.includes(c.materialId));
  const sumQty = arr => arr.reduce((a, c) => a + c.qty, 0);
  const done = cls.filter(c => c.status === 'completed');
  const collected = cls.filter(c => ['collected', 'completed'].includes(c.status));
  const weighed = done.filter(c => material(c.materialId).weightKg != null);
  const projects = d.projects.filter(p => p.claimIds.some(cid => cls.find(c => c.id === cid)));
  // Saving per unit = replacement price minus preparation cost (final proposal, page 13), never below zero.
  const estimated = collected.reduce((a, c) => { const m = material(c.materialId); return a + (m.unitValue != null ? Math.max(0, m.unitValue - (m.prepCost || 0)) * c.qty : 0); }, 0);
  const routed = mats.flatMap(m => (m.routes || []).map(r => ({ ...r, m })));
  const recycled = routed.filter(r => r.route === 'recycler'), returned = routed.filter(r => r.route === 'owner');
  const approvedQty = mats.filter(m => ['approved', 'restricted'].includes(m.inspection.status)).reduce((a, m) => a + m.quantity, 0);
  const verified = projects.filter(p => p.status === 'verified' && p.verifiedSaving != null).reduce((a, p) => a + p.verifiedSaving, 0);
  const facultiesActive = new Set(cls.filter(c => !['rejected', 'cancelled'].includes(c.status)).map(c => c.facultyId)).size;
  const partners = new Set(mats.map(m => event(m.eventId)?.orgName).filter(Boolean)).size;
  return {
    declaredItems: mats.length, declaredQty: mats.reduce((a, m) => a + m.quantity, 0),
    approvedItems: mats.filter(m => ['approved', 'restricted'].includes(m.inspection.status)).length,
    claimedQty: sumQty(cls.filter(c => !['rejected', 'cancelled', 'expired'].includes(c.status))),
    collectedQty: sumQty(collected), reusedQty: sumQty(done),
    reusedWeight: weighed.reduce((a, c) => a + material(c.materialId).weightKg * c.qty, 0), weighedShare: done.length ? weighed.length / done.length : 0,
    events: new Set(mats.map(m => m.eventId)).size, faculties: facultiesActive,
    projects: projects.filter(p => p.status === 'verified').length, projectsSubmitted: projects.length,
    partners, estimatedSaving: estimated, verifiedSaving: verified,
    preClaimed: cls.filter(c => { const ev = event(material(c.materialId).eventId); return !['rejected', 'cancelled'].includes(c.status) && ev && new Date(c.createdAt) <= new Date(ev.end + 'T23:59:59'); }).length,
    students: new Set(cls.filter(c => user(c.userId)?.role === 'student').map(c => c.userId)).size,
    recycledQty: recycled.reduce((a, r) => a + r.qty, 0), recycledKg: recycled.reduce((a, r) => a + (r.kg || 0), 0), returnedQty: returned.reduce((a, r) => a + r.qty, 0),
    libraryQty: mats.reduce((a, m) => a + shelfQty(m), 0), approvedQty, secondLifePct: approvedQty ? sumQty(done) / approvedQty : 0,
    studentsActive: new Set(cls.filter(c => user(c.userId)?.role === 'student' && !['rejected', 'cancelled'].includes(c.status)).map(c => c.userId).concat(projects.map(p => p.userId))).size
  };
}
export function toCSV(rows) {
  const esc = v => { const s = String(v == null ? '' : v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  return rows.map(r => r.map(esc).join(',')).join('\n');
}
