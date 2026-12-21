# Ulu Pandan Banks — interactive architectural reconstruction

## Latest update — streamlined unit HUD

The approximate level is now part of `unitLocation`, for example:
`Unit #315 · stack mapped from plan · Approx. level 23`.
The separate `unitLevel` badge and the `unitSurface` row have been removed.
The combined location text wraps when space is narrow. Unassigned/shared areas
still retain their existing location description and approximate level.

Minimise/restore, exit, camera controls, mobile notice, Lato configuration, olive
logo, unit-number tooltips and all model geometry are unchanged.

**Open:** extract the entire ZIP, then open `index.html` inside this folder.
The existing `start-local-server.py` remains available for browsers that restrict
local-file access.

**Validation of this update:** 46/46 Chromium HUD interaction checks passed,
including the combined location/level text, absence of the removed elements,
new-storey updates, shared-core viewpoints, desktop/mobile layout and
minimise/restore. Node.js regressions passed: 21 window-layout checks, 10
ray-picker checks and 22 unit-tooltip checks. All production JavaScript passed
syntax checking. Source geometry and reference assets are SHA-256 identical
to the previous Minimisable HUD build.

The HUD tests use the real HTML/CSS, model and controller with an inert renderer;
they do not certify fresh full-scene WebGL rendering. Touch is emulated and remote
font requests are blocked during UI testing. See
`source/streamlined-hud-qa.json` and `source/streamlined-hud-ui-tests.json`.
To repeat the UI tests: `python source/test-unit-hud.py`.

Fresh interface-only previews are in `preview-hud-desktop.png` and
`preview-hud-mobile.png`. Other previews and the earlier revision notes and test
reports below are retained as history.

---


**Mobile-notice and Lato update.** Includes all earlier model corrections, unit-number hover tooltips, unit-perspective controls and olive-green branding.

## Latest interface changes

- On phones and tablets, opening Unit Perspective Mode shows: **“The perspective view is best viewed from a laptop/desktop computer. Thanks!”**
- Press **OK** (or Escape with a keyboard) to dismiss the notice and continue selecting a façade point. It appears once per entry into the mode, not when choosing another spot. Desktop browsers do not receive the notice, including at a narrow window width.
- The **NEW** badge beside **Unit perspective** has been removed.
- Lato is now the font for all interface text, headings, form controls, hover tooltips, dialogs and exported PNG captions. Original reference photographs/PDFs retain their source typography.
- Lato is requested from Google Fonts using a non-render-blocking stylesheet. No font binaries are packaged. If offline or font requests are blocked, an installed Lato font or an Arial/sans-serif fallback is used; the 3D viewer continues to work offline.

This revision does not alter estate geometry, unit assignments, window schedules or landscaping. Earlier QA reports in `source/` are historical; `source/mobile-lato-qa.json` records this revision's checks.

A self-contained HTML / CSS / JavaScript website reconstructed from the six supplied photographs of the architects' physical model, the three-page `Ulu Pandan Banks medium.pdf` extract, and the additional one-page `Ulu Pandan Banks window reference.pdf`. The header and favicon use an olive-green rendering of the supplied logo.

**This is a detailed source-based reconstruction, not an exact or independently verified replica.** The site layout and storey schedules are constrained by the supplied plan. Façade trim uses recurring motifs visible in the photographs. Window topology is now constrained by the supplied Block 58C floor plan, but it is still not a measured survey of every elevation or floor. Concealed façades, precise shaft allocation and unsupplied dimensions remain inferred.

## Open the website

1. Extract the complete ZIP. Do not open `index.html` while it is still inside the archive.
2. Open `Ulu_Pandan_Banks_Mobile_Lato/index.html` in a desktop browser with WebGL 2 and hardware acceleration enabled.
3. The model requires no installation, API key, package manager, external library or internet connection. The optional Lato web font needs a network connection unless it is already installed or available in the browser cache.

The viewer uses local classic JavaScript files rather than remote modules or model-data requests. The only external requests added in this revision are for the optional Lato stylesheet/font from Google Fonts. Its registered-plan texture is embedded so that the model and image export can work offline.

When a browser or organisation restricts local-file access, serve the extracted directory locally. With Python 3 installed, run `python start-local-server.py` from this directory; alternatively run `python -m http.server 8000 --bind 127.0.0.1` and open `http://127.0.0.1:8000`. A browser policy may still prohibit local addresses. Stop a local server with Ctrl+C. A static web host can serve the directory unchanged.

