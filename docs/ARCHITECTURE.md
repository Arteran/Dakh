# Дах: how the site is put together

A single page for a company that installs solar stations on private houses. The scroll is one day over the visitor's house: dawn, morning, noon, evening, night. The 3D house is always the same object. `docs/draft.html` is the approved rough draft: read it for story, copy and proportions, not for code.

## Parts

React holds the text, the form and the choices. The 3D house is plain Three.js in `src/scene`; it knows nothing about React.

| Path | Contents |
|---|---|
| `src/main.tsx`, `src/App.tsx` | Entry and providers |
| `src/pages` | `Home` is the site. `StyleGuide` and `ModelViewer` are for development |
| `src/components/<section>` | One folder for each section, with its CSS. Sections do not import each other |
| `src/components/ui`, `src/components/layout` | Shared buttons, fields, choices, tags; header and footer |
| `src/contexts` | What several sections need: the visitor's choices, the phone menu, the 3D stage |
| `src/hooks` | State and behaviour of the sections, and the link to the 3D scene |
| `src/services` | Requests to the outside. `estimate.ts` is the only place that sends the form |
| `src/constants`, `src/types`, `src/lib` | Texts and settings of the site, shared types, small pure functions |
| `src/scene` | The stage, the light of the day, `model/` (the house) and `sections/<id>` (the 3D side of each section) |
| `tools` | Screenshots and the side-by-side review of branches |

`main` is the assembled site. Every change is made on its own branch cut from `main` and is merged after approval. Only `index.html` goes into the build; `styleguide.html` and `model.html` are for development.

## How a section works

- `src/constants/sections.ts` says what each section shows: the `scene` to start with (hour, panels, open, home, neighbors) and a `pose`. The stage blends neighbouring sections on scroll; sections never move the camera or the house themselves.
- The component calls `useSectionScene(id, create)` and puts `sectionRef` on its `<section>` and `slotRef` on the element where the house is drawn. The canvas is fixed, behind the content and above section backgrounds. Do not give `<section>` a z-index.
- `create(ctx)` runs once, when the house is ready, and returns the scene: `frame(info)` runs on every frame while the section is near, `dispose()` takes back listeners. To change the hour or anything else, a scene writes to `ctx.scene`. `ctx.extras` is a Three.js group for section-only objects. `ctx.house.anchors` and `ctx.project()` pin HTML labels to the model.
- What changes on every frame is written straight to `style`, `hidden` and `data-*` of the elements, past React. Everything else is React state. Never let both write the same attribute.
- Visitor choices live in `ChoicesContext`: `panelCount` (6, 12, 18) and `gridPower` (1 or 0; the model animates the change). Components read them with `useChoices()`, scenes get them in `info.choices`.
- World: ground is y = 0, south is +z, east is +x, the island is 5.2 × 4.4 units, the ridge runs along x.

## Rules

- Every scene change must explain itself through the section's text or the visitor's action.
- Interface copy is Ukrainian, short and concrete. Unknown facts stay as placeholders: `[ЦІНА]`, `[ТЕЛЕФОН]`. Never invent numbers, clients or reviews.
- Real `<button>`, `<a>`, `<label>`; visible focus; text contrast 4.5:1; targets at least 44 px.
- Respect `prefers-reduced-motion`: `info.reducedMotion` in `frame`, a media query in CSS.
- Must work from 320 px to 2560 px wide, without horizontal scroll.
- CSS of a section is scoped under `#<id>`. Ask before adding a dependency.
- 60 fps: no React state on every frame, few allocations in `frame`, and no layout reads there: `info.rect` and `info.slotRect` are already measured.
- The text and the form must work without WebGL.

## Commands

- `npx vite --port <port> --strictPort`, `npm run check` (types and ESLint), `npm run format`, `npm run build`
- `/?only=<id>` opens one section with a short lead-in from the previous scene
- `node tools/shot.mjs <url> <out.png> --size 1280x800 --scroll "#outage" --eval "js"` takes a screenshot and prints page errors. Run several at once (`cmd & cmd & wait`), up to four.
- `npm run review` serves all branches and an index at http://localhost:5179
