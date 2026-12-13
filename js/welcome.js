/* Welcome guide: Rifo, the RE:FORM tag, greets each person by name right after they sign in or sign up,
   in their language, and shows the three things that matter for their role. */
import * as DB from './db.js';
import { getLang } from './i18n.js';

const FLAG = 'reform-welcome';
export const queueWelcome = () => sessionStorage.setItem(FLAG, '1');

const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const first = n => String(n || '').replace(/^(Dr\.|د\.)\s*/, '').split(/\s+/)[0];

// Rifo: the yellow RE:FORM tag with a face, waving.
const RIFO = `<svg class="rifo" viewBox="0 0 160 160" aria-hidden="true">
  <g class="rifo-body"><path d="M50 20h80a10 10 0 0 1 10 10v100a10 10 0 0 1-10 10H50L20 110V50z" fill="#FFD400"/>
  <circle cx="36" cy="80" r="6" fill="#14162B"/>
  <circle cx="72" cy="70" r="7" fill="#14162B"/><circle cx="108" cy="70" r="7" fill="#14162B"/>
  <circle cx="74" cy="68" r="2.4" fill="#fff"/><circle cx="110" cy="68" r="2.4" fill="#fff"/>
  <path d="M74 96c8 9 26 9 34 0" fill="none" stroke="#14162B" stroke-width="6" stroke-linecap="round"/>
  <circle cx="62" cy="88" r="6" fill="#FF4FA3" opacity=".55"/><circle cx="120" cy="88" r="6" fill="#FF4FA3" opacity=".55"/></g>
  <g class="rifo-hand"><circle cx="146" cy="44" r="11" fill="#2B3BFF"/></g></svg>`;

