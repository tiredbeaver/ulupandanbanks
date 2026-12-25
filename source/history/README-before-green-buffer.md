# Ulu Pandan Banks — connected level-34 sky gardens

## Open the website

Extract the complete ZIP and open `Ulu_Pandan_Banks_Sky_Bridges/index.html` in a
browser with WebGL 2. If the browser restricts local files, run
`python start-local-server.py` from this folder and open the address it prints.
No build step, API key or external 3D library is required. Geometry and reference
files are local. Lato is requested from Google Fonts when online; offline the
viewer uses installed Lato or a sans-serif fallback. No font binaries are included.

## This revision

**58C ↔ 57A ↔ 57D now form a connected garden network at level 34.**

- Two inter-block sky bridges join the existing garden / terrace decks. The model
  places their landings between the 58C 317/319 and 57A 205/207 wings, and between
  the 57A 213/215 and 57D 257/259 wings. These placements are schematic rather than
  a dimensioned bridge survey.
- Internal circulation connects all 15 high-rise wings, including roof gardens
  over the 33-storey wings. Paths bypass the opaque lift-core masses, rather than
  terminating inside them.
- The perimeter railing is rebuilt around the joined deck footprint, leaving
  bridge landings and path junctions open. L34 planter boxes and benches are kept
  outside the clear walkway. Existing residential geometry and lower-level
  landscaping are retained.

Choose **Viewpoints → L34 connected gardens** for the new inspection angle.
This preset clears block isolation and height cuts, without enabling the optional
neighbouring projects. The original default remains the Banks-only canal view.
Reduced-motion users receive immediate preset changes instead of animation.

## Behaviour with existing controls

The bridges are part of **Banks**, not the optional Vista / Glades layer. They
remain visible when the neighbouring estates are hidden and in the restored full
estate shown during Unit Perspective Mode. They are actual 3D geometry with
undersides and railings, so they participate in visibility and picking occlusion.

Shared inter-block spans are not apartments and do not receive unit numbers or
residential viewpoint targets. The existing terraces remain shared spaces with no
flat assignment. Single-block isolation hides the two shared spans to avoid
floating connections to absent blocks. Cutting below L34 hides them as well.

All earlier features remain: optional non-interactive Vista / Glades and retained
park; corrected W1-only residential glazing; the driveway / mini-roundabout;
olive logo; Lato; unit-number tooltips; mobile notice; minimisable HUD; merged
unit / level line; PNG export and reference viewers.

## Accuracy and assumptions

**Connectivity and floor:** the two links and their level-34 garden connection
follow the user's correction. **Details:** their exact alignment, widths,
structural design, core bypasses, landing treatment, planter positions and
railing design are inferred. No dimensioned sky-bridge construction drawings
were supplied. This is a source-based architectural reconstruction, not an
engineering model or an as-built survey.

The bridges match the existing model's deck datum: assumed 4.2 m ground storey,
3.0 m typical storeys, plus the existing 0.25 m deck finish. The walkway uses an
illustrative 3.2 m inter-block width and 2.8 m internal width. These are modelling
parameters, not verified real-world measurements. No new floor-to-ground bridge
supports have been invented.

## Editable source and tests

`source/model-data.json` contains the `skyGarden` configuration, triangulated deck
meshes, continuous railing boundary, bridge routes and planting positions.
`source/sky-garden-layout.json` is a standalone copy for inspection.
`source/sky-garden-routing-check.png` shows the schematic connections over the
existing site-plan image.

For source edits, the optional development script `source/build-sky-garden.py`
requires Shapely 2.1+ and Pillow. It regenerates the garden geometry from the
existing model footprint data. Then run `python source/sync-model-data.py` to
update `js/data.js`. These tools are not needed to view the website. Changes to
vertical assumptions require regenerating this data so all decks stay level.

Current revision checks are recorded in:

- `source/sky-garden-geometry-tests.json`: bridge level, landings, physical deck
  surfaces, clear traverses, picker visibility and shared-space metadata.
- `source/sky-garden-connectivity-tests.json`: actual triangulated deck union,
  connected clear walkway, shaft avoidance and planter clearance.
- `source/sky-garden-preservation-tests.json`: original glazing, façade, yard,
  ground works, lower planting, opening schedules and selection bounds retained.
- `source/sky-garden-browser-tests.json`: real Chromium/WebGL UI and rendering
  checks, including existing context controls, unit views, HUD, export and mobile.

Browser checks use SwiftShader at reduced render resolution with shadows off
for software-rendering cost, not a renderer stub. Physical mobile devices and
non-Chromium engines are not independently verified. Reports not prefixed
`sky-garden` include regression checks and inherited historical records; the
previous release documentation is in `source/history/README-surroundings.md`.

- Smoothed the internal estate roads and remodelled Commonwealth Avenue West as two 4-lane carriageways separated by a central road reserve. Added the elevated MRT viaduct, tracks and a simplified stationary 6-car train along the median reserve.
