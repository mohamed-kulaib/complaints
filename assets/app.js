// رابط Google Apps Script الذي يستقبل الشكاوى ويرد برقم الشكوى
const SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbxiT7aeDuNpbX7qhYZrYbYAWm9vgkCRIbJnDZG0u9sdyUjuGPnZyk1AbW8jER9gijVVlQ/exec';
// المناطق من صفحات المحافظة والمصادر العامة؛ ما ليس هنا يُكتب يدويًا أو يُحدَّد بالموقع.
const PLACES = {
  'مركز الحوامدية': [
    ['مناطق المدينة', ['العزبة الشرقية', 'العزبة الغربية', 'السهران', 'مساكن السهران', 'منى الأمير', 'عرب الساحة', 'عرب النعام', 'عرب التل', 'عرب شلهوب', 'عرب أبو هريش', 'الهرماوية', 'أبو لاشين', 'أبو جبر', 'جسر المنوات', 'درب الشرابية', 'العطور', 'مساكن زهرة السكر', 'المدينة السكنية لشركة السكر', 'طريق 11']],
    ['القرى والعزب', ['أم خنان', 'منشية أم خنان', 'الشيخ عتمان', 'عزبة أبو الحسن', 'عزبة حسن حمزة']],
    ['شوارع رئيسية', ['شارع الجمهورية', 'شارع الصحافة', 'شارع سعد زغلول', 'شارع صلاح سالم', 'شارع الساحة', 'شارع الثورة', 'شارع النهضة', 'شارع المخبز الآلي', 'شارع سوق الخميس', 'شارع مسجد العمال', 'شارع الكيماويات', 'شارع البوسطة القديمة', 'شارع الكوبري', 'طريق مصر أسيوط']],
  ],
  'مركز أبو النمرس': [
    ['المدينة', ['مدينة أبو النمرس']],
    ['القرى', ['شبرامنت', 'منيل شيحة', 'ترسا', 'طموه', 'المنوات', 'الحرانية', 'زاوية أبو مسلم', 'نزلة الأشطر', 'بني يوسف', 'ميت شماس', 'ميت قادوس']],
    ['العزب والمناطق', ['عرب التل (طموه)', 'عزبة اليمني (طموه)', 'عزبة مدكور', 'عزبة القصبجي الصغرى']],
  ],
};
const FIELDS = ['area', 'landmark', 'sector', 'duration', 'priority', 'affected_count', 'vulnerable_impact', 'description', 'suggested_solution', 'media_url', 'field_visit_needed', 'target_authority', 'previous_report', 'prev_ticket_info', 'reporter_name', 'national_id', 'reporter_phone', 'whatsapp', 'preferred_time', 'contact_alt'];

const $ = (id) => document.getElementById(id);
const form = $('complaintForm');
const center = () => form.querySelector('input[name="center"]:checked')?.value ?? '';
const plain = (s) => s.replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[\s-]/g, '');
const digits = (s) => plain(s).replace(/[^\d+]/g, '').replace(/^(\+|00)?20(?=1)/, '0');

function fillAreas() {
  const groups = PLACES[center()] ?? [];
  $('areas').replaceChildren(...groups.flatMap(([, list]) => list).map((a) => new Option(a, a)));
  $('places').replaceChildren(...groups.map(([title, list]) => {
    const box = document.createElement('div');
    const head = document.createElement('p');
    head.className = 'hint';
    head.textContent = title;
    box.append(head, ...list.map((name) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'place';
      b.textContent = name;
      b.setAttribute('aria-pressed', String($('area').value === name));
      b.addEventListener('click', () => { $('area').value = name; $('area').dispatchEvent(new Event('input', { bubbles: true })); });
      return b;
    }));
    return box;
  }));
}
form.querySelectorAll('input[name="center"]').forEach((r) => r.addEventListener('change', () => { $('area').value = ''; fillAreas(); }));
$('area').addEventListener('input', () => {
  $('places').querySelectorAll('.place').forEach((b) => b.setAttribute('aria-pressed', String(b.textContent === $('area').value)));
});
fillAreas();

// الموقع يؤخذ فقط عند ضغط الزر، بدون فتح خريطة.
let spot = '';
function setSpot(value, text) {
  spot = value;
  $('geoText').textContent = text;
  $('geoClear').hidden = !value;
}
$('geoBtn').addEventListener('click', () => {
  if (!navigator.geolocation) return setSpot('', 'المتصفح لا يدعم تحديد الموقع. اكتب العنوان.');
  setSpot('', 'جارٍ تحديد مكانك…');
  navigator.geolocation.getCurrentPosition(({ coords }) => {
    const link = `https://maps.google.com/?q=${coords.latitude.toFixed(6)},${coords.longitude.toFixed(6)}`;
    setSpot(`📍 ${link} (دقة ${Math.round(coords.accuracy)} م)`, `✓ اتحدد مكانك، بدقة حوالي ${Math.round(coords.accuracy)} متر.`);
    if (!$('area').value.trim()) { $('area').value = 'حسب الموقع المحدد'; $('area').dispatchEvent(new Event('input', { bubbles: true })); }
  }, (err) => {
    setSpot('', err.code === 1 ? 'لم يُسمح بالموقع. فعّل إذن الموقع للمتصفح أو اكتب العنوان.' : 'تعذّر تحديد مكانك. جرّب في مكان مكشوف أو اكتب العنوان.');
  }, { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 });
});
function clearSpot() {
  setSpot('', '');
  if ($('area').value === 'حسب الموقع المحدد') $('area').value = '';
}
$('geoClear').addEventListener('click', clearSpot);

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
  if (spot) data.landmark = `${spot} ${data.landmark}`.trim();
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
  // Never transmit citizen data unless a challenge token is present.
  let challenge = '';
  try { challenge = window.turnstile?.getResponse() ?? ''; } catch {}
  if (!challenge || typeof challenge !== 'string' || challenge.length > 2048) {
    notice('أكمل التحقق الأمني أولًا. بياناتك ما زالت موجودة في الصفحة.');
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
      method: 'POST', credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ ...data, client_id: attempt.id, turnstile_token: challenge }),
      signal: AbortSignal.timeout(30000),
    });
    reply = await res.json();
  } catch { /* no readable reply: never reported as success */ }
  try { window.turnstile?.reset(); } catch {}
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
  if (reply?.error === 'challenge') { notice('لم ينجح التحقق الأمني. أعد التحقق وحاول مرة أخرى.'); return; }
  if (reply?.ok === false) notice(REASONS[reply.error] ?? 'لم تُسجَّل الشكوى بسبب عطل في النظام. ما كتبته ما زال محفوظًا في الصفحة.', !REASONS[reply.error]);
  else notice('لم يصلنا تأكيد بتسجيل الشكوى. ما كتبته ما زال موجودًا في الصفحة. تأكد من الإنترنت ثم أعد الإرسال.', true);
});

$('copyText').addEventListener('click', (e) => copy(asText(), e.currentTarget));
$('copyRef').addEventListener('click', (e) => copy($('ref').textContent, e.currentTarget));
$('resetBtn').addEventListener('click', () => {
  form.reset();
  clearSpot();
  attempt = { body: '', id: '' };
  notice('');
  fillAreas();
  $('successView').hidden = true;
  form.hidden = false;
  scrollTo({ top: 0 });
});
