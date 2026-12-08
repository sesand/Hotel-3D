# Images and video to create (Gemini) — send them to Claude or drop them into /assets

IMPORTANT. This is a pitch preview for Western Valley Resorts (not yet approved by the hotel). AI-generated rooms are fine for the pitch
if every one is labelled "illustrative". For a LIVE hotel, show only the REAL rooms. A guest who books an AI room that does not exist will complain and ask for refunds.
Best free option for the real thing: a phone panorama (iPhone/Android "Panorama" mode, hold the phone upright, stand in the doorway, 2-3 tries).
Use the Gemini images below as the stand-in until the owner approves photos or we shoot our own.

DO NOT use photos, screenshots or descriptions from booking sites (or upload them to Gemini as reference) without the owner's written permission.

Where files go and what they are called. The scenes are listed in js/hotel.config.js (id, file, thumb, links), so any new file must also be added there.

| File | What | Format |
|---|---|---|
| assets/hero/exterior.mp4 | Exterior video behind the opening screen | 16:9, 6-10 s, H.264 MP4, under 8 MB, no audio needed |
| assets/360/entrance.jpg | Entrance and reception | equirectangular 2:1, e.g. 4096x2048, under 4 MB |
| assets/360/garden.jpg | Tea-rows terrace (hub scene) | same |
| assets/360/garden-night.jpg (optional) | Same view at night: shows the Day/Night switch | same camera position as garden.jpg |
| assets/360/villa.jpg | Wooden Villa bedroom | same |
| assets/360/executive.jpg | Executive Room bedroom | same |
| assets/360/executive-twin.jpg (optional) | Executive Room with twin beds | same camera and room as executive.jpg |
| assets/360/superior.jpg | Superior Room bedroom | same |
| assets/360/double.jpg | Double Room bedroom | same |
| assets/360/thumbs/<scene>.jpg | Tiny blurred preview of each scene | 256x128 |
| assets/360/map.png | Site plan for the small map | about 1000x600 |
| assets/360video/*.mp4 (optional) | 360 video clips | not wired yet |

Panoramas must be true equirectangular (2:1). A phone "Photo Sphere" or a 360 camera gives this. Plain wide panoramas will look stretched.
The files in assets/ now are generated test placeholders, not photos. Keep every AI image marked "illustrative".

Minimum to start: exterior.mp4 + the 6 scene panoramas + thumbs + map.

## Style rules (paste at the start of every Gemini prompt so everything matches)
"Illustrative hospitality image, natural light plus warm lamps, a hillside tea-estate resort with wooden villas in the Nilgiris, near Ooty, India.
Warm timber walls and floors, ivory and dark green soft furnishings, brass lamps, a large glass door to a veranda over rolling green tea rows and misty hills.
Eye-level camera, straight vertical lines, no people, no text, no logos, no watermark, no distortion. Generic design only, not a copy of any real hotel."

## Panorama images (use Gemini image generation)
Ask for "a full 360° equirectangular panorama, 2:1" and check the result; image models often return flat images that do not wrap. A real 360 capture is the reliable route.
1. Wooden Villa: "[Style rules] Equirectangular 360° panorama, 2:1, of of the inside of a freestanding wooden villa bedroom, about 55 square metres, taken from the corner by the entrance.
   A double bed with white linen and a dark green throw, timber ceiling beams, two bedside lamps, a sitting corner, a wide glass door onto a veranda facing tea rows
   and misty hills at golden hour, and an open bathroom doorway at the far right."
2. Executive Room: "[Style rules] Equirectangular 360° panorama, 2:1, of of an executive hotel bedroom, about 36 square metres, a double bed, a work desk, a small sofa,
   a large window over the tea-covered hillside, a TV wall on the left, bathroom door on the right."
   Optional twin version: upload that image and say "Edit this image. Keep the room, camera angle, lighting and everything else identical. Replace the double bed with two single beds
   with a bedside table between them."
3. Superior Room: "[Style rules] Equirectangular 360° panorama, 2:1, of of a superior hotel bedroom, about 30 square metres, a double bed, timber panelling, a window with a garden and hill view, bathroom door on the right."
4. Double Room: "[Style rules] Equirectangular 360° panorama, 2:1, of of a compact double hotel bedroom, about 24 square metres, a double bed, simple timber furniture, a window with a hillside view, bathroom door on the right."

All sizes in these prompts are placeholders, to be confirmed with the hotel.

Tips: generate 2-3 versions and keep the best; left and right edges must match (the seam). Save as JPG, 4096 px wide, under 4 MB.

## Hero video (use Gemini Veo / video generation)
"[Style rules, but exterior] Cinematic drone-style shot, 8 seconds, slow forward move toward a two-level hillside resort of wooden villas and rooms stepping down a slope,
warm lit windows, a small covered terrace, at dusk with purple-orange sky, misty Nilgiri hills behind, tea rows in front, light mist drifting.
Smooth, steady, no people, no text, no logo. Seamless loop if possible. 16:9."
If the video is long or heavy, ask Claude Code: "compress assets/hero/exterior.mp4 to under 8 MB with ffmpeg (H.264, 1280 px wide, no audio)".

## What I need from you to continue
Send me the files (or the folder). Until the owner approves, keep the name Western Valley Resorts (pitch preview) and the "not yet approved by the hotel" label.