## Window correction — version 3

The newly supplied drawing is **Block 58C, 10th, 14th, 19th, 23rd, 27th and 31st storey floor plan**, printed page 80. It is not a complete elevation or every-floor drawing set.

**W1 denotes a full-height window with an approximately 300 mm parapet.** The drawing has 38 W1 groups: eight each in pairs 305/307, 309/311, 313/315 and 321/323; six in pair 317/319. In this latest correction, the previously modelled squarish side windows are removed and replaced by solid wall, following the user instruction.

### Changes made

- Removed the old rule that generated glazing on both sides of a paired wing from the length of each wall. There is now **no automatic glazing fallback**.
- Removed generic side-window repetitions and invented small aperture rows on the lift cores. Common-corridor-facing flat walls are solid, retaining appropriate slab/joint detail instead of residential windows.
- Created explicit opening schedules for all 31 paired wings. The 58C W1 positions are traced from the vector floor-plan labels and adjacent opening symbols, normalised to each wing, and fitted to the existing regularised façade edges. The shown three-/four-room arrangements inform the inferred repeats on other blocks.
- Removed the previously modelled side openings at the outer main-bedroom gables. Those faces now render as solid wall throughout the estate.
- Added the grey driveway and mini roundabout between Blocks 57A and 57D, replacing generic lawn rendering in that area.
- Kept service-yard recesses, screens, air-conditioning representations and non-glazed stair louvres. These are not apartment windows. Bathroom ventilation is not established by a comprehensive measured opening schedule in this model; no generic glazed row is added to substitute for that missing detail.
- Aligned the visible elevation frames/fins to the explicit windows instead of retaining an independent grid of apparent window frames.
- Added **Source material → Windows**, containing the supplied drawing, its scope and legend, the five wing schedules, and links to the original PDF and editable trace.
- Replaced the old tower icon in the header and favicon with the supplied circular/wave mark in **olive green `#6d773d`**. An SVG colour filter preserves the original image geometry and makes the white field transparent; the mark is not redrawn or generated. The original WebP is included.

### What is and is not source-verified

The supplied drawing directly supports the **opening topology for the listed 58C floors** and the absence of bedroom/living-room windows on its common-corridor-facing kitchen walls. Following the latest correction, the model now uses only the outward W1 groups and treats the former side openings as solid wall. Repeating that topology on other occupied 58C floors and on other blocks is an inference. Alternative floors, exact opening widths, pane/mullion counts, internal layouts and complete ventilation schedules are not verified.

The update preserves the existing site footprints and storey schedules rather than pretending that the new sheet supplies complete estate CAD. Window groups are projected onto those schematic façades and clipped to available face lengths; small deviations from the drawing remain where the original low-resolution footprint was regularised. W1 sill height follows the approximate 0.30 m note. A 2.40 m opening height below the assumed 3.0 m storey is a model assumption; the standard side-window sill/height are also assumed.

The current renderer contains **5,050 residential glazed opening instances**, all W1. The 1,288 standard side-window instances present in version 3 were subsequently removed at the user’s instruction; side walls are solid. **Zero** generated residential-glazing instances face the common corridors. These are **model audit counts, not an independently established count of the estate's real windows**. They exclude screens, ventilation louvres and mullions.

### Preserved functionality

Unit-perspective surface picking, 0.6 m exterior eye offset, fixed-position look-around, lens controls, full-estate obstruction restoration, return-to-estate restoration, PNG export, block isolation, anatomy/height styles, height clipping, plan overlay and offline operation remain available. Blank corridor walls are still valid façade-picking targets; they are not incorrectly labelled as windows.

### Editable schedules and checks

Each `pairs[].windows[]` entry in `source/model-data.json` records its kind, flat-stack association, room, source status, map-space location, tangent, normal, width, sill and height. Editing the JSON requires running `python source/sync-model-data.py` to update the offline `js/data.js`. If a footprint is changed, re-fit its window positions; do not assume old opening coordinates remain on its new edges.

`source/window-reference-trace.json` records the 38 W1 label locations and corresponding vector opening segments in PDF points. `source/window-layout-summary.json` records per-wing counts. `source/test-window-layout.cjs` checks explicit schedules and the generated geometry using Node.js without third-party packages. `source/window-correction-qa.json` records this revision's test results. The older QA files are historical version-1/version-2 records, not fresh cross-browser certification.

