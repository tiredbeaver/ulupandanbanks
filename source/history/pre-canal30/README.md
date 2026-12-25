# Ulu Pandan Banks — screenshot-traced western canal

This is the complete updated HTML/CSS/JavaScript viewer. Extract the entire ZIP and open **`Ulu_Pandan_Banks_Canal_Realigned/index.html`**. A local-server launcher is included for browsers that restrict local files:

```sh
python start-local-server.py
```

## What is corrected

The previous release edited Banks' water polygon but left the separate Vista-side water bend in place. This release **replaces that western water mesh**, rather than hiding it under landscaping.

The near bank is traced from the latest **red guide** and the canal water is placed on its **blue-shaded side**. The old water tongue bending in towards Vista is gone. Its former footprint and the gap towards the revised bank have actual grass terrain and additional trees. The wider water surface connects to Banks without an empty triangular gap or overlapping water faces.

The bank-side park connector follows the new shoreline on dry land. The perpendicular Vista promenade now terminates on that connector rather than extending into the canal. A short western Banks transition joins the revised edge; the eastern canal extension and Glades canal bridge remain unchanged.

## Inspect the change

Choose **Viewpoints → Corrected western canal**. This enables the optional surroundings and frames the corrected area. The website still starts with the surrounding projects hidden.

The source screenshot is included at `assets/references/canal-red-blue-markup.webp`, and is linked from **Source material → Fidelity**. The preview uses the supplied screenshot's viewing direction for easy comparison. It is an actual WebGL render, produced at reduced resolution without shadows for software-rendering performance; no generated illustration replaces the model.

## Alignment method

Ten existing scene-label anchors register the source screenshot to the model. Their fitted root-mean-square residual is approximately **0.55 screen pixels**. Red near-bank guide samples are mapped onto the existing canal-water plane, and the new bank passes through those samples. The opposite side uses a smooth envelope of the blue annotation and connects to Banks' existing far-bank edge. Grass, pathway and water meshes are generated as separate, non-overlapping surfaces.

This is agreement with an annotated model screenshot, not a geographic survey or an engineered canal section. The hand-drawn stroke thickness does not establish sub-metre physical accuracy. The existing common model datum and water level are retained.

## Preserved features

Geometry comparisons verify unchanged residential structures, all three carparks, level-34 sky bridges, the MRT viaduct and train, Dover station and its footbridge. Dover's previous plaza-midpoint alignment is retained. The corrected Ghim Moh Link road/path data and removed infrastructure labels remain unchanged.

Unit Perspective Mode, unit-number tooltips, the mobile advisory, the streamlined minimisable HUD, olive logo and Lato font settings remain. Lato is requested online; no font files are bundled. The model itself uses local files and has no external JavaScript dependency.

## Editable files

- `js/surroundings.js`: builds the replacement western water/greenery/path meshes and planting. No old western water polygon is generated.
- `source/surroundings-data.json`, `westCanal`: canonical western water and land triangles, bank curves, path and deterministic planting. Run `python source/sync-surroundings-data.py` to regenerate `js/surroundings-data.js` after editing.
- `source/model-data.json`, `canal`, `parkConnector` and `canalEdge`: the adjoining western Banks transition. Run `python source/sync-model-data.py` after editing.
- `source/west-canal-data.json`: convenient snapshot of the western geometry, not separately loaded by the browser.
- `source/canal-registration.json`: reference anchors, traced screenshot samples and fitted camera parameters. Those camera parameters are for verification only; they do not override the normal viewer camera.
- `js/app.js` / `index.html`: the new inspection preset and current correction note.

## Verification for this release

Current results are `source/canal-geometry-tests.json`, `source/canal-preservation-tests.json`, `source/canal-browser-tests.json` and `source/canal-regression-*.log`.

- **21 geometry checks**: red-guide agreement, blue-area coverage, shared water seams, valid triangles, water/land separation, dry paths, promenade termination, planting setbacks and data parity.
- **20 preservation checks**: unchanged building/carpark/bridge/rail/station geometry, window schedules, selectable bounds, labels, infrastructure data and interaction scripts.
- **15 real Chromium/WebGL2 checks**: startup, hidden-context default, new preset, actual water/land ray intersections, current labels and station alignment, image output, reset, missing resources and JavaScript/WebGL errors. These use SwiftShader under Xvfb with reduced pixel density and disabled test shadows, not a renderer stub. Fonts are blocked during the test.
- **102 existing geometry/picker/tooltip regression checks**: 21 window-layout, 10 picker, 22 unit-tooltip, 24 sky-garden and 25 surrounding-model checks.

Physical touch devices, other browser engines, full-resolution software-rendering speed and live Google Fonts delivery were not newly certified. Older test reports and images are retained for provenance; their historical pass counts are not additional current-release checks.
