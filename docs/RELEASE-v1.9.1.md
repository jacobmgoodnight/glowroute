# GlowRoute v1.9.1 — Location checks and Explorer clean-up

## Scope

A maintenance release. It keeps the v1.9 Discover → Plan → Drive workflow, storage keys, backup format and share links unchanged. No new services or runtime dependencies.

## Wrong-place location warnings

When GlowRoute looks up a display's address, it now compares the match with the ZIP code and town you typed. If they differ, the stop shows **Possible wrong location — … Check pin**, and the route summary says some pins may not match. The warning stays until you place that pin by hand, or a later lookup matches. Start and finish mismatches are reported in the status line. Routing is never blocked.

The check only runs when there is something clear to compare: a house number plus a ZIP or a town written as "street, town, state". A neighborhood name that the lookup service doesn't list may warn; placing the pin clears it.

## Holiday Display Explorer removed

Holiday Display Explorer is retired. **Load Explorer's older discoveries**, which always failed because the old repository is private, and the Explorer archive exporter are removed. GlowRoute makes no requests to the old repository. A saved copy of the older discoveries file still opens with **Load review snapshot**. See [retirement status](RETIREMENT.md).

## Internal changes

Address lookup, its cache, the OpenStreetMap rate limit and route point resolution moved from `app.js` into `geocoder.mjs` and `geocode-service.mjs`. A test fails if any module the app loads is missing from the offline cache. The offline cache name changes to `glowroute-shell-v1-9-1`, so installed apps pick up the new files as one update and keep saved drives.

## Validation

- `npm test` and `npm run test:browser` (Chromium, 1366 px and 390 px) pass.
- Not covered: physical iPhone Safari/VoiceOver, live geocoding and routing providers.
