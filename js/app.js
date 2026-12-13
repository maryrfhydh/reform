/* RE:FORM application shell: session, router, navigation */
import * as DB from './db.js';
import { esc, $, icon, toast, result } from './ui.js';
import * as VM from './views-materials.js';
import * as VF from './views-flow.js';
import * as VL from './views-lab.js';
import * as VA from './views-admin.js';
import * as VO from './views-loop.js';
import * as VG from './views-growth.js';
import * as I18N from './i18n.js';
import * as SND from './sound.js';
import { queueWelcome, maybeShowWelcome } from './welcome.js';
document.addEventListener('click', e => { if (e.target.closest('[data-sound]')) { SND.setEnabled(!SND.enabled()); keepScroll = true; render(); } });

const root = $('#root');
I18N.watch();
const LANG_BTN = () => `<button type="button" class="btn btn-secondary btn-sm" data-lang title="Language" data-no-tr>${I18N.getLang() === 'ar' ? 'English' : 'العربية'}</button>`;
document.addEventListener('click', e => { if (e.target.closest('[data-lang]')) { I18N.setLang(I18N.getLang() === 'ar' ? 'en' : 'ar'); keepScroll = true; render(); } });

// one short guide per page: what it is, what to do (Arabic and English)
const GUIDES = [
  ['/', 'This is your home. The cards show what needs your attention now for your role. Use the menu on the side to move between sections.', 'دي صفحتك الرئيسية. الكروت بتوريك المطلوب منك دلوقتي حسب دورك. استخدم القائمة الجانبية للتنقل.'],
  ['/marketplace', 'All inspected materials you can claim. Use the filters (university, category, size), then open a card to see photos and details.', 'كل الخامات المفحوصة اللي ممكن تحجزها. استخدم الفلاتر (الجامعة، الفئة، المقاس) وبعدين افتح أي كارت تشوف الصور والتفاصيل.'],
  ['/materials/new', 'Register a booth part before the event: choose the event and booth, add photos, size and quantity, then submit. Operations inspects it before anyone can claim it.', 'سجّل قطعة من الجناح قبل المعرض: اختار المعرض والجناح، ضيف صور ومقاس وكمية، وابعت. فريق التشغيل يفحصها قبل ما حد يقدر يحجزها.'],
  ['/materials/', 'Everything about one material: photos, size, condition, inspection, who claimed it and its QR passport. The main button at the top is the next action for your role.', 'كل حاجة عن خامة واحدة: الصور والمقاس والحالة والفحص ومين حجزها وجواز الـ QR. الزرار اللي فوق هو الخطوة الجاية لدورك.'],
  ['/inspection', 'Materials waiting for a human inspection. Open one, press "Start inspection", then "Record inspection" and choose Approved, Restricted or Rejected.', 'خامات مستنية فحص. افتح واحدة، دوس "ابدأ الفحص" وبعدين "سجّل الفحص" واختار معتمدة أو مقيّدة أو مرفوضة.'],
  ['/claims/manage', 'Every claim request. Open a pending claim to approve or reject it. After the event teardown, mark approved claims ready, then confirm the handover.', 'كل طلبات الحجز. افتح طلب منتظر عشان توافق أو ترفض. بعد فك المعرض، علّم الطلبات جاهزة وبعدين أكّد التسليم.'],
  ['/claims/', 'One claim from request to second life. The steps bar shows where it is; the buttons at the top are the next action.', 'طلب واحد من أوله لحد الحياة التانية. شريط الخطوات بيوريك هو فين، والزراير اللي فوق هي الخطوة الجاية.'],
  ['/claims', 'Your claims. Open one to follow it. After you collect a material, press "Record second life" to say what it became.', 'طلباتك. افتح أي طلب تتابعه. بعد ما تستلم الخامة دوس "سجّل الحياة التانية" وقول بقت إيه.'],
  ['/events/new', 'Create the event early: choose the host university (public or private), dates and place. Then add booths and declare their materials.', 'اعمل المعرض بدري: اختار الجامعة المستضيفة (حكومية أو خاصة) والتاريخ والمكان. وبعدين ضيف الأجنحة وسجّل خاماتها.'],
  ['/events/', 'One event: its booths, declared materials and claims. Move it forward with the main button: Start → Complete → Confirm teardown → Close.', 'معرض واحد: أجنحته وخاماته وطلباته. حرّكه بالزرار الرئيسي: بدء ← إنهاء ← تأكيد الفك ← إغلاق.'],
  ['/events', 'All events and the university hosting each one. Open an event to see its booths and materials.', 'كل المعارض والجامعة المستضيفة لكل واحد. افتح أي معرض تشوف أجنحته وخاماته.'],
  ['/matching', 'Post what your faculty needs. RE:FORM lists matching materials with a score and the reasons, so you can claim them before the event ends.', 'سجّل احتياج كليتك. RE:FORM بيطلّعلك الخامات المناسبة بدرجة وأسباب، عشان تحجزها قبل ما المعرض يخلص.'],
  ['/reports', 'Indicators for the university’s sustainability reporting, by semester or academic year. Verified, measured and estimated figures are kept apart. Print the annual report as PDF.', 'مؤشرات لتقارير الاستدامة بتاعة الجامعة، بالترم أو بالسنة الدراسية. المؤكد والمقاس والتقديري كل واحد لوحده. اطبعي التقرير السنوي PDF.'],
  ['/portfolio', 'Your Circular Portfolio: only verified records. Points come from confirmed collections and verified projects, never from requests alone.', 'البورتفوليو الدائري بتاعك: السجلات المؤكدة بس. النقاط بتيجي من استلام متأكد ومشروعات متأكدة، مش من الطلبات لوحدها.'],
  ['/lab/league', 'Faculties ranked by verified points per 100 enrolled students, so small and large faculties compete fairly.', 'الكليات مترتبة بالنقاط المؤكدة لكل 100 طالب، عشان الكليات الصغيرة والكبيرة يتنافسوا بعدل.'],
  ['/sponsors', 'Sponsorship packages and the pipeline. No sponsor has signed; demo prospects are fictional. Sponsorship never counts as university savings.', 'باقات الرعاية ومتابعتها. لسه مفيش راعي وقّع، والأسماء تجريبية. الرعاية عمرها ما بتتحسب توفير للجامعة.'],
  ['/library', 'The university’s Material Hub: six zones from receiving to collection. Unclaimed parts arrive here after teardown, are shelved at a tracked location and stay requestable for the hold period; then they go back to their owner or to an approved recycler.', 'مركز الخامات بتاع الجامعة: ست مناطق من الاستلام للتسليم. القطع اللي محدش طلبها بتوصل هنا بعد الفك، وبتتحط في مكان متسجل، وتفضل متاحة للطلب طول مدة البقاء، وبعدها ترجع لصاحبها أو تروح لمصنع تدوير معتمد.'],
  ['/value', 'What each party gives and gets: the university, students, faculties, companies, recyclers and RE:FORM. The numbers come from real records; verified savings are kept apart from estimates.', 'كل طرف بيدّي إيه وبياخد إيه: الجامعة والطلاب والكليات والشركات ومصانع التدوير وRE:FORM. الأرقام من السجلات الحقيقية، والتوفير المؤكد منفصل عن التقديري.'],
  ['/passport', 'Each material has a QR passport. Anyone who scans the QR on the part sees its full history, without logging in.', 'كل خامة ليها جواز QR. أي حد يعمل scan للكود يشوف تاريخها كله من غير تسجيل دخول.'],
  ['/lab/', 'RE:FORM LAB turns materials into learning: join challenges and workshops, and submit what you made so it can be verified as reuse.', 'معمل RE:FORM بيحوّل الخامات لتعلم: انضم للتحديات والورش، وقدّم اللي عملته عشان يتأكد إنه إعادة استخدام.'],
  ['/impact', 'Results calculated from real records. Filter by university or public/private. A material counts as reused only after its second life is verified.', 'نتايج محسوبة من السجلات. فلتر حسب الجامعة أو حكومية/خاصة. الخامة تتحسب إعادة استخدام بس بعد تأكيد حياتها التانية.'],
  ['/admin/business', 'The business model and the financial model with three scenarios. Change any yellow assumption and every result updates. All figures are planning assumptions.', 'نموذج العمل والنموذج المالي بتلات سيناريوهات. غيّري أي افتراض والنتايج كلها بتتحدث. كل الأرقام افتراضات تخطيط.'],
  ['/admin', 'Manage users and roles, material types, the audit log and the demo data.', 'إدارة المستخدمين والأدوار وأنواع الخامات وسجل العمليات والبيانات التجريبية.']
];
function guideFor(path) {
  const g = GUIDES.find(([p]) => p === path) || GUIDES.filter(([p]) => p.endsWith('/') && p !== '/' && path.startsWith(p)).sort((a, b) => b[0].length - a[0].length)[0] || GUIDES.find(([p]) => p !== '/' && path.startsWith(p));
  if (!g) return '';
  const hidden = localStorage.getItem('reform-guide-hidden') === '1';
  const ar = I18N.getLang() === 'ar';
  return hidden ? ''
    : `<div class="hint no-print" data-no-tr role="note"><p><b>${ar ? 'الصفحة دي: ' : 'This page: '}</b>${ar ? g[2] : g[1]}</p><button class="btn btn-ghost btn-sm" data-guide="hide">${ar ? 'فهمت' : 'Got it'}</button></div>`;
}
document.addEventListener('click', e => { const g = e.target.closest('[data-guide]'); if (g) { localStorage.setItem('reform-guide-hidden', g.dataset.guide === 'hide' ? '1' : '0'); keepScroll = true; render(); } });

