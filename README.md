# Field picker

The web page drivers use to pick a spot on the field for the robot to drive to. It's plain HTML and JavaScript with no build step. The robot downloads a pinned commit of it into its deploy folder at deploy time and serves it at `http://<robot>:5800/pather.html` (in the simulator, `http://127.0.0.1:5800/pather.html`).

## How it talks to the robot

The page connects to the robot's NetworkTables 4 server over WebSocket on port 5810 (`ws://<host>:5810/nt/FieldPicker`).

- **Reads:** `Pather/Target`, `Pather/Queue`, `Pather/Status`, `Pather/Active`, `Pather/Field`, `Pather/Red`, `Pather/Enabled`, the hitbox and zone topics, and `/FMSInfo/FMSControlData`.
- **Writes:** `Pather/Request`, `Pather/Field Choice`, `Pather/Freeze` (in simulation the robot pauses its clock while it's true) and `Pather/Keys` (the docs' keyboard table, as GLFW key numbers).

The robot side of these topics (`DriverPather`, `PageKeyboard` and their tests) stays in [2026CampClaude](https://github.com/LJMOO7/2026CampClaude). If you rename a topic or change a key message, change both repos together.

Field images and their pixel bounds are in `pather-fields/` (`fields.json`).

## Working on it

1. Edit `pather.html`, `pather.js` or `pather-fields/` here. Bump the `?v=` number on the script tag in `pather.html` so browsers fetch the new script.
2. Run the tests: `node --test tests/*.test.mjs` (Node 22 or later).
3. To try it before pushing: `./sync-to-robot.sh ../2026CampClaude` copies it into the robot checkout's `src/main/deploy/` as a local copy, which deploys and the simulator use until you delete `src/main/deploy/field-picker.version` there. `--check` reports whether the robot's copy matches this checkout.
4. To ship it: push here, then put the new commit in `fieldPickerCommit` in the robot repo's `build.gradle`. Every deploy and simulator run downloads that commit (`./gradlew fetchFieldPicker` does it on its own). Without internet, the robot build keeps its last download.

## Source history

Extracted from `LJMOO7/2026CampClaude` at commit `2a691b7`, with the history of these files kept.
