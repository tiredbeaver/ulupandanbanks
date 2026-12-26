# Ulu Pandan Banks — canal trough base clearance

Extract the entire ZIP and open **`Ulu_Pandan_Banks_Canal_Trough_Fixed/index.html`** in a browser with WebGL 2 enabled. Keep all subfolders together. A Python local-server launcher is included:

```sh
python start-local-server.py
```

## Correction

The cream display boards were still at their earlier elevations after the canal was deepened. Their top faces cut across the lower slopes, dry bed and narrow stream.

Both boards now sit **below the actual trough floor**:

| Surface | Height in model coordinates |
|---|---:|
| Canal lip | −1.785 m |
| Flat concrete bed | −6.785 m |
| Central water surface | −6.705 m |
| Banks-only display board: upper face | −7.535 m |
| Neighbourhood display board: upper face | −7.735 m |

There is **0.75 m clearance below the bed** for the Banks board and **0.95 m** for the neighbourhood board. The latter remains slightly lower to avoid coplanar board faces. Board heights are derived from the same cross-section values as the rendered trough, rather than a separate legacy water elevation.

The **30 m canal top width, 5 m depth, 10 m flat-bed width and 5 m central stream** are unchanged. The depth and widths are illustrative model dimensions, not surveyed engineering specifications.

## What is unchanged

Exactly two existing instance coordinates change: the vertical centre of each display board. All remaining instance data and all static triangles are unchanged from the input Canal Trough package. Buildings, landscaping, canal paths, bridges, roads, station, train, H&MC, materials, labels, picking, unit-view controls, Sun Direction Mode and the four Viewpoint presets are retained. Surroundings still start hidden.

Enable **Neighbouring projects → Show surrounding projects** to inspect the full canal. The fix also applies in the default Banks-only view.

## Scripts

- `js/frontage.js`: exposes `UPB.Canal.profile`, using the existing rendered trough dimensions and elevations.
- `js/model.js`: positions the Banks display board below `profile.baseY`.
- `js/surroundings.js`: positions the optional neighbourhood board below the same floor.

No external JavaScript library, API key or build step is needed. Lato uses the existing optional online font request and offline fallback. No fonts are bundled.

## Validation

**28 geometry/preservation checks and 17 actual Chromium/WebGL browser checks passed.** Current reports are `source/trough-base-geometry-tests.json` and `source/trough-base-browser-tests.json`. The geometry comparison checks both corrected board elevations and that all other mesh data remain identical. Actual downward intersections test the concrete bed and water across west, Banks and east sections.

Browser checks use real Chromium/WebGL 2 via SwiftShader under Xvfb, with reduced test pixel density and external fonts blocked. They verify visible stream/bed pixels, optional context, Sun Direction controls and PNG export. Physical devices and other browser engines are not certified.

Earlier reports and screenshots are historical. The preceding README and top-level previews are retained in `source/history/pre-trough-base-fix/` and are not current trough-clearance validation.

`preview.png` and `preview-detail.png` are current actual browser renders of the cleared trough.