## Controls

- Left-drag: orbit. Right-drag or Shift-drag: pan. Mouse wheel: zoom.
- Touch: one-finger orbit; two-finger pan / pinch. Small screens have a controls menu.
- Arrow keys: orbit. Plus / minus: zoom. R: reset.
- Click a block, a block label, or a sidebar block button to inspect it. Enable **Isolate selected block** for a closer view.
- **Canal frontage / Aerial oblique / Street / Plan** are camera presets.
- **Model / Clay / Anatomy / Height** change the display. Anatomy distinguishes approximate service-yard bays, lift/stair cores, terraces and glazing.
- **Registered source plan** displays the original map texture in the model's coordinate system. Use the north-up plan view to examine footprint registration.
- **Height cut** clips the exterior geometry at a selected storey datum; it does not reveal measured apartment interiors.
- **Source material** contains all six original photographs, the original PDF, rendered pages, and fidelity notes. Click a source image to enlarge it.
- **Save image** exports the model canvas as a PNG with block labels and a reconstruction watermark, not the entire interface.

## Unit perspective mode — new in version 2

Choose **Unit perspective → Choose a façade point** in the sidebar, then click any visible vertical residential façade. On small screens, open the menu first. While choosing, drag to orbit, right-drag to pan, and scroll to move closer. The hover marker identifies the block and approximate level. Windows, walls, façade frames, service-yard faces and exterior core / corridor faces are supported. Roofs, horizontal ledges, landscaping and non-residential structures are not unit viewpoints. If a tree or another structure hides a façade, orbit to reveal it before selecting it; the picker does not click through visible obstructions.

The camera is placed **0.6 m outside the exact clicked surface**, retaining its model height without snapping to a floor or to a predefined unit centre. It initially faces outward with a **15-degree downward tilt**, so the nearby model is more likely to be visible. Its position remains fixed while you look around.

| Control | In unit perspective |
|---|---|
| Drag / one-finger drag | Look around, including sideways and behind; no translation |
| Arrow keys | Turn or tilt the view |
| Mouse wheel / pinch / + and − | Change the lens, not your location |
| Lens slider | Set vertical field of view from 35° to 90° |
| Reset lens | Restore 60° vertical field of view |
| Click the tilt readout | Level the horizon at 0° |
| Face outward / O | Restore the outward heading and initial downward tilt |
| Choose another spot | Return to the previous estate camera with picking still active |
| Return to estate / Escape | Leave the mode and restore the previous estate view and settings |
| A block button or camera preset | Leave unit perspective and open that block or preset |
| Save image | Export a PNG with block, assigned stack number, approximate level, height, bearing and lens annotations |

Keyboard picking: focus the model canvas, use the ordinary orbit controls, and press **Enter** or **Space** to choose the façade at the centre reticle. Escape cancels. Standard keyboard navigation still works for the interface controls.

### Obstructions and interpretation

While looking out, **all estate blocks, roofs, trees and amenities are restored**, and isolation, height cuts, anatomy styling, selection tint and the plan overlay are temporarily removed. These controls are disabled until you leave unit perspective. This avoids presenting neighbouring blocks as absent simply because a block was isolated for selection. Your previous display settings and camera are restored on exit.

The hover tooltip now includes the individual stack number, for example **BLK 58C · #315 · approx. L23**, on identifiable residential façade points. The same stack number is retained in the information card and the exported PNG caption. Windows and their projecting frames carry their individual stack number from the explicit opening schedule. Solid-wall and yard points are matched to the 62 plan-derived individual flat outlines, rather than guessed from the order of paired-stack labels. Solid walls, frames and service-yard faces can be matched as well as windows. Shared cores, terrace bands, non-residential floors, roof/parapet bands and ambiguous shared boundaries show no assigned unit. The information card also shows the approximate level, model height, facing direction, tilt and surface category. Labels identify the stack in this reconstructed model, not a surveyed room or legal boundary. Metre heights and floor classification inherit the model's assumed floor heights and common ground datum.

This is an **exterior view of the reconstructed model**, not a certified real-world outlook or an indoor window view. There is no simulated apartment interior or window reveal. Buildings and terrain beyond the existing model are not invented; views pointing outside its extent may show mostly an empty background. Rotate or tilt downward to inspect the modelled site. Camera movement is rotational only; there is no walk-through or collision-controlled navigation.

## What is included

