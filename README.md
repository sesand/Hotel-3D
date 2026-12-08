# Seven Pines Grand (fictional hotel demo)

Fictional seven-floor hotel demo in Ooty. Room cards use online stock photos; room panoramas are labeled placeholders. Rates, availability, and booking flow are sample-only. Nothing is sent to a hotel.

1. Open the folder in Claude Code: `cd htl && claude`.
2. In a second terminal: `npx serve .` and open the address it prints. Refresh after each change.
3. Paste prompts from `PROMPTS.md` one at a time.
4. Create images and video from `ASSETS_NEEDED.md`, save them in `assets/`, then run prompt 2.
5. To publish: it is a plain static folder. Upload to Vercel, Netlify, Cloudflare Pages or Hostinger. The preview is marked noindex and `robots.txt` disallows crawlers, but that does not make it private. Share the link only with the hotel.

## What it is
A hotel exploration demo: 3D grounds with trees and a pool, seven selectable floors, sample room availability, room-type photo previews, and a sample 360° tour. Availability is static sample data and the booking form does not submit a reservation.

## Your own media
- `assets/hero/exterior.mp4`: local fallback if the online Pexels demo video is unavailable
- `assets/360/<scene>.jpg`: equirectangular panoramas, 2:1, under 4 MB
- `assets/360/thumbs/<scene>.jpg`: tiny 2:1 previews. `assets/360/map.png`: site plan
Then list scenes in `js/hotel.config.js`. The files currently in `assets/` are generated placeholders, not real photos.

## Notes
- Static site, no build step. Photo Sphere Viewer and three.js are vendored in `js/vendor/`, so it works when uploaded as-is.
- Three.js r185 addons (OrbitControls, GLTFLoader, DRACOLoader, HDRLoader and their helpers) are vendored under `js/vendor/three/addons/` and mapped in `index.html`.
- Do not upload: `PROMPTS.md`, `CLAUDE.md`, `ASSETS_NEEDED.md` (harmless but internal notes).

## 3D resort model
- The hotel explorer uses a procedural Three.js model with seven separable floor sections and landscaped grounds. A property-specific GLB can replace it later.
- `RESORT.buildings` in `js/hotel.config.js` defines seven floors and four sample rooms on each floor (28 total).
- The future GLB must use `Level_1`, `Level_2`, `Villa_1`…`Villa_n`, and `Room_<room number>` names. See [MODEL_BRIEF.md](./MODEL_BRIEF.md).
- Hover highlights a level or villa; selecting it isolates the unit and moves the camera to it. Explode is an optional toggle for the main block, off by default.
- The resort camera has Arrival, Tea-estate side and Villa row presets. Keep the GLB under 10 MB after Draco compression and below 150,000 triangles.
- Record the source and license in this README before adding a CC0 HDRI to `assets/hdri/sky.hdr`.

## Availability file (for hotel staff)
Sample room availability is read from `js/availability.json`. The room IDs are 101–104, 201–204, through 701–704. These are fictional demo IDs, not real hotel inventory.

1. **`updated`**: the date and time you last changed the file, for example `"2026-12-07T09:00:00+05:30"`. Guests see this as "Availability last updated".
2. **`sample`**: `true` means the file is example data. Guests then see "sample data for this preview, not live". Set it to `false` only when the file holds the hotel's real bookings.
3. **`rooms`**: one entry per room number. The room numbers are `101`–`105`, `201`–`204`, `301`–`304` and `V1`–`V3`. Each room has a `blocked` list of booked stays, written as `["check-in date", "check-out date"]`.
   - Dates are `YYYY-MM-DD`.
   - The nights from check-in up to, but not including, check-out are booked. The check-out day is free.
   - Example: `["2026-12-20", "2026-12-24"]` books the nights of 20, 21, 22 and 23 December. A guest checking out on 20 December or checking in on 24 December is not affected.
   - Add one entry per stay, for example `"blocked": [["2026-12-20", "2026-12-24"], ["2026-12-28", "2026-12-30"]]`.
   - Leave `"blocked": []` for a room with no bookings.
4. A room that is missing from the file shows as "Not published" and cannot be reserved. Add every room, even if it has no bookings.

The guest site reads the file again every 5 minutes. If the file cannot be loaded, reservations are paused and the guest sees a message. This file is a stand-in. When the hotel's booking system is connected, the developer replaces one function in `js/availability.js`, and this file is no longer needed.

## Live layer (weather, live view)
- **Weather:** Ooty weather comes from Open-Meteo (free, no key). The site sends only the Ooty coordinates. If the request fails, the guest sees "Live weather is unavailable right now."
- **Live view:** set `LIVE_VIEW` in `js/hotel.config.js` to the HLS (`.m3u8`) address of a **public outdoor camera**. Leave it as `''` to hide the button. Never use a camera inside a room.
