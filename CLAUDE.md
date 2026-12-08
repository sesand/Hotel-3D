# Western Valley Resorts (pitch preview) — pick-your-villa-or-room hotel booking site (sample)

A static, no-build 360° virtual tour: the guest starts from an exterior video, walks through panoramic scenes (arrows), reads short info hotspots,
jumps around with a site map, picks a room type, bed and dates in a panel (jumps to that bedroom), sees price and extras, and sends a reservation request. Built to be sold to small hotels
as their own direct-booking site. This is a PITCH PREVIEW for Western Valley Resorts, Yellakhandi, Ooty (Nilgiris, Tamil Nadu).
It is illustrative and has NOT been approved by the hotel.

## Placeholders — read this first
- ALL rooms, room counts, room sizes, rates, add-on prices, amenities and view descriptions are PLACEHOLDERS, to be confirmed with the hotel.
- The UI says so (hotel.config.js `HOTEL.tbc`). Do not remove those notes until the hotel has confirmed the real data.
- No photos, text, descriptions or claims from booking sites (Booking.com, MakeMyTrip, Agoda, Google, etc.) may be used
  without the owner's written permission. Use only the illustrated scenes, AI images marked "illustrative", or our own shoot.
- Do not invent facts about the hotel. If a fact is not confirmed, label it "to be confirmed with the hotel".

## Run it
    npx serve .          # or: python -m http.server 8000
Open the address it prints and refresh after each edit. There is no bundler and no framework. Everything, including the viewer libraries, is served from this folder.

## Files
- `index.html`            page shell, import map, favicon, noindex meta, panel and booking-sheet markup
- `css/style.css`         all styling (dark UI, gold accent, mobile at max-width 820px) plus Photo Sphere Viewer overrides
- `js/hotel.config.js`    ONLY place for hotel data: name, room types and rates, scenes (file, title, start direction, links, info hotspots, map position, night file, bed files), media paths, placeholder wording
- `js/app.js`             shell: hero video, Start button, room panel, price, booking sheet. Lazy-loads `js/tour.js`
- `js/resort3d.js`        the 3D resort explorer (three.js, built from RESORT in hotel.config.js): hover and click levels, villas and rooms, opens a room in the 360 tour
- `js/tour.js`            the 360 viewer: Photo Sphere Viewer v5 with markers, virtual-tour, gyroscope, autorotate and map plugins; arrows, info pins, Day/Night, bed variants, preload, size warning
- `js/vendor/`            vendored libraries (Photo Sphere Viewer 5.15.1 + plugins, three.js), loaded through the import map in index.html. Licences in `js/vendor/LICENSES.txt`. No CDN needed
- `js/vendor/three/addons/` OrbitControls, GLTFLoader, DRACOLoader, HDRLoader and their helpers, matching Three.js r185
- `robots.txt`            blocks crawlers while this is a private pitch preview
- `assets/hero/exterior.mp4`   opening video (muted loop), loaded lazily. Missing file = still background
- `assets/360/*.jpg`      equirectangular panoramas, 2:1, under 4 MB each (the console warns above that; open `?check=1` for an on-screen notice)
- `assets/360/thumbs/*.jpg` tiny 2:1 previews shown blurred while a panorama loads
- `assets/360/map.png`     site plan for the small map
- `assets/360video/`      reserved for 360 video clips. NOT wired yet (needs the equirectangular-video-adapter plugin)

## The files in assets/ are generated TEST PLACEHOLDERS (a labelled grid), not photos of the hotel. Replace them with approved or self-shot panoramas.

## How it works
- Screens: `#app[data-mode=hero|tour]`. Hero = looping exterior video + "Start the tour". Tour = full-screen viewer, scene title bar, site map (bottom left), "Rooms & booking" panel.
- A scene in the config: `{id,title,file,thumb,night?,bedFiles?,room?:{type},start:{yaw,pitch},map:{x,y},links:[{to,yaw}],info:[{id,yaw,pitch,title,text}]}`. Links are walking arrows, info are one-line hotspots. Add a scene by adding an object; no code change.
- `room:{type}` marks the bedroom of a room type. The panel jumps there. `bedFiles` gives a bed its own panorama. `night` shows a Day/Night switch for that scene only.
- Controls: drag, wheel/pinch/double-click zoom, fullscreen, gyroscope (mobile), gentle autorotate until the first touch (off for reduced motion). Keyboard: arrows rotate, + and - zoom, Enter on a focused arrow or pin. Keys are ignored while typing in the panel or sheet.
- The map dots are drawn on a canvas, so they are not keyboard-reachable. The panel's "All scenes" list is the keyboard alternative.
- Booking: no availability is faked. The only checks are valid dates and party size vs room capacity. Reserve says "request sent, the hotel will confirm"; it is not a confirmed booking.