Seven residential blocks, 31 paired wings and 62 numbered flat stacks, with stepped roof heights and sky-terrace interruptions. The stack schedules reconcile to 1,330 flats: 270 three-room and 1,060 four-room.

Geometry includes recessed service-yard representations, grilles, ledges, exterior core masses, blue core accents, common corridors, light-coloured fins, staggered façade frames, low-rise horizontal bands, dark glazing, roof tanks, parapets, roof planting, terraces, paths, amenity structures, the multi-storey car park, park connector and canal. Many small components use instanced geometry for efficiency. Apartment interiors and measured internal lift shafts are not included.

| Block | Storeys | Three-room | Four-room | Total |
|---|---:|---:|---:|---:|
| 57A | 33 / 44 | 82 | 276 | 358 |
| 57B | 10 / 12 | 22 | 58 | 80 |
| 57C | 10 / 12 | 18 | 62 | 80 |
| 57D | 33 / 44 | 62 | 296 | 358 |
| 58A | 6 / 8 | 14 | 34 | 48 |
| 58B | 6 / 8 | 10 | 38 | 48 |
| 58C | 33 / 44 | 62 | 296 | 358 |
| Total | — | 270 | 1,060 | 1,330 |

## Fidelity and limitations

### Derived from the supplied plan

The block arrangement, individual flat-stack outlines, paired-wing orientations and numbered-stack allocations are traced from PDF page 1. The raster outlines are regularised rather than treated as cadastral or construction coordinates. Page 1's scale bar supplies the approximate horizontal calibration, about 0.27735 metres per pixel in the 1280-pixel embedded map.

The unit-distribution diagrams on PDF pages 2 and 3 establish the storey schedules. High-rise terraces interrupt accommodation at levels 17 and 34. Lower 33-storey wings stop below the upper terrace/roof-garden datum. Low blocks have 6/8-storey and 10/12-storey components. Stacks 201/203, 269/271 and 321/323 start residential accommodation at level 8 in the supplied diagrams; these exceptions are retained. These schedules were checked against the brochure's per-block totals.

### Reconstructed from photographs

The photographs guide the charcoal, cream and blue palette; tall vertical fins; staggered rectangular façade frames; darker recessed glazing; low-rise bands; core articulation; white roof tanks; and planting. These are explicit 3D components, not a flat photographic texture pasted on generic boxes. The façade trim remains procedural. Version 3 constrains window groups using the additional 58C plan; exact pane counts, bay dimensions and frame placement are not verified for every elevation. Service yards and external core volumes are represented, not established as a surveyed service plan.

### Inferred or approximate

A 4.2-metre ground storey and 3.0-metre typical storeys are assumed. Thus a 44-storey building is represented at approximately 133.2 metres to the principal roof; that height is not supplied by the references. Storey counts have stronger support than heights in metres.

The following are not verified: hidden/rear elevations; precise lift and stair shaft allocation inside common cores; apartment interiors; exact service-yard openings and equipment; roof plant schedules; engineering dimensions; colours under neutral lighting; terrain and platform levels; exact planting locations, species or street furniture. The ground is simplified to a common datum. Geometry below stacks with delayed residential starts is an illustrative open-support treatment, not a ground-floor survey.

The site plan itself describes proposed locations as indicative and subject to change. This model is not an as-built representation, planning submission, engineering model, shadow-impact study, measurement tool or certified BIM deliverable. The anatomy view is a visual classification of reconstructed exterior components, not a verified services diagram.

## Files and editing

- `index.html`: interface and accessible controls.
- `css/style.css`: responsive layout and visual design.
- `js/engine.js`: dependency-free WebGL 2 renderer, instancing, lighting, shadows, camera maths and plan texture.
- `js/model.js`: procedural architecture, façade details, planting and amenities.
- `js/app.js`: interaction, inspection, source viewer and PNG export.
- `js/picking.js`: visibility-aware BVH ray picker using the actual instanced and shell geometry.
- `js/unit-perspective.js`: façade-point camera, mode lifecycle, viewpoint information and lens controls.
- `js/data.js`: model data loaded by the browser.
- `js/plan-texture.js`: embedded source-plan texture for offline operation.
- `source/model-data.json`: human-readable geometry and schedules.
- `source/sync-model-data.py`: validates basic schedules and writes JSON edits back to `js/data.js`.
- `source/footprint-tracing-check.png`: traced-outline registration check.
- `source/qa-results.json`: original-version browser smoke tests.
- `source/unit-perspective-qa.json`: version-2 desktop, emulated-touch and geometry test results and limitations.
- `source/test-unit-picker.cjs`: reproducible geometry tests; run `node source/test-unit-picker.cjs` from this folder.
- `preview.png`: updated estate overview.
- `preview-corridor.png`: corrected Block 58C façade example.
- `assets/branding/`: original uploaded mark and olive-green SVG rendering.
- `assets/plans/Ulu-Pandan-Banks-window-reference.pdf`: new original window-reference PDF.
- `source/window-reference-trace.json`: vector W1 reference trace.
- `source/window-layout-summary.json`: per-pair opening schedules and scope.
- `source/test-window-layout.cjs`: revision-3 geometry/schedule regression tests.
- `assets/photos/`: the six original supplied photographs, in upload order.
- `assets/plans/`: the original PDF, rendered reference pages and map raster.

