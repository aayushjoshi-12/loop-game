# 0003 — Web hosting on GitHub Pages; monetization after Gate 3

- Status: **Accepted**
- Date: 2026-12-14

## Decision

- The web build deploys to **GitHub Pages** (`.github/workflows/pages.yml`) so friend links
  (`#play=...`) reach the game; itch.io embeds cannot pass them through.
- **Ads and purchases are deferred** until the playtest/retention gates pass. Built now without
  accounts: age question + child-safe mode, hint ghost, cosmetic palettes and ghost trail
  (unlocked by stars for now; any future sales are fixed-price, never random packs).
- **No native toolchains yet** (Android Studio, Rust/Tauri): web-only until the gates pass. The
  Capacitor `android/` project is kept ready.
