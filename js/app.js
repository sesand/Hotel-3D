/* =====================================================================
   App shell: opening video, lazy-loaded 360 tour (js/tour.js), room panel and booking sheet.
   Hotel data lives in js/hotel.config.js.
   ===================================================================== */
import { loadAvailability, roomStatus, fmtUpdated, isStale } from './availability.js';
import { loadWeather, weatherLine, initLive } from './live.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const SAVE = !!(navigator.connection && navigator.connection.saveData);
const inr = n => '₹' + Math.round(n).toLocaleString('en-IN');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const hs = s => { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

const { HOTEL, MEDIA, TYPES, BEDTXT, SCENES, AMEN, ADDONS, DETAIL_VIEWS, TOUR, RESORT, WEATHER, AVAIL_FILE, LIVE_VIEW } = window.HOTEL_CONFIG;
const ROOMS = RESORT.rooms;
const TBC = HOTEL.tbc || '';
document.title = `${HOTEL.name} — interactive hotel demo`;
$$('[data-hotel]').forEach(e => { e.textContent = HOTEL[e.dataset.hotel] || ''; });

const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const plus = n => { const d = new Date(); d.setDate(d.getDate() + n); return d; };
const firstType = Object.keys(TYPES)[0];
const state = { type: firstType, bed: TYPES[firstType].beds[0][0], roomNo: null, cin: iso(plus(14)), cout: iso(plus(16)), guests: 2, add: { bf: false, bon: false, pick: false } };
const curType = () => TYPES[state.type];
const nights = () => { const n = Math.round((new Date(state.cout) - new Date(state.cin)) / 864e5); return Number.isFinite(n) ? n : 0; };
const datesOk = () => { const n = nights(); return n >= 1 && n <= 14 && state.cin >= iso(new Date()); };
/* Availability and prices are demo data only; the real property needs its booking system connected. */
function status() {
  if (!datesOk()) return 'dates';
  if (state.guests > curType().sleeps) return 'small';
  if (availErr) return 'noavail';
  if (!avail) return 'loading';
  if (freeRoomNo(state.type)) return 'ok';
  return roomsOfType(state.type).some(r => statusNo(r.no) === 'unknown') ? 'noavail' : 'booked';
}
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 2600); }
function quote() {
  const t = curType(), n = Math.max(0, nights()), room = t.rate * n, gst = room * (t.rate > 7500 ? .18 : .12), add = [];
  if (state.add.bf) add.push([`Breakfast × ${state.guests} guest${state.guests > 1 ? 's' : ''} × ${n} night${n > 1 ? 's' : ''}`, ADDONS.bf[1] * state.guests * n]);
  if (state.add.bon) add.push([ADDONS.bon[0], ADDONS.bon[1]]);
  if (state.add.pick) add.push([ADDONS.pick[0], ADDONS.pick[1]]);
  return { room, gst, add, total: room + gst + add.reduce((a, b) => a + b[1], 0) };
}

/* ================= opening screen: exterior video (lazy) ================= */
const app = $('#app'), vid = $('#heroVid');
let tourMod = null, tour = null;
const loadTourModule = () => (tourMod ||= import('./tour.js'));
function startHeroVideo() {
  if (!MEDIA.heroVideo || RM || SAVE) return;
  vid.addEventListener('canplay', () => { vid.hidden = false; vid.play().catch(() => {}); }, { once: true });
  vid.addEventListener('error', () => {
    if (MEDIA.heroVideoFallback && !vid.dataset.fallback) {
      vid.dataset.fallback = '1'; vid.src = MEDIA.heroVideoFallback; vid.load();
    }
  });
  vid.preload = 'auto'; vid.src = MEDIA.heroVideo;
}
/* the video and the heavy 3D code are fetched only after the page has finished loading and the browser is idle */
const idle = cb => ('requestIdleCallback' in window ? requestIdleCallback(cb, { timeout: 2500 }) : setTimeout(cb, 600));
addEventListener('load', () => idle(() => { startHeroVideo(); if (!SAVE) idle(() => loadTourModule().catch(() => {})); }));

