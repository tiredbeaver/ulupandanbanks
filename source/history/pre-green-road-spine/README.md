# Boardwalk ground finish — current edition

The remaining upper Banks ground plate is rendered in timber brown (`#9a7652`), with world-space plank joints and subtle wood-grain variation. This replaces the exposed pale base, rather than recolouring the district display board. The earlier five-metre setback remains intact. The previous sample-based triangle rejection has been replaced with exact polygon clipping against the water and both-bank paths, with a 0.25m clearance. The retained park's safe ground surface is also restored in its original green finish. Canal slopes, planted trees, buildings, roads, unit geometry and controls are unchanged. The timber treatment is illustrative, not an assertion about the actual material specification.

Run `python source/build-boardwalk-ground.py` (Shapely 2.1+) and `python source/sync-model-data.py` to regenerate the editable ground meshes. No build is needed to open the website. Current runtime audit: `source/boardwalk-runtime-tests.json`. All ten runtime/preservation checks passed. Browser rendering was attempted but the Chromium run timed out, so a fresh visual verification and shader runtime check are not claimed. The earlier screenshots/reports in this package are historical and are not previews or tests of the new brown surface.

---

# Ulu Pandan Banks — five-metre grass setback

Complete HTML/CSS/JavaScript website based on the **Canal Overlay Fix** package.
Extract the entire ZIP and open **`Ulu_Pandan_Banks_Grass_Trim_5m/index.html`**.
A browser with WebGL 2 is required. The included `start-local-server.py` remains available.

## Changes in this edition

The canal-facing upper grass/terrain is cut back **5 metres landwards** in two areas:

- The retained park between Banks and Glades.
- The frontage of the short Banks blocks **57C → 57B → 58B → 58A**.

The distance is measured perpendicular to the **existing canal-facing grass edge**
in model-world metres, not drawing pixels and not from the opposite bank. Corners
use joined offset edges; side and rear parcel boundaries are unchanged outside the
intersections with the front cut.

This is actual geometry removal, not a translation, hidden decal, or added grass
cover. Both the grass surface and its supporting terrain volume are clipped.
Banks' separate canal-front infill is clipped with the same mask, so it cannot
put the removed upper slab back. Trees/shrubs rooted in the removed strips are
omitted; planting outside those strips is not resampled.

The **30m waterbody, both-bank walking/cycling routes, existing lower embankment
slopes, buildings, carparks, roads, MRT viaduct/train, Dover station/connector and
sky gardens are unchanged**. The existing model's vertical datum and ±2m
relationships are retained; this update does not introduce a new terrain design.
These are model-relative setbacks, not surveyed site dimensions.

## Inspect

Choose **Viewpoints → 30 m canal · both banks** and orbit towards the short blocks.
Enable **Show surrounding projects** to inspect the retained-park part; that layer
still starts hidden. The ordinary Banks frontage trim is visible by default.

`preview.png` and `preview-retained-park.png` are actual Chromium/WebGL renders of
this edition. Test screenshots use reduced rendering resolution and no shadows.

## Editable data and implementation

- `source/grass-trim-input.json`: immutable original parcel inputs.
- `source/grass-trim-5m.json`: kept meshes, removal masks and offset audit.
- `source/model-data.json`, under `grassTrim`: the same canonical runtime data.
- `js/data.js`: offline browser copy of model data.
- `js/frontage.js`, `UPB.GrassTrim`: trimmed ground renderer and planting masks.
- `js/model.js`: the Banks slab/infill and planting changes.
- `js/surroundings.js`: the retained-park slab and planting changes.

`python source/sync-model-data.py` synchronises edited model data to the browser.
It does not recompute the setback. To regenerate the kept and removed meshes from
the immutable inputs, use `python source/build-grass-trim.py` (requires NumPy and
Shapely with constrained Delaunay triangulation).

## Validation for this edition

- **16 geometric checks**: five-metre perpendicular offsets, actual removed areas,
  non-overlap of retained/removed upper grass, triangulation coverage, valid polygons,
  and no encroachment into residential footprints.
- **22 runtime/preservation checks**: generation of all clipped surfaces, no trees
  rooted in removed strips, unchanged residential/unit data and actual ray picking.
  Non-vegetation instances and non-ground triangles are byte-for-byte identical
  to the preceding package. Non-target ground meshes are also unchanged.
- **15 actual Chromium/WebGL2 checks**: loading, visibility defaults, canal width,
  surrounding layers, station alignment, picking #315, unit tooltip, Unit Perspective,
  HUD minimise/restore and error checks. SwiftShader under Xvfb was used; external
  fonts were blocked and pixel density reduced. No renderer stub was used.

Reports are `source/grass-trim-*-tests.json`. Older reports in the package are
historical, not claims that those tests were rerun for this edition. Physical mobile
devices, other browser engines and live font delivery were not independently tested.

## Existing website features

All original source photographs and PDFs, the olive logo, Lato web-font request,
unit-number hover information, mobile advisory and minimisable HUD are retained.
The model works offline; Lato requires an installed font or an online Google Fonts
request, otherwise the normal sans-serif fallback is used. No font files are bundled.
