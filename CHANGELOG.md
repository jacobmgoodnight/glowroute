# Changelog

## 1.9.1 — Location checks and Explorer clean-up

- Flag a looked-up display whose match is in a different ZIP code or town than the address entered. The stop shows **Possible wrong location — check pin** and the route summary repeats the warning until the pin is placed by hand. Start and finish mismatches are reported in the status line. Nothing is blocked and no request is added.
- Finish retiring Holiday Display Explorer: remove **Load Explorer's older discoveries**, which requested a file from the now-private Explorer repository and always failed, and remove the Explorer archive exporter (`tools/hde-export.js`). A saved copy of the older discoveries file still opens with **Load review snapshot**. No storage, backup or share formats changed.
- Move address lookup, caching, provider rate limiting and route point resolution out of `app.js` into `geocoder.mjs` and `geocode-service.mjs`, with tests, without changing behavior. A test now requires every module the app loads to be precached for offline use.
- See [v1.9.1 release notes](docs/RELEASE-v1.9.1.md).

## 1.9.0 — Connected map editing and easier drive recovery

- Connect itinerary names and map pins in both directions, highlight the selected stop, and return keyboard focus to its matching itinerary row. Selection stays in memory without changing saved data or requesting route/geocode services.
- Add a saved excluded display or a custom address/coordinates to an optimized itinerary at an explicit position. Keep endpoints and the other stops' order, check location/road estimates before applying, and leave saved displays and the itinerary unchanged on cancellation, stale project work or lookup/routing failure. Keep rough routes approximate, existing duplicate/capacity rules and updated budget/viewing totals.
- Add **Undo last action** for the latest Live Drive visit/skip, including pending/failed reroutes and the last display. Restore order, anchor, progress and prior visit metadata while retaining edited ratings, favorites and notes. Undo is tab-only and cleared on start/resume/end or plan/project invalidation.
- Keep Navigate, Visited, Skip and feedback prominent; place GPS rerouting and End drive under **More actions**. Show **Retry without GPS** only when a routing/location failure needs recovery.
- Preserve local storage, sharing privacy, fixed endpoints and PWA updates without new services, runtime dependencies or data migrations. See [v1.9 scope and validation](docs/RELEASE-v1.9.md).

## 1.8.0 — Discover, Plan and Drive

- Group the existing interface into three keyboard-accessible stages: discover/add/import displays, plan the selection and endpoints, then review/navigate/drive. Returning saved drives open Plan; empty new drives open Discover.
- Open Drive after optimization for itinerary review without starting Live Drive. An explicit stage change during pending work takes precedence over automatic navigation. Viewing a stage alone does not mutate saved data or request mapping services; stage state stays in this tab.
- Keep the saved-drive picker, New drive, resume, shared-itinerary review and storage/update/status notices accessible across stages. Retain Live Drive recovery controls when resume fails before a route is available. Map Back returns to the invoking stage.
- Initialize the map from valid saved endpoint or selected-display pins and fit known locations, so saved drives outside Indianapolis open around their own area. Retain the Indianapolis sample fallback when no location is known.
- Collapse saved-drive maintenance/backups/reset, secondary source tools, website-source fields, saved-display selection, route comparisons and sharing while retaining explicit access. Keep optional budget/schedule and personal display details expandable.
- Preserve map editing, ratings, notes, favorites, privacy choices and PWA updates without storage migrations, new services or runtime dependencies. See [scope and validation status](docs/RELEASE-v1.8.md).

## 1.7.1 — Edit the drive from its map

