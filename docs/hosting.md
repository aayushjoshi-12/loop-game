# Hosting the web build (GitHub Pages)

Friend links (`#play=...`) need the game at its own URL: an itch.io page embeds the game in an
iframe and does not pass the link through. The web build is hosted on GitHub Pages.

## One-time setup

1. Create a GitHub repository for this project under your account and add it as `origin`.
2. On GitHub: **Settings → Pages → Source: GitHub Actions**.
3. Optional: **Settings → Secrets and variables → Actions**: add `GA_GAME_KEY` and
   `GA_SECRET_KEY` from GameAnalytics. Without them the build sends no analytics.
4. Push `main` (the repo's push guard needs `ALLOW_PUSH=1 git push`). The workflow
   `.github/workflows/pages.yml` tests, builds and deploys; the URL is shown in the run.

## Notes

- The game uses relative paths (`base: './'`), so it works at `https://<user>.github.io/<repo>/`.
- itch.io can stay as the storefront: link to the GitHub Pages URL for sharing.
- GameAnalytics keys are embedded in the client by design; they only allow sending events.
