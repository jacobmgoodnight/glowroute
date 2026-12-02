# Holiday Display Explorer retirement

**Status: retired.** On November 13, 2026 (reconfirmed December 2, 2026) the owner confirmed that Holiday Display Explorer is retired and that its saved displays do not need to be preserved. GlowRoute is the only maintained app. No migration is planned, and the archive migration utility proposed in PR #12 is no longer needed.

What this means in GlowRoute:

- The **Load Explorer's older discoveries** button has been removed. GlowRoute no longer requests anything from the old Explorer repository; a browser test enforces this.
- **Load review snapshot** still opens a locally saved copy of Explorer's `source-candidates.json`, or any older Explorer display array, for review.
- The read-only Explorer archive exporter (`tools/hde-export.js`) has been removed. Existing drives, backups and share links are unaffected.

The pre-retirement backup and migration checklist is preserved in git history (see this file at commit `165d11b`).
