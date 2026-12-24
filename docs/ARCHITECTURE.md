# Дах: how the site is put together

A single page for a company that installs solar stations on private houses. The scroll is one day over the visitor's house: dawn, morning, noon, evening, night. The 3D house is always the same object. `docs/draft.html` is the approved rough draft: read it for story, copy and proportions, not for code.

## Parts

| Path | Branch | Contents |
|---|---|---|
| `src/core`, `src/main.ts`, `tools` | `main` | Scroll stage, store, types |
| `src/styles`, `src/ui`, `styleguide.html` | `design/system` | Tokens, shared components, header, clock, footer |
| `src/model`, `src/core/daylight.ts`, `model.html` | `model/house` | The house, its surroundings, light |
| `src/sections/<id>` | `section/<id>` | One section each |

A branch changes only its own paths, so branches merge without conflicts. If the shared core blocks you, say so in the report instead of editing it.

`section/*` branches are cut from `base/look`, which is `main` plus the design and model branches. `main` stays a bare skeleton until the branches are approved.

## Contracts (`src/core/types.ts`)

- A section declares `scene` (hour, panels, open, home, neighbors) and `pose`. The stage blends neighbouring sections on scroll; sections never move the camera or the house themselves.
- Section HTML has exactly one `[data-slot]`; the house is drawn in its centre. The canvas is fixed, behind the content and above section backgrounds. Do not give `<section>` a z-index.
- `mount(ctx)` runs once. `frame(info, ctx)` runs every frame while the section is near. `ctx.extras` is a Three.js group for section-only objects. `ctx.house.anchors` and `ctx.project()` pin HTML labels to the model.
- Visitor choices live in `ctx.store`: `panelCount` (6, 12, 18), `gridPower` (1 or 0; the model animates the change).
- World: ground is y = 0, south is +z, east is +x, the island is 5.2 × 4.4 units, the ridge runs along x.

## Rules

- Every scene change must explain itself through the section's text or the visitor's action.
- Interface copy is Ukrainian, short and concrete. Unknown facts stay as placeholders: `[ЦІНА]`, `[ТЕЛЕФОН]`. Never invent numbers, clients or reviews.
- Real `<button>`, `<a>`, `<label>`; visible focus; text contrast 4.5:1; targets at least 44 px.
- Respect `prefers-reduced-motion`: `info.reducedMotion` in `frame`, a media query in CSS.
- Must work from 360 px to 1920 px wide, without horizontal scroll.
- CSS of a section is scoped under `#<id>`. No new dependencies.
- 60 fps: no allocations in `frame` loops, no per-frame layout reads beyond what is needed.

## Commands

- `npx vite --port <port> --strictPort`, `npm run check`, `npm run build`
- `/?only=<id>` opens one section with a short lead-in from the previous scene
- `node tools/shot.mjs <url> <out.png> --size 1280x800 --scroll "#outage" --eval "js"` takes a screenshot and prints page errors. Run several at once (`cmd & cmd & wait`), up to four.
- `npm run review` serves all branches and an index at http://localhost:5179
