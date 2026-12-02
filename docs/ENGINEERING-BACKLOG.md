# Engineering backlog and stabilization review

_Prepared December 2, 2026 against `main` at `165d11b` (v1.9.0)._

## Holiday Display Explorer

The owner confirmed on December 2, 2026 that Explorer's saved data does not need to be kept. That matches the November 13 retirement recorded in PR #14. No migration tool will be shipped. GlowRoute is the only maintained app. The remaining clean-up items are listed in the backlog below.

## Open pull requests

| PR | Verdict | Action for the owner |
|---|---|---|
| **#14** docs: record Explorer retirement | **Ready to merge.** Docs only, no conflicts, and the tests pass | Merge |
| **#12** Explorer archive migration (draft) | **No longer relevant.** Migration was dropped | Close |
| **#9** Branding: "Fright & Bright Routes" (draft) | **Incomplete / stale.** It conflicts with `main` and needs trademark and domain clearance | Rebase only if the rename is approved; otherwise close |

## app.js module boundaries

`app.js` is about 1,350 lines of one closure over shared mutable state (`state`, `portfolio`, `currentRoute`, `map`, ...). Pure logic already lives in `.mjs` modules. The remaining seams, ordered by risk (lowest first):

| # | Module | app.js functions | Coupling | Status |
|---|---|---|---|---|
| A1 | `geocoder.mjs` | `lookupNominatim`, `lookupCensus`, `haversine`, `straightMatrix`, `miles`, `minutes` | None (pure / injectable DOM) | ✅ Done |
| A2 | `geocode-service.mjs` | `geocode`, `resolvePoints` | `state.cache`, `state.endpoints`, `save`, `status`, rate-limit timestamp | Next: inject `{cache, save, status}` |
| A3 | `share-ui.mjs` | `shareUrl`, `inspectSharedLink`, `importSharedDrive`, `dismissShare`, `routeText`, `createItineraryFile`, `copyText` | `portfolio`, `currentRoute` (read-only) | Low |
| A4 | `projects-ui.mjs` | `updateProjectSelect` … `restoreProjects` | `portfolio`, `state`, `save` | Medium. Restore paths need browser tests |
| A5 | `import-ui.mjs` | `importSourceData` … `commitImport`, `openSourcePaste` | `state.displays` | Medium |
| A6 | `directory-ui.mjs` / `discovery-ui.mjs` | directory, discovery and suggestion functions | map pins, `state` | Medium |
| A7 | `live-drive.mjs` | `updateDrivePanel` … `rerouteLive` | `currentRoute`, routing client, undo stack | High. Do this last, behind the existing 70 browser scenarios |
| A8 | `map-view.mjs` | `ensureLeaflet`, `initMap`, `updatePins`, pin editing, popups | Leaflet globals, most UI | High |

Rules for every extraction: one module per PR. Do not change the storage keys (`glowroute:projects:v2`, `glowroute:v1`) or the backup and share formats. Add the module to `sw.js` CORE (enforced by `tests/offline-shell.test.mjs`). Run `npm test` and `npm run test:browser`.

## UX validation

| Area | Finding |
|---|---|
| First-time onboarding | On a fresh profile (iPhone 13 emulation) the welcome card shows with no errors and no horizontal overflow. "Plan my own drive" opens Discover |
| Mobile passenger | The browser suite runs at 390 px, including Live Drive visit, skip and undo, and map editing |
| Route planning / saved plans | Order, endpoints, budget and undo are covered by browser tests. Storage and plan formats are unchanged |
| Location accuracy | Census axis order and Nominatim ambiguity are unit-tested. Census results are labelled approximate, and geocoded pins stay unapproved. **Gap:** no check that a result is near the stated town or zip |
| Regional coverage | The directory catalog and seeds are Indianapolis-centric, and both harvesting sources are disabled pending authorization. Coverage elsewhere depends on users' own imports |
| Private visit journal | Notes, ratings and visits are redacted from share links (`tests/tour.test.mjs`). "Next year" resets visited state. Notes are a single 500-character field with no dated history |

## Prioritized backlog

| P | Item | Why | Size |
|---|---|---|---|
| P1 | Remove or replace **Load Explorer's older discoveries** and its `EXPLORER_SNAPSHOT_URL` browser-test fixture. Keep **Load review snapshot** | It fails now that Explorer is retired | 0.5 d |
| P1 | Remove `tools/hde-export.js`, its browser scenario and the Explorer references in README and ROADMAP once #14 merges | Dead code after retirement | 0.5 d |
| P1 | A2 geocode-service extraction with tests for the rate limit and cache | Next lowest-risk seam | 1 d |
| P2 | Flag geocodes whose result town or zip disagrees with the input | Location accuracy | 1 d |
| P2 | Dated journal entries (`visitLog: [{date, text}]`) alongside `visitNotes`, with a backward-compatible backup | Richer private visit history | 2 d |
| P2 | Bump the `sw.js` cache name at the next release so the new module set is installed as one shell | Release hygiene | trivial |
| P2 | A3–A6 extractions, one per PR | Maintainability | 1–2 d each |
| P2 | Physical iPhone Safari/VoiceOver and Maps handoff test | Not automatable here | 0.5 d plus device |
| P3 | A7–A8 (Live Drive, map) extractions | Highest risk, so last | 2–3 d each |
| P3 | Personal photo store, only if wanted for new GlowRoute visits | Feature, no longer a migration need | 3–5 d |
| P3 | #9 rebrand, if approved | Owner and legal decision | 0.5 d |
