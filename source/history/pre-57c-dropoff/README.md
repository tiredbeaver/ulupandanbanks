# Ulu Pandan Banks — green ground and continuous internal road spine

Extract the whole ZIP and open **`Ulu_Pandan_Banks_Green_Road_Spine/index.html`** in a desktop browser with WebGL 2. No installation, build step, external JavaScript library, or API key is needed. For browsers that restrict local files, run `python start-local-server.py` from this folder.

## Changes

### The accepted ground meshes are retained, with a matching green finish

Banks now uses **`#8c9761`, grass material 4**, exactly the colour and procedural material used for Vista and Glades' main ground surfaces. The brown timber treatment and plank pattern are no longer applied. The accepted boolean-cut ground vertices, triangulation, five-metre setbacks and canal/path clearances have not been regenerated or moved. The retained park retains its separate darker-green finish.

### Vista 64A connects to Banks 58C

A new **approximately 136 m internal link** joins the road in front of Vista 64A to the existing main road in front of Banks 58C. It follows the residential side of Vista's carpark rather than crossing the carpark or introducing another access from Commonwealth Avenue West. The existing Banks-to-Glades connection is retained, giving one connected internal road spine across all three developments.

The added carriageway is **7.2 m wide, one 3.6 m lane each way**, with a dashed centreline. Shared curve vertices make a continuous paved strip; its ends match the existing pavement levels. The schematic alignment clears the Vista carpark edge by more than 3 m. The road does not intersect residential footprints or the canal-side walking/cycling routes.

Only trees/shrubs inside the new road's clearance corridor are removed; planting elsewhere is not resampled. One covered-walkway spur is shortened at the new verge to keep its canopy and columns out of the carriageway. Its ground-level pedestrian connection is retained. The existing carpark-access branch remains.

## Inspect

Choose **Viewpoints → Vista–Banks road link**. This enables surroundings and frames the new link. The surrounding projects still start hidden. The Banks section of the added road remains visible in the default Banks-only model; the Vista end follows the existing surroundings toggle. Neighbouring projects remains above Viewpoints in the sidebar.

The added road is not an interactive residential surface. Existing block selection, unit-number hover tooltips, Unit Perspective, mobile advisory, minimisable HUD, Lato styling and olive logo are retained.

## Preserved

The complete canal geometry, 30 m water width, both-bank paths, existing levels/slopes, ground meshes, residential façades and unit schedules, carparks, sky gardens, Commonwealth Avenue West, Ghim Moh Link, viaduct, train, Dover station and its plaza connector are unchanged. Earlier label removals are retained.

The horizontal alignment, road widths, gradients and crossing details are model assumptions, not surveyed or engineered road design. This update does not validate or redesign the preceding topography.

## Editable files

- `source/model-data.json`: active ground material and `roadSpine` geometry.
- `source/green-ground-finish.json`: accepted ground meshes with the current green material metadata.
- `source/road-spine-data.json`: road samples, visibility sections, anchors, widths, canopy trim and geometry audit.
- `source/build-road-spine.py`: regenerates the link from existing model anchors; requires NumPy and Shapely for authoring only.
- `js/frontage.js`, `UPB.RoadSpine`: road rendering, vegetation clearance and covered-walk trim helper.
- `js/model.js` / `js/surroundings.js`: insert the Banks / Vista sections and omit obstructing planting.

After editing model data, run `python source/sync-model-data.py`. The historical filename `source/build-boardwalk-ground.py` is retained for compatibility, but its active output now uses the green grass finish. The old brown snapshot and preceding README are archived under `source/history/pre-green-road-spine/`.

## Validation and previews

**21 geometry/data checks, 18 runtime/preservation checks, 24 actual Chromium/WebGL browser checks and 102 existing regression checks passed.**

- `preview.png`: the added road link from the street side.
- `preview-plan.png`: top-down view of the connection.
- `preview-neighbourhood.png`: matching green grounds across all three developments.

Current reports are named `source/green-spine-*.json` and `source/green-spine-*.log`. They distinguish geometric/data checks, runtime preservation/ray tests, real browser integration and the existing regression suites. Previous reports and screenshots are historical, not current-release verification.

Real browser tests use Chromium/WebGL 2 via SwiftShader under Xvfb. Screenshot pixel density is reduced and shadows are disabled for software-renderer testing; no renderer stub is used. External font requests are blocked in tests. Physical mobile devices and other browser engines are not independently tested.

The model remains offline-capable. Lato is requested from Google Fonts when online, otherwise an installed font or sans-serif fallback is used. No font files are bundled.