To edit footprints, storey schedules or core placements, edit `source/model-data.json` and run `python source/sync-model-data.py`. The browser does not fetch JSON at runtime, so changing only the JSON without synchronising will not change the model. Façade-template changes belong in `js/model.js`.

Coordinates in the model data are pixels of the embedded plan. The world conversion is `x = (mapX - 640) × metresPerPixel`, `z = (mapY - 590) × metresPerPixel`; `y` is vertical. This is a local model coordinate system, not georeferenced survey data.

## Version-3 testing

The earlier window-correction revision recorded **28 browser checks, 21 opening-layout/geometry checks and the 10 existing ray-picker regression checks** (historical results, not a new browser test of this tooltip update). Tests covered actual WebGL rendering, olive ink and transparent background, all seven selectable blocks, W1 counts on the supplied floors, removal of corridor glazing and side windows, the new source-reference tab and image dialog, clicking both glazing and solid walls into unit perspective, fixed-eye look-around, lens controls, PNG export, restoration of estate obstructions and prior settings, anatomy, plan overlay, height cuts and mobile layout. No uncaught JavaScript or pending WebGL errors were recorded.

Chromium 144 / SwiftShader was run under Xvfb. The environment blocks navigation to local file URLs, so the actual packaged HTML/CSS/JS were injected into the browser and local images embedded for the tests; all packaged relative paths were separately checked. Direct-file launch, other browsers and physical touch hardware were not independently verified. The original six-photo assets, PDFs, model footprints, height schedules and unit-perspective modules were checked for preservation. See `source/window-correction-qa.json` for the full results and limitations.

## Historical testing and compatibility

Historical version-2 checks: version 2 was checked in Chromium 144 with WebGL 2 / SwiftShader under Xvfb. Browser checks covered actual screen clicks on all seven blocks, pixel-to-surface registration, fixed-position mouse-look, lens adjustment, approximate level readouts, full-estate restoration, restoration of prior isolation / clipping / layer settings, roof and empty-background rejection, reference-drawer resizing, keyboard-centre selection, Escape, camera presets and PNG export. Mobile layout, touch tap, one-finger look and pinch zoom were tested using browser-emulated touch events. The final interface preview was rendered after the last UI patch. No JavaScript or WebGL errors occurred in the completed checks.

Ten independent geometry tests exercise exact oriented-box and triangle intersection, nearest occluders, parallel rays, layer filtering, isolation, clipping and roof-plant tessellation. Test results are recorded in `source/unit-perspective-qa.json`. The first browser run completed its 29 core checks but hit an overall time limit during later preview work; export, keyboard-centre selection and touch were then tested successfully in a separate run. Software-rendered interaction checks disabled shadows for performance; this does not change scene geometry or picking.

This environment blocks browser URL navigation. Tests loaded the packaged HTML, CSS and JavaScript locally into the browser, with relative asset paths validated separately. Direct-file launch, Safari, Firefox and physical touch hardware have not been independently tested. The site remains self-contained and contains no CDN or runtime network dependencies. Hardware acceleration is recommended. Unit perspective deliberately restores the full estate while active, so isolation cannot be used to reduce its scene complexity.

## Sources and rights

The user's six photographs, three-page estate PDF and additional one-page window-reference PDF were used as architectural references. The uploaded logo is used only for the viewer branding. Original photographs and PDF bytes are retained for comparison. This reconstruction does not assert ownership of the photographs, brochure or underlying architectural design, and is not an official HDB product. Obtain any required permission before public redistribution of source materials or design imagery. No external font files, trackers, analytics, web services or third-party runtime libraries are included.

