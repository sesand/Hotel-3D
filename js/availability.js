/* =====================================================================
   THE ONE PLACE availability is read.
   Today it reads js/availability.json, which staff edit (see README, "Availability file").
   To connect a real booking system later, change ONLY readAvailability() below so it fetches
   from that system and returns the same shape. Every other part of the site calls the
   functions exported here, so nothing else needs to change.

   Shape returned by readAvailability():
     { updated: ISO time string or null, sample: boolean, rooms: { [roomNo]: { blocked: [[startISO, endISO], ...] } } }
   Blocked ranges: the nights from start up to, but not including, end are booked.
   The check-out day is free, so a stay from 21 to 23 Dec overlaps a block of 22 to 24 Dec but not one of 23 to 25 Dec.
   A room that is not listed in the file is "unknown", not free, and cannot be reserved.
   ===================================================================== */

const CACHE_MS = 5 * 60e3;
let cache = null, cacheAt = 0;

/* ---- the only network read ---- */
async function readAvailability(file) {
  const r = await fetch(file, { cache: 'no-cache' });
  if (!r.ok) throw new Error(`availability file returned ${r.status}`);
  const j = await r.json();
  return { updated: j.updated || null, sample: !!j.sample, rooms: j.rooms || {} };
}

/* cached for a few minutes, so changing dates does not re-fetch */
export async function loadAvailability(file, { force = false } = {}) {
  if (!force && cache && Date.now() - cacheAt < CACHE_MS) return cache;
  cache = await readAvailability(file);
  cacheAt = Date.now();
  return cache;
}

/* 'free' | 'booked' | 'unknown'. Pure function of the data and the dates; no network. */
export function roomStatus(av, roomNo, cin, cout) {
  if (!av) return 'unknown';
  const r = av.rooms[roomNo];
  if (!r || !Array.isArray(r.blocked)) return 'unknown';
  return r.blocked.some(([a, b]) => cin < b && cout > a) ? 'booked' : 'free';
}

/* Last updated, in Indian time, e.g. "7 Dec 2026, 09:00 IST". */
export function fmtUpdated(iso) {
  const d = iso ? new Date(iso) : null;
  if (!d || Number.isNaN(d.getTime())) return 'time not stated';
  return d.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) + ' IST';
}

/* true when the file says it was updated more than 36 hours ago */
export function isStale(iso) {
  const t = iso ? Date.parse(iso) : NaN;
  return Number.isNaN(t) || Date.now() - t > 36 * 3600e3;
}