- Open numbered route pins to move a display earlier/later, remove it from the current drive, or correct its map location. Add **Edit stops on map** and a focused mobile map with **Back to itinerary**.
- Keep Start and Finish fixed and preserve the remaining visit order. Removing from a drive retains the saved display and private feedback; removing a must-see display explicitly confirms clearing its mandatory flag. Undo the latest removal or reorder.
- Give pin corrections explicit **Save pin / Cancel** actions. Retain the address and chosen order, then refresh road estimates, navigation links and schedules. Clear obsolete comparisons, label manual changes and show routing failures without claiming current road estimates.
- Keep Live Drive on its existing visited/skip/reroute flow. Preserve project storage and personal data; add no runtime dependencies or new services.
- Add pure route-edit and desktop/mobile browser regressions. Record the public-page competitor review and next workflow priorities in [the UX review](docs/UX-REVIEW-v1.7.1.md).

## 1.7.0 — Discover, review and schedule holiday tours

- Make source imports explicit: action-only loading of Explorer's older JSON, source/season-aware visible-listing paste, better Indy card names and rural addresses, and duplicate-safe weekly refresh guidance. Allow explicitly reviewed same-holiday archives in newer private drives without changing their original season or claiming current operation. Keep FrightMaps live fetching inactive.

- Extend the existing directory with this drive's saved pins, action-only GPS/address/map-centered discovery, geographic radius/nearest results, optional display filters and map/list correspondence. Preserve searchable unlocated references without city-center routing or background geocoding.
- Review suggested nearby tours using reliable matching-season pins, favorites/ratings and selected mandatory stops, then reuse the existing optimizer and time-budget heuristic. Add Finish at start; temporary search/GPS endpoints stay out of saved projects.
- Add optional zoned departure and arrival/departure/finish timeline, driving/viewing totals, source viewing durations and personal overrides. Handle overnight/DST schedules, qualify unverified hours and preserve unknown/conflicting/old-season status. Viewing overrides affect budgets and update timeline estimates without new route calls.
- Add optional categories/admission/access/scare/music/FM/parking/accessibility/schedules, multiple source references, stable-ID conflict review, source import freshness and year-specific confirmation dates. Preserve old storage, personal metadata, manual pins and backup/import behavior, including legacy `lng`/source-year imports.
- Add bounded, rights-gated JSON/CSV discovery imports and weekly/manual read-only artifact workflow. Never commit/publish unreviewed candidates. Both legacy providers and all HTML harvesting remain inactive; no new dependencies or services.
- Accept legacy Explorer snapshots as local review input, retaining city-only and historical constraints. Add complete read-only Explorer storage/photo archive export and a retirement checklist; no old repository changes or automatic personal-media migration.
- Expand Node/browser coverage and release-consistent service-worker caching. See [audit, scope and limitations](docs/RELEASE-v1.7.md).

## 1.6.3 — One-tap Live Drive ratings

- Replace the Live Drive rating dropdown with five directly tappable stars. A single tap saves the chosen rating; filled stars and a numeric value show the current score.
- Use labeled native radio controls for keyboard arrows and screen readers, with 44-pixel touch targets and visible focus. Preserve existing ratings, notes, favorites and drive resume behavior.

## 1.6.2 — Live Drive display feedback

- Rate the current display from 1–5, toggle its favorite status and add private notes directly in Live Drive Mode. Keep navigation and visit/skip actions prominent; expand notes only when needed.
- Save notes as they are typed, using existing per-display project data. Feedback stays with the original stop through visit/skip, reroute failure and reload/resume. Disable editing during rerouting and hide it when no display remains.
- Keep ratings, favorites and notes synchronized with the full display list. Changes do not reorder an active drive or trigger extra routing requests. Personal feedback stays out of shared itineraries; backups and stop-list exports retain the existing private-data behavior.
- Report browser storage failures without claiming the feedback was saved. Update the PWA shell without changing saved-project formats or adding dependencies.

## 1.6.1 — Adjustable desktop planner

- Drag the divider between the planner and map to choose their widths. Keyboard controls support arrow keys, larger Shift steps, Home/End limits, Enter to reset and Escape to cancel a drag; double-click also resets.
- Remember the preferred width separately from saved drives. Keep usable minimum pane sizes, restore the preference after resizing the window and preserve the stacked mobile layout. Resize Leaflet with the map area.
- Add deterministic pane-sizing and real-browser interaction regressions, including unavailable storage and unchanged project data. Include the new lightweight module in the updated offline shell.

