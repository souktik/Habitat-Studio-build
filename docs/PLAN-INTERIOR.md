# PLAN-INTERIOR: building inside the modules
Stairs, ladders, elevators, walls, doors and windows, so that the inside of a habitat can be lived in. It should work like a BIM tool for space architects. One stage and one pull request for each session: do the first stage that is not ticked. Stop and tell LARG if an earlier pull request is still open. Pictures go in docs/review/interior-N/. Reply in under 150 words.

## Stages
- [x] 1. Moving between decks (pictures in docs/review/interior-1/)
- [x] 2. Walls and doors (pictures in docs/review/interior-2/)
- [x] 3. Windows, checks and exports (pictures in docs/review/interior-3/)

## Rules for all stages
- core/engine.js may be edited to store these parts and count their mass. They are in one list of the design, `structure`. design(), layoutBase(), editableLayout() and cleanDesign() each rebuild the layout from a fixed list of fields, so a new list goes into all four. Limits are set in cleanDesign() and tested in core/engine.test.mjs.
- The parts add mass only (tagged estimate), as cargo called "Interior structure" that can be split between flights. Power, dose, the scoring rules and the simulation do not change.
- Old designs, files and build codes still open. Every change can be undone.
- On the Interior screen these are tools in the rail, with keys in js/frame/keys.js. Place, drag, resize and delete by mouse, touch and keys; snap to 0.1 m; red outline when something does not fit.
- Every part has an inspector: type, size, mass and a source tag.
- Default pressure hatch and deck opening: 1.02 x 1.52 m, tagged published, from NASA's Common Habitat (Howard and Campbell, 2022): https://ntrs.nasa.gov/api/citations/20220010356/downloads/Vertical%20Translation%20System%20for%20the%20Common%20Habitat%20Architecture.pdf . Every other size is tagged estimate, unless it was read in a source.

## Stage 1: moving between decks
- Ladder, stair (straight, or spiral on round decks) and elevator, each joining a deck to the one above. An elevator may serve several decks.
- A real opening in the floor above, in the same place, with a guard rail: on both floor plans, in the deck 3D view and in the section cut.
- Nothing else may stand in the opening, or at the foot or head of the way up.
- An "All decks" 3D view with the decks stacked, so the way up can be followed, with a person on it for scale.
- A module with one deck says why these are unavailable and how to get two (lying and 5.5 m or wider, or standing and 5.4 m or longer).
- "Arrange all" puts a ladder in every module with more than one deck.

## Stage 2: walls and doors
- Walls drawn from point to point on a deck: rigid panel, soft fabric or water wall.
- Doors set into a wall: hinged metal, sliding, pressure hatch, zip-up fabric or curtain. Each has its own plan symbol and 3D model, opens in 3D when pressed, and says whether it holds pressure (only the hatch does).
- The doorway at each connector can be given a door type too.
- "Arrange all" keeps walls, doors and ways up, and places items around them.

## Stage 3: windows, checks and exports
- Windows in the outer hull, round or rectangular, cut through the shell inside and out. Soil sacks leave them clear (js/three/cover.js). A module's placed windows replace its automatic ones. Say that a window is a weak spot in the radiation cover.
- Habitability checks in the inspector and in "What to fix", each opening the place to fix it: every deck can be reached; every item can be reached from a way out or connector; doors and openings fit a person in a suit; no door swings into an item; toilet, hygiene and crew quarters can be closed off.
- The PDF report, room schedule (CSV, with a door and window list), pictures and build film show the new parts.

## Every stage, before the pull request
Run `node --check`, `node core/engine.test.mjs`, `node tools/smoke.mjs` and `node tools/fit-check.mjs` (add the new tools to it). Try a lying module 6 m wide (two decks) and a standing module 10 m long (three). Update STATE.md and tick the stage.
