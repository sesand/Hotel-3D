# Western Valley Resorts 3D model brief

Create a lightweight, model-ready GLB for the resort preview. Use generic placeholder geometry until owner-approved plans and photos are available; do not imply unverified details are real.

## Object names and hierarchy

- `Level_1` and `Level_2` are the two levels of the main block.
- `Villa_1` through `Villa_n` are separate wooden villas.
- Name each room node `Room_<room number>` and parent it directly or indirectly to its level or villa. Examples: `Room_101`, `Room_204`, `Room_V1`.
- Preserve these names exactly; the viewer uses them to connect the model to room selection and availability.
- Current placeholder mapping preserves room IDs: `101`–`105` are under `Level_1`; `201`–`204` and `301`–`304` are temporarily under `Level_2`. Confirm the actual mapping before replacing the placeholder configuration.

## Scale and delivery

- Origin: ground level at the centre of the main building.
- Units: metres; Y axis points up.
- Delivery: GLB, Draco-compressed, under 10 MB and below 150,000 triangles.
- Keep materials and textures embedded in the GLB. Use efficient, mobile-friendly texture sizes.
- The procedural model remains the fallback until `assets/model/western-valley.glb` is added and `RESORT.modelEnabled` is set to `true`.

## Camera presets

Leave clear sightlines for these preset views:

1. **Arrival** — overall approach and main block, with villas visible.
2. **Tea-estate side** — the resort viewed from the tea-estate side.
3. **Villa row** — the separate wooden villas visible together.

The viewer's camera presets are configurable in `js/hotel.config.js` under `RESORT.views`.

## Lighting

The viewer uses a procedural sky by default. An optional CC0 equirectangular HDRI may be added at `assets/hdri/sky.hdr`; record its source and license in `README.md`, then set `RESORT.hdriEnabled` to `true`.
