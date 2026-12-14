# Publishing the web build on itch.io (milestone 4)

1. `make zip` builds `dist/` and writes `loop-web.zip` (index.html at the zip root, relative paths).
2. On itch.io: **Dashboard → Create new project**.
   - Kind of project: **HTML**.
   - Upload `loop-web.zip` and tick **This file will be played in the browser**.
   - Embed options: **Click to launch in fullscreen** off; viewport 960 x 640 is fine (the game
     resizes); tick **Mobile friendly** with orientation **Default**; tick **Fullscreen button**.
   - Frame options: tick **Automatically start on page load**.
3. Visibility: **Restricted** (password) or **Draft** for the playtest; share the link privately.
4. Test the link on a desktop browser and on an Android phone (Chrome) before sending it out.
5. To update: `make zip` again and replace the upload (itch keeps the same URL).

Notes

- Progress is saved in the browser's localStorage, per device. Players clearing site data start over.
- Analytics: in production builds events go nowhere until a provider is wired in
  `src/analytics/index.ts` (see the open decision in `context/v0/README.md`, D2).
