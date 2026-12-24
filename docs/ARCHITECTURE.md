# Дах: how the site is put together

A single page for a company that installs solar stations on private houses. The scroll is one day over the visitor's house: dawn, morning, noon, evening, night. The 3D house is always the same object. `docs/draft.html` is the approved rough draft: read it for story, copy and proportions, not for code.

## Parts

| Path | Contents |
|---|---|
| `src/main.ts` | Puts the page together and runs the only frame loop |
| `src/core` | Scroll stage, store, types, light of the day, the list of packages |
| `src/styles`, `src/ui`, `styleguide.html` | Tokens, shared components, header, footer. The clock is shown in the style guide only |
| `src/model`, `model.html` | The house and its surroundings. `plan.ts` holds the measurements everybody shares, including the grid of panels |
| `src/sections/<id>` | One section each. Sections do not import each other |
| `tools` | Screenshots and the side-by-side review of branches |

`main` is the assembled site. Every change is made on its own branch cut from `main` and is merged after approval. Only `index.html` goes into the build; `styleguide.html` and `model.html` are for development.

## Contracts (`src/core/types.ts`)

- A section declares the `scene` to start with (hour, panels, open, home, neighbors) and a `pose`. The stage blends neighbouring sections on scroll; sections never move the camera or the house themselves. To change the scene while the page is open, a section writes to `ctx.scene`.
- Section HTML has exactly one `[data-slot]`; the house is drawn in its centre. The canvas is fixed, behind the content and above section backgrounds. Do not give `<section>` a z-index.
- `mount(ctx)` runs once and returns the function that runs every frame while the section is near. State lives inside `mount`, not in the module. `ctx.extras` is a Three.js group for section-only objects. `ctx.house.anchors` and `ctx.project()` pin HTML labels to the model.
- Visitor choices live in `ctx.store`: `panelCount` (6, 12, 18), `gridPower` (1 or 0; the model animates the change).
- World: ground is y = 0, south is +z, east is +x, the island is 5.2 × 4.4 units, the ridge runs along x.

## Rules

- Every scene change must explain itself through the section's text or the visitor's action.
- Interface copy is Ukrainian, short and concrete. Unknown facts stay as placeholders: `[ЦІНА]`, `[ТЕЛЕФОН]`. Never invent numbers, clients or reviews.
- Real `<button>`, `<a>`, `<label>`; visible focus; text contrast 4.5:1; targets at least 44 px.
- Respect `prefers-reduced-motion`: `info.reducedMotion` in `frame`, a media query in CSS.
- Must work from 360 px to 1920 px wide, without horizontal scroll.
- CSS of a section is scoped under `#<id>`. No new dependencies.
- 60 fps: no allocations in `frame` loops, and no layout reads there: `info.rect` and `info.slotRect` are already measured.
- The text and the form must work without WebGL.

## Commands

- `npx vite --port <port> --strictPort`, `npm run check`, `npm run build`
- `/?only=<id>` opens one section with a short lead-in from the previous scene
- `node tools/shot.mjs <url> <out.png> --size 1280x800 --scroll "#outage" --eval "js"` takes a screenshot and prints page errors. Run several at once (`cmd & cmd & wait`), up to four.
- `npm run review` serves all branches and an index at http://localhost:5179