// route table: [pattern, view, roles allowed (null = every signed-in user), public?]
const R = (p, v, roles, pub) => ({ p, v, roles: roles || null, pub: !!pub });
const ROUTES = [
  R('/', VA.dashboard),
  R('/marketplace', VM.marketplace),
  R('/materials/new', VM.addMaterial, ['organizer', 'ops']),
  R('/materials/:id/edit', VM.editMaterial, ['organizer', 'ops']),
  R('/materials/:id', VM.materialDetail),
  R('/inspection', VM.inspectionQueue, ['ops']),
  R('/claims', VF.myClaims, ['student', 'faculty']),
  R('/claims/manage', VF.manageClaims, ['ops', 'admin', 'hub']),
  R('/claims/:id', VF.claimDetail),
  R('/events', VF.eventsList),
  R('/events/new', VF.newEvent, ['organizer', 'ops']),
  R('/events/:id', VF.eventDetail),
  R('/matching', VF.matching, ['faculty', 'admin', 'ops']),
  R('/passport', VM.passportLookup),
  R('/passport/:id', VM.passport, null, true),
  R('/lab', VL.labHome),
  R('/lab/challenges', VL.challenges),
  R('/lab/projects', VL.projects),
  R('/lab/projects/new', VL.newProject, ['student', 'faculty']),
  R('/lab/projects/:id', VL.projectDetail),
  R('/lab/workshops', VL.workshops),
  R('/lab/opportunities', VL.opportunities),
  R('/library', VO.libraryView),
  R('/hub', VO.libraryView),
  R('/portfolio', VG.portfolio, ['student', 'faculty']),
  R('/portfolio/:id', VG.portfolio),
  R('/lab/league', VG.league),
  R('/reports', VG.reports, ['admin', 'ops', 'reporter', 'hub']),
  R('/impact', VA.impactView),
  R('/notifications', VA.notifications),
  R('/profile', VA.profile),
  R('/admin', VA.admin, ['admin', 'ops'])
];
// What a guest may open without an account: browsing only.
const GUEST_PATHS = ['/marketplace', '/materials/:id', '/events', '/events/:id', '/lab/challenges', '/lab/projects', '/lab/projects/:id', '/passport/:id'];

