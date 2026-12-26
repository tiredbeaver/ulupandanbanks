# Ulu Pandan Banks — Sun direction mode

Complete HTML/CSS/JavaScript website based on the accepted H&MC edition. Extract the **entire ZIP** and open **`Ulu_Pandan_Banks_Sun_Direction/index.html`** in a browser with WebGL 2 enabled. Keep the directory structure intact. No build step or external JavaScript library is required.

For browsers that restrict local files, run the included launcher from the extracted folder:

```sh
python start-local-server.py
```

The model and solar calculations work offline. Lato is requested from Google Fonts when online; offline an installed Lato or a system sans-serif fallback is used. No font files are bundled.

## Open the new mode

**Sun direction** is in the left sidebar **after Explore a block and before Representation**. Select **Explore sun direction** to open the floating popup.

The **Month** slider runs from **Jan to Dec**, initially **April**. The **Time of day** slider runs from **7 am to 7 pm** in five-minute steps, initially **4 pm**. Each selection represents the **15th of that month in 2026**, in **Singapore time (UTC+8)**. Sunrise, sunset, sun bearing and elevation are displayed alongside a north-up bearing indicator and a daily elevation profile.

Changing either slider updates the actual directional light, façade shading, cast shadows, light colour and scene brightness. Low sun is weaker and warmer; below-horizon selections show diffuse twilight without a direct beam. The calendar and longitude correction are calculated, so neither solar noon nor sunset is forced to a fixed clock hour.

**Minimise/expand** is at the popup's top-right. Minimising does not stop the study, move the camera or reset the sliders. The model remains orbitable while the popup is expanded. **Exit sun mode** restores the previous studio light. Global Reset exits the mode as well.

## Unit perspectives and neighbouring projects

Sun direction can run alongside **Unit Perspective Mode**. Changing the sunlight does not move the fixed unit eye, viewing direction or lens. Either mode can be exited independently. On mobile layouts, the popup collapses while selecting a façade; reopening it in a unit view minimises the unit HUD to leave room for the solar controls.

Neighbours remain hidden initially. Enable **Neighbouring projects → Show surrounding projects** to include Vista, Glades, the retained park, Dover MRT and other modelled context in the sun study. The popup warns when hidden neighbours, isolation, a height cut or disabled planting omit possible shadow casters. The translucent H&MC concept mass retains its existing transparency and does not cast an opaque building shadow.

**Save image** includes the selected month/date, SGT time and solar bearing/elevation in the PNG. Existing unit-view annotations are retained too.

## Scope and assumptions

The solar geometry uses NOAA/Meeus equations at approximate estate coordinates **1.31° N, 103.78° E**, with the model's existing north-up orientation. The 15th is a representative day, **not a monthly average**.

Light colour, ambient illumination and attenuation are an **illustrative clear-sky treatment**, not measured weather, irradiance, indoor daylight or heat gain. Shadows are limited by the reconstructed geometry, active layers and the finite-resolution shadow map. This is not a surveyed or engineered sunlight assessment. Detailed assumptions, sources and editable files are in **`source/sun-direction-notes.md`** and **Source material → Fidelity**.

## Preserved from the accepted model

All instance positions, dimensions, colours/material metadata and static geometry remain identical to the input H&MC package. No canal, road, building, carpark, tree, sky bridge, station or H&MC footprint has moved. The corrected ground meshes and five-metre setbacks remain. Unit picking and hover numbering are unchanged.

The sidebar retains **only four Viewpoint presets** and keeps **Neighbouring projects above Viewpoints**. The olive logo, Lato font request, mobile unit advisory, streamlined/minimisable unit HUD, labels and optional context remain.

## Validation and previews

Validation passed: **30 solar numeric checks, 22 geometry/preservation checks, 56 actual Chromium/WebGL browser checks and 102 existing core regression checks**.

Current-release reports and screenshots use the **`source/sun-*`** prefix. The tests include numerical solar checks against an independent NOAA approximation, unchanged model geometry, real WebGL shadow pixels, seasonal/time slider changes, popup state, Unit Perspective interoperability, PNG export and emulated touch layout. External font loading is blocked in browser tests for deterministic offline results.

`preview.png` shows the new panel with April afternoon light. `preview-evening.png` shows the same camera under lower, warmer evening sunlight. These are actual browser renders, not image-generated scenes.

Historical reports/previews remain in the package for provenance and do not imply that every old browser suite was rerun. Physical devices, Safari/Firefox and live font delivery have not been independently tested.