## Unit-number hover update

This revision adds individual stack numbers to Unit Perspective Mode hover tooltips. It preserves the previous driveway/mini-roundabout geometry, solid side walls, outward-only W1 window schedule, olive logo and camera controls.

Current revision validation is recorded separately in `source/unit-tooltip-qa.json`. Older QA files describe inherited revisions, not new tests of this change. Run the new assignment regression suite with `node source/test-unit-tooltip.cjs`.

### Validation of this update

The new tests check all 5,050 rendered window assignments, 234 solid-wall sample points, tagged frame identity, shared / non-residential exclusions, hover text updates and tooltip bounds. The previous opening-layout and geometry-picker suites are also rerun. Full browser rendering could not be re-tested in this environment: Chromium failed to create a WebGL 2 context (BindToCurrentSequence failure), and direct page navigation is restricted. The hover callback tests use DOM test doubles and are not a claim of a successful new WebGL screenshot or cross-browser certification.

Current automated results: **53 passed checks** (22 new stack/tooltip checks, 21 existing window-layout checks, 10 existing ray-picker checks). Render buffers, terrain, landscaping, structures and labels have identical hashes to the preceding driveway update; only unit-identity metadata and interface text are added.


## Current revision validation: mobile notice and Lato

27 native-dialog/interface checks and 53 existing window, ray-picker and unit-tooltip
regressions passed (80 checks in total). The UI harness uses the real HTML, CSS and
UnitPerspective class with a minimal renderer stub; it does not certify full WebGL
rendering. The supplied model geometry/data, picker, renderer and reference assets
were verified byte-for-byte unchanged. All JavaScript syntax and local HTML asset
paths were checked.

Chromium could not initialise WebGL 2 in this build environment, so a fresh full
3D-rendering test was unavailable. Remote Lato retrieval was blocked by network/DNS
restrictions here: the typography declarations and offline fallback were checked,
not an actual Google Fonts download. Phones/tablets were emulated, not physical
hardware.

`preview.png` and `preview-corridor.png` are historical model snapshots from earlier
versions; they are not fresh renders of the revised typography. The current
validation report is `source/mobile-lato-qa.json`. To rerun the popup/typography
tests locally with Python, Playwright and Chromium installed, run
`python source/test-mobile-lato.py`.


## Unit HUD minimise / restore update

In Unit Perspective Mode, use the minus button at the top-right of the viewpoint
card to minimise it. The compact card keeps only **Return to estate** and a small
restore icon. The restore icon returns to the full layout, with the same viewpoint,
unit, viewing direction and lens setting. No other model controls are hidden or
changed by this toggle.

The toggle supports mouse, keyboard (Tab, Enter or Space), and touch. Its accessible
name and `aria-expanded` state follow the visible layout. Hidden controls leave the
keyboard tab order. A new viewpoint starts with the full card; leaving perspective
mode resets the card. The existing exit button and Escape behaviour are unchanged.

Implementation: `unitHUDToggle` controls `unitHUDDetails` and `unitHUDNote` in
`index.html`; `UnitPerspective.setHUDMinimised()` and `updateHUD()` update visibility
and accessibility state. Styles are at the end of `css/style.css`. All geometry,
window schedules, unit assignments, mobile advisory, Lato configuration and branding
are carried over unchanged from the Mobile Lato build.

Historical `preview.png` and `preview-corridor.png` are not updated HUD screenshots.
Current test results and their scope are recorded in `source/unit-hud-qa.json`.

### Validation of this HUD update

37/37 HUD interaction checks passed in Chromium, including mouse, keyboard,
emulated touch, collapse/restore, focus, compact exit, and camera/lens preservation.
The 27 existing mobile-advisory and Lato-configuration checks also passed. Node.js
regressions passed: 21 window-layout checks, 10 ray-picker checks and 22 unit-tooltip
checks. All bundled JavaScript passed syntax checking.

These UI checks use the real packaged markup, styles, model and UnitPerspective
controller with an inert renderer. They do not constitute a fresh full-scene WebGL
render. Touch devices were emulated and font downloads were not retested.

To reproduce the HUD checks with Python, Playwright and Chromium installed:
`python source/test-unit-hud.py`. See `source/unit-hud-qa.json` for scope and
`source/hud-preservation-check.json` for SHA-256 checks of unchanged model files
and reference assets.
