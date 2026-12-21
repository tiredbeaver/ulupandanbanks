# Ulu Pandan Banks — optional neighbourhood context

## Open

Extract the complete ZIP, then open `Ulu_Pandan_Banks_Surroundings/index.html`
in a desktop browser with WebGL 2. If local-file access is restricted, run
`python start-local-server.py` from this folder and open the address it prints.
The model, all geometry and reference files work offline. The optional Lato web
font uses Google Fonts when online; an installed Lato or sans-serif fallback is
used offline. No font binaries, API keys or external 3D libraries are included.

## Show the neighbours

In the sidebar, open **Neighbouring projects** and enable **Show surrounding
projects**. It is **off on every fresh page load**. The checkbox adds/removes
both neighbouring estates and the intervening retained park as one context layer.
Use **Fit all projects** to frame the wider model. Wide-zoom clipping, fog and zoom limits adapt to narrow screens. No camera movement is forced
by the checkbox itself. **Reset** returns to the original Banks-only overview.

| Context | Residential massing | Core accent | Road-fronting carpark |
| --- | --- | --- | --- |
| Ulu Pandan Vista, west | 64A: 45 storeys; 65A: 34; 65B: 45 | Muted red | Block 61, five storeys, planted roof |
| Ulu Pandan Glades, east | 53A and 54A: stepped 34/43-storey wings | Green | Block 55, four storeys, planted roof |
| Retained park between Banks and Glades | Separate ground parcel, dense trees and an indicative natural stream | — | — |

The neighbours contain 23 traced residential wings covering 44 flat stacks.
Their underlying unit distributions reconcile to 890 Vista flats and 732 Glades
flats. These counts validate the supplied schedules; they do not add selectable
units to the viewer. Sky-terrace breaks follow levels 18 and 35 where applicable,
not Banks' levels 17 and 34. The 34-storey wings have roof gardens above them.

The contextual buildings have simplified dark glazing, light fins/frames, solid
side and corridor-facing walls, service/core masses, roof tanks, terrace decks
and roof planting. Ground paths, access drives, landscape planting and carparks
follow the site-plan composition. Vista's low commercial plinth is a schematic
mass. Canal extensions and road transitions complete the wider visual context.

## Interaction and viewpoint behaviour

- **Banks alone remains interactive.** Context labels are plain, non-clickable
  labels. Context geometry never provides a unit number or viewpoint target.
  Clicking a neighbour cannot select a Banks block behind it.
- **When shown, context is an obstruction.** It renders normally in Banks unit
  views and participates in ray occlusion. When hidden, it is neither rendered
  nor used as a picking obstruction. Enabling unit perspective does not silently
  turn the neighbours on.
- The context checkbox remains usable during a unit view. Switching it leaves the
  exact eye position, orientation and lens unchanged. The explicit visibility
  choice is retained on exiting the unit view.
- Banks isolation and height cuts leave the optional context at full height.
  The planting and amenity/carpark switches also affect corresponding context
  elements. Anatomy/height inspection colours remain limited to Banks; clay
  presentation applies to the scene.
- The existing single-unit hover labels, mobile advisory, compact HUD, combined
  location/level line, olive logo, Lato styling and PNG export are retained.

## Source and accuracy

The supplied `surrounding projects massing.pdf` is included unchanged as
`assets/plans/surrounding-projects-massing.pdf`. Its five pages are available in
**Source material → Context**. Pages 1–3 concern Vista; pages 4–5 concern Glades.

**Source-derived:** coloured residential footprint outlines, block/stack grouping,
storey limits, residential-level schedules, terrace breaks and carpark deck
counts. Raster footprints were simplified to remove pixel stair-steps. The new
estate scale is calibrated to the scale bars in its own brochure.

**Approximate:** relative registration between the independently drawn site plans,
road/canal transitions, detailed core dimensions, façade bay dimensions, roof
plant positions, tree locations and the exact natural-stream alignment. The
park is modelled as a forested strip, not surveyed vegetation. All three estates
use the existing flat datum, assumed 4.2 m ground floor and 3.0 m typical storey.
No surveyed terrain, apartment interiors or wider-city panorama is supplied.

This is **contextual massing, not a surveyed view assessment or an exact replica
of Vista and Glades**. Source geometry within Banks has not been rebuilt or moved.
The prior side-window removals and the 57A/57D driveway/roundabout correction are
preserved verbatim in its model code and data.

## Editable files

- `source/surroundings-data.json`: traced outlines, source-map coordinates,
  transformations, unit distributions, roads, carparks, park and colour settings.
- `js/surroundings-data.js`: offline browser copy. After editing the JSON, run
  `python source/sync-surroundings-data.py` to regenerate it.
- `js/surroundings.js`: separate context-massing builder. It appends geometry
  tagged with block IDs **100 or above** without adding interactive bounds or
  changing any Banks geometry.
- `js/engine.js` / `js/picking.js`: matching rendering and picking visibility
  rules; disabled context is skipped in the draw lists, including shadow draws.
- `js/app.js` / `index.html` / `css/style.css`: context controls and source panel.
- `source/context-geometry-audit.json`: built wing heights, footprints, colours,
  carparks, trees and context-only identifiers.
- `source/vista-tracing-check.png` and `source/glades-tracing-check.png`: visual
  footprint trace overlays on the supplied plan renders.

## Validation of this revision

See `source/surroundings-qa.json` for the final test counts and limitations.
The current revision includes real full-scene Chromium WebGL 2 checks using
SwiftShader under Xvfb, not a renderer stub. Checks cover default-hidden state,
show/hide, fit-all view, source references, non-interactive contextual façades,
Banks #315 hover/click behaviour, unit-view visibility, unchanged eye position,
minimise/restore, PNG export, isolation/height cuts, reset and emulated mobile.

Geometry checks verify that all original Banks instance/static arrays remain
unchanged, all added geometry uses context IDs, hidden neighbours do not obstruct
rays and visible neighbours never become unit targets. Existing window-layout,
ray-picker and tooltip regressions were rerun. All production JavaScript is
syntax-checked and the archive is integrity-tested.

Physical phones/tablets and other browser engines are not certified. Live Google
Fonts delivery was not tested; external font requests were blocked for repeatable
browser tests. The neighbours add geometry and can lower frame rate on weaker
hardware; leaving the checkbox off avoids their rendering cost.

To rerun geometry checks with Node.js:

```bash
node source/test-surroundings.cjs
node source/test-window-layout.cjs
node source/test-unit-picker.cjs
node source/test-unit-tooltip.cjs
```

For the real-browser suite, install Python Playwright and a current Chromium,
then run `python source/test-surroundings-browser.py`. On a headless Linux machine,
a running X display may be needed for the software GPU; point `DISPLAY` at that
server. `CHROMIUM_EXECUTABLE` can override the browser path. The test suite serves
package assets locally through Playwright routes and does not need a web server.

`preview.png` and `preview-neighbourhood-plan.png` are fresh full-scene screenshots.
`preview-banks-only.png` is the default view. Older HUD/corridor previews and the
other QA files in `source/` are historical records. The previous README is in
`source/history/README-streamlined-HUD.md`; only the current surroundings reports
describe validation of this revision.
