# CINI FX — Project Elevate (web release)

Baseline: `e33f7502bcfb7a17ad769ad23c0d8677a97ceec0`.

## What changed

- Lightweight editorial home, original logo and blue/graphite palette. The previous cinematic experience remains accessible at `home.html`.
- Six retained workspace contexts with explicit close, validated lifecycle messages, visible save state, favorites and recent routes, Tamil/English command search. Processing studios block switching while busy. Frames receive route-specific permissions.
- Media project recovery, validated import/export, studio save/lifecycle protections, caption and 3D recovery; nonpersistent work explicitly warns.
- Drop receiver consent, cancellation, integrity check, bounded buffering and protected retained sessions. CRC32 detects accidental corruption, not authentication; old clients retain size-only verification.
- FX Browser actual internal tool tabs, safe previews/fallback, public services source caveats and corrected TNSTC link; Drive requires valid OAuth and does not advertise live connection without it.
- Scoped offline cache for the lightweight CINI FX shell only. Reconnect for unavailable tools; sibling applications maintain their own cache. No automatic deletion of project data.
- Metadata, privacy and storage information, sitemap, error recovery.

## Verification

Local Chromium tests: 8 shell viewport widths, retained tool data, busy-state navigation guard, forged message rejection, search, deep links, offline shell/fallback. Automated axe checks desktop/mobile found no violations in the scanned WCAG A/AA rules (not a full compliance certificate). Studio: 90/90 viewport checks and actual output/recovery tests. Services/FX/Drive: 47/47 checks. Drop: 8 viewport widths and simulated transport with actual byte-exact downloads; cloud ICE prevented a real cross-device WebRTC test.

Measured local cold-page subresource transfer: 1,703,825 → 164,912 bytes at 390px; 1,806,923 → 164,912 at 1440px. These are lab transfer measurements, not field Core Web Vitals or guaranteed download speeds. Main image derivatives were optimized while preserving original image assets. No paid service, trackers, credentials or mandatory sign-in added.

## Remaining limitations

Native Windows/macOS/Android/iOS runtimes, camera hardware and cross-device WebRTC are not certified by browser tests. Actual Drive OAuth needs configuration; homepage offline caching requires first successful online load. External sites may forbid embedding. Student and government claims require current official-source confirmation. Browser storage can be evicted; export valuable work. No claimed commercial parity with professional editing suites.

## Rollback

Use GitHub history to identify the release commit. Revert that commit (never force-push), allow the existing Pages pipeline to deploy, and verify the previous known-good source and live URLs. For clients with a cached shell, use a reload after the updated worker activates; browser site-data clearing is a last resort and may erase local projects. Preserve exported work first.
