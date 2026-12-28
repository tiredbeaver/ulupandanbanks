# Ulu Pandan Banks — Remaining units

Complete website, based on the Window Lighting edition. Extract the whole ZIP and open **`Ulu_Pandan_Banks_Remaining_Units/index.html`**. A local-server launcher is included:

```sh
python start-local-server.py
```

The 3D model and all local reference materials work offline. **Shared availability requires internet access and permission to read/write the supplied Firebase database.** Lato is requested from Google Fonts; the offline fallback is unchanged. No font files, administrator credentials or Firebase secrets are bundled.

## Sidebar and controls

Sun direction is now above Explore a block. The order is:

**Sun direction → Remaining units → Explore a block → Representation.**

Select **View remaining units** to apply the existing solar model at **15 April 2026, 6:30 pm Singapore time**. The popup can be minimised or expanded with its top-right control. Minimising does not change the lighting, selection, camera or live connection. Exit remains visible.

Select **Edit availability**, then select **57A, 57B, 57C, 57D, 58A, 58B or 58C**. The unit-distribution table has descending floors and ascending stacks, grouped in the same pairs as the supplied diagrams. Terrace, roof-garden, above-roof and non-residential cells cannot be selected. The first residential floor and stepped wing heights are respected.

Click a flat cell to mark it **Available** (green/checkmark); click again to mark it **Unavailable**. A pending pattern is displayed until the save is acknowledged. Saves are immediate and shared, not local drafts. Failed saves are reported and their unconfirmed state is removed. Offline edits are not queued for later upload.

The catalogue contains **1,330 real residential cells**, distributed across the seven blocks:

| Block | Residential flats |
|---|---:|
| 57A | 358 |
| 57B | 80 |
| 57C | 80 |
| 57D | 358 |
| 58A | 48 |
| 58B | 48 |
| 58C | 358 |

The grid is horizontally scrollable on phones and vertically scrollable for taller blocks. Enter/Space toggles a focused cell; arrow keys move among valid flat cells. The model remains orbitable outside the non-modal popup.

## What lights up

**Only the glazing belonging to a flat marked available** illuminates. All that flat's scheduled living/bedroom glazing is included, including corrected half-height windows. Neighbouring levels and paired flats stay dark unless separately available. The mapping uses explicit **block + floor + stack** ownership, not a nearest-window estimate.

All **5,050 Banks glazing groups** map to the 1,330 flat cells. Vista and Glades remain non-editable context and do not receive availability lights. Frames, mullions, cores and H&MC are not treated as available flats.

The existing decorative 20% window pattern is replaced while Remaining units is active. Exiting restores the original Sun Direction behaviour. If Sun Direction was active on entry, its previous month/time and minimised state are restored on exit. Explicitly entering Sun Direction exits Remaining units first. Both modes work with Unit Perspective without moving its camera.

The sunlight at 6:30 pm remains the existing solar calculation; this is an illustrative warm-evening study, not an astronomical claim that sunset occurs exactly then. Glowing windows are **availability markers, not occupancy information or an official sales feed**.

## Database configuration and schema

The supplied address is **Firebase Realtime Database**, not Cloud Firestore. This build uses its REST API and native Server-Sent Events (EventSource), without an external Firebase SDK.

Configuration: **`js/availability-config.js`**.

```js
window.UPB_AVAILABILITY_CONFIG = {
  databaseURL: 'https://upb-v1-default-rtdb.firebaseio.com',
  path: 'availability',
  getIdToken: null
};
```

Default data location:

```text
/availability/{block}/{floor}/{stack}
```

Example record, shown as data documentation only (not seeded into your database):

```json
{
  "availability": {
    "58C": {
      "23": {
        "315": {
          "available": true,
          "updatedAt": 1790000000000
        }
      }
    }
  }
}
```

Floor keys are unpadded decimal strings (`"2"`, not `"02"`); the UI displays `#02-315`. Padded floor keys can be read for manual imports, but the canonical unpadded key takes precedence. Normalise imported keys before maintaining the dataset from multiple tools.

