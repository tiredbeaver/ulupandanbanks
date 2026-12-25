# Ulu Pandan Banks — green frontage edition

A complete HTML/CSS/JavaScript architectural viewer. This package includes all earlier Banks corrections, the optional Vista/Glades models, level-34 connected gardens, Unit Perspective Mode and the streamlined, minimisable HUD.

## Open the website

Extract the whole ZIP and open `Ulu_Pandan_Banks_Green_Buffer/index.html` in a desktop browser with WebGL 2 enabled. Keep the directory structure intact. No build step, API key or external JavaScript library is required.

Browsers that restrict local files can use the included launcher:

```sh
python start-local-server.py
```

The model runs offline. Lato is requested from Google Fonts when online; an installed Lato or a system sans-serif fallback is used offline. No font files are bundled.

## What changed

The frontage of the three carparks now has a landscaped buffer between the buildings and Commonwealth Avenue West:

**Carpark → grass → grey pedestrian path → red cycling lane → grass → carriageway.**

The pedestrian and cycling surfaces directly abut. They do not have a strip of grass between them. The path geometry and its markings share the same coordinates at each project boundary, rather than overlapping separate, differently aligned road fragments.

- Banks: carpark block 56, visible in the default Banks-only view.
- Vista: carpark block 61, visible when surrounding projects are enabled.
- Glades: carpark block 55, visible when surrounding projects are enabled.

Grass infill follows the front edges of all three existing carpark footprints. The carparks and residential buildings have not moved. Access approaches cross the verge, and the two path finishes continue across those crossings. Large ground trees are kept back from the paths; low planting and occasional seats are confined to the grass.

### Inspect the update

Choose **Viewpoints → Roadside buffer** for a close view of the Banks frontage. Enable **Show surrounding projects** to see the Vista and Glades sections. **Fit all projects** remains available for the wider model. The surrounding projects still start hidden.

The buffer, roads, viaduct and train are context geometry, not selectable units. They are visible as modelled obstructions from Unit Perspective Mode. Visibility of the two neighbouring frontage sections follows the existing surroundings toggle.

## Geometry assumptions and the unfinished viaduct instruction

This is an illustrative model adjustment, not a surveyed street or infrastructure design.

| Component | Assumed model dimension |
|---|---:|
| Pedestrian path | 2.2 m wide |
| Cycling lane | 3.0 m wide |
| Grass between cycle lane and road | 2.4 m wide |
| Minimum additional carpark-side grass strip | 2.5 m wide, plus variable infill |
| Each carriageway | 16.0 m, divided into four lanes |
| Central road reserve | 11.2 m wide |
| Viaduct deck bottom above the common model datum | 8.4 m |

The previous road left almost no space beside part of Banks' carpark after it was widened. This edition moves the **shared road/median/viaduct corridor 12 m outward from the former Banks road alignment**, retaining the existing buildings. It uses the existing Banks road direction as a single frontage reference across all three project sections. These neighbouring road transitions are not independently surveyed.

The user's latest viaduct sentence ended at **“misplaced at”**. No separate intended relocation has been inferred from that incomplete instruction. The viaduct is kept over the modelled central road reserve: the carriageways, median, piers, deck and two tracks share the same reference alignment. The simplified stationary six-car train sits on one track. This does **not** establish that the real viaduct is correctly positioned.

Access geometry, crossing markings, benches, plants, road widths and active-mobility widths are schematic. The site uses the existing common flat terrain datum; no kerb, drainage or accessibility engineering is implied. There is no traffic simulation and the train is not a detailed rolling-stock model.

## Features retained

The seven Banks residential blocks, their 62 numbered stacks, 5,050 outward W1 window groups, solid side/corridor-facing walls, service-yard and core representations, stepped heights and sky terraces remain. The two level-34 sky bridges and the continuous 58C–57A–57D garden route remain.

Unit Perspective Mode still supports facade-point selection, unit-number hover tooltips, fixed-position look-around, lens adjustment, the mobile advisory popup, merged location/approximate level text, HUD minimise/restore, return-to-estate state restoration and PNG export. The olive-green logo and Lato font requests remain.

Vista and Glades remain optional, non-interactive context, with red and green core accents respectively, their own height schedules, carparks and the retained park. Their alignment, facade detail and landscaping remain approximate. The original photographs and supplied PDFs are retained in Source material.

## Editable files

- `js/frontage.js`: continuous frontage bands, access crossings, road markings, viaduct geometry, simplified train and paving-clearance helper.
- `source/model-data.json`, under `frontage`: canonical editable corridor settings and carpark front edges. Run `python source/sync-model-data.py` after editing to regenerate `js/data.js`.
- `source/frontage-data.json`: a convenient snapshot of this edition's frontage settings; it is not loaded directly by the browser.
- `js/model.js`: Banks geometry and its independent frontage section.
- `js/surroundings.js`: optional neighbouring frontages and landscape clearance.
- `js/app.js` and `index.html`: Roadside buffer preset and fidelity notes.

All geometry uses the existing world-coordinate convention. Station runs along the frontage; offset runs outwards from the carparks. The three segments have exact shared endpoints and are tagged with their existing visibility-layer IDs.

## Validation

Current-edition results are in `source/green-buffer-*.json` and `source/green-buffer-qa-summary.json`. These distinguish new frontage tests from regression results. Earlier reports and previews are retained as historical material, not proof that every earlier browser test was rerun for this release.

Geometry checks cover path widths and adjacency, continuity at both section boundaries, carpark clearance, road/viaduct median alignment, six train carriages, planting exclusions, actual ray intersections with the paved surfaces, optional-layer visibility and non-interactivity.

A geometry comparison confirms that the Banks residential shells, facade glazing/frames, service yards, cores, terraces, roof geometry and shared sky bridges are unchanged. Window schedules and selectable building bounds are unchanged.

Browser checks use real Chromium WebGL 2 rendering via software rendering/Xvfb, not a renderer stub. External font requests are blocked during testing; screenshots use a reduced rendering pixel ratio. Test coverage and any limitations are recorded in the current-edition reports. Physical devices and other browser engines are not certified.

## Reference images

- `preview.png`: all three projects and the continuous green frontage.
- `preview-banks-only.png`: closer default-layer frontage view.
- `preview-buffer-plan.png`: top-down view of the adjoining paths, reserve and median.

Historical model previews are stored under `source/history/`.
