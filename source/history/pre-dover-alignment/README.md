# Ulu Pandan Banks — boundary routes edition

A complete HTML / CSS / JavaScript architectural viewer, based on the previous Ghim Moh Link edition. The latest changes follow the user's annotated screenshot, not a surveyed road plan.

## Open

Extract the entire ZIP, then open **`Ulu_Pandan_Banks_Boundary_Routes/index.html`** in a WebGL 2 browser. Keep the folders together. No build step, JavaScript library, API key or internet connection is required for the model.

For browsers that restrict local files, run `python start-local-server.py` from this folder. Lato is requested from Google Fonts online; an installed font or system sans-serif fallback is used offline. No font files are included.

## This update

### Pedestrian spurs stop at the cycling lane

The ground pedestrian path at Banks and the path beside Glades' carpark that previously projected across the red cycling lane and into Commonwealth Avenue West are shortened. Their full widths, not only their centre points, are kept back at the cycle-lane edge. The associated covered-walkway segment and supports at Banks use the shortened geometry too.

The misplaced slip lane at the far end of the frontage is deleted rather than painted over. The already-removed direct vehicular accesses remain removed.

### A continuous route around Glades

The existing frontage paths now turn around the development corner and follow the eastern boundary toward the canal. From the buildings outward, the arrangement is:

**Development → grey pedestrian path → red cycling lane → grass verge → Ghim Moh Link.**

The grey and red surfaces directly abut. They use one shared smooth alignment, so their widths and adjacency remain consistent around the corner. The old straight path tail beyond the corner is removed; it no longer runs through the turning road.

Ghim Moh Link lies outside and parallel to this active-mobility route. It retains two lanes per direction, with direction arrows and a central divider. The near-side two-lane carriageway curves out of Commonwealth Avenue West. The opposite carriageway has its own approach back to Commonwealth Avenue West instead of incorrectly curving into the same traffic stream.

The internal estate road remains connected to the near-side carriageway only. Its left-in/left-out mouth has a splitter and left-turn marking, with no break across the main median. The cycle and pedestrian route continues across this estate entrance.

At the canal, the road and active-mobility paths pass over a modelled bridge with an underside, edge fascia, abutments and protective rails. The contextual canal is extended beneath the crossing; the bridge is not placed on dry ground.

### Inspect it

Choose **Viewpoints → Glades corner & link**. This preset enables the surrounding-project layer and frames the revised corner. The normal startup view remains Banks-only, with surroundings hidden.

The roads, paths and bridge are non-interactive context, not selectable flats. They are visible in Unit Perspective Mode whenever the surrounding-project layer is enabled.

## Preserved

The Banks, Vista and Glades residential shells, windows, cores and terraces; all three carpark structures; level-34 sky bridges; the stationary train; and the existing Dover station model are unchanged. Geometry comparisons for this release are recorded in `source/boundary-route-preservation.json`.

The olive logo, Lato styling, unit-number tooltips, mobile notice, merged level/location text, HUD minimise/restore, camera controls and PNG export remain.

## Assumptions

This is architectural context massing, not an approved highway, bridge or accessibility design. The boundary alignment follows the marked screenshot and the existing registered estate model. Junction geometry, gradients, signal/control details and structural dimensions are illustrative.

The model retains the existing 2.2 m grey pedestrian path, 3.0 m red cycle lane and 2.4 m verge assumptions. The rounded corner uses an illustrative 36 m cycle-centre radius. The near-side road tapers from the existing two 4 m Commonwealth lanes to two 3.5 m Ghim Moh Link lanes; the opposite carriageway has two 3.5 m lanes and a separate approach. These values are modelling choices, not verified measurements of the real streets.

The road / viaduct alignment inherited from the previous edition is otherwise unchanged. This update does not verify the unfinished earlier viaduct-relocation instruction or correct unrelated details of the prior Dover station reconstruction.

## Editing and reproduction

- `source/build-boundary-routes.py` contains the curve controls and builds continuous surface meshes, the junction, markings, canal bridge and path clipping. It needs NumPy and Shapely **only to regenerate edited geometry**; the website does not.
- `source/boundary-routes-data.json` records the generated geometry and audit details. It is also embedded under `frontage.boundaryRoutes` in `source/model-data.json` and `js/data.js`.
- `source/boundary-original-paths.json` preserves the original pedestrian paths for reproducible, idempotent clipping.
- `js/frontage.js` renders the common frontage and boundary-route meshes, and shares the same paved footprint with tree-clearance checks.
- `js/surroundings.js` appends the optional road / path / bridge geometry and extends the canal beneath it. The previous Glades edge road, old extension and old slip-lane generators are removed.
- `source/surroundings-data.json` and `js/surroundings-data.js` retain the other project data; the obsolete Glades road configurations have been removed.

From this folder, run `python source/build-boundary-routes.py` after editing its curve controls. It updates the canonical JSON and the offline JavaScript data together.

## Validation

Current-release reports:

- `source/boundary-route-geometry-tests.json`: checks the delivered mesh geometry, not just settings, for path termination, adjacency, continuous connections, road/path separation, lane treatment and the canal crossing.
- `source/boundary-route-preservation.json`: compares the unchanged residential structures, carparks, sky bridges, train, station and interaction files with the preceding package.
- `source/boundary-route-browser-tests.json`: actual Chromium WebGL 2 checks, including context visibility, the new preset, real façade picking, HUD behaviour and PNG output. Software-renderer tests use reduced pixel density and block external font requests; no renderer stub is used.
- `source/boundary-test-*.log`: existing window, picking, tooltip, sky-garden and context regressions rerun for this edition.

Older reports and historical preview images are retained under `source/` for provenance, not as evidence that every historical check was rerun. Physical touch devices, other browser engines and live font downloading are not certified.

## Images

The latest preview files at the package root show this edition. Historical previews have been moved to `source/history/pre-boundary-routes/`. The user's marked-up correction is retained at `assets/plans/boundary-route-markup.webp`.
