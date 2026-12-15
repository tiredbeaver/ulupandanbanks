ULU PANDAN BANKS — REFINED SITE-PLAN DASHBOARD

To run: open index.html in a modern browser (Chrome or Edge). For hosting, upload the entire folder to any static hosting service, or use the single-file UPB-dashboard-refined.html.

The seven residential blocks (57A–57D and 58A–58C), 62 unit stacks, and 1,330 residential flats are taken from the supplied HDB brochure. Every apartment polygon has been independently re-segmented from the colour raster on PDF page 1, rather than reusing the overlapping outline estimates. Circulation paths, stairs/lift illustrations and service-core symbols visible in the PDF were preserved as a cropped, transparent architectural layer. Original landscaping, public walks, playgrounds and structures unrelated to the residential block footprints have been excluded.

Limitation: the PDF is an indicative site-plan graphic, not a dimensioned architectural plan. This redraw is aligned to the site-plan graphic, but cannot reconstruct interior stair dimensions or corridor/service-bay use beyond what is visibly drawn.

Database: https://upb-v1-default-rtdb.firebaseio.com/units. The website makes REST reads and writes. Firebase rules and credentials are NOT modified. Your earlier rules were unauthenticated public reads/writes with an expiry of 15 January 2027. To protect this dataset, configure authenticated access/rules separately.

Modes: HOME, EDIT, SUNLIGHT, NOISE and FLOOR. Move over a unit for its attributes; in EDIT click a stack to update its record. Wheel zoom, toolbar zoom and drag-to-pan supported.

Revision: HOME now includes the All / 4-room / 3-room filter, defaulting to All. The corridor/service-core legend key has been removed from all modes; structural detail remains on the map. Headings and brand use EB Garamond, while navigation, inputs, tooltips, and map labels use Lato. Fonts load from Google Fonts when online, with serif/sans-serif system fallbacks offline.

Revision v3: Page title changed to Ulu Pandan Banks Strategy; sidebar label renamed Navigation; text-only left-aligned Ulu Pandan / Banks branding; removed topbar SITE PLAN / 57A–58C eyebrow in all modes; sidebar changed to charcoal grey, with neutral navigation states. All functionality retained.

V4: Hard Reject = Reject overrides Sunlight, Noise and Floor shading as grey (as in HOME); the three legends identify the grey category.

V5: FLOOR mode hides the minimum-floor label on hard-rejected units while keeping them grey.