## The 3D resort
- Opened from "Explore the resort in 3D" on the hero or the "3D resort" button in the header. "360° tour" in the header goes back.
- The placeholder is generated from `RESORT.buildings` in hotel.config.js. The future GLB is `assets/model/western-valley.glb`; set `RESORT.modelEnabled` to `true` after adding it. The optional HDRI is `assets/hdri/sky.hdr`; set `RESORT.hdriEnabled` to `true` after adding it. The procedural sky is the default.
- Required GLB node names: `Level_1`, `Level_2`, `Villa_1`…`Villa_n`, with each room as a child named `Room_101`, `Room_102`, etc. (villa rooms use `Room_V1`, `Room_V2`, etc.). Each room node must be inside its matching level or villa node.
- Model origin is at ground level at the building centre; use metres and Y-up. Keep the model under 10 MB after Draco compression and below 150,000 triangles. Camera presets: Arrival, Tea-estate side, Villa row. See `MODEL_BRIEF.md`.
- The resort starts assembled. Hover highlights; clicking a level or villa isolates it and glides the camera. The Explode toggle only affects the main block.
- Every building and room is also a real button in the side list, so the view works without a mouse. The canvas is aria-hidden.
- Keep `antialias: false` on its renderer: with MSAA on, SwiftShader logs a "Blit feedback loop" warning when the tour is open too.

## Rules for any change
- Keep it a static site. No build step, no frameworks, no backend unless asked.
- Hotel facts (names, prices, room counts, amenities) go in `hotel.config.js`, never hard-coded elsewhere.
- Never use a real hotel's name, photos or claims unless the owner has approved them. Keep the preview labelled "Pitch preview · not yet approved by the hotel" in the header and on the hero, on every screen.
- Keep the preview private: `<meta name="robots" content="noindex,nofollow">` in index.html and `Disallow: /` in robots.txt. Do not remove them before the hotel approves going live.
- Never fake availability or a confirmed booking. Until real availability exists, Reserve only sends a request that the hotel confirms.
- Keep accessibility: hotspots, arrows and controls are real labelled buttons, focus is visible, Esc closes dialogs, respect `prefers-reduced-motion`.
- Keep mobile working at 390 px wide. Test desktop 1440 px and mobile 390 px after each change.
- Prices are INR. GST: 12% per room per night up to ₹7,500, 18% above (check current rules before going live).
- Do not add remote scripts or tracking without asking. (Google Fonts is the one existing external request.)

- Keep `.psv-container{overflow:clip}` and `#psv{z-index:1}` in style.css: without them focusing an off-screen element scrolls the viewer sideways and the viewer's map can sit above the room panel.
- No remote scripts: the libraries are vendored. To upgrade Photo Sphere Viewer, replace the files in `js/vendor/` and keep the import map in sync.

## Test after every change
Serve the folder, open it at 1440 px and 390 px wide: Start the tour → drag and zoom → walk an arrow → open an info pin → switch Day/Night in the garden → click a map dot → open Rooms & booking → pick a type and bed → set dates → Reserve → fill the form.
Check the browser console for errors. (Headless software-GL browsers print "GPU stall due to ReadPixels" notices; they are driver messages, not page errors.)

## Live layer
- Availability is read ONLY through `js/availability.js` (`loadAvailability`, `roomStatus`). To connect a booking API, change `readAvailability()` there and nothing else.
- Staff edit `js/availability.json` (see README). It is marked `"sample": true` until the hotel supplies real data.
- Weather: Open-Meteo, coordinates only, in `js/live.js`. It is the one extra external data request besides Google Fonts. It has a fallback.
- Live view: hls.js is vendored in `js/vendor/hls/` and loaded on click. The stream URL is `LIVE_VIEW` in hotel.config.js and must be a public outdoor camera only.
- Reserve stays disabled unless a room of the chosen type is Free for the dates. It is still a request, never a confirmed booking.
