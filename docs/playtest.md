# Running a playtest (owner guide)

Goal (build plan Gate 1): most testers solve room 1 **with no help from you** (the in-game coach
and How to play screen are fine) and want another room. Write down every place someone gets stuck.

## 1. Make the builds

- **macOS**, on this Mac: `make desktop` → `src-tauri/target/release/bundle/dmg/Loop_*.dmg`
  (Apple Silicon only; for Intel Macs use the CI build).
- **macOS (Intel + Apple Silicon), Windows, Linux:** after pushing, run the **Desktop builds**
  workflow (GitHub → Actions → Desktop builds → Run workflow). Download the files from the run's
  **Artifacts** section. macOS runners use private-repo Actions minutes at 10x, Windows at 2x.
- **Browser/phone testers:** `make zip`, then upload `loop-web.zip` to a **Restricted**
  (password) itch.io page; see [itch-upload.md](itch-upload.md).

The builds are unsigned, so testers see a one-time security prompt; the tester guide explains it.

## 2. Send it

Send each tester the right file (or link + password) and the contents of
[tester-guide.md](tester-guide.md). Don't add your own tips: the game teaches itself.

## 3. Watch, don't help

Best: a video call with screen share. Stay quiet; note the time and room whenever they hesitate,
try something that fails, or ask a question (answer only "what do you think?"). Otherwise ask for
a screen recording of the first 10 minutes.

## 4. Record results

Copy this table into `tmp/playtest-<date>.md` (gitignored) and fill one row per tester:

| Tester | System | Solved room 1 alone? | Time to solve room 1 | Furthest room | Stuck points | Read the intro? | Laughed? | Wanted more? |
| ------ | ------ | -------------------- | -------------------- | ------------- | ------------ | --------------- | -------- | ------------ |

Pass if most testers solve room 1 alone and want another room. Turn each repeated stuck point
into a ticket in `tmp/tickets/`.

## Resetting a tester's progress

Progress lives in the app's local storage. To start fresh on macOS delete
`~/Library/WebKit/com.loopgame.app`; on Windows delete
`%LOCALAPPDATA%\com.loopgame.app`.
