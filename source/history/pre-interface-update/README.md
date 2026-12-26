# Ulu Pandan Banks — low-rise window heights

Extract the complete ZIP and open **`Ulu_Pandan_Banks_Lowrise_Windows/index.html`** in a browser with WebGL 2 enabled. No build step or external JavaScript library is required. For a local server, run:

```sh
python start-local-server.py
```

## Changed glazing

This revision applies the user's window-height correction to **58A, 58B, 57B and 57C**, on every occupied residential floor of all four paired wings in each block (16 pairs total).

In each pair, the **two central recessed living/dining window groups are completely unchanged**, including their original 2.40 m glass height, 0.30 m sill, width, recess, location and frames. One is assigned to each flat in the pair. The middle openings are selected by projection onto each wing's horizontal axis, not by array order; this also handles rotated/mirrored wings and the six-opening three-room layout.

**All other outward windows in these pairs are halved from 2.40 m to 1.20 m.** The top edge stays at 2.70 m above its floor: the sill is raised from 0.30 m to 1.50 m. Keeping the heads aligned is a modelling assumption, not a measured elevation. The original solid wall is exposed below the smaller glass; no additional side or corridor windows are introduced. Window jambs, horizontal frames and mullions use the new opening dimensions; the architectural façade bands/fins remain.

| Block | Full-height central instances retained | Half-height instances |
|---|---:|---:|
| 58A | 48 | 130 |
| 58B | 48 | 134 |
| 57B | 80 | 218 |
| 57C | 80 | 222 |
| **Total** | **256** | **704** |

These are repeated rendered window-group counts, not unit counts or individual glass-pane counts. Total Banks opening count stays 5,050: 4,346 full-height and 704 half-height.

## Preserved

Geometry comparison with the Canal Trough Fixed edition checks that **only the vertical position and height of the affected glazing and its opening frames/mullions change**. All static triangles are identical. The recessed central windows, tall Banks blocks, Vista and Glades façades, solid wall shells, service yards, cores, floor/roof schedules, planting, ground meshes, roads, carparks, sky gardens/bridges, H&MC, Dover MRT and train remain unchanged.

The 30 m canal trough, 5 m depth, 5 m central stream and unobstructed base clearance are retained. Sun Direction Mode, Unit Perspective picking/hover unit numbers, minimisable HUDs, mobile advisory, four Viewpoint buttons, reordered sidebar, olive logo and Lato typography remain. Surrounding projects still start hidden. Lato is requested online; installed-font/system fallbacks are used offline. No font files are bundled.

## Inspect

Use **Explore a block** to focus 58A, 58B, 57B or 57C. Isolation helps compare the central full-height pair against the higher-sill bedroom windows. No new viewpoint preset has been added.

- `preview.png`: real-rendered Block 58A overview.
- `preview-detail.png`: real-rendered paired stacks 281 / 283, with retained central glazing and shorter outer glazing.

## Editable source

- `source/model-data.json`: canonical opening schedules; half-height openings have `kind: "halfHeight"`, `height: 1.2` and `sill: 1.5`.
- `source/lowrise-window-rule.json`: exact central/shortened IDs for all 16 pairs, assumptions and counts.
- `js/data.js`: browser copy; regenerate using `python source/sync-model-data.py`.
- `js/model.js`: both outward window types share the same placement, frame/mullion generation and unit-instance mapping.
- `js/app.js`: live source notes distinguish the user-corrected low-rise heights from the 58C reference topology.

Opening IDs are intentionally stable. `W1` within an existing ID refers to its original reference/template, not its current rendered height; the `kind` and dimensions are authoritative. Reference drawings and their original legends have not been edited.

## Validation

**62 geometry/preservation checks, 32 actual Chromium/WebGL checks and 132 regression checks passed.**

Current-edition reports and reproducible scripts are named **`source/lowrise-*`**, **`source/test-lowrise-windows.cjs`** and **`source/test-lowrise-browser.py`**. Geometry checks include every pair/floor schedule, exact non-window preservation, actual ray hits on upper glass versus lower wall, metadata preservation and source/browser data parity. Browser checks use real Chromium WebGL 2 with SwiftShader under Xvfb, not a renderer stub. External web fonts are blocked during testing.

Historical reports retained elsewhere under `source/` describe their original editions, not additional current-release tests. The previous README and root previews are archived under `source/history/pre-lowrise-windows/`. Physical devices, other browser engines and live web-font loading are not independently verified for this release.
