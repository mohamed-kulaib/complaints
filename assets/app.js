// رابط Google Apps Script الذي يستقبل الشكاوى ويرد برقم الشكوى
const SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbxiT7aeDuNpbX7qhYZrYbYAWm9vgkCRIbJnDZG0u9sdyUjuGPnZyk1AbW8jER9gijVVlQ/exec';
const AREAS = [
  "مدينة الحوامدية - العزبة الشرقية",
  "مدينة الحوامدية - مساكن السهران",
  "مدينة الحوامدية - عرب الساحة",
  "مدينة الحوامدية - منى الأمير",
  "مدينة الحوامدية - أبو جبر / أبو لاشين",
  "مدينة الحوامدية - جسر المنوات / عرب شلهوب",
  "قرية أم خنان - الحوامدية",
  "قرية الشيخ عتمان - الحوامدية",
  "مدينة أبو النمرس",
  "قرية شبرامنت - أبو النمرس",
  "قرية ترسا - أبو النمرس",
  "قرية منيل شيحة - أبو النمرس",
  "قرية المنوات - أبو النمرس",
  "قرية طموه - أبو النمرس",
  "عرب التل (طموه) - أبو النمرس",
  "قرية نزلة الأشطر - أبو النمرس",
  "قرية زاوية أبو مسلم - أبو النمرس",
  "قرية الحرانية - أبو النمرس",
  "قرية ميت شماس - أبو النمرس",
  "قرية ميت قادوس - أبو النمرس",
  "قرية بني يوسف - أبو النمرس",
  "عزبة القصبجي الصغرى - أبو النمرس"
];
const FIELDS = ['area', 'landmark', 'sector', 'duration', 'priority', 'affected_count', 'vulnerable_impact', 'description', 'suggested_solution', 'media_url', 'field_visit_needed', 'target_authority', 'previous_report', 'prev_ticket_info', 'reporter_name', 'national_id', 'reporter_phone', 'whatsapp', 'preferred_time', 'contact_alt'];

const $ = (id) => document.getElementById(id);
const form = $('complaintForm');
const center = () => form.querySelector('input[name="center"]:checked')?.value ?? '';
const plain = (s) => s.replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[\s-]/g, '');
const digits = (s) => plain(s).replace(/[^\d+]/g, '').replace(/^(\+|00)?20(?=1)/, '0');

function fillAreas() {
  const key = center().replace('مركز ', '');
  $('areas').replaceChildren(...AREAS.filter((a) => !key || a.includes(key)).map((a) => new Option(a, a)));
}
form.querySelectorAll('input[name="center"]').forEach((r) => r.addEventListener('change', fillAreas));
fillAreas();

const EGYPT = /^01[0125]\d{8}$/;
// Century, a real birth date that is not in the future, and a known governorate code.
function validNid(value) {
  const m = value.match(/^([23])(\d\d)(\d\d)(\d\d)(\d\d)\d{5}$/);
  if (!m) return false;
  const [y, mo, d] = [(m[1] === '2' ? 1900 : 2000) + +m[2], +m[3], +m[4]];
  const born = new Date(y, mo - 1, d);
  const gov = +m[5];
  return born.getMonth() === mo - 1 && born.getDate() === d && born <= new Date()
    && ((gov >= 1 && gov <= 4) || (gov >= 11 && gov <= 19) || (gov >= 21 && gov <= 29) || (gov >= 31 && gov <= 35) || gov === 88);
}
const RULES = {
  center: () => !!center(),
  area: () => $('area').value.trim().length > 1,
  sector: () => !!$('sector').value,
  description: () => $('description').value.trim().length >= 10,
  media_url: () => !$('media_url').value.trim() || /^https?:\/\/\S+$/i.test($('media_url').value.trim()),
  reporter_name: () => $('reporter_name').value.trim().length > 1,
  national_id: () => validNid(plain($('national_id').value)),
  // One number is enough: mobile or WhatsApp.
  numbers: () => !!(digits($('reporter_phone').value) || digits($('whatsapp').value)),
  reporter_phone: () => !$('reporter_phone').value.trim() || EGYPT.test(digits($('reporter_phone').value)),
  whatsapp: () => !$('whatsapp').value.trim() || EGYPT.test(digits($('whatsapp').value)) || /^\+[1-9]\d{8,14}$/.test(digits($('whatsapp').value)),
  consent: () => $('consent').checked,
};

