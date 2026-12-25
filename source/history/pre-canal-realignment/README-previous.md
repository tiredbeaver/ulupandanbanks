# Ulu Pandan Banks — canal edge / west-of-58A landscape correction

Complete HTML/CSS/JavaScript viewer based on the Boundary Routes edition. Extract the entire ZIP and open **`Ulu_Pandan_Banks_Dover_Aligned/index.html`** in a browser with WebGL 2 enabled. Keep all folders together. A local server is also available:

```sh
python start-local-server.py
```

The model needs no build step, external JavaScript library or API key. Lato is requested online from Google Fonts; an installed font or system sans-serif fallback is used offline. No font files are bundled.

## Changes in this edition

### Canal-edge landscape corrected west of Block 58A

The canal frontage and adjacent landscape near **Block 58A / the western retained-park edge** are adjusted to match the latest markup. The canal edge now follows a more southerly curved alignment, exposing a broader planted strip where the previous water polygon extended too far inland. The formerly striped area in the markup now reads as greenery rather than canal water.

A denser low planting band is redistributed along the corrected bank so the new edge reads as a landscaped frontage instead of a flat lawn. All building geometry, roads, the viaduct, Dover MRT, the sky bridges and surrounding-project massing remain unchanged.


### Three scene labels removed

The generator calls for **East-West Line Viaduct**, **Commonwealth Avenue West** and **Ghim Moh Link** are removed. They no longer appear as in-scene labels, including when the surrounding projects are enabled or images are exported. This is not a global text replacement: explanatory source notes and the existing viewpoint names are retained. All other scene labels remain, including the relocated Dover MRT label.

The viaduct, tracks, roads, paths, lane markings, canal bridge and all other transport geometry are unchanged.

### Dover MRT moved west to align with the green plaza

The station's midpoint now lines up with the midpoint of the **central open green plaza between Vista 65A and 64A**, projected perpendicular to the unchanged rail axis. The broad central plaza lobe is used as the reference; the long narrow podium arm under Block 64A is excluded.

The plaza reference is defined using existing podium vertices, and its midpoint is the polygon's area centroid. The station moves approximately **102.7 model metres west along the rail axis** from the previous edition. Its **106-metre modelled length**, side-platform arrangement, roof form, height and orientation are retained. The green plaza and residential blocks do not move.

The footbridge now runs directly from the station's central concourse to that plaza midpoint, with its walking surface meeting the existing modelled plaza roof at **7.55 metres**. Its station end overlaps the concourse face rather than stopping short. The schematic intermediate support lies in the grass verge, outside the carriageway and active-mobility paths. The Dover MRT label is positioned over the actual relocated station centre.

This is alignment within the existing model—not surveyed station georeferencing or an engineered bridge design. The previous station architectural simplifications remain.

## Inspect the model

Enable **Show surrounding projects** to see Dover, Vista and Glades, then orbit towards the western part of the model. Surroundings remain hidden on initial load. **Fit all projects** provides the wider neighbourhood view. The station remains non-interactive context; it cannot be selected as a residential unit.

- `preview.png`: actual rendered oblique view of the relocated station and central plaza.
- `preview-plan.png`: actual north-up-style orthographic inspection of the station/plaza alignment, rotated to the road axis.

## Preserved

Geometry comparisons confirm that **all model geometry outside the Dover station and its footbridge is byte-for-byte unchanged** from the Boundary Routes edition. This includes Banks/Vista/Glades residential blocks, landscaping, all three carparks, the two level-34 sky bridges and garden connections, the stationary train, the viaduct and rails, the clipped pedestrian spurs, and the corrected Ghim Moh Link boundary routes.

The engine, picking and Unit Perspective scripts, HTML and CSS remain unchanged. Unit hover numbers, mobile notice, merged HUD location/level, minimise/restore, Lato styling, olive logo, visibility controls and image export are retained.

## Editable scripts and alignment data

- `js/model.js`: two label generators removed (Commonwealth Avenue West and the viaduct).
- `js/frontage.js`: Ghim Moh Link label generator removed; transport meshes unchanged.
- `js/surroundings.js`: station and connector placement; station label and alignment audit.
- `source/surroundings-data.json`: canonical station range and plaza reference.
- `js/surroundings-data.js`: offline browser copy of that data.
- `source/station-alignment.json`: old/new range, exact displacement, plaza polygon and alignment basis.
- `source/align-dover-to-plaza.py`: reproduces the centroid, projection and station placement; requires only Python's standard library.

To recompute the alignment after editing the reference podium/plaza coordinates:

```sh
python source/align-dover-to-plaza.py
```

The modelled plaza polygon itself is not altered by this script. To edit other surroundings data without re-aligning the station, use the existing `source/sync-surroundings-data.py` script.

## Validation

Current-edition reports are named `source/dover-alignment-*` and `source/dover-regression-*`.

**30 geometry/preservation checks** passed, including the independently computed plaza midpoint, station translation, unchanged station length, perpendicular bridge, bridge/plaza level agreement, label removal, source-data parity, finite geometry and preservation of all non-station geometry.

**23 real Chromium/WebGL 2 browser checks** passed, including absence of the labels from the actual viewer, context visibility, real façade picking, hover labels, Unit Perspective entry/exit, HUD minimise/restore, rendered oblique and plan exports, and checks for JavaScript, WebGL and local-file errors. These tests used SwiftShader under Xvfb with reduced test pixel density; external font requests were blocked. No renderer stub was used.

The existing window, picker, tooltip, sky-garden, surroundings and boundary-route geometry tests were rerun successfully. The browser tests and outputs can be inspected in `source/dover-alignment-browser-tests.json` and `source/dover-alignment-screenshots/`.

Historical reports remain under `source/` for provenance; they are not evidence that every earlier browser suite was rerun for this release. The preceding edition's README and previews are in `source/history/pre-dover-alignment/`. Physical devices, other browser engines and live font delivery were not independently verified.
