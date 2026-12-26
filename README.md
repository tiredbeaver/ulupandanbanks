# Ulu Pandan Banks — smaller 57C drop-off and perpendicular approach

Complete HTML/CSS/JavaScript website based on the accepted Green Road Spine edition.
Extract the complete ZIP and open `Ulu_Pandan_Banks_57C_Dropoff/index.html` in a
WebGL 2 browser. The included `python start-local-server.py` launcher is available
for browsers that restrict local files. No build step or external JavaScript
library is needed. Lato is requested online; offline, installed Lato or a system
sans-serif is used. No font files are bundled.

## This edition

Only the roundabout/drop-off fronting Banks 57C (the object named “Drop-off porch
57” in the model data) and its approach are revised.

The roundabout is scaled to **80% of its original width and depth**, about its
unchanged centre. Its dimensions change from **39.60 × 29.60 m** to
**31.68 × 23.68 m**. This interprets “20% smaller” as a linear plan reduction;
the area becomes 64% of its previous area. The central drop-off porch, including
its platform, canopy and horizontal column spacing, receives the same horizontal
scale. Its height is unchanged. The Vista drop-off and Banks porch 58 are unchanged.

The former curved/diagonal approach is no longer drawn. A straight **7.0 m wide**,
one-lane-each-way approach joins the actual rendered spine segment at **90 degrees**.
It meets the reduced pad off-centre, so it passes between the neighbouring wings
without changing any buildings or moving the roundabout. The pavement overlaps
at both ends; the rim stripe is opened at the entrance. Independent footprint
checks find just over **2.0 m** between the approach edge and the nearest
residential wing. This is a model-space clearance, not a certified vehicle
swept-path, emergency-access or road-engineering assessment.

Three ground trees whose crowns would intrude into the new approach corridor are
omitted. Existing planting elsewhere is not resampled. The former approach
footprint reveals the already accepted green ground surface below it; no new
terrain plate is overlaid.

## Preserved

The accepted ground meshes, green finish, five-metre setbacks, canal-path
clearances, 30 m waterbody, both-bank paths, residential buildings and facades,
carparks, roof gardens, sky bridges, continuous Vista–Banks–Glades road spine,
Dover station, train and all other contextual geometry are retained. The HTML,
CSS, renderer, picking, Unit Perspective, surrounding-project and application
scripts are byte-for-byte unchanged. The sidebar order and hidden-by-default
surroundings setting are retained. All prior removed labels stay absent.

## Editing

`source/model-data.json`, under `dropoff57`, is the canonical configuration.
`source/dropoff57-layout.json` is a snapshot for inspection. `js/model.js` derives
the junction from the existing spine sample segment, constructs its exact normal,
intersects the reduced ellipse and opens the perimeter stripe. It does not
re-route the main spine or change building footprints.

After editing canonical data, run `python source/sync-model-data.py` to regenerate
`js/data.js`. The earlier planting sampling mask in `landscaping()` deliberately
retains the old approach coordinates solely to preserve the existing random
planting sequence. Those old coordinates are **not rendered as road geometry**;
`dropoff57.plantExcluded` applies the new road clearance.

## Validation

Current-release reports use the prefix `source/dropoff57-`:

- 35 runtime/preservation checks passed, including exact 0.8 scale, right-angle
  junction, connected pavement ray intersections, unchanged protected geometry,
  unchanged controls, and targeted tree removal.
- 12 independent plan-geometry checks passed, including valid polygons, connected
  pavement, residential-footprint clearances and untouched canal routes.
- 19 actual Chromium/WebGL 2 browser checks passed, including rendered views,
  screen-ray hits, unit 315 selection, hover labels, HUD minimise/restore and reset.
- 102 existing window, ray-picker, unit-tooltip, sky-garden and surroundings
  regression checks passed. All website JavaScript passed syntax checks.

Browser checks used Chromium with SwiftShader under Xvfb and reduced test pixel
density. External font requests were blocked for deterministic testing. Physical
mobile devices, other browser engines and live font loading were not retested.
Older reports are historical, not evidence of fresh reruns.

## Rendered previews

`preview.png` shows the reduced drop-off and straight approach. `preview-plan.png`
shows their plan relationship to the unmodified spine. These are screenshots of
the actual WebGL viewer, not separately illustrated replacement models. The
preceding README and previews are in `source/history/pre-57c-dropoff/`.
