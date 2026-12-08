/* =====================================================================
   Live layer: weather for Ooty (Open-Meteo, no key) and the optional live outdoor view (HLS).
   Only the coordinates are sent to Open-Meteo. No cookies, no tracking, nothing about the guest.
   ===================================================================== */

/* WMO weather codes, as used by Open-Meteo, grouped into the words we show */
function condition(code) {
  if (code === 0) return 'clear';
  if (code === 1 || code === 2) return 'partly cloudy';
  if (code === 3) return 'overcast';
  if (code === 45 || code === 48) return 'mist';
  if (code >= 51 && code <= 57) return 'drizzle';
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return 'rain';
  if (code >= 95 && code <= 99) return 'thunderstorm';
  return 'cloudy';
}
const hhmm = iso => (iso && iso.includes('T') ? iso.split('T')[1].slice(0, 5) : '');

/* Returns { tempC, label, sunrise, sunset }. Throws on any failure, so the caller shows the fallback. */
export async function loadWeather(w) {
  const url = 'https://api.open-meteo.com/v1/forecast?' + new URLSearchParams({
    latitude: String(w.lat), longitude: String(w.lon),
    current: 'temperature_2m,weather_code', daily: 'sunrise,sunset',
    timezone: w.tz, forecast_days: '1'
  });
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 6000);
  try {
    const r = await fetch(url, { signal: ctl.signal });
    if (!r.ok) throw new Error('weather ' + r.status);
    const j = await r.json();
    const t = Math.round(j.current.temperature_2m);
    if (!Number.isFinite(t)) throw new Error('no temperature');
    return { tempC: t, label: condition(j.current.weather_code), sunrise: hhmm(j.daily.sunrise[0]), sunset: hhmm(j.daily.sunset[0]) };
  } finally { clearTimeout(timer); }
}

export function weatherLine(name, d) {
  return `${name} now: ${d.tempC}°C, ${d.label} · sunrise ${d.sunrise} · sunset ${d.sunset}`;
}

/* ---- live outdoor view ---- */
let hls = null, lastFocus = null, loadingHls = null;
function loadHlsScript() {
  if (window.Hls) return Promise.resolve();
  return loadingHls ||= new Promise((ok, bad) => {
    const s = document.createElement('script');
    s.src = 'js/vendor/hls/hls.min.js';            /* vendored locally, no remote script */
    s.onload = ok; s.onerror = () => bad(new Error('hls.js failed to load'));
    document.head.appendChild(s);
  });
}

export function initLive({ url, btn, dlg, video, msg, closeBtn }) {
  if (!url) return;                                  /* no URL: the button stays hidden */
  btn.hidden = false;
  const say = t => { msg.textContent = t; };
  function stop() {
    if (hls) { hls.destroy(); hls = null; }
    video.pause(); video.removeAttribute('src'); video.load();
  }
  async function open() {
    lastFocus = btn;
    dlg.hidden = false;
    say('Loading the live view…');
    try {
      await loadHlsScript().catch(() => {});
      if (window.Hls && window.Hls.isSupported()) {
        hls = new window.Hls();                      /* hls.js wherever it is supported */
        hls.loadSource(url);
        hls.attachMedia(video);
        hls.on(window.Hls.Events.ERROR, (_, d) => { if (d.fatal) say('The live view has stopped. Please try again later.'); });
      } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
        video.src = url;                             /* native HLS, e.g. older iOS Safari */
      } else {
        return say('This browser cannot play the live view.');
      }
      video.muted = true;
      video.play().then(() => say('')).catch(() => say('Press play to start the live view.'));
    } catch (err) {
      console.warn('[live] could not start', err);
      say('The live view is not available right now.');
    }
    closeBtn.focus();
  }
  function close() {
    stop();
    dlg.hidden = true;
    if (lastFocus) lastFocus.focus();
  }
  btn.addEventListener('click', open);
  closeBtn.addEventListener('click', close);
  dlg.addEventListener('click', e => { if (e.target === dlg) close(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !dlg.hidden) close(); });
}