- A missing or deleted record means unavailable. **Loading a page never writes 1,330 default records or wipes existing data.**
- `available: true` means available; `available: false` means unavailable. Boolean leaf records and explicit `Available` / `Unavailable` strings or `status` fields can also be read. Other/malformed values do not illuminate windows.
- Every click sends a **PATCH to just the selected flat**, preserving other flats and unrelated database branches. Its `available` field is a boolean and `updatedAt` uses the Firebase server timestamp placeholder.
- On page load, the client reads `/availability.json`, then subscribes to live `put` and `patch` events at that path. Replacements, child changes, multi-path patches and deletions update the grid and model without reloading.
- A failed live stream falls back to periodic reads every 20 seconds and retries the live subscription. After loss of read access or a connection failure, the UI distinguishes stale/unknown data from a genuine zero-availability snapshot. Editing pauses until a usable connection is restored.
- Simultaneous edits to different flats do not overwrite each other. For the same flat, the latest server write wins. The UI reconciles after saving.

## Access permissions and secure editing

**No database rules are changed by this website or this delivery.** Existing rules determine whether public reads and edits succeed. A URL alone does not grant write access. If the database is locked, the popup reports that fact rather than claiming to save.

Production write access should be restricted to authorised editors, not opened to everyone. The package includes **`source/firebase-rules.example.json`**, an optional, narrowly scoped example for the `/availability` branch. It allows public reads there and permits writes only for an authenticated user with the custom claim `availabilityEditor: true`; it validates the actual block/floor/stack schedules, boolean availability and timestamp fields. It does not grant blanket database write access. Review/merge the subtree with your project's existing rules; do not replace unrelated rules blindly. The strict sample schema expects the canonical boolean-object format; normalise legacy string/status imports before applying it.

For authenticated use, provide `getIdToken` in `js/availability-config.js` as an async function returning a **fresh Firebase user ID token** from your existing sign-in integration. Tokens are obtained at request/connection time. Do not insert an admin secret, service-account key or permanent credential into this public ZIP. This build does not invent a login provider or ship credentials.

There is no client-side password pretending to secure writes. Database-enforced authorisation is required for secure editing.

## Deployment verification status

The provided production hostname could not be resolved from the execution environment; the web fetch also failed. **The production data and its deployed read/write rules could not be verified here. No production availability records were created, changed or deleted.** The integration is configured for your URL and will use the permissions available to the browser running the website.

Functional read/write and live-update tests use a separate **local REST/SSE test double**, with native browser fetch, PATCH and EventSource. Test screenshots are labelled as test availability, not actual remaining inventory. A local test passing does not certify the permissions of the production Firebase project.

## Source and validation

The unit catalogue comes from the current source-derived model schedule, cross-checked against the bundled unit-distribution page images. Existing model meshes and the four Viewpoint presets are retained.

Main files:

- `js/availability-config.js`: endpoint, namespace, connection timing and optional ID-token hook.
- `js/availability.js`: exact flat catalogue, state parsing, read/PATCH client and live-event handling.
- `js/remaining-mode.js`: panel, table and availability-lighting lifecycle.
- `js/model.js`: adds explicit glazing-instance ownership metadata; geometry is unchanged.
- `js/engine.js`: updates only uploaded emissive flags; restores the original fixed Sun mask on exit.
- `source/test-remaining-units.cjs`: schedule, mapping, preservation and REST-state tests.
- `source/test-remaining-browser.py`: real WebGL/browser, native REST/SSE, desktop/mobile and mode-interaction tests.
- `source/availability_test_server.py`: isolated local test helper; never used by the production website.

**Release checks: 61 geometry/catalogue/state checks, 62 actual Chromium/WebGL/native REST/SSE browser checks, and 171 existing regression checks passed.** Desktop and mobile test sessions demonstrate cross-session propagation; tests also cover denied writes, failed initial reads, recovery, per-flat glazing ownership, state restoration, and export.

Test reports for this edition are `source/remaining-*.json`. Earlier reports remain as historical records, not claims that every earlier suite was rerun. The preceding README is under `source/history/pre-remaining-units/`.

## Protocol references

Official Firebase documentation used for the implementation:

- https://firebase.google.com/docs/database/rest/retrieve-data#streaming_from_the_rest_api
- https://firebase.google.com/docs/database/rest/save-data
- https://firebase.google.com/docs/database/security

This website is a source-based visual model. It is not a surveyed BIM, engineering design, official sales system or authoritative confirmation of unit availability.
