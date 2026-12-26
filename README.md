# Ulu Pandan Banks — dawn and dusk window lighting

Extract the entire ZIP and open **`Ulu_Pandan_Banks_Window_Lighting/index.html`**
in a WebGL 2-capable browser. Keep all folders together. The included launcher
`python start-local-server.py` is available where browsers restrict local files.
No build step, external JavaScript library or API key is required. Lato is
requested from Google Fonts when online; an installed font or system fallback
is used offline. No font files are bundled.

## Using the feature

Open **Sun direction → Explore sun direction**. A fixed selection of about 20%
of the residential window-glazing groups glows warm white during either of these
Singapore clock-time intervals, for every selected month:

- **7:00 am through 8:00 am, inclusive** (420–480 minutes after midnight).
- **6:00 pm through 7:00 pm, inclusive** (1080–1140 minutes after midnight).

The normal five-minute slider step remains. Thus 8:00 am is on, 8:05 am is off;
5:55 pm is off, 6:00 pm is on, and 7:00 pm is on. The April / 4:00 pm default
has window lights off. These periods implement the requested visual schedule,
not a sunrise/sunset or automatic occupancy calculation.

The same window selection is used on every load, date/month, time change and
context toggle. No per-frame randomisation, flickering or animated occupancy is
used. Banks has **1,010 selected window groups out of 5,050**. With Vista and
Glades shown, **2,196 out of 10,978** residential glazing groups are selected.
The count is rounded to 20% separately for each residential block.

The popup reports whether window lights are on. Minimise/expand leaves lighting
active. Unit Perspective, source-plan controls, surrounding-project visibility,
height cuts and block isolation retain their existing behaviour. Exiting Sun
Direction Mode returns the panes to the original unlit studio appearance.

## Rendering and scope

The effect uses a warm **emissive glazing shader**. Selected panes remain visibly
lit in exterior shadow and at twilight while their existing frames and mullions
stay dark. It applies to full-height and the corrected half-height residential
windows, including Vista/Glades when those context models are visible. Train
windows, service-yard grilles, core details and the H&MC cuboid are excluded.

This is an illustrative interior-light appearance, not individually simulated
point lights, interior room geometry, light spill onto neighbouring surfaces,
or a photometric/energy calculation. The implementation does not add geometry,
extra light shadow maps or per-window draw calls. The existing source geometry,
opening schedules and picking metadata remain unchanged; a fixed 0/1 flag is
written only to the GPU upload copy of each glazing instance.

## Changed runtime files

- `js/engine.js`: fixed selection and GPU glazing emission.
- `js/solar.js`: inclusive clock-time gate in the solar-light state.
- `js/sun-mode.js`: window-light status and export-caption annotation.
- `index.html` and `css/style.css`: a small status line in the existing popup.

All geometry generators/data, `js/app.js`, and Unit Perspective/picking scripts
are unchanged. This includes the canal trough/base correction, H&MC, lower-block
window heights, 57C drop-off, roads, landscaping and MRT features. The latest
header notice, source-plan show/hide buttons, absent Fidelity tab, four Viewpoint
presets and sidebar section order are retained.

## Validation

Current-edition reports use the `source/window-lighting-*` prefix. The pure
geometry/time test is `source/test-window-lighting.cjs`; supply the extracted
previous Interface Update directory as an optional argument to compare every
instance/static vertex and relevant metadata. The real-browser test is
`source/test-window-lighting-browser.py` (Chromium/Playwright under Xvfb).

Browser tests use actual WebGL2 with SwiftShader, reduced test rendering density,
and blocked external font requests. They include a five-window GPU fixture with
identical sunlight in both frames so emission can be tested independently of
sunlight changes. Physical devices and other browser engines are not certified.
Earlier QA reports/previews are historical, not evidence they were rerun for this
release. The preceding README is under `source/history/pre-window-lighting/`.

Release verification: **59 new geometry/time/preservation checks, 41 real
Chromium/WebGL2 checks, and 132 existing regression checks passed.** Current
results are summarised in `source/window-lighting-qa-summary.json`.
