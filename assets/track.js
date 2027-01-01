const SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbxiT7aeDuNpbX7qhYZrYbYAWm9vgkCRIbJnDZG0u9sdyUjuGPnZyk1AbW8jER9gijVVlQ/exec';
const $ = (id) => document.getElementById(id);
const plain = (s) => s.replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).trim();
const TEXT = {
  'جديدة': ['استلمنا شكواك', 'الشكوى مسجلة، ولم تبدأ متابعتها بعد.'],
  'قيد المتابعة': ['قيد المتابعة', 'يتابع المكتب شكواك الآن.'],
  'أُرسلت للجهة المختصة': ['أُرسلت للجهة المختصة', 'أرسل المكتب شكواك للجهة، وينتظر ردها.'],
  'تم الحل': ['تم الحل', 'لو المشكلة ما زالت موجودة، تواصل مع المكتب واذكر رقم الشكوى.'],
  'تعذّر الحل': ['تعذّر الحل', 'لم يتمكن المكتب من حل المشكلة. تواصل مع المكتب لمعرفة التفاصيل.'],
};
const ERRORS = {
  notfound: 'لا توجد شكوى بهذا الرقم مع هذا الهاتف. راجع الرقمين.',
  invalid: 'راجع رقم الشكوى ورقم الهاتف.',
  limit: 'محاولات كثيرة. انتظر قليلًا وحاول مرة أخرى.',
  challenge: 'أكمل التحقق الأمني ثم حاول مرة أخرى.',
  busy: 'الخدمة مشغولة مؤقتًا. حاول بعد قليل.',
};
const date = (s) => (/^\d{4}-\d\d-\d\d$/.test(s) ? new Date(s + 'T12:00').toLocaleDateString('ar-EG-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' }) : '');
function notice(t) { $('noticeText').textContent = t; $('notice').hidden = !t; }
const fromLink = location.hash.slice(1);
if (/^\d{4}-\d{4,}$/.test(fromLink)) $('ref').value = fromLink;

$('trackForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  notice('');
  $('result').hidden = true;
  const ref = plain($('ref').value).replace(/\s/g, '');
  const phone = plain($('phone').value).replace(/[^\d+]/g, '');
  const bad = [];
  [['ref', /^\d{4}-\d{4,}$/.test(ref)], ['phone', phone.replace(/\D/g, '').length >= 9]].forEach(([id, ok]) => {
    $('f_' + id).classList.toggle('bad', !ok);
    $(id).setAttribute('aria-invalid', String(!ok));
    if (!ok) bad.push(id);
  });
  if (bad.length) { $(bad[0]).focus(); return; }
  const challenge = window.turnstile?.getResponse();
  if (typeof challenge !== 'string' || !challenge || challenge.length > 2048) { notice(ERRORS.challenge); return; }
  const button = $('submitBtn');
  button.disabled = true;
  button.textContent = 'جارٍ البحث…';
  let r = null;
  try {
    const res = await fetch(SCRIPT_URL, { method: 'POST', credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'track', ref, phone, turnstile_token: challenge }), signal: AbortSignal.timeout(30000) });
    r = await res.json();
  } catch { /* handled below */ }
  finally { try { window.turnstile?.reset(); } catch {} }
  button.disabled = false;
  button.textContent = 'عرض الحالة';
  if (!r?.ok || !r.status) { notice(ERRORS[r?.error] ?? 'تعذّر الوصول للنظام الآن. تأكد من الإنترنت وحاول مرة أخرى.'); return; }
  const [title, text] = TEXT[r.status] ?? [r.status, ''];
  const open = !['تم الحل', 'تعذّر الحل'].includes(r.status);
  $('r_ref').textContent = r.ref;
  $('r_status').textContent = title;
  $('r_text').textContent = text;
  $('r_list').replaceChildren(...[
    ['رد المكتب', r.reply],
    ['المشكلة', [r.sector, r.area].filter(Boolean).join('، ')],
    ['تاريخ التسجيل', date(r.time)],
    ['الجهة', r.sent],
    ['الرد المتوقع', open ? date(r.due) || (r.sent ? 'حسب الجهة المختصة' : '') : ''],
    ['آخر تحديث', date(r.updated)],
  ].filter(([, v]) => v).flatMap(([k, v]) => [Object.assign(document.createElement('dt'), { textContent: k }), Object.assign(document.createElement('dd'), { textContent: v })]));
  $('result').hidden = false;
  $('result').focus();
});