function mark(id) {
  const ok = RULES[id]();
  $('f_' + id).classList.toggle('bad', !ok);
  $(id)?.setAttribute('aria-invalid', String(!ok));
  return ok;
}
Object.keys(RULES).forEach((id) => {
  const recheck = () => { if ($('f_' + id).classList.contains('bad')) mark(id); };
  $('f_' + id).addEventListener('input', recheck);
  $('f_' + id).addEventListener('change', recheck);
});

function payload() {
  const data = { center: center() };
  FIELDS.forEach((k) => { data[k] = $(k).value.trim(); });
  data.reporter_phone = digits(data.reporter_phone);
  data.whatsapp = digits(data.whatsapp);
  data.national_id = plain(data.national_id);
  data.website = $('website').value;
  return data;
}

// The national ID is left out: this text may be pasted into a chat.
function asText() {
  return [...form.querySelectorAll('.f:not(#f_numbers, #f_national_id)')].map((f) => {
    const box = f.querySelector('input:not([type=radio]):not([type=checkbox]), select, textarea');
    const value = f.id === 'f_center' ? center() : box?.value.trim();
    const label = f.querySelector('.lb')?.firstChild.textContent.trim();
    return value && label ? `${label}: ${value}` : '';
  }).filter(Boolean).join('\n');
}

function notice(text, withFallback = false) {
  $('noticeText').textContent = text;
  $('noticeActs').hidden = !withFallback;
  $('notice').hidden = !text;
}

async function copy(text, button) {
  const label = button.textContent;
  try { await navigator.clipboard.writeText(text); button.textContent = 'تم النسخ'; } catch { button.textContent = 'تعذّر النسخ'; }
  setTimeout(() => { button.textContent = label; }, 2000);
}

const REASONS = {
  invalid: 'راجع البيانات المطلوبة ثم أعد الإرسال.',
  busy: 'النظام مشغول الآن. انتظر دقيقة ثم أعد الإرسال.',
  limit: 'سُجّلت عدة شكاوى من هذا الرقم خلال ساعة. حاول لاحقًا.',
};

// The same text keeps the same id, so sending again after a lost reply is not recorded twice.
let attempt = { body: '', id: '' };

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  notice('');
  const bad = Object.keys(RULES).filter((id) => !mark(id));
  if (bad.length) {
    if (bad.includes('media_url')) form.querySelector('details').open = true;
    notice(bad.length === 1 ? 'يوجد حقل واحد يحتاج مراجعة.' : 'توجد حقول تحتاج مراجعة، وهي محددة بالأحمر.');
    ($(bad[0] === 'numbers' ? 'reporter_phone' : bad[0]) ?? form.querySelector('input[name="center"]')).focus();
    return;
  }
  const data = payload();
  const body = JSON.stringify(data);
  if (attempt.body !== body) attempt = { body, id: crypto.randomUUID() };

  const button = $('submitBtn');
  button.disabled = true;
  $('submitBtnText').textContent = 'جارٍ الإرسال…';
  let reply = null;
  try {
    const res = await fetch(SCRIPT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ ...data, client_id: attempt.id }),
      signal: AbortSignal.timeout(30000),
    });
    reply = await res.json();
  } catch { /* no readable reply: never reported as success */ }
  button.disabled = false;
  $('submitBtnText').textContent = 'إرسال الشكوى';

  if (reply?.ok === true && reply.ref) {
    $('ref').textContent = reply.ref;
    $('trackLink').href = 'track/#' + reply.ref;
    form.hidden = true;
    $('successView').hidden = false;
    $('successView').focus();
    return;
  }
  if (reply?.ok === false) notice(REASONS[reply.error] ?? 'لم تُسجَّل الشكوى بسبب عطل في النظام. ما كتبته ما زال محفوظًا في الصفحة.', !REASONS[reply.error]);
  else notice('لم يصلنا تأكيد بتسجيل الشكوى. ما كتبته ما زال موجودًا في الصفحة. تأكد من الإنترنت ثم أعد الإرسال.', true);
});

$('copyText').addEventListener('click', (e) => copy(asText(), e.currentTarget));
$('copyRef').addEventListener('click', (e) => copy($('ref').textContent, e.currentTarget));
$('resetBtn').addEventListener('click', () => {
  form.reset();
  attempt = { body: '', id: '' };
  notice('');
  fillAreas();
  $('successView').hidden = true;
  form.hidden = false;
  scrollTo({ top: 0 });
});
