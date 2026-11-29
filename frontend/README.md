# CareerTech AI OS: Career Clarity Engine (Module 01) frontend

Next.js 15 (App Router) + React 19 + strict TypeScript + Tailwind CSS 3, with Framer Motion, Recharts and Lucide.
Radix Dialog provides accessible dialogs (shadcn/ui style primitives are written in `src/components/clarity/ui/`).
GSAP was not used: nothing in the module needed it, so it was left out rather than added for decoration.

This folder sits **next to** the existing static homepage (`index.html`, `css/`, `js/`, `assets/`), which is untouched.
The uploaded ZIP contained only that static homepage and no React project, so this is a new `frontend/` app. See
`docs/INTEGRATION.md` for how to merge it into a larger Next.js app later.

## Run it

```bash
cd frontend
cp .env.example .env.local     # NEXT_PUBLIC_CLARITY_API_MODE=mock runs without a backend
npm install
npm run dev                    # http://localhost:3000  (redirects to /clarity)
```

| Command | What it does |
| --- | --- |
| `npm run typecheck` | `tsc --noEmit` under `strict` |
| `npm test` | Vitest + Testing Library + axe (81 tests) |
| `npm run build && npm start` | Production build and server |
| `npm run verify:responsive` | Opens all routes at 1440, 1100, 768 and 390 px, fails on horizontal overflow or console errors, writes screenshots |

`verify:responsive` needs a running server and a Chromium: `CHROMIUM_PATH=/path/to/chrome npm run verify:responsive`.

## Mock mode vs live mode

`NEXT_PUBLIC_CLARITY_API_MODE` is the integration switch.

* `mock`: an in-browser fake backend (`src/services/clarity/mock/`) answers the real `/api/v1/...` URLs. A yellow banner marks every screen as development data. Mock data is stored in `localStorage` under `clarity.mock.db.v1`.
* anything else (including unset): `live`. Requests go to `NEXT_PUBLIC_API_BASE_URL` (empty means same origin).

Because mock mode swaps only the transport, no component knows which mode it is in. Delete `services/clarity/mock/` when the backend is ready.

## Screens

Dashboard, Assessments hub, Assessment workspace (questions, navigator, autosave, review, confirm, results), Career discovery and role detail, Career match (rank, explanation, compare, shortlist), Skill gap intelligence, Roadmap, Career transition, Learning recommendations, Progress, AI Career Copilot. Routes live under `/clarity`.

## Rules the UI enforces

* **No invented match scores.** `CareerMatch.score` is `number | null`. A score renders only when the backend sent a number, labelled "Server score". Ranks come from the backend.
* **No clinical claims.** Every assessment screen and results view carries the "not a diagnosis" notice.
* **No fake buttons.** Where the agreed API has no endpoint (shortlist, career catalogue, human-review actions), the UI either stores locally and says so, or shows state without offering an action. Details in `docs/INTEGRATION.md`.

## Docs

* `docs/ARCHITECTURE.md`: folder map, data flow, components, accessibility and motion decisions
* `docs/INTEGRATION.md`: merging into the main app, contract assumptions, gaps to settle with the backend developer
* `docs/TEST-RESULTS.md`: what was run and what was not
* `docs/screenshots/desktop|mobile`: current screenshots of every screen
