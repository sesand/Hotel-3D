/* =====================================================================
   360° tour (Photo Sphere Viewer v5). Loaded lazily by app.js when the visitor presses "Start the tour".
   All libraries are vendored in js/vendor (no CDN), see js/vendor/LICENSES.txt.
   Scenes, links and hotspots come from js/hotel.config.js.
   ===================================================================== */
import { Viewer } from '@photo-sphere-viewer/core';
import { MarkersPlugin } from '@photo-sphere-viewer/markers-plugin';
import { VirtualTourPlugin } from '@photo-sphere-viewer/virtual-tour-plugin';
import { GyroscopePlugin } from '@photo-sphere-viewer/gyroscope-plugin';
import { AutorotatePlugin } from '@photo-sphere-viewer/autorotate-plugin';
import { MapPlugin } from '@photo-sphere-viewer/map-plugin';

const { HOTEL, MEDIA, TOUR, SCENES } = window.HOTEL_CONFIG;
const TBC = HOTEL.tbc || '';
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const byId = Object.fromEntries(SCENES.map(s => [s.id, s]));
const D = n => `${n}deg`;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ARROW_SVG = '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" focusable="false"><path d="M12 4l7 8h-4.5v8h-5v-8H5z" fill="currentColor"/></svg>';

/* state of the scene being viewed. Night / bed variants are swapped on the current scene only. */
const cur = { scene: null, night: false, bed: null, shown: null };
const listeners = new Set();
let userTouched = false, autoTimer = 0;

/* which panorama file to show for a scene right now */
function fileFor(scene, sameScene) {
  if (sameScene && cur.night && scene.night) return scene.night;
  return (scene.bedFiles && cur.bed && scene.bedFiles[cur.bed]) || scene.file;
}

function infoMarker(scene, i) {
  const line = `${i.text}${TBC ? ` (${TBC})` : ''}`;
  return {
    id: `${scene.id}:${i.id}`,
    position: { yaw: D(i.yaw), pitch: D(i.pitch ?? 0) },
    html: `<button type="button" class="info-pin" data-marker="${esc(scene.id + ':' + i.id)}" aria-label="${esc(i.title)}: ${esc(line)}"><span aria-hidden="true">i</span></button>`,
    size: { width: 34, height: 34 },
    anchor: 'center center',
    tooltip: { content: `<b>${esc(i.title)}</b><br>${esc(i.text)}${TBC ? `<br><em>${esc(TBC)}</em>` : ''}`, trigger: 'click', position: 'top center' },
    listContent: `${esc(i.title)}: ${esc(i.text)}`
  };
}

function arrowElement(link) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'tour-arrow';
  b.setAttribute('aria-label', `Walk to ${link.name}`);
  b._link = link;
  b.innerHTML = `${ARROW_SVG}<span class="tour-arrow-label">${esc(link.name)}</span>`;
  return b;
}

function buildNodes() {
  return SCENES.map(s => ({
    id: s.id,
    panorama: s.file,
    name: s.title,
    caption: s.title,
    thumbnail: s.thumb,
    links: (s.links || []).map(l => ({ nodeId: l.to, name: byId[l.to].title, position: { yaw: D(l.yaw), pitch: D(l.pitch ?? TOUR.arrowPitch) }, data: l })),
    markers: (s.info || []).map(i => infoMarker(s, i)),
    map: MEDIA.map && MEDIA.map.image && s.map ? { x: s.map.x, y: s.map.y, tooltip: s.title } : false
  }));
}

