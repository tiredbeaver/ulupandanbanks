
## Topography update

This edition applies an illustrative terrain relationship requested in chat:

- canal water and both canal-bank walking / cycling routes sit about **2 m below** the residential block / plaza datum
- Commonwealth Avenue West, its roadside active-mobility reserve, MRT viaduct and Dover MRT massing sit about **2 m above** the residential block datum
- the Dover MRT plaza connector now steps down toward the plaza
- roadside trees near the plaza–station connector are removed

# Ulu Pandan Banks — 30-metre canal and paths on both banks

Complete HTML/CSS/JavaScript viewer, based on the accepted Canal Realigned edition.
Extract the whole ZIP and open **`Ulu_Pandan_Banks_Canal_30m/index.html`** in a browser with WebGL 2. Keep the folders together. The optional local-server launcher is:

```sh
python start-local-server.py
```

No build step, external JavaScript library or API key is required. The model works offline. Lato is requested from Google Fonts when online; an installed font or system fallback is used offline. No font files are bundled.

## This edition

The **waterbody is 30 metres wide throughout the modelled canal**, from the western Vista section, along Banks, and through the eastern Glades section. The width is measured **perpendicular to the bank**. Walking/cycling paths, verges and edge walls are outside that 30 metres.

The development-side bank is unchanged from the accepted red-line correction. Every accepted bank vertex is retained. The opposite (northern) bank is rebuilt as a parallel 30-metre offset. Previous independent water polygons and single-bank connector strips are no longer rendered, so there are no residual wide water patches or competing path alignments.

Both banks have the same arrangement, moving inland from the water:

**Water → bank wall and 1.0 m grass verge → 2.2 m grey walking path → 3.0 m red cycling lane → grass.**

The walking path directly adjoins the cycle lane. Cycle centre markings, bicycle stencils, paving joints, low planting and water-side railings are included. One set of shared offsets and marking positions spans all three project sections, so water and paths meet exactly when surroundings are enabled. The complete modelled reach is approximately 824 metres long; this is a model length, not a surveyed canal measurement.

The Vista promenade is connected to the new grey path. Existing ground planting is retained except where it would intrude into water or the new paths. The previously corrected green infill beside Vista remains actual dry terrain.

### Glades canal bridge

The 30-metre channel requires a small extension to the existing bridge underside coverage. The road alignment, carriageways and viaduct are not moved. Walking and cycling routes remain continuous at **marked, level crossings** of the existing bridge approaches. Obstructing kerb/divider fragments and railing sections are opened at the crossings. These are illustrative model treatments—not engineered underpasses, surveyed crossings or a traffic/accessibility design.

## Inspect

Choose **Viewpoints → 30 m canal · both banks**. It enables the surrounding-project layer and frames the complete canal.

The website still starts with surroundings **hidden**. In the default view, both paths and the 30-metre canal are visible along Banks. Vista and Glades extensions appear with **Show surrounding projects**. The previous **Corrected western canal** viewpoint is also retained.

Current preview images:

- `preview.png`: actual WebGL overview of the new water and both-bank routes.
- `preview-west-bank.png`: close view of the retained alignment and greenery near 58A/Vista.
- `preview-bridge-crossings.png`: the paired routes at the Glades canal bridge.

These are actual model renders, not generated illustrations. Screenshots use reduced test pixel density with shadows disabled for software-rendering performance. Earlier previews and the prior README are under `source/history/pre-canal30/`.

## Preserved

Banks, Vista and Glades residential structures, all three carparks, level-34 sky bridges, the MRT viaduct/track geometry, six-car train and Dover MRT station/footbridge are unchanged. Dover retains its alignment with the green plaza. Removed road/viaduct labels have not returned.

Unit Perspective Mode, unit-number tooltips, mobile advisory, merged unit/location/level display, HUD minimise/restore, camera controls, PNG export, olive logo and Lato settings are retained. No new residential selection targets are added.

## Editable source and regeneration

- `source/model-data.json` → `canalNetwork`: active geometry settings, fixed bank, offset vectors, water width, path bands, marking stations, visibility sections and bridge integration information.
- `source/canal-network.json`: matching readable data snapshot.
- `source/build-canal-network.py`: reproduces the geometry and crossing integration from the saved previous-version input. Requires NumPy and Shapely only at development time; the website itself does not use Python.
- `source/canal30-input.json`: previous accepted bank and bridge geometry used for reproducible regeneration.
- `js/frontage.js`, namespace `UPB.Canal`: builds the continuous water, banks, walking paths, cycle lanes, markings and railings. This module also supplies planting-clearance checks.
- `js/model.js`: renders the Banks canal section instead of its legacy independent polygons.
- `js/surroundings.js`: renders the western and eastern sections and preserves the previously corrected greenery.
- `js/app.js` / `index.html`: the additional canal inspection preset and updated source notes.

Run `python source/build-canal-network.py` to regenerate the shared data, bridge-crossing trims and offline JavaScript data files. Accepted bank vertices are not smoothed or moved. Parallel joins are computed on the original bank before subdivision to avoid short-segment folds. The water width is independently checked against the rendered offset geometry.

## Verification

This release passed **29 independent geometry checks**, **25 preservation / actual-mesh checks**, **25 real Chromium/WebGL browser checks**, **102 existing regression checks** and syntax checks for all 10 JavaScript files.

Current-release results are named **`source/canal30-*`**. Earlier reports are retained as history and are not additional current-release tests.

- `test-canal30-geometry.py`: independent width, bank preservation, self-intersection, water/path separation, seam continuity, full route coverage, bridge coverage and data-parity checks.
- `test-canal30-preservation.cjs`: compares the previous package with the current one, including unchanged buildings/carparks/sky bridges/rail/station geometry, interaction scripts, opening schedules and actual rendered water/path ray intersections.
- `test-canal30-browser.py`: real Chromium/WebGL 2 integration checks under Xvfb/SwiftShader. No renderer stub. Tests use reduced pixel density, disabled shadows and blocked external fonts.
- `canal30-regression-*.log`: rerun window-layout, ray-picker, unit-tooltip, sky-garden and surroundings tests.

The 30-metre dimension follows the requested model specification. Path widths, finishes, planting and crossing details are modelling assumptions. No claim is made that these are the surveyed existing canal width or approved infrastructure. Physical touch devices, other browser engines and live Google Fonts delivery are not newly certified.
