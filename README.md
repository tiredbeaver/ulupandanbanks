# Ulu Pandan Banks — interactive architectural reconstruction

A self-contained HTML / CSS / JavaScript website reconstructed from the six supplied photographs of the architects' physical model and the three-page `Ulu Pandan Banks medium.pdf` extract.

**This is a detailed source-based reconstruction, not an exact or independently verified replica.** The site layout and storey schedules are constrained by the supplied plan. Façade geometry is reconstructed using recurring motifs visible in the photographs; it is not a measured, window-by-window survey. Concealed façades, precise shaft allocation and unsupplied dimensions remain inferred.

## Open the website

1. Extract the complete ZIP. Do not open `index.html` while it is still inside the archive.
2. Open `Ulu_Pandan_Banks_Website/index.html` in a desktop browser with WebGL 2 and hardware acceleration enabled.
3. No installation, internet connection, API key, package manager or external library is required.

The site uses local classic JavaScript files rather than modules or network requests. Its registered-plan texture is embedded so that the model and image export can work offline.

When a browser or organisation restricts local-file access, serve the extracted directory locally. With Python 3 installed, run `python start-local-server.py` from this directory; alternatively run `python -m http.server 8000 --bind 127.0.0.1` and open `http://127.0.0.1:8000`. A browser policy may still prohibit local addresses. Stop a local server with Ctrl+C. A static web host can serve the directory unchanged.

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

The photographs guide the charcoal, cream and blue palette; tall vertical fins; staggered rectangular façade frames; darker recessed glazing; low-rise bands; core articulation; white roof tanks; and planting. These are explicit 3D components, not a flat photographic texture pasted on generic boxes. However, the façade treatment uses procedural templates: exact pane counts, bay dimensions and frame placement are not verified for every elevation. Service yards and external core volumes are represented, not established as a surveyed service plan.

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
- `js/data.js`: model data loaded by the browser.
- `js/plan-texture.js`: embedded source-plan texture for offline operation.
- `source/model-data.json`: human-readable geometry and schedules.
- `source/sync-model-data.py`: validates basic schedules and writes JSON edits back to `js/data.js`.
- `source/footprint-tracing-check.png`: traced-outline registration check.
- `source/qa-results.json`: recorded browser smoke-test results and test limitations.
- `assets/photos/`: the six original supplied photographs, in upload order.
- `assets/plans/`: the original PDF, rendered reference pages and map raster.

To edit footprints, storey schedules or core placements, edit `source/model-data.json` and run `python source/sync-model-data.py`. The browser does not fetch JSON at runtime, so changing only the JSON without synchronising will not change the model. Façade-template changes belong in `js/model.js`.

Coordinates in the model data are pixels of the embedded plan. The world conversion is `x = (mapX - 640) × metresPerPixel`, `z = (mapY - 590) × metresPerPixel`; `y` is vertical. This is a local model coordinate system, not georeferenced survey data.

## Testing and compatibility

The generated code was exercised in Chromium using WebGL 2 / SwiftShader under Xvfb. Initialisation, finite vertex values, block selection/isolation, anatomy mode, height clipping, plan registration, origin-clean PNG canvas export and the source/fidelity drawer passed. No JavaScript runtime exceptions occurred in those checks. Details are in `source/qa-results.json`.

The test environment prohibits browser URL navigation, so testing loaded the same HTML/CSS/JavaScript locally into a browser page. Asset paths were checked separately. Direct-file launch, touch-device behaviour and cross-browser compatibility have not been independently tested. Long pointer-navigation stress checks were not completed in software rendering. Hardware acceleration is recommended; software rendering can be slow for this detailed model. To reduce scene complexity, hide planting and amenities or isolate a block.

## Sources and rights

Only the user's supplied six photographs and three-page PDF were used as architectural references. Original photographs and PDF bytes are retained for comparison. This reconstruction does not assert ownership of the photographs, brochure or underlying architectural design, and is not an official HDB product. Obtain any required permission before public redistribution of source materials or design imagery. No external font files, trackers, analytics, web services or third-party runtime libraries are included.