function copy(u, ar) {
  const name = first(u.name), uni = DB.university(u.universityId)?.name || '', org = u.org || '';
  const T = (a, e) => ar ? a : e;
  const R = {
    student: { hi: T(`أهلًا يا ${name}!`, `Hi ${name}!`), sub: T('أنا ريفو، هوريك تاخد خامات مشروعك من جوه الحرم.', "I'm Rifo. I'll help you get materials for your project from campus."),
      tips: [T('دوّر على اللي مشروعك محتاجه، أو اكتب فكرتك وخد ترشيحات.', 'Search for what your project needs, or describe it and get suggestions.'), T(`معاك ${DB.pointsBalance(u.id)} نقطة: احجز بيهم من غير فلوس.`, `You have ${DB.pointsBalance(u.id)} Points: reserve with them, no money.`), T('بعد ما تخلص مشروعك ارفع صورته وخد نقاط أكتر.', 'When your project is done, upload a photo and earn more Points.')],
      cta: [T('يلا ندوّر على خامات', 'Find materials'), '#/marketplace'] },
    faculty: { hi: T(`أهلًا يا د. ${name}!`, `Welcome, Dr. ${name}!`), sub: T('أنا ريفو. هنا تتابع احتياجات موادك والخامات المتاحة لطلابك.', "I'm Rifo. Here you follow your courses' needs and the materials available to your students."),
      tips: [T('اكتب احتياجات المادة، وهنوريك الخامات المطابقة.', 'Post what your course needs and see matching materials.'), T('تابع حجوزات طلاب كليتك.', "Follow your faculty's reservations."), T('شوف مشاريع طلابك الموثّقة بالصور.', "See your students' verified projects.")],
      cta: [T('اكتب احتياج', 'Post a need'), '#/matching'] },
    organizer: { hi: T(`أهلًا يا ${name}${org ? ` من ${org}` : ''}!`, `Welcome, ${name}${org ? ` from ${org}` : ''}!`), sub: T('أنا ريفو. اللي بيفضل من فعاليتك مش هيترمي، هيوصل لطالب محتاجه.', "I'm Rifo. What's left after your event won't be thrown away; it will reach a student who needs it."),
      tips: [T('سجّل فعاليتك والبوثات بتاعتها.', 'Create your event and its booths.'), T('سجّل الخامات اللي هتفضل، بالصور والمقاسات.', 'Log the leftover materials with photos and sizes.'), T('تابع مين حجزها ولمين وصلت.', 'Follow who reserved them and where they went.')],
      cta: [T('سجّل خامة', 'Log a material'), '#/materials/new'] },
    admin: { hi: T(`أهلًا بـ${uni || 'إدارة الجامعة'}!`, `Welcome, ${uni || 'university team'}!`), sub: T(`أهلًا يا ${name}. أنا ريفو، وهنا تشوفوا أثر الاستدامة في الحرم بالأرقام.`, `Hi ${name}, I'm Rifo. Here you see your campus's sustainability impact in numbers.`),
      tips: [T('تابع الفعاليات والخامات اللي اتسجّلت.', 'Follow events and logged materials.'), T('وافق على إغلاق ملف كل فعالية.', "Approve each event's material clearance."), T('طلّع تقارير الاستدامة للجامعة.', 'Export sustainability reports.')],
      cta: [T('افتح لوحة الجامعة', 'Open the dashboard'), '#/'] },
    ops: { hi: T(`أهلًا يا ${name}!`, `Hi ${name}!`), sub: T('أنا ريفو. شغلك هنا إن كل خامة تتفحص صح قبل ما توصل لطالب.', "I'm Rifo. Your job here: every item is checked properly before it reaches a student."),
      tips: [T('افحص الخامات الجديدة.', 'Inspect new materials.'), T('جهّز الحجوزات للاستلام.', 'Get reservations ready for pickup.'), T('أكّد التسليم ووثّق المشاريع.', 'Confirm handovers and verify projects.')],
      cta: [T('طابور الفحص', 'Inspection queue'), '#/inspection'] },
    hub: { hi: T(`أهلًا يا ${name}!`, `Hi ${name}!`), sub: T('أنا ريفو. إنت المسؤول عن مركز الخامات: الاستلام والتخزين والتسليم.', "I'm Rifo. You run the Material Hub: receiving, storing and handing over."),
      tips: [T('استلم الخامات اللي جاية من الفعاليات.', 'Receive materials coming from events.'), T('سجّل مكان كل قطعة على الرف.', 'Record where each item is shelved.'), T('سلّم الحجوزات لأصحابها.', 'Hand reservations to their owners.')],
      cta: [T('افتح مركز الخامات', 'Open the Material Hub'), '#/library'] },
    reporter: { hi: T(`أهلًا يا ${name}!`, `Hi ${name}!`), sub: T('أنا ريفو. هنا كل أرقام الأثر الموثّقة لمكتب الاستدامة.', "I'm Rifo. Here are all the verified impact numbers for the sustainability office."),
      tips: [T('اختار الفترة والجامعة.', 'Choose the period and university.'), T('قارن بين الكليات والفعاليات.', 'Compare faculties and events.'), T('صدّر التقرير.', 'Export the report.')],
      cta: [T('افتح التقارير', 'Open reports'), '#/reports'] }
  };
  return R[u.role] || R.student;
}

export function maybeShowWelcome(u) {
  if (!u || u.role === 'guest' || sessionStorage.getItem(FLAG) !== '1') return;
  sessionStorage.removeItem(FLAG);
  const ar = getLang() === 'ar', c = copy(u, ar);
  const el = document.createElement('div');
  el.className = 'welcome-back';
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'wl-hi');
  el.dir = ar ? 'rtl' : 'ltr';
  el.innerHTML = `<div class="welcome-card">${RIFO}
    <h2 id="wl-hi" class="wide">${esc(c.hi)}</h2><p class="wl-sub">${esc(c.sub)}</p>
    <ol class="wl-tips">${c.tips.map((t, i) => `<li><span>${i + 1}</span>${esc(t)}</li>`).join('')}</ol>
    <div class="wl-actions"><a class="btn btn-primary btn-lg" href="${c.cta[1]}" data-close>${esc(c.cta[0])}</a><button class="btn btn-ghost btn-lg" type="button" data-close>${ar ? 'بعدين' : 'Later'}</button></div></div>`;
  el.setAttribute('data-i18n-skip', '');
  document.body.appendChild(el);
  const close = () => { el.classList.add('out'); setTimeout(() => el.remove(), 250); document.removeEventListener('keydown', onKey); };
  const onKey = e => { if (e.key === 'Escape') close(); };
  el.addEventListener('click', e => { if (e.target === el || e.target.closest('[data-close]')) close(); });
  document.addEventListener('keydown', onKey);
  el.querySelector('.btn-primary').focus();
}
