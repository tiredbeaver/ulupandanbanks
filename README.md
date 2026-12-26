# Ulu Pandan Banks — H&MC landscaped parcel

Complete HTML/CSS/JavaScript viewer based on the accepted **Viewpoints Simplified** edition. Extract the whole ZIP and open `Ulu_Pandan_Banks_HMC/index.html` in a desktop browser with WebGL 2 enabled. No build step or external JavaScript dependency is required. The included local-server option is:

```sh
python start-local-server.py
```

Lato is requested from Google Fonts when online. Offline the viewer uses an installed Lato or a system sans-serif fallback. No font files are bundled.

## Added in this edition

The formerly empty parcel **between Glades Block 53A and the canal** now has a green landscaped ground surface, perimeter planting and a small footpath around a **translucent white five-storey cuboid**, labelled **H&MC**.

The ground uses the same `#8c9761` colour and grass material as Vista and Glades. Its footprint is clipped against the existing Glades boundary, retained-park edge, accepted canal embankment boundary and Ghim Moh Link road corridor. Neither canal-bank path is covered or moved. Twenty-eight new trees are confined to the new parcel; all earlier planting is unchanged.

The mass is an **illustrative placeholder, not an approved building design**. The model footprint is 62 × 17 metres and its height is 16.2 metres, using the existing 4.2-metre first storey and 3.0-metre subsequent storeys. Its ground level matches the residential datum. Fine white outlines indicate the cuboid edges and five-storey division, without adding windows, apartment units or internal layouts.

White faces use actual alpha blending at 28% opacity per face. Both near and far faces are drawn back-to-front, with depth testing enabled and depth writes disabled for the translucent pass. Opaque model elements retain their original rendering. The conceptual volume does not cast an opaque building shadow.

## Show the addition

Enable **Neighbouring projects → Show surrounding projects**, then orbit towards Glades 53A at the eastern end. **Fit all projects** is still available. The new parcel and H&MC are hidden initially with the other contextual projects; they are not independently selectable residential units. The H&MC label participates in the normal label switch and PNG export.

The sidebar still contains exactly **four** Viewpoint presets: Canal frontage, Aerial oblique, Street / rear and Plan · north up. No extra preset was reintroduced. Neighbouring projects remains above Viewpoints.

## Preserved

All existing instance records and static geometry, after excluding the newly added layer 410, are byte-for-byte unchanged from the supplied edition. This includes residential blocks, facade/window schedules, all three carparks, corrected canal water/paths, ground clearances, accepted five-metre setbacks, the continuous road spine, reduced 57C drop-off, sky bridges, Dover station/connector, viaduct, tracks, train and previous landscaping.

The HTML, CSS, Banks-model generator, frontage/roads generator, picker and Unit Perspective scripts are unchanged. Unit-number tooltips, mobile advisory, minimisable HUD, the four presets, olive logo and default-hidden context remain intact. The renderer now has a separate translucent-face pass; source-panel notes describe the new placeholder.

## Editable files

`source/hmc-layout.json` records the parcel, cuboid, paths and trees. The same data is stored under `hmc` in `source/surroundings-data.json` and its offline browser copy `js/surroundings-data.js`. `source/build-hmc.py` regenerates those shapes using the accepted existing boundaries; its authoring dependencies are numpy and shapely, neither of which is needed by the website. The H&MC renderer is the `addHmc()` function in `js/surroundings.js`. Material 10 in `js/engine.js` is reserved for its translucent faces.

## Validation

**32 runtime/geometry-preservation checks**, **23 actual Chromium/WebGL browser checks**, and **102 existing core regression checks** passed. Checks include unchanged original geometry, canal/road clearance, five-storey height, real framebuffer alpha blending, non-interactivity, context visibility, label/export behaviour, unit 315 picking and HUD controls.

Current reports use the `source/hmc-*` prefix. Screenshots in `source/hmc-screenshots/` are actual renders, not image-generated approximations. `preview.png` shows the addition obliquely; `preview-plan.png` shows its relationship to 53A, the canal and Ghim Moh Link.

Browser testing used Chromium with SwiftShader under Xvfb and reduced pixel density. Physical devices, other browser engines and live font delivery were not independently tested. Earlier reports/previews are historical, not claims about tests rerun for this release.