// navigation per role
const NAV = [
  { sec: 'Workspace' },
  { to: '/', label: 'Dashboard', ic: 'dash' },
  { to: '/marketplace', label: 'Marketplace', ic: 'market' },
  { to: '/materials/new', label: 'Add material', ic: 'plus', roles: ['organizer', 'ops'] },
  { to: '/inspection', label: 'Inspection queue', ic: 'inspect', roles: ['ops'], count: () => DB.data().materials.filter(m => ['pending', 'review'].includes(m.inspection.status)).length },
  { to: '/claims', label: 'My claims', ic: 'claims', roles: ['student', 'faculty'] },
  { to: '/claims/manage', label: 'Claim management', ic: 'check', roles: ['ops', 'admin', 'hub'], count: () => DB.data().claims.filter(c => c.status === 'pending').length },
  { to: '/events', label: 'Events & booths', ic: 'events' },
  { to: '/matching', label: 'Demand matching', ic: 'match', roles: ['faculty', 'admin', 'ops'] },
  { to: '/library', label: 'Material Hub', ic: 'library', count: u => DB.can(u, 'hub.operate') ? DB.data().materials.filter(m => DB.unrouted(m) || DB.libraryOverdue(m) || (m.inLibrary && ['transit', 'received', 'prep'].includes(m.inLibrary.stage))).length : 0 },
  { to: '/passport', label: 'QR passports', ic: 'qr' },
  { sec: 'RE:FORM LAB' },
  { to: '/lab/challenges', label: 'Challenges', ic: 'lab' },
  { to: '/lab/projects', label: 'Projects', ic: 'lab' },
  { to: '/lab/workshops', label: 'Workshops', ic: 'lab' },
  { to: '/lab/opportunities', label: 'Opportunities', ic: 'lab' },
  { to: '/lab/league', label: 'Faculty league', ic: 'lab' },
  { to: '/portfolio', label: 'My Circular Portfolio', ic: 'user', roles: ['student', 'faculty'] },
  { sec: 'Insight' },
  { to: '/reports', label: 'Sustainability reports', ic: 'impact', roles: ['admin', 'ops', 'reporter', 'hub'] },
  { to: '/impact', label: 'Impact reports', ic: 'impact' },
  { to: '/notifications', label: 'Notifications', ic: 'bell', count: u => DB.unreadCount(u) },
  { to: '/profile', label: 'Profile & settings', ic: 'user' },
  { to: '/admin', label: 'Administration', ic: 'admin', roles: ['admin', 'ops'] }
];

