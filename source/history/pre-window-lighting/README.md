# Ulu Pandan Banks — interface update

Extract the entire ZIP and open `Ulu_Pandan_Banks_Interface_Update/index.html`
in a WebGL 2-capable browser. Keep all folders together. The included launcher
`python start-local-server.py` is available when a browser restricts local files.
No build step or external JavaScript library is required. Lato is requested from
Google Fonts when online; an installed font or a system fallback is used offline.
No font files are bundled.

## Changes

The header now reads:

“Interactive models are best viewed on larger screens (e.g. iPad, laptop, desktop)”

The notice wraps on narrower screens rather than disappearing.

Source material now contains Photos, Plan, Heights, Windows and Context only.
The Fidelity tab, its dedicated content and the sidebar link to that removed tab
are removed. The short reconstruction caveat in the sidebar remains. Historical
geometry assumptions are retained in the source documents and earlier READMEs.

In Plan, **Show registered plan in the model** uses the same green, underlined
link style as **Open original PDF**, directly below it. It remains a semantic
button, supporting keyboard and touch input. Showing the plan selects the
existing north-up viewpoint.

When the registered plan is visible, the same source-panel control becomes
**Hide registered plan from the model**, and the 3D viewport also displays a
**Hide registered plan** button. Either hides the overlay without repositioning
the camera. The viewport button stays available when Source material is closed.
The existing Registered source plan sidebar switch is synchronised with both.
Unit Perspective still temporarily hides the plan and restores its previous
state on exit. Showing the plan from a unit viewpoint exits Unit Perspective
before enabling the overlay, so saved scene restoration cannot silently undo it.

## Preservation and validation

Only `index.html`, `css/style.css` and `js/app.js` are changed runtime files.
All geometry generators, model/context data, opening schedules, source assets,
rendering/picking code, Unit Perspective code and Sun Direction code are byte-for-
byte identical to the supplied Lowrise Windows edition. The four viewpoint
presets, reordered sidebar and initial hidden-surroundings state are retained.

Current checks are in `source/interface-browser-tests.json` and
`source/interface-preservation-tests.json`; reproduce the browser checks using
`xvfb-run -a python source/test-interface-update.py` in a Linux environment with
Chromium and Playwright. The test uses actual WebGL2 via SwiftShader, not a stub.
Desktop/tablet viewport sizes and emulated mobile touch are covered. Physical
devices and other browser engines are not independently verified. External
font requests are blocked in tests.

Earlier reports and previews are historical, not evidence that every preceding
suite was rerun. The prior README is in `source/history/pre-interface-update/`.