/* ================= starting the 360 tour (from the hero, the 3D resort or a room) ================= */
let tourBusy = null, tourHooked = false;
function ensureTour() {
  if (tour) return Promise.resolve();
  return tourBusy ||= (async () => {
    try {
      const mod = await loadTourModule();
      $('#tour').hidden = false;                   /* the viewer needs a visible container to size itself */
      const t = await mod.createTour($('#psv'), $('#blur'));
      tour = t;
      t.onChange(onScene);
      await Promise.race([t.ready, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 15000))]);
    } catch (err) {
      console.error('[tour] could not start', err);
      $('#tour').hidden = true; tour = null; tourMod = null;
      throw err;
    } finally { tourBusy = null; }
  })();
}
function showTour() {
  if (resort) resort.hide();
  $('#resort').hidden = true;
  $('#tour').hidden = false;
  app.dataset.mode = 'tour';
  if (!tourHooked) {
    tourHooked = true;
    $('#psv').addEventListener('pointerdown', () => { const h = $('#sceneBar .hint'); h && (h.hidden = true); }, { once: true, capture: true });
    /* warn (console, and a notice with ?check=1) when a panorama is over the size limit */
    idle(async () => { const big = await tour.checkSizes(); if (big.length && new URLSearchParams(location.search).has('check')) toast(`${big.length} panorama${big.length > 1 ? 's are' : ' is'} over the size limit. See the console.`); });
  }
  vid.pause();
  $('#panelBtn').hidden = false;
  $('#viewBtn').hidden = false; $('#viewBtn').textContent = '3D hotel';
  renderPanel();
}
const TOUR_FAIL = 'The 360° viewer could not start. It needs a browser with WebGL. Please try again or use a different browser.';

$('#start').addEventListener('click', async () => {
  const btn = $('#start'), msg = $('#startMsg');
  btn.disabled = true; btn.textContent = 'Loading the tour…'; msg.textContent = '';
  try { await ensureTour(); }
  catch (err) { btn.disabled = false; btn.textContent = 'Start the tour'; msg.textContent = TOUR_FAIL; return; }
  showTour();
});

