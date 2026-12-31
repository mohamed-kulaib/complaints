const SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbxiT7aeDuNpbX7qhYZrYbYAWm9vgkCRIbJnDZG0u9sdyUjuGPnZyk1AbW8jER9gijVVlQ/exec';
const $ = (id) => document.getElementById(id);
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; };
function bars(title, data, limit) {
  const all = Object.entries(data).sort((a, b) => b[1] - a[1]);
  const box = el('section', 'chart');
  box.append(el('h2', '', title));
  const max = Math.max(1, ...all.map(([, n]) => n));
  const list = el('ul');
  all.slice(0, limit).forEach(([name, n]) => {
    const row = el('li');
    const track = el('span', 'track-bar');
    const fill = el('span');
    fill.style.width = (n / max) * 100 + '%';
    track.append(fill);
    row.append(el('span', 'name', name || 'غير محدد'), el('b', '', n), track);
    list.append(row);
  });
  box.append(list);
  if (all.length > limit) box.append(el('p', 'hint', `أماكن أخرى: ${all.length - limit}`));
  return box;
}
(async () => {
  const code = location.hash.slice(1);
  const say = (t) => { $('boardMsg').textContent = t; };
  if (!code) return say('افتح اللوحة من الرابط الكامل الذي أرسله لك المكتب.');
  let r = null;
  try {
    const res = await fetch(SCRIPT_URL, { method: 'POST', credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'stats', code }), signal: AbortSignal.timeout(30000) });
    r = await res.json();
  } catch { /* handled below */ }
  if (r?.error === 'denied') return say('الرابط غير صحيح. اطلب الرابط الكامل من المكتب.');
  if (!r?.ok || !r.status) return say('تعذّر تحميل الأرقام. تأكد من الإنترنت ثم حدّث الصفحة.');
  const s = r.status;
  const body = $('boardBody');
  const tileRow = (title, items) => {
    const box = el('section', 'chart');
    box.append(el('h2', '', title));
    const tiles = el('dl', items.length === 4 ? 'tiles four-up' : 'tiles');
    items.forEach(([k, v, warn]) => {
      const t = el('div', warn ? 'warn' : '');
      t.append(el('dt', '', k), el('dd', '', v));
      tiles.append(t);
    });
    box.append(tiles);
    body.append(box);
  };
  tileRow('الشكاوى', [['كل الشكاوى', r.total], ['هذا الشهر', r.month], ['جديدة', s['جديدة']], ['قيد المتابعة', s['قيد المتابعة'] + s['أُرسلت للجهة المختصة']], ['تم الحل', s['تم الحل']], ['متأخرة عن الموعد', r.late, r.late > 0]]);
  tileRow('زوار الموقع والبوابات', [['اليوم', r.visits.today], ['هذا الشهر', r.visits.month], ['كل الزيارات', r.visits.total], ['زوار مختلفون', r.visits.people]]);
  if (r.attention.length) {
    const box = el('section', 'chart');
    box.append(el('h2', '', 'تحتاج متابعة الآن'));
    const list = el('ul', 'due');
    r.attention.forEach((a) => {
      const row = el('li');
      const ref = el('b', '', a.ref); ref.dir = 'ltr';
      const days = a.days === 0 ? 'اليوم' : a.days === 1 ? 'منذ يوم' : a.days === 2 ? 'منذ يومين' : a.days <= 10 ? `منذ ${a.days} أيام` : `منذ ${a.days} يومًا`;
      row.append(ref, el('span', '', `${a.sector}، ${a.area}`), el('span', a.late ? 'late' : 'hint', a.late ? `فات موعد الرد ${days}` : `جديدة ${days}`));
      list.append(row);
    });
    box.append(list);
    body.append(box);
  }
  if (r.total) body.append(bars('حسب نوع المشكلة', r.sector, 9), bars('حسب القرية أو الحي', r.area, 8));
  body.append(el('p', 'hint', 'الجهاز الواحد يُحسب زيارة واحدة في اليوم.'), el('p', 'hint', 'آخر تحميل: ' + new Date().toLocaleString('ar-EG-u-nu-latn', { dateStyle: 'medium', timeStyle: 'short' })));
  $('boardMsg').hidden = true;
  body.hidden = false;
})();
