// Visitor counter for the site and its portals. Each device counts once a day.
// Only the date of the last visit is kept, on the visitor's own device.
(async () => {
  if (location.hostname !== 'mohamed-kulaib.github.io') return;
  try {
    const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });
    const last = localStorage.getItem('visit');
    if (last === today) return;
    const res = await fetch('https://script.google.com/macros/s/AKfycbxiT7aeDuNpbX7qhYZrYbYAWm9vgkCRIbJnDZG0u9sdyUjuGPnZyk1AbW8jER9gijVVlQ/exec', { method: 'POST', credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'visit', first: !last }), keepalive: true });
    if ((await res.json()).ok) localStorage.setItem('visit', today);
  } catch { /* the counter never affects the page */ }
})();