/* ================= 3D resort (js/resort3d.js) ================= */
let resortMod = null, resort = null, resortFocus = null;
const hud = t => { $('#resHud').textContent = t; };
function openResort() {
  panel.hidden = true; $('#panelBtn').setAttribute('aria-expanded', 'false');
  $('#tour').hidden = true; $('#panelBtn').hidden = true;
  app.dataset.mode = 'resort'; vid.pause();
  $('#resort').hidden = false; $('#viewBtn').hidden = false; $('#viewBtn').textContent = '360° tour';
  hud(resortFocus ? 'Select a room to open its sample 360° tour' : 'Explore the grounds, then choose a floor');
  (async () => {
    try {
      resortMod ||= await import('./resort3d.js');
      if (!resort) {
        resort = resortMod.createResort($('#resort3d'), {
          buildings: RESORT.buildings, rooms: ROOMS, views: RESORT.views, RM,
          modelFile: RESORT.modelFile, modelEnabled: RESORT.modelEnabled,
          hdriFile: RESORT.hdriFile, hdriEnabled: RESORT.hdriEnabled,
          dracoDecoderPath: RESORT.dracoDecoderPath, explodeDistance: RESORT.explodeDistance,
          typeName: t => (TYPES[t] ? TYPES[t].name : t),
          onHover: info => {
            if (!info) return hud(resortFocus ? 'Select a room to open its sample 360° tour' : 'Explore the grounds, then choose a floor');
            hud(info.kind === 'building'
              ? `${info.name} · select to isolate`
              : `${info.title} · ${info.buildingName}, ${info.floorName.toLowerCase()} · ${AV_TXT[info.status || 'pending']} · select for the room preview`);
          },
          onFocus: id => focusResort(id),
          onSelect: room => goRoom(room),
          onError: message => { console.error('[resort3d] ' + message); hud('The model could not be loaded. The placeholder remains available.'); }
        });
        window.__resort = resort;
      }
      resort.show();
      if (resortFocus) resort.focus(resortFocus);
      resortUI();
    } catch (err) {
      console.error('[resort3d] could not start', err);
      toast('The 3D resort needs a browser with WebGL. Try the 360° tour.');
      if (tour) showTour(); else { app.dataset.mode = 'hero'; $('#resort').hidden = true; $('#viewBtn').hidden = true; }
    }
  })();
}
function focusResort(id) {
  resortFocus = id || null;
  if (resort) resort.focus(resortFocus);
  resortUI();
  hud(resortFocus ? 'Select a room to open its sample 360° tour' : 'Explore the grounds, then choose a floor');
}
function resortUI() {
  const b = RESORT.buildings.find(x => x.id === resortFocus);
  $('#resTitle').textContent = b ? b.name : 'Whole resort';
  $('#resTbc').textContent = TBC ? `Layout and room counts are placeholders, ${TBC}.` : '';
  $('#resBack').hidden = !b;
  $('#resViews').innerHTML = RESORT.views.map(v => `<button type="button" class="ghost" data-rv="${esc(v.id)}" aria-pressed="${String(!!(resort && resort.viewId === v.id))}">${esc(v.name)}</button>`).join('');
  $('#resExplode').setAttribute('aria-pressed', String(!!(resort && resort.exploded)));
  $('#resExplode').textContent = resort && resort.exploded ? 'Stack the floors' : 'Separate the floors';
  $('#resBuildings').innerHTML = RESORT.buildings.map(x => `<button type="button" data-rb="${esc(x.id)}" ${x.id === resortFocus ? 'aria-current="true"' : ''}><span>${esc(x.name)}</span><small>${x.floors[0].length} sample rooms</small></button>`).join('');
  $('#resRooms').hidden = !b;
  const rs = b ? (resort ? resort.rooms : []).filter(r => r.building === b.id) : [];
  $('#resRooms').innerHTML = rs.map(r => {
    const t = TYPES[r.type], st = r.status || 'pending';
    return `<button type="button" data-rr="${esc(r.key)}"><span class="rr"><i class="dot ${st}" aria-hidden="true"></i>Room ${esc(r.no)}</span><small>${t ? esc(t.name) + ' · ' + inr(t.rate) + ' / night' : ''} · ${AV_TXT[st]}</small></button>`;
  }).join('');
}
const refocusRes = sel => { const n = $('#resort ' + sel); n && n.focus(); };
$('#open3d').addEventListener('click', openResort);
$('#viewBtn').addEventListener('click', async () => {
  if (app.dataset.mode !== 'resort') return openResort();
  try { await ensureTour(); showTour(); }
  catch (err) { toast(TOUR_FAIL); }
});
$('#resBack').addEventListener('click', () => { focusResort(null); refocusRes('#resBuildings button'); });
$('#resBuildings').addEventListener('click', e => { const b = e.target.closest('[data-rb]'); if (!b) return; focusResort(b.dataset.rb); refocusRes(`[data-rb="${b.dataset.rb}"]`); });
$('#resViews').addEventListener('click', e => {
  const b = e.target.closest('[data-rv]'); if (!b || !resort) return;
  resortFocus = null; resort.focus(null); resort.setView(b.dataset.rv); resortUI(); refocusRes(`[data-rv="${b.dataset.rv}"]`);
});
$('#resExplode').addEventListener('click', () => {
  if (!resort) return;
  resort.setExploded(!resort.exploded);
  resortUI();
  refocusRes('#resExplode');
});
$('#resRooms').addEventListener('click', e => {
  const b = e.target.closest('[data-rr]'); if (!b || !resort) return;
  const r = resort.rooms.find(x => x.key === b.dataset.rr); if (!r) return;
  goRoom(r);
});
/* walk from the 3D view into the 360 tour at a room (or the reception) */
async function goRoom(room) {
  try { await ensureTour(); } catch (err) { toast(TOUR_FAIL); return; }
  showTour();
  state.type = room.type; state.roomNo = room.no; state.bed = curType().beds[0][0]; activeRoomType = null; activeRoomView = 'bedroom';
  jumpToRoom(state.bed);
  setPanel(true);
}
/* ================= scene changes ================= */
function onScene({ scene, night, hasNight }) {
  $('#sceneTitle').textContent = scene.title;
  const i = SCENES.findIndex(s => s.id === scene.id);
  $('#sceneCount').textContent = `Scene ${i + 1} of ${SCENES.length}`;
  $('#tour').dataset.view = scene.room ? 'photo' : '360';
  $('#roomPreview').hidden = !scene.room;
  $('#sceneBar .hint').textContent = scene.room
    ? 'Choose Bedroom, Bathroom, TV & fan, Kitchenette or Lift lobby to inspect sample photos.'
    : 'Drag to look around · scroll, pinch or double-click to zoom · tap the arrows to walk · tap i for details';
  if (scene.room) renderRoomPreview(scene);
  $('#tod').hidden = !hasNight;
  $$('#tod button').forEach(b => b.setAttribute('aria-pressed', String((b.dataset.t === 'night') === night)));
  if (scene.room) {                                 /* walking into a room: the panel follows */
    state.type = scene.room.type;
    if (!curType().beds.some(b => b[0] === state.bed)) state.bed = curType().beds[0][0];
    tour.setBed(state.bed);
  }
  renderPanel();
}
let activeRoomView = 'bedroom', activeRoomType = null;
function renderRoomPreview(scene) {
  const type = TYPES[scene.room.type];
  if (activeRoomType !== scene.room.type) { activeRoomType = scene.room.type; activeRoomView = 'bedroom'; }
  const views = [
    { id:'bedroom', label:'Bedroom', title:`${type.name} · bedroom`, photo:type.photo },
    ...Object.entries(DETAIL_VIEWS).map(([id, view]) => ({ id, ...view }))
  ];
  if (!views.some(view => view.id === activeRoomView)) activeRoomView = 'bedroom';
  const active = views.find(view => view.id === activeRoomView) || views[0];
  const image = $('#roomPhoto');
  image.onerror = () => { image.onerror = null; image.src = type.photo; };
  image.alt = `${active.title}, stock photo for the fictional hotel demo`;
  image.src = active.photo;
  $('#roomPhotoTitle').textContent = active.title;
  $('#roomViews').innerHTML = views.map(view => `<button type="button" class="ghost" data-room-view="${esc(view.id)}" aria-pressed="${view.id === active.id}">${esc(view.label)}</button>`).join('');
}
$('#roomViews').addEventListener('click', e => {
  const b = e.target.closest('[data-room-view]');
  if (!b) return;
  activeRoomView = b.dataset.roomView;
  const scene = tour && tour.current();
  if (scene && scene.room) renderRoomPreview(scene);
});
$$('#tod button').forEach(b => b.addEventListener('click', () => tour && tour.setNight(b.dataset.t === 'night')));

