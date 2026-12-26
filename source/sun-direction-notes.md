# Sun direction — calculation, rendering and limits

## Reference date and location

The controls represent **the 15th of the selected month in 2026**, using approximate estate coordinates **1.31° N, 103.78° E** and **Singapore civil time, UTC+8**. The year is fixed rather than taken from the computer clock, so identical controls produce identical results on any device. These are representative monthly days, not a monthly average or the sun path on every day in that month.

The sliders cover January to December and 07:00–19:00 at five-minute intervals. The first opening defaults to April at 16:00. Later openings retain the last selection for the current page session; Reset to April · 4 pm restores the defaults. Reloading also restores them. No permission request, geolocation, tracking, network API or live weather service is used.

## Solar position

`js/solar.js` independently implements the NOAA/Meeus solar-coordinate equations: Julian centuries, mean solar longitude/anomaly, eccentricity, equation of centre, apparent longitude, corrected obliquity, declination and equation of time. Local civil minutes are corrected for longitude and UTC offset before calculating hour angle, azimuth and elevation. NOAA's approximate atmospheric-refraction correction is used for the displayed apparent elevation.

Longitude is east-positive. Solar bearing is clockwise from north. The model's existing coordinate convention is **+X east, +Y up, −Z north**. The light direction is the vector **from the model towards the sun**; shadows extend in the opposite direction. The camera does not change the sun direction.

Sunrise and sunset are solved numerically at a solar-centre geometric elevation of −0.833°, approximating refraction and solar-disc radius on an unobstructed horizon. Civil noon is not assumed to be solar noon. Nor is 19:00 forced to be sunset. Before the sun's apparent centre reaches the horizon, the renderer uses diffuse twilight only. A below-horizon directional beam is disabled rather than pointed upwards from underneath the model.

The two-page NOAA Fourier approximation is implemented separately in the numeric test to cross-check the higher-order calculation. Agreement with that approximation is a regression diagnostic, **not** an absolute accuracy guarantee.

## Directional light and appearance

The solar light replaces the original fixed studio light only while the mode is active. Its direction updates the façade diffuse term and the shadow-camera projection. A separate diffuse-sky term keeps shaded façades legible without treating them as directly sunlit. Glass highlights respond to the active light; H&MC retains its transparent material.

RGB colour, atmospheric attenuation, ambient intensity and background hue are **illustrative clear-sky choices**. Low sun is warmer and weaker; brighter elevated sun is closer to neutral daylight. The attenuation uses a relative air-mass approximation but is not calibrated irradiance in W/m². There is no simulation of clouds, rain, aerosols, humidity, indoor reflections, interior glazing transmission or building heat storage. Morning/evening colour depends on solar altitude, not an arbitrary clock-hour tint.

This is a visual exterior sun/shadow study, not an indoor daylight, thermal-comfort, heat-gain or regulatory daylight assessment. North registration, buildings, tree shapes and terrain remain limited by the underlying architectural reconstruction. The existing north-up model orientation is assumed, not newly surveyed.

## Shadows and visibility

The existing WebGL depth-map system is fitted to the sun direction and complete enabled model extent. Its 2048 × 2048 map uses 3 × 3 percentage-closer filtering. Shadows update on both slider inputs and on changes to visibility, height cut or isolation. A small world-scale bias limits self-shadow acne. Shadow resolution is finite: thin fins and distant/small features can be approximate, especially in the full-neighbourhood view.

The shadow volume does not orbit with the camera. Sunlight changes are coalesced while dragging; the final `change` event and image export flush the latest settings. No obsolete update queue continues after exit. When direct sunlight is zero, the shadow pass is skipped and old shadow-map content contributes no direct illumination.

Only enabled geometry casts shadows. Neighbours remain hidden initially, as in the accepted version. The popup warns when Vista/Glades are hidden, Banks is isolated, the height cut is active, planting is off, or the source-plan overlay is on. The conceptual H&MC cuboid is deliberately excluded from opaque shadow casting. Unmodelled buildings and terrain outside the website cannot cast shadows.

## Popup and camera behaviour

The popup is non-modal: orbit, zoom, block selection and existing view controls still work. Minimise/expand changes the control layout only. The sun remains active while minimised. The month, time, direction and camera are not reset.

Sun mode and Unit Perspective Mode can be used together. Month/time changes leave the unit eye, bearing and lens fixed. Exiting the unit does not restore an old solar selection. Exiting sun mode does not leave the unit camera. On narrow/touch layouts the sun panel collapses when choosing a unit; expanding it during a unit view minimises the unit HUD to avoid covering both halves of the screen.

Exit sun mode restores the original studio light. Global Reset also exits sun mode. Escape in the popup exits sun mode; elsewhere an active Unit Perspective gets Escape first. Native range keyboard controls do not orbit the camera. Existing Lato, olive logo, four Viewpoint presets and the sidebar's Neighbouring-projects-first order remain.

Save image adds the representative date, SGT clock time, sun bearing/elevation and neighbour-visibility caveat to the PNG. The filename also includes month and time. The exported image is the rendered model, not an image-generation approximation.

## Sources

Primary calculation sources, checked on 26 December 2026:

- NOAA GML, Solar Calculation Details: https://gml.noaa.gov/grad/solcalc/calcdetails.html
- NOAA GML, General Solar Position Calculations: https://gml.noaa.gov/grad/solcalc/solareqns.PDF
- NOAA GML, Solar Position Calculator (bearing/elevation conventions): https://gml.noaa.gov/grad/solcalc/azel.html
- NOAA GML, Solar Geometry Calculator (relative air-mass expression): https://gml.noaa.gov/grad/neubrew/SolarCalc.jsp

The user's qualitative reference is retained in the source panel: https://stackedhomes.com/best-house-facing-direction/

The facing guide is not used as a numerical lookup table. The seasonal path and civil-time correction are calculated. NOAA notes that its online calculator is no longer actively maintained and that atmospheric conditions affect observed values; no live service or ongoing NOAA support is assumed here.

## Editing

- `js/solar.js`: reference year/day/coordinates/timezone, independent solar functions and illustrative lighting profile.
- `js/sun-mode.js`: controls, throttled updates, popup, state lifecycle, daily profile and export caption.
- `js/engine.js`: solar uniforms, dynamic light/shadow projection and studio-light restoration. Original geometry construction is unchanged.
- `index.html`, `css/style.css`: the new sidebar section and floating panel.
- `js/app.js`: startup, keyboard priorities, global Reset, export and source notes.

The model/data, surroundings, frontage, picking and Unit Perspective files are unmodified from the supplied H&MC package. The sun feature does not regenerate or move any geometry.
