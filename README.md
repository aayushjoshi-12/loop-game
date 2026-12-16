# Loop

A step-based puzzle game: you can't solve a room alone, so you team up with the ghosts of your own
past attempts.

- **Testing the game?** You only need the tester guide:
  [`docs/tester-guide.md`](docs/tester-guide.md).
- **Running a playtest?** See [`docs/playtest.md`](docs/playtest.md).
- **Working on the code?** Read on.

## Set up from scratch

You need:

- **git** and access to this private repository (ask the owner to add you as a collaborator).
- **Node.js 20.19+ or 22.12+** (`node --version`). Install from https://nodejs.org or with
  `brew install node`.
- **make** (built into macOS and Linux; on Windows use WSL or run the `npm` commands below).
- Only for the desktop app: **Rust** (`brew install rustup && rustup-init -y`, or
  https://rustup.rs) and, on macOS, the Xcode command line tools (`xcode-select --install`).

```bash
git clone git@github.com:aayushjoshi-12/loop-game.git
cd loop-game
make install   # npm ci
make run       # dev server at http://localhost:5173 (open it in a browser)
```

Without make: `npm ci`, then `npm run dev`.

## Everyday commands

```bash
make check     # lint + typecheck + tests + room validation (run before every commit)
make build     # production web build into dist/
make zip       # dist/ as loop-web.zip for itch.io
make desktop   # macOS desktop app (.app + .dmg) via Tauri
make help      # every target
```

See [`docs/README.md`](docs/README.md) for the doc index and [`AGENTS.md`](AGENTS.md) for the game
rules and contributor rules.

## Credits

All art, story, sound effects and music ("Clocking Out") are original and generated in code.
Fonts, both under the SIL Open Font License 1.1 (licence texts in `public/fonts/`):

- [Pixelify Sans](https://github.com/eifetx/Pixelify-Sans) , © The Pixelify Sans Project Authors (letters).
- [Silkscreen](https://github.com/googlefonts/silkscreen) , © The Silkscreen Project Authors (digits).
