# Prompts for Claude Code

Paste one at a time. Start Claude Code inside this folder so it reads CLAUDE.md first.

## 0. Orientation (run once)
Read CLAUDE.md, js/hotel.config.js and js/app.js. Start a static server, open the site, and walk the full flow
(Explore the hotel, floor 4, Step inside, change bed, Reserve). Tell me what works, what looks rough, and any console errors.
Do not change anything yet.

## 1. Turn the sample into one real hotel
Replace the fictional hotel with this real one. Edit only js/hotel.config.js (and index.html text if needed).
Hotel: [name], [town]. Floors: [number]. Rooms per floor with room numbers and type: [list].
Room types with size in m2, sleeps, bed options, base rate in INR: [list]. Extra charge per floor above floor 2: [amount or none].
Add-ons and prices: [list]. Amenities included free vs paid: [list]. Keep the "Demo only" wording until I say the booking is live.

## 2. Use my real photos and hero video
I added files in assets/. Hero video: assets/hero/hero.mp4. Room photos: [list file names and which room type and bed each is for].
Wire them in MEDIA in js/hotel.config.js. Open each photo, look at it, and place the pins (bed, view, bathroom, TV, tea and water) at the
right fx/fy positions with accurate one-line descriptions based only on what is visible. Check the look-around feels smooth on 1440 px and 390 px,
that the seam where the photo wraps is not jarring (suggest a fix if it is), and that the day/dusk/night switch still looks acceptable on photos.

## 3. Match the brand
Brand: [colors in hex], logo at assets/logo.[png/svg], heading font [name], tone [warm / premium / budget-friendly].
Update css/style.css variables and the header/hero. Keep contrast readable (WCAG AA) and keep the layout.

## 4. Real booking requests (no integration yet)
Make "Confirm" send a booking request that the owner can act on, without any backend I have to run.
Option A: open a prefilled WhatsApp message to the hotel number [number] with room, dates, guests, add-ons, total and guest name/mobile.
Option B: also post to a Formspree or Google Apps Script endpoint [url] so every request is logged. 
Change the success text honestly: "Request sent. The hotel will confirm on WhatsApp within [time]." Never say "confirmed" until the owner confirms.

## 5. Real availability
Replace the fake availability formula with a simple manual calendar: a JSON file js/availability.json listing blocked dates per room number.
Show sold out when any night in the range is blocked. Add a short README section telling the owner how to edit it.
(Later: replace with the hotel's PMS or channel manager through a small API.)

## 6. Real building instead of the illustration
Replace the drawn building with a photo or illustration of the actual hotel exterior at assets/hero/exterior.jpg.
Keep the floor ladder and tag. Add `floorBands` to the config with each floor's top and bottom as fractions of the image height and its left/right extent,
and use them for hover, highlight, dimming and the fly-in zoom. Help me mark the bands by showing the image with grid lines.

## 7. Polish and launch checklist
Add SEO title/description and Open Graph tags, a favicon, lazy loading, image size limits (warn above 1.5 MB per photo), and a 404-safe fallback when media is missing.
Run a Lighthouse-style review (performance, accessibility) and fix the top issues. Then list what must be true before this goes live for a real guest
(real rates, real availability, payment or deposit method, cancellation policy, GST details, privacy note).