/* ================= room panel ================= */
const panel = $('#panel');
function setPanel(open) {
  panel.hidden = !open; $('#panelBtn').setAttribute('aria-expanded', String(open));
  if (open) { renderPanel(); const f = panel.querySelector('#types button[aria-pressed="true"]') || panel.querySelector('button'); f && f.focus(); }
}
$('#panelBtn').addEventListener('click', () => { const open = panel.hidden; setPanel(open); });
$('#panelClose').addEventListener('click', () => { setPanel(false); $('#panelBtn').focus(); });

function renderPanel() {
  $('#panelTbc').textContent = TBC ? `Prices, room counts, sizes and amenities: ${TBC}.` : '';
  $('#types').innerHTML = Object.entries(TYPES).map(([id, t]) => `<button type="button" data-type="${id}" aria-pressed="${id === state.type}"><img class="typePhoto" src="${esc(t.photo)}" alt="" loading="lazy"><span class="tn">${esc(t.name)}</span><span class="tm">${t.m2} m² · sleeps ${t.sleeps} · ${t.count} rooms</span><span class="tp">${inr(t.rate)} <small>/ night</small></span></button>`).join('');
  const t = curType();
  $('#beds').innerHTML = t.beds.map(b => `<button type="button" data-b="${b[0]}" aria-pressed="${b[0] === state.bed}">${esc(b[1])}</button>`).join('');
  $('#bedTxt').textContent = BEDTXT[state.bed] || '';
  syncStay(); renderAvail();
  $('#amenList').innerHTML = AMEN.map(a => `<li>${esc(a[0])}<span class="paid">${esc(a[1])}</span></li>`).join('');
  const cs = tour && tour.current();
  $('#sceneList').innerHTML = SCENES.map(s => `<button type="button" class="ghost" data-s="${s.id}" ${cs && cs.id === s.id ? 'aria-current="true"' : ''}>${esc(s.title)}</button>`).join('');
}
function renderPrice() {
  const t = curType(), n = nights(), q = quote(), st = status();
  $('#pr').textContent = `${inr(t.rate)} / night`;
  $('#prs').textContent = n > 0 ? `${n} night${n > 1 ? 's' : ''} · ${inr(q.room + q.gst)} with tax${TBC ? ' · TBC' : ''}` : 'Choose dates';
  const no = freeRoomNo(state.type);
  $('#reserve').disabled = st !== 'ok';
  $('#reserve').textContent = st === 'ok' ? `Reserve room ${no}` : `Reserve ${t.name}`;
  const w = $('#why'); w.hidden = st === 'ok';
  const MSG = {
    dates: 'Set valid dates to continue.',
    small: `${t.name} sleeps ${t.sleeps}. Change guests or pick a bigger room.`,
    booked: `All ${t.name}s are booked for these dates. Try other dates or another room type.`,
    noavail: 'Availability for this room type is not published yet. Please check with the hotel.',
    loading: 'Checking availability…'
  };
  w.textContent = st === 'ok' ? '' : MSG[st];
}
function jumpToRoom(bed) {
  const sc = tour && tour.sceneForType(state.type);
  if (sc) tour.goto(sc.id, { bed });
}
function refocus(sel) { const n = $(sel); n && n.focus(); }
$('#types').addEventListener('click', e => {
  const b = e.target.closest('[data-type]'); if (!b) return;
  state.type = b.dataset.type; state.roomNo = null; state.bed = curType().beds[0][0];
  renderPanel(); jumpToRoom(state.bed); refocus(`#types [data-type="${state.type}"]`);
});
$('#beds').addEventListener('click', e => {
  const b = e.target.closest('[data-b]'); if (!b) return;
  state.bed = b.dataset.b; renderPanel(); jumpToRoom(state.bed); refocus(`#beds [data-b="${state.bed}"]`);
});
$('#sceneList').addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (b && tour) tour.goto(b.dataset.s); });