export async function createTour(container, blurEl) {
  const hasMap = !!(MEDIA.map && MEDIA.map.image);
  const thumbOf = {};
  SCENES.forEach(s => [s.file, s.night, ...Object.values(s.bedFiles || {})].filter(Boolean).forEach(f => { if (s.thumb) thumbOf[new URL(f, location.href).href] = s.thumb; }));

  const plugins = [
    [MarkersPlugin, {}],
    [GyroscopePlugin, { touchmove: true, absolutePosition: false, moveMode: 'smooth' }],
    [AutorotatePlugin, { autostartDelay: null, autostartOnIdle: false, autorotateSpeed: TOUR.autorotateSpeed }]
  ];
  if (hasMap) {
    plugins.push([MapPlugin, {
      center: MEDIA.map.center, shape: 'square', size: '190px', position: ['left', 'bottom'], static: true, defaultZoom: 18, minZoom: 10,
      minimizeOnHotspotClick: false, buttons: { north: false, reset: false },
      spotStyle: { size: 16, color: '#f4c95d', borderSize: 2, borderColor: '#1a1405', hoverSize: 20, hoverBorderSize: 3, hoverBorderColor: '#ffffff' },
      coneColor: '#f4c95d'
    }]);
  }
  plugins.push([VirtualTourPlugin, {
    dataMode: 'client', positionMode: 'manual', renderMode: '2d',
    nodes: buildNodes(), startNodeId: TOUR.start, preload: true, linksOnCompass: false,
    arrowStyle: { element: arrowElement, size: { width: 64, height: 64 } },
    ...(hasMap ? { map: { imageUrl: MEDIA.map.image, recenter: true } } : {}),
    transitionOptions: (toNode, fromNode, fromLink) => {
      const sc = byId[toNode.id];
      const same = !!cur.scene && cur.scene.id === toNode.id;
      toNode.panorama = cur.shown = fileFor(sc, same);   /* pick day / night / bed file before it loads */
      const arrive = (fromLink && fromLink.data && fromLink.data.arrive) || sc.start || { yaw: 0, pitch: 0 };
      return { showLoader: true, effect: RM ? 'none' : 'fade', speed: '20rpm', rotation: !RM, rotateTo: { yaw: D(arrive.yaw ?? 0), pitch: D(arrive.pitch ?? 0) } };
    }
  }]);

  const viewer = new Viewer({
    container,
    loadingTxt: 'Loading…',
    defaultZoomLvl: TOUR.zoom.start,
    minFov: TOUR.zoom.min, maxFov: TOUR.zoom.max,
    mousewheelCtrlKey: false, touchmoveTwoFingers: false, moveInertia: !RM,
    navbar: ['autorotate', 'zoom', 'move', 'markers', 'gyroscope', 'fullscreen', 'caption'],
    keyboard: 'always',
    keyboardActions: { ArrowUp: 'ROTATE_UP', ArrowDown: 'ROTATE_DOWN', ArrowLeft: 'ROTATE_LEFT', ArrowRight: 'ROTATE_RIGHT', PageUp: 'ZOOM_IN', PageDown: 'ZOOM_OUT', '+': 'ZOOM_IN', '=': 'ZOOM_IN', '-': 'ZOOM_OUT', '_': 'ZOOM_OUT' },
    plugins
  });
  const vt = viewer.getPlugin(VirtualTourPlugin);
  const auto = viewer.getPlugin(AutorotatePlugin);

  /* The viewer reacts to pointer clicks only. A keyboard press on a real <button> produces a click with detail 0, so handle that here. */
  container.addEventListener('click', e => {
    if (e.detail !== 0 || !e.target.closest) return;
    const arrow = e.target.closest('.tour-arrow');
    if (arrow && arrow._link) { e.preventDefault(); vt.setCurrentNode(arrow._link.nodeId, null, arrow._link); return; }
    const pin = e.target.closest('.info-pin');
    if (pin) { e.preventDefault(); viewer.getPlugin(MarkersPlugin).showMarkerTooltip(pin.dataset.marker); }
  });

  /* ---- first touch stops the gentle autorotate for good ---- */
  const touched = () => { if (!userTouched) { userTouched = true; clearTimeout(autoTimer); auto.stop(); } };
  ['pointerdown', 'wheel', 'touchstart', 'keydown'].forEach(t => container.addEventListener(t, touched, { capture: true, passive: true }));
  const scheduleAuto = () => {
    clearTimeout(autoTimer);
    if (RM || userTouched) return;
    autoTimer = setTimeout(() => { if (!userTouched) auto.start(); }, TOUR.autorotateDelay);
  };

  /* ---- keyboard: arrows rotate and +/- zoom, except while typing in the panel or booking sheet ---- */
  const guard = () => {
    const t = document.activeElement;
    const typing = t && t !== document.body && (t.matches('input,select,textarea,[contenteditable]') || t.closest('#panel,#sheet'));
    typing ? viewer.stopKeyboardControl() : viewer.startKeyboardControl();
  };
  document.addEventListener('focusin', guard);
  document.addEventListener('focusout', () => setTimeout(guard, 0));

  /* ---- double-click zooms in, and cycles back to the start zoom ---- */
  viewer.addEventListener('dblclick', () => { const z = viewer.getZoomLevel(); viewer.zoom(z >= 85 ? TOUR.zoom.start : Math.min(100, z + 30)); });

  /* ---- blurred preview while a panorama loads ---- */
  let blurT = 0;
  const blurOff = () => { clearTimeout(blurT); blurEl && blurEl.classList.remove('on'); };
  viewer.addEventListener('panorama-load', e => {
    clearTimeout(blurT);
    const th = thumbOf[new URL(e.panorama, location.href).href];
    if (blurEl && th) blurT = setTimeout(() => { blurEl.style.backgroundImage = `url("${th}")`; blurEl.classList.add('on'); }, 120);
  });
  viewer.addEventListener('panorama-loaded', blurOff);
  viewer.addEventListener('panorama-error', blurOff);

  /* ---- scene changes ---- */
  let firstResolve; const ready = new Promise(r => { firstResolve = r; });
  const emit = () => listeners.forEach(cb => cb({ scene: cur.scene, night: cur.night, hasNight: !!(cur.scene && cur.scene.night) }));
  vt.addEventListener('node-changed', e => {
    const changed = !cur.scene || cur.scene.id !== e.node.id;
    cur.scene = byId[e.node.id];
    if (changed) cur.night = false;
    blurOff(); scheduleAuto(); emit(); firstResolve(true);
  });

  /* ---- public api ---- */
  const reload = () => vt.setCurrentNode(cur.scene.id, {
    forceUpdate: true, effect: RM ? 'none' : 'fade', rotation: false, showLoader: false,
    rotateTo: viewer.getPosition(), zoomTo: viewer.getZoomLevel()
  });
  const api = {
    viewer, ready,
    current: () => cur.scene,
    onChange: cb => { listeners.add(cb); return () => listeners.delete(cb); },
    /* go to a scene (optionally choosing the bed first, so the right panorama loads once) */
    async goto(id, opts = {}) {
      if (!byId[id]) return;
      if (opts.bed) cur.bed = opts.bed;
      if (cur.scene && cur.scene.id === id) {
        if (fileFor(byId[id], true) !== cur.shown) await reload();
        else if (opts.rotate !== false) viewer.animate({ yaw: D(byId[id].start?.yaw ?? 0), pitch: D(byId[id].start?.pitch ?? 0), speed: '30rpm' });
        return;
      }
      await vt.setCurrentNode(id);
    },
    /* remember the bed choice; reload the panorama only if this scene has a picture for it */
    async setBed(bed) {
      const before = cur.scene ? fileFor(cur.scene, true) : null;
      cur.bed = bed;
      if (cur.scene && fileFor(cur.scene, true) !== before) await reload();
    },
    async setNight(on) {
      if (!cur.scene || !cur.scene.night || cur.night === !!on) return;
      cur.night = !!on;
      await reload();
    },
    sceneForType: type => SCENES.find(s => s.room && s.room.type === type)
  };

  /* ---- image size check: warn above MEDIA.maxImageMB (use ?check=1 to see a notice, ?maxmb=N to test) ---- */
  api.checkSizes = async () => {
    const q = new URLSearchParams(location.search), limitMB = +q.get('maxmb') || MEDIA.maxImageMB || 4;
    const files = [...new Set(SCENES.flatMap(s => [s.file, s.night, ...Object.values(s.bedFiles || {})]).filter(Boolean))];
    const big = [];
    await Promise.all(files.map(async f => {
      try {
        const r = await fetch(f, { method: 'HEAD' });
        const n = +r.headers.get('content-length');
        if (n > limitMB * 1048576) big.push({ file: f, mb: +(n / 1048576).toFixed(2) });
      } catch (_) { /* offline or blocked: ignore */ }
    }));
    api.sizeWarnings = big;
    big.forEach(b => console.warn(`[tour] ${b.file} is ${b.mb} MB, over the ${limitMB} MB limit. Compress it (about 4096x2048, JPEG quality 80) so it loads fast on phones.`));
    return big;
  };

  /* the viewer builds its own controls from plain divs: give them button semantics and names */
  const patchA11y = () => {
    container.querySelectorAll('.psv-button:not([role]),.psv-map__button:not([role])').forEach(b => {
      if (b.classList.contains('psv-caption')) { b.setAttribute('role', 'status'); return; }
      if (b.classList.contains('psv-zoom-range')) { b.setAttribute('role', 'presentation'); b.setAttribute('aria-hidden', 'true'); return; }
      b.setAttribute('role', 'button');
      if (!b.hasAttribute('tabindex')) b.tabIndex = 0;
      const ti = b.getAttribute('title'); if (ti && !b.getAttribute('aria-label')) b.setAttribute('aria-label', ti);
      if (b.classList.contains('psv-map__button')) b.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); b.click(); } });
    });
  };
  new MutationObserver(patchA11y).observe(container, { childList: true, subtree: true });
  patchA11y();

  window.__tour = api;
  guard();
  return api;
}
