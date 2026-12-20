# Field picker

The web page drivers use to pick a spot on the field for the robot to drive to. It's plain HTML and JavaScript with no build step. The robot serves it from its deploy folder at `http://<robot>:5800/pather.html` (in the simulator, `http://127.0.0.1:5800/pather.html`).

## How it talks to the robot

The page connects to the robot's NetworkTables 4 server over WebSocket on port 5810 (`ws://<host>:5810/nt/FieldPicker`).

- **Reads:** `Pather/Target`, `Pather/Queue`, `Pather/Status`, `Pather/Active`, `Pather/Field`, `Pather/Red`, `Pather/Enabled`, the hitbox and zone topics, and `/FMSInfo/FMSControlData`.
- **Writes:** `Pather/Request`, `Pather/Field Choice`, `Pather/Freeze` (in simulation the robot pauses its clock while it's true) and `Pather/Keys` (the docs' keyboard table, as GLFW key numbers).

The robot side of these topics (`DriverPather`, `PageKeyboard` and their tests) stays in [2026CampClaude](https://github.com/LJMOO7/2026CampClaude). If you rename a topic or change a key message, change both repos together.

Field images and their pixel bounds are in `pather-fields/` (`fields.json`).

## Working on it

1. Edit `pather.html`, `pather.js` or `pather-fields/` here. Bump the `?v=` number on the script tag in `pather.html` so browsers fetch the new script.
2. Run the tests: `node --test tests/*.test.mjs` (Node 22 or later).
3. Copy it into the robot checkout: `./sync-to-robot.sh ../2026CampClaude`. This replaces `pather.html`, `pather.js` and `pather-fields/` in the robot's `src/main/deploy/` and writes `field-picker.version` with this repo's commit. It leaves the robot's own `pather/corrections.json` alone.
4. Commit in the robot repo and deploy or run the simulator as usual.

To see whether the robot's copy is out of date: `./sync-to-robot.sh --check ../2026CampClaude`.

Don't edit the copies in the robot repo directly; the next sync overwrites them.

## Source history

Extracted from `LJMOO7/2026CampClaude` at commit `2a691b7`, with the history of these files kept.