function syncStay() { $('#cin').min = iso(new Date()); $('#cin').value = state.cin; $('#cout').value = state.cout; $('#cout').min = state.cin; $('#guests').value = String(state.guests); }
function onStay() {
  state.cin = $('#cin').value; state.cout = $('#cout').value; state.guests = +$('#guests').value;
  const n = nights();
  $('#stayMsg').textContent = !state.cin || !state.cout ? 'Choose both dates.' : n < 1 ? 'Check-out must be after check-in.' : n > 14 ? 'The preview allows up to 14 nights.' : state.cin < iso(new Date()) ? 'Check-in cannot be in the past.' : '';
  renderPrice(); renderAvail();
}
['#cin', '#cout', '#guests'].forEach(s => $(s).addEventListener('change', onStay));

/* ================= booking sheet (request, never a confirmed booking) ================= */
let opener = null;
function openSheet() {
  if (status() !== 'ok') return;
  opener = document.activeElement;
  const t = curType(), bn = t.beds.find(b => b[0] === state.bed)[1], roomNo = freeRoomNo(state.type);
  $('#sheetIn').innerHTML = `<button type="button" class="xbtn" id="sx" aria-label="Close">×</button>
  <p class="eyebrow">Reserve</p><h2 id="shT">${esc(t.name)} · Room ${esc(roomNo)}</h2>
  <p class="sub">${esc(bn)} · ${nights()} night${nights() > 1 ? 's' : ''} · ${state.cin} to ${state.cout} · ${state.guests} guest${state.guests > 1 ? 's' : ''}</p>
  <div class="opts">${Object.entries(ADDONS).map(([k, v]) => `<label class="opt"><input type="checkbox" data-a="${k}" ${state.add[k] ? 'checked' : ''}><span>${esc(v[0])}</span><em>${inr(v[1])} ${esc(v[2])}</em></label>`).join('')}</div>
  <div class="lines" id="lines"></div>
  <form id="bk" novalidate>
    <label class="fld">Full name<input id="fn" autocomplete="name" aria-describedby="e1"></label><p class="err" id="e1"></p>
    <label class="fld">Mobile number<input id="fp" inputmode="tel" autocomplete="tel" placeholder="10-digit number" aria-describedby="e2"></label><p class="err" id="e2"></p>
    <button class="cta" style="width:100%" type="submit">Send request (preview)</button>
  </form>
  <p class="fine">Pitch preview only. Nothing is sent, no payment is taken and no room is held. In the live version your request goes to the hotel, and the hotel will confirm it.${TBC ? ` All prices, taxes and add-ons here are placeholders, ${esc(TBC)}.` : ''}</p>`;
  $('#sheet').hidden = false; calcLines(); const h = $('#shT'); h.setAttribute('tabindex', '-1'); h.focus();
  $('#sx').onclick = closeSheet;
  $$('#sheetIn [data-a]').forEach(i => i.addEventListener('change', () => { state.add[i.dataset.a] = i.checked; calcLines(); }));
  $('#bk').addEventListener('submit', e => {
    e.preventDefault(); const nm = $('#fn').value.trim(), ph = $('#fp').value.replace(/[\s-]|^\+91/g, ''); let bad = 0;
    $('#e1').textContent = nm.length < 2 ? (bad = 1, 'Please enter your name.') : '';
    $('#e2').textContent = /^[6-9]\d{9}$/.test(ph) ? '' : (bad = 1, 'Enter a valid 10-digit Indian mobile number.');
    if (bad) return;
    const ref = (HOTEL.refPrefix || 'WV') + '-' + hs(nm + ph + Date.now()).toString(36).toUpperCase().slice(0, 5);
    $('#sheetIn').innerHTML = `<button type="button" class="xbtn" id="sx2" aria-label="Close">×</button><div class="done"><p class="eyebrow">Request preview</p><h2 id="shT" tabindex="-1">Request ready, ${esc(nm.split(' ')[0])}.</h2><div class="ref">${ref}</div><p class="sub">${esc(t.name)} · Room ${esc(roomNo)} · ${esc(bn)}<br>${state.cin} to ${state.cout} · Total ${inr(quote().total)}${TBC ? ' (placeholder)' : ''}</p><p class="fine">This is a preview, so nothing has been sent. In the live version this request goes to the hotel, and the hotel will confirm it. It is not a confirmed booking until they do.</p><p style="margin-top:14px"><button type="button" class="cta" id="cp">Copy reference</button></p></div>`;
    $('#shT').focus(); $('#sx2').onclick = closeSheet;
    $('#cp').onclick = () => { (navigator.clipboard ? navigator.clipboard.writeText(ref) : Promise.reject()).then(() => toast('Reference copied'), () => toast('Reference: ' + ref)); };
  });
}
function calcLines() { const q = quote(), t = curType(), n = nights(); $('#lines').innerHTML = `<div><span>${inr(t.rate)} × ${n} night${n > 1 ? 's' : ''}</span><span>${inr(q.room)}</span></div><div><span>GST ${t.rate > 7500 ? '18' : '12'}% (sample rate)</span><span>${inr(q.gst)}</span></div>` + q.add.map(a => `<div><span>${esc(a[0])}</span><span>${inr(a[1])}</span></div>`).join('') + `<div class="t"><span>Total</span><span>${inr(q.total)}</span></div>`; }
function closeSheet() { $('#sheet').hidden = true; if (opener && opener.focus) opener.focus(); renderPrice(); }
$('#reserve').addEventListener('click', openSheet);
$('#sheet').addEventListener('click', e => { if (e.target.id === 'sheet') closeSheet(); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && app.dataset.mode === 'resort' && resortFocus) { focusResort(null); refocusRes('#resBuildings button'); return; }
  if (e.key === 'Escape') { if (!$('#sheet').hidden) closeSheet(); else if (!panel.hidden) { setPanel(false); $('#panelBtn').focus(); } }
  if (e.key === 'Tab' && !$('#sheet').hidden) {
    const f = $$('#sheetIn button,#sheetIn input').filter(x => !x.disabled); if (!f.length) return;
    const a = f[0], z = f[f.length - 1];
    if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
  }
});