## 1.6.0 — Discovery and reviewed imports

- Clearly label archived, current-year unconfirmed and future-season directory references. Show source review dates independently of operating verification and expose attributed public notes. Optional locality, description, dates and hours are supported only when an editor supplies them with a source; existing listings receive no invented information.
- Add directory sorting, Select/Deselect shown, global selection clearing and counts for selections outside the current filters. Keep checkbox focus and indicate records already in the active drive.
- Keep edited names, addresses and unchecked rows when switching import modes. Add bulk selection, rejected CSV/JSON record diagnostics and explicit selected/existing/unchecked counts. Allow reviewing up to 500 unique addresses and selecting a subset within project capacity; existing append-mode records are never overwritten.
- Restore safe personal preferences, notes, visit state, source attribution, saved selection and approved manual pins from stop-list JSON exports using fresh IDs. Same-season verification requires matching exported holiday/year; another season resets verification and visit/skip state while keeping personal preferences and pins. Full backups remain the way to restore projects and endpoints.
- Cancel obsolete website/file imports when the project or input changes. Unknown live-page dates remain unknown rather than adopting the current project year.
- Detect source-only catalog updates (notes/hours/review dates) without replacing private notes, favorites or pins. Changing an address also clears old seasonal verification.
- Support public removal drafts by catalog ID without reposting the address or source URL. Document a manageable seasonal source-review and correction workflow.
- Retain the local storage schema, existing formats, GitHub Pages hosting and all v1.5 routing features. No new runtime dependencies, scraped catalogs, photos or claimed operating verifications.

## 1.5.0 — Correctness, reliability and usability

- Remove the Indianapolis routing boundary. Validate worldwide latitude/longitude ranges, preserve manual pins, and accept coordinate start/finish input. Keep the Indianapolis samples.
- Keep distance and time objectives separate. Comparisons never silently replace the selected order, including when one geometry request fails. Preserve the exact fixed-endpoint solver through 12 stops and the larger-route heuristic.
- Serialize OSRM requests at least 1.1 seconds apart in each tab; add 12-second timeouts, cancellation, duplicate coalescing, a bounded five-minute memory cache, and HTTP 429 cooldowns. Clearly label approximate ordering and unavailable travel times.
- Use mapped-itinerary totals consistently in the summary, comparison and Live Drive panels when available; explain matrix-only estimates and budget overruns after manual changes.
- Preserve must-see stops in presets. Count only additions against directory capacity. Detect manual address duplicates and stop misreading ordinary address lists as CSV headers.
- Validate complete backups before replacement; do not overwrite unreadable saved data. Keep storage-failure alerts visible and apply endpoint privacy choices to text/file sharing as well as links.
- Offer sample/custom choices to new visitors, keep existing projects immediately accessible, collapse optional budget controls and display details, improve empty states, keyboard labels and mobile touch targets.
- Add optional one-time starting GPS without replacing the entered address or saving the position. Add a focused next-stop view, direct Apple/Google navigation, progress, reroute retry, and reload/resume from saved stop IDs and the last confirmed stop.
- Keep the application shell consistent per release. Offer Save & reload after an update, retain local data, scope cache cleanup to GlowRoute and label offline directory copies. Never cache third-party map or routing responses in the service worker.
- Add deterministic Node/Chromium regression coverage and pull-request CI. Include genuine browser screenshots, contribution guidance, issue templates, an audit report and a prioritized discovery roadmap.

This release adds no runtime packages, accounts, databases or required API keys. Playwright is a development-only dependency. Public routing remains best effort and is not live-traffic navigation.

## Earlier releases

The repository history contains the v1.4 planning/sharing/Live Drive work, v1.3 public directory, and v1.2 seasonal projects and reviewed source imports. Historical version labels are retained in the history; this log starts with v1.5.
