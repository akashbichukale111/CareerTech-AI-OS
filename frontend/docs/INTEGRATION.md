# Integration guide

## 1. Directory mapping

The uploaded ZIP held only the static homepage (`index.html`, `css/style.css`, `js/main.js`, `assets/`). It had no `frontend/` folder, no `package.json` and no framework. So:

| Brief says | What exists | Decision |
| --- | --- | --- |
| `frontend/src/modules/clarity/` etc. | did not exist | created as written, in a new `frontend/` Next.js app next to the homepage |
| "Do not modify the homepage" | `index.html`, `css/`, `js/`, `assets/` | untouched. Only `engine-01-career-clarity.jpg` was copied to `frontend/public/clarity/` |
| "Respect the existing framework" | none (static HTML) | Next.js 15 App Router, as the brief lists |

If your real repository already has a Next.js app, copy the four owned folders into it and follow section 2.

## 2. Merging into an existing Next.js app

1. Copy `src/types/clarity`, `src/services/clarity`, `src/components/clarity`, `src/modules/clarity` and the route files in `src/app/clarity/`.
2. Delete `src/services/clarity/mock/` and the mock import in `services/clarity/index.ts` when the backend is live (or keep it for local development).
3. Add the dependencies from `package.json` that the host app lacks: `@radix-ui/react-dialog`, `clsx`, `tailwind-merge`, `sonner`, `recharts`, `framer-motion`, `lucide-react`, and the two `@fontsource-variable/*` fonts.
4. Merge `tailwind.config.ts` (`colors`, `fontFamily`, `boxShadow`, `keyframes`, `animation`) and the `@import` lines plus the `body`, `h1-h4`, focus and reduced-motion rules from `src/app/globals.css`. Keep `content` globs covering `./src/**/*.{ts,tsx}`.
5. Do **not** copy `src/app/layout.tsx` or `src/app/page.tsx`; they exist only so this project runs on its own. The host app's root layout and homepage stay in charge.
6. Set `NEXT_PUBLIC_CLARITY_API_MODE=live`, `NEXT_PUBLIC_API_BASE_URL` and `NEXT_PUBLIC_HOME_URL`.
7. Supply auth: pass `getAccessToken` in `createConfiguredClient({ getAccessToken })` (see `ClarityProvider`), or rely on same-origin cookies. No token is hard-coded anywhere.
8. Wire the homepage "Explore Engine" buttons (currently `data-soon` placeholders in `index.html`) to `/clarity`. That edit is outside this task's allowed files, so it was not made.
9. If Tailwind 4 is used in the host, port the config to CSS `@theme`; class names themselves are standard utilities.

## 3. Contract assumptions to confirm with the backend developer

Endpoint paths are exactly as briefed. **Response shapes are the frontend's assumption**, defined in `src/types/clarity/index.ts`. Please check each one:

| Endpoint | Assumed shape |
| --- | --- |
| `GET /clarity/profile` | `ClarityProfile`: `displayName`, `completion {percent, missing[]}` calculated by the server, `skills[]` (level 0-5), optional `currentRole`, `assessments[]` summaries, `activities[]` |
| `POST /clarity/assessments` | body `{type}`; returns an assessment summary with `id` (an existing in-progress one may be returned) |
| `GET /clarity/assessments/{id}` | `Assessment` with `sections[].questions[]`, saved `responses`, and `results` once completed |
| `POST .../responses` | body `{responses:[{questionId,value}]}`; returns `{savedAt, answered}` |
| `POST .../submit` | returns the completed `Assessment`; 422 with `fieldErrors` keyed by question id if required answers are missing |
| `GET /clarity/career-matches` | `{basedOnAssessmentIds, matches[]}`, each with `rank`, `explanation`, `strengths`, `missing`, and `score` that is a number **only when calculated**, otherwise `null` |
| `GET /clarity/careers/{id}` | `Career` |
| `GET /clarity/skill-gaps` | one `SkillGapReport`; optional `?careerId=`. Defaults to the top match. 404 when there is nothing to compare |
| `GET/POST /clarity/roadmaps`, `PATCH .../milestones/{id}` | `{roadmaps[]}`, `Roadmap`, updated `Milestone` (PATCH body `{status?, tasks?:[{id,done}]}`) |
| `GET /clarity/learning-recommendations` | `{recommendations[]}` |
| `POST /agents/runs`, `GET /agents/runs/{id}` | `AgentRun` with `steps[]`, `output {text, sources[]}`, `review {state, note}`. Agents used: `career_copilot`, `transition_planner` |

Error bodies are read as `{code?, message?, fieldErrors?}`.

Skill ids in `profile.skills[].id` are assumed to equal competency ids in `Career.competencies[].id`, so the UI can show "You: 3" next to a requirement.

## 4. Gaps in the agreed API (decisions needed)

These features are in the brief but have no endpoint. Current behaviour, so nothing pretends to work:

| Need | Current behaviour | Suggested endpoint |
| --- | --- | --- |
| Browse all occupations | Career discovery lists only careers returned by `career-matches` | `GET /clarity/careers?category=&q=` |
| Save / shortlist careers | Stored in this browser (`localStorage`, key `clarity.shortlist.v1`) and labelled as such | `PUT/DELETE /clarity/shortlist/{careerId}` (swap the body of `persist` in `useShortlist.ts`) |
| Career transition | Transferable skills and gaps are computed in the browser from `profile.currentRole` and `GET /careers/{id}`; the plan comes from `POST /agents/runs` with `agent: "transition_planner"` | optional dedicated endpoint |
| Assessment history with results | `Progress` fetches each completed assessment with `GET /assessments/{id}` | `GET /clarity/assessments` (list) |
| Human review actions | Review state is displayed; no approve/reject buttons are offered | `POST /agents/runs/{id}/review` |
| Skill progression over time | Uses optional `SkillGapItem.history[]` | include history in `skill-gaps` |

## 5. Replacing mock data

Nothing outside `services/clarity/mock/` imports mock data. Tests use it through `src/test/utils.tsx`; point those at your own fixtures or keep the mock as test infrastructure.