/* ================= live layer: availability (js/availability.js), weather and live view (js/live.js) ================= */
let avail = null, availErr = false;
const AV_TXT = { free: 'Free', booked: 'Booked', unknown: 'Not published', pending: 'Choose dates' };
const roomsOfType = type => ROOMS.filter(r => r.type === type);
function statusNo(no) { return datesOk() ? roomStatus(avail, no, state.cin, state.cout) : 'pending'; }
function freeRoomNo(type) {
  const preferred = type === state.type && ROOMS.find(r => r.no === state.roomNo && r.type === type && statusNo(r.no) === 'free');
  const f = preferred || roomsOfType(type).find(r => statusNo(r.no) === 'free');
  return f ? f.no : null;
}
function statusMap() { const m = {}; ROOMS.forEach(r => { m[r.no] = statusNo(r.no); }); return m; }
function avText() {
  if (availErr) return 'Availability could not be loaded right now. Reserve is paused.';
  if (!avail) return 'Checking availability…';
  const stale = isStale(avail.updated) ? ' · may be out of date, please check with the hotel' : '';
  return `Availability last updated ${fmtUpdated(avail.updated)}${avail.sample ? ' · sample data for this preview, not live' : ''}${stale}`;
}
function renderAvail() {
  $('#avList').innerHTML = roomsOfType(state.type).map(r => {
    const st = statusNo(r.no);
    return `<li class="${st}"><span class="dot ${st}" aria-hidden="true"></span><span>Room ${esc(r.no)}</span><em>${AV_TXT[st]}</em></li>`;
  }).join('');
  $('#avAsOf').textContent = avText();
  $('#resAsOf').textContent = avText();
  if (resort) resort.setStatus(statusMap());
  renderPrice();
}
async function refreshAvail(force = false) {
  try { avail = await loadAvailability(AVAIL_FILE, { force }); availErr = false; }
  catch (err) { console.warn('[availability] could not load', err); avail = null; availErr = true; }
  renderAvail();
}
function startWeather() {
  const el = $('#wx');
  if (!WEATHER) return;
  el.hidden = false; el.textContent = 'Checking the weather…';
  loadWeather(WEATHER)
    .then(d => { el.innerHTML = esc(weatherLine(WEATHER.name, d)) + '<small>Weather by Open-Meteo.com</small>'; })
    .catch(err => { console.info('[weather] unavailable, showing fallback', err); el.textContent = 'Live weather is unavailable right now.'; });
}
initLive({ url: LIVE_VIEW, btn: $('#liveBtn'), dlg: $('#liveDlg'), video: $('#liveVid'), msg: $('#liveMsg'), closeBtn: $('#liveX') });
addEventListener('load', () => idle(() => { startWeather(); refreshAvail(); }));
setInterval(() => refreshAvail(true), 5 * 60e3);

window.__app = { state, setPanel, quote, status, refreshAvail, statusNo, freeRoomNo };