function parse() {
  const raw = location.hash.replace(/^#/, '') || '/';
  const [path, qs] = raw.split('?');
  const query = Object.fromEntries(new URLSearchParams(qs || ''));
  for (const r of ROUTES) {
    const keys = []; const rx = new RegExp('^' + r.p.replace(/:(\w+)/g, (_, k) => { keys.push(k); return '([^/]+)'; }) + '/?$');
    const m = path.match(rx);
    if (m) return { r, path, query, params: Object.fromEntries(keys.map((k, i) => [k, decodeURIComponent(m[i + 1])])) };
  }
  return { r: null, path, query, params: {} };
}

let menuOpen = false;
function render() {
  const route = parse();
  const u = DB.currentUser();
  if (route.path === '/guest') { DB.startGuest(); location.replace('#/marketplace'); return; }
  if (route.path === '/login' || route.path === '/signup') { if (u) { location.hash = '#/'; return; } return renderAuth(route.path, route.query); }
  if (!u && DB.isGuest()) return renderGuest(route);
  if (route.r && route.r.pub && !u) return renderPublic(route);
  // A visitor who opens a browsing link (a shared material, the materials list) lands as a guest instead of a login wall.
  if (!u && route.r && GUEST_PATHS.includes(route.r.p)) { DB.startGuest(); return renderGuest(route); }
  if (!u) { location.replace('#/login?next=' + encodeURIComponent(location.hash.slice(1) || '/')); return; }
  DB.runExpiry();
  DB.challengeDeadlineReminders(u);
  let view;
  if (!route.r) view = { title: 'Page not found', html: `<div class="card">${notFound()}</div>` };
  else if (route.r.roles && !route.r.roles.includes(u.role)) view = { title: 'No access', html: `<div class="card"><div class="empty"><h4>This section is not available for your role</h4><p>You are signed in as ${esc(DB.ROLES[u.role].label)}. Switch to a demo account with the right role from the menu at the top right.</p><a class="btn btn-primary" href="#/">Back to dashboard</a></div></div>` };
  else {
    try { view = route.r.v({ u, params: route.params, query: route.query, refresh: refreshKeep, go: h => { location.hash = h; } }); }
    catch (e) { console.error(e); view = { title: 'Error', html: `<div class="card"><div class="empty"><h4>Something went wrong on this page</h4><p>${esc(e.message)}</p><a class="btn btn-primary" href="#/">Back to dashboard</a></div></div>` }; }
  }
  root.innerHTML = shell(u, route, view);
  document.title = (view.title ? view.title + ' · ' : '') + 'RE:FORM';
  wireShell(u);
  const page = $('#page');
  if (view.mount) { try { view.mount(page); } catch (e) { console.error(e); toast('This page could not finish loading: ' + e.message, true); } }
  labelTables(page);
  maybeShowWelcome(u);
  if (!keepScroll) window.scrollTo(0, 0);
  keepScroll = false;
}
let keepScroll = false;
// gives each table cell its column name, so tables can become labelled rows on phones
function labelTables(root) {
  root.querySelectorAll('table.tbl').forEach(t => {
    const heads = [...t.querySelectorAll('thead th')].map(th => { const x = th.textContent.trim(); return (I18N.getLang() === 'ar' && I18N.tr(x)) || x; });
    t.querySelectorAll('tbody tr').forEach(tr => [...tr.children].forEach((td, i) => { if (heads[i]) td.setAttribute('data-label', heads[i]); }));
  });
}
export function refreshKeep() { keepScroll = true; render(); }

function notFound() { return `<div class="empty"><h4>Page not found</h4><p>The link may be old, or the item was removed.</p><a class="btn btn-primary" href="#/">Go to dashboard</a></div>`; }

function shell(u, route, view) {
  const guest = u.role === 'guest';
  const nav = guest ? NAV.filter(n => n.sec || ['/marketplace', '/events', '/lab/challenges', '/lab/projects'].includes(n.to)) : NAV.filter(n => !n.roles || n.roles.includes(u.role));
  const cleaned = nav.filter((n, i) => !(n.sec && (!nav[i + 1] || nav[i + 1].sec)));
  const active = to => route.path === to || (to !== '/' && route.path.startsWith(to + '/') && !NAV.some(o => o.to !== to && o.to && o.to.startsWith(to + '/') && route.path.startsWith(o.to)));
  const initials = u.name.replace(/^Dr\.\s*/, '').split(/\s+/).map(s => s[0]).slice(0, 2).join('').toUpperCase();
  const unread = DB.unreadCount(u);
  return `<div class="shell" id="shell">
    <aside class="side" aria-label="Main navigation">
      <a class="side-brand" href="#/"><img src="assets/logo-mark.svg" alt="" width="30" height="30"><span class="wide">RE<i>:</i>FORM</span></a>
      <div class="side-role"><span class="av">${esc(initials)}</span><div><div class="n">${esc(u.name)}</div><div class="r">${guest ? 'Browsing without an account' : esc(DB.ROLES[u.role].label) + (u.studentId ? ' · ID ' + esc(u.studentId) : '')}</div></div></div>
      <nav class="nav">${cleaned.map(n => n.sec ? `<div class="nav-sec">${esc(n.sec)}</div>` : `<a href="#${n.to}" class="${active(n.to) ? 'on' : ''}" ${active(n.to) ? 'aria-current="page"' : ''}>${icon(n.ic)}<span>${esc(n.label)}</span>${n.count && n.count(u) ? `<span class="count">${n.count(u)}</span>` : ''}</a>`).join('')}</nav>
      <div class="side-foot">RE:FORM · Alamein International University</div>
    </aside>
    <div class="main">
      <header class="top">
        <button class="btn btn-ghost btn-sm burger" id="burger" aria-label="Open menu">${icon('menu').replace('<svg', '<svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"')}</button>
        <form class="search" id="search" role="search"><svg viewBox="0 0 24 24">${'<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>'}</svg><input class="input" name="q" placeholder="Search materials, IDs, events…" aria-label="Search materials" value="${esc(route.path === '/marketplace' ? route.query.q || '' : '')}"></form>
        <div class="top-r">
          <span class="demo-flag" title="Sample data, stored in this browser only">DEMO</span>
          ${LANG_BTN()}
          <span class="badge b-blue" title="Your role" style="display:none">${esc(DB.ROLES[u.role].short)}</span>
          ${guest ? '<a class="btn btn-secondary btn-sm" href="#/login">Sign in</a><a class="btn btn-primary btn-sm" href="#/signup">Sign up</a>' : `<a class="btn btn-ghost btn-sm bell" href="#/notifications" aria-label="Notifications, ${unread} unread"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">${'<path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10 21a2 2 0 0 0 4 0"/>'}</svg>${unread ? `<span class="dot">${unread > 9 ? '9+' : unread}</span>` : ''}</a>
          <button class="btn btn-ghost btn-sm" id="userBtn" aria-haspopup="true" aria-expanded="${menuOpen}" style="padding:0 4px"><span class="avatar">${esc(initials)}</span></button>`}
        </div>
        ${menuOpen ? userMenu(u) : ''}
      </header>
      <div class="demo-bar"><span class="demo-flag">DEMO DATA</span><span>Sample data for demonstration. Stored in this browser only, not a shared cloud database.</span></div>
      <main class="page" id="page">
        ${guideFor(route.path)}
        ${view.crumbs ? `<div class="crumbs">${view.crumbs.map(c => c[1] ? `<a href="${c[1]}">${esc(c[0])}</a>` : esc(c[0])).join(' / ')}</div>` : ''}
        ${view.html}
      </main>
    </div>
  </div>`;
}
function userMenu(u) {
  const demo = DB.data().users.filter(x => x.email.endsWith('@demo.reform') && x.id !== u.id && ['admin@demo.reform', 'admin.public@demo.reform', 'organizer@demo.reform', 'faculty@demo.reform', 'student@demo.reform', 'ops@demo.reform', 'hub@demo.reform', 'reporter@demo.reform'].includes(x.email));
  return `<div class="menu" role="menu">
    <div class="meta">Signed in as <b>${esc(u.email)}</b></div>
    <a href="#/profile" role="menuitem">Profile & settings</a>
    <button type="button" role="menuitem" data-guide="show">Show page tips again</button>
    <button type="button" role="menuitem" data-sound aria-pressed="${SND.enabled()}">${SND.enabled() ? 'Turn sounds off' : 'Turn sounds on'}</button>
    <div class="sep"></div><button type="button" role="menuitem" id="logout">Sign out</button></div>`;
}
function wireShell(u) {
  $('#burger')?.addEventListener('click', () => $('#shell').classList.toggle('open'));
  $('#shell').addEventListener('click', e => { if (e.target.id === 'shell') $('#shell').classList.remove('open'); });
  $('.side').addEventListener('click', e => { if (e.target.closest('a')) $('#shell').classList.remove('open'); });
  $('#search').addEventListener('submit', e => { e.preventDefault(); const q = new FormData(e.target).get('q').trim(); location.hash = '#/marketplace' + (q ? '?q=' + encodeURIComponent(q) : ''); });
  $('#userBtn')?.addEventListener('click', e => { e.stopPropagation(); menuOpen = !menuOpen; keepScroll = true; render(); });
  if (menuOpen) {
    const close = e => { if (!e.target.closest('.menu') && !e.target.closest('#userBtn')) { menuOpen = false; document.removeEventListener('click', close); keepScroll = true; render(); } };
    setTimeout(() => document.addEventListener('click', close));
    $('.menu').addEventListener('click', e => {
      const s = e.target.closest('[data-switch]');
      if (e.target.id === 'logout') { menuOpen = false; DB.logout().finally(() => { location.hash = '#/login'; render(); }); }
    });
  }
}

// ---------- login / sign up ----------
const DEMO = [
  ['organizer@demo.reform', 'organizer', 'Creates events, declares booth materials'],
  ['ops@demo.reform', 'ops', 'Inspects, approves claims, confirms handovers'],
  ['faculty@demo.reform', 'faculty', 'Posts needs, sees matches, coordinates'],
  ['student@demo.reform', 'student', 'Browses, claims, submits projects'],
  ['admin@demo.reform', 'admin', 'Private university dashboard and reports'],
  ['admin.public@demo.reform', 'admin', 'Public university dashboard and reports'],
  ['hub@demo.reform', 'hub', 'Receives, shelves, prepares and hands over at the Material Hub'],
  ['reporter@demo.reform', 'reporter', 'Sustainability office: dashboards and annual reports']
];
function renderAuth(path, query) {
  const isUp = path === '/signup';
  const next = query.next || '/';
  root.innerHTML = `<div class="login">
    <section class="login-l">
      <a href="index.html" style="display:flex;align-items:center;gap:10px;color:#fff;text-decoration:none"><img src="assets/logo-mark.svg" width="40" height="40" alt=""><span class="wide" style="font-size:26px">RE<i style="font-style:normal;color:#FF4FA3">:</i>FORM</span></a>
      <div><h1 class="wide" style="font-size:48px;line-height:1.05;margin-bottom:16px">Plan the next life before the event ends.</h1>
      <p style="font-size:18px;color:#DDE0FF;max-width:30em">A pre-planned material reuse and circular resource management system for university events, exhibitions and booths.</p></div>
      <p style="color:#C9CEFF;font-size:13px">RE:FORM · Alamein International University</p>
    </section>
    <section class="login-r">
      ${isUp ? signupForm() : `
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px"><div><h2 style="font-size:28px" class="wide">Sign in</h2><p class="muted">Welcome back. Sign in to reserve materials and follow your requests.</p></div>${LANG_BTN()}</div>
      <form id="loginForm" class="stack" style="gap:14px" novalidate>
        <div class="field"><label for="em">Email</label><input class="input" id="em" name="email" type="email" autocomplete="username" required></div>
        <div class="field"><label for="pw">Password</label><input class="input" id="pw" name="password" type="password" autocomplete="current-password" required></div>
        <p class="err" id="lerr" role="alert" style="color:var(--red-700);font-weight:600" hidden></p>
        <button class="btn btn-primary btn-lg" type="submit">Sign in</button>
        <p class="small muted">New here? <a href="#/signup">Create an account</a></p>
      </form>
      <div class="guest-box"><p class="small muted" style="margin-bottom:8px">Just looking around?</p><a class="btn btn-secondary btn-lg" style="width:100%" href="#/guest">Browse as a guest</a></div>`}
    </section></div>`;
  if (isUp) {
    const f = $('#signupForm'); const roleSel = $('[name=role]', f);
    const sync = () => { $('#facRow').hidden = $('#uniRow').hidden = roleSel.value === 'organizer'; $('#orgRow').hidden = roleSel.value !== 'organizer'; $('#sidRow').hidden = roleSel.value !== 'student'; };
    roleSel.addEventListener('change', sync); sync();
    $('#su').addEventListener('change', e => { $('#sf').innerHTML = '<option value="">Choose…</option>' + DB.data().faculties.filter(x => x.universityId === e.target.value).map(x => `<option value="${x.id}">${esc(x.name)}</option>`).join(''); });
    f.addEventListener('submit', async e => { e.preventDefault(); const btn = f.querySelector('[type=submit]'); btn.disabled = true; const v = Object.fromEntries(new FormData(f)); const r = await DB.signup(v); btn.disabled = false; if (r.ok && r.needsConfirm) { f.outerHTML = '<div class="notice info"><b>Check your email.</b><p>We sent you a confirmation link. Open it, then come back and sign in.</p><a class="btn btn-primary" href="#/login" style="margin-top:10px">Go to sign in</a></div>'; } else if (r.ok) { queueWelcome(); location.hash = '#/'; } else { $('#serr').textContent = r.error; $('#serr').hidden = false; } });
    return;
  }
  $('#loginForm').addEventListener('submit', async e => {
    e.preventDefault(); const v = Object.fromEntries(new FormData(e.target)); const btn = e.target.querySelector('[type=submit]'); btn.disabled = true; const r = await DB.login(v.email, v.password); btn.disabled = false;
    if (r.ok) { queueWelcome(); location.hash = '#' + next; } else { $('#lerr').textContent = r.error; $('#lerr').hidden = false; }
  });
}
function signupForm() {
  const facs = DB.data().faculties;
  return `<div><h2 style="font-size:28px" class="wide">Create an account</h2><p class="muted">Students, faculty coordinators and companies can sign up. Admin and Operations accounts are assigned by the university.</p></div>
  <form id="signupForm" class="stack" style="gap:14px" novalidate>
    <div class="field"><label for="sn">Full name</label><input class="input" id="sn" name="name" required></div>
    <div class="field"><label for="se">Email</label><input class="input" id="se" name="email" type="email" required></div>
    <div class="field"><label for="sp">Password</label><input class="input" id="sp" name="password" type="password" minlength="6" required><span class="hint">At least 6 characters.</span></div>
    <div class="field"><label for="sr">I am a</label><select class="input" id="sr" name="role"><option value="student">Student / Maker</option><option value="faculty">Faculty coordinator</option><option value="organizer">Company / Event organizer</option></select></div>
    <div class="field" id="uniRow"><label for="su">University</label><select class="input" id="su" name="universityId"><option value="">Choose…</option>${(DB.data().universities || []).map(x => `<option value="${x.id}">${esc(x.name)} · ${esc(DB.UNI_TYPE[x.type])}</option>`).join('')}</select></div>
    <div class="field" id="facRow"><label for="sf">Faculty</label><select class="input" id="sf" name="facultyId"><option value="">Choose your university first</option></select></div>
    <div class="field" id="sidRow"><label for="sid">Student ID</label><input class="input" id="sid" name="studentId" inputmode="numeric" autocomplete="off" placeholder="e.g. 23102314"><span class="hint">Your university ID number. It appears on your reservations and Circular Portfolio.</span></div>
    <div class="field" id="orgRow" hidden><label for="so">Company or organisation</label><input class="input" id="so" name="org"></div>
    <p class="err" id="serr" role="alert" style="color:var(--red-700);font-weight:600" hidden></p>
    <button class="btn btn-primary btn-lg" type="submit">Create account</button>
    <p class="small muted">Already have an account? <a href="#/login">Sign in</a></p>
  </form>`;
}

// guest: the normal shell, browsing pages only; anything else asks them to sign in
function renderGuest(route) {
  if (!route.r || route.path === '/') { location.replace('#/marketplace'); return; }
  if (!GUEST_PATHS.includes(route.r.p)) { location.replace('#/signup?next=' + encodeURIComponent(route.path)); return; }
  const u = DB.GUEST_USER;
  let view;
  try { view = route.r.v({ u, params: route.params, query: route.query, refresh: refreshKeep, go: h => { location.hash = h; } }); }
  catch (e) { console.error(e); view = { title: 'Error', html: `<div class="card"><div class="empty"><h4>Something went wrong on this page</h4><a class="btn btn-primary" href="#/marketplace">Back to materials</a></div></div>` }; }
  root.innerHTML = shell(u, route, view);
  document.title = (view.title ? view.title + ' · ' : '') + 'RE:FORM';
  wireShell(u);
  const page = $('#page');
  if (view.mount) { try { view.mount(page); } catch (e) { console.error(e); } }
  labelTables(page);
  window.scrollTo(0, 0);
}

// public (signed-out) page, used by the QR passport
function renderPublic(route) {
  const view = route.r.v({ u: null, params: route.params, query: route.query, refresh: render, public: true });
  root.innerHTML = `<header class="top" style="position:static"><a href="index.html" style="display:flex;align-items:center;gap:8px;text-decoration:none;color:inherit"><img src="assets/logo-mark.svg" width="28" height="28" alt=""><b class="wide" style="font-size:18px">RE<span style="color:#FF4FA3">:</span>FORM</b></a><div class="top-r"><span class="demo-flag">DEMO DATA</span><a class="btn btn-secondary btn-sm" href="#/login">Sign in</a></div></header><main class="page" id="page" style="margin:0 auto">${view.html}</main>`;
  document.title = view.title + ' · RE:FORM';
  if (view.mount) view.mount($('#page'));
}

window.addEventListener('hashchange', () => { menuOpen = false; render(); });
window.addEventListener('storage', e => { if (e.key && e.key.startsWith('reform-')) render(); }); // keeps several open tabs in sync
// Someone else saved: redraw with the new shared data, unless the user is typing in a form right now.
window.addEventListener('reform:remote', e => {
  if (e.detail && e.detail.conflict) toast('Someone else updated this at the same moment. The latest data is loaded; please check and try again.', true);
  const busy = document.activeElement && ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName) || document.querySelector('.modal-back, dialog[open]');
  if (!busy) refreshKeep();
});
root.innerHTML = '<div style="display:grid;place-items:center;min-height:100vh;font-family:sans-serif;color:#5B5F7E">Loading RE:FORM…</div>';
DB.init().catch(e => console.warn(e)).finally(render);
