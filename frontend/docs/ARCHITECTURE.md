# Architecture

## Folder map (and the ownership rule)

The brief names four owned folders. They are used as written, under `frontend/src/`.

```
frontend/src/
  types/clarity/        index.ts (API contract types) · ui.ts (labels, notice copy)
  services/clarity/     client.ts (typed client) · config.ts · errors.ts · index.ts (switch)
    mock/               data.ts · db.ts · transport.ts   (development only, delete on integration)
  components/clarity/   reusable, presentation-focused components
    ui/                 Button, Card, Badge, ProgressBar, Skeleton, Field, Segmented, ConfirmDialog, cn
  modules/clarity/      screens, hooks and the shell
    ClarityShell.tsx · ClarityProvider.tsx · ProfileContext.tsx · routes.ts · format.ts
    hooks/              useApi · useAgentRun · useShortlist
    dashboard/ assessments/ discovery/ matches/ skill-gaps/ roadmap/ transition/ learning/ progress/ copilot/
  app/                  Next.js routing glue only (thin files that render a module page)
```

`src/app/` is required by Next.js, so it is the one place outside the four folders. It holds only route wrappers, the root layout and `globals.css`.

## Data flow

```
Page (modules/clarity/*) ── useApi ──► ClarityClient ──► Transport ──► fetch  (live)
                                                       └────────────► mock transport (mock)
```

* `ClarityClient` is created once by `ClarityProvider` and injected through context, so tests pass their own.
* `Transport` is any `fetch`-shaped function. Tests and mock mode inject one; nothing else changes.
* `useApi` cancels in-flight requests on unmount or reload, and exposes `loading`, `error`, `status` and `reload`.
* `ProfileProvider` loads the profile once for the shell, dashboard, progress and transition screens.
* Errors become `ApiError` (with `status`, `code`, `fieldErrors`) or `NetworkError`; `toUserMessage` turns any thrown value into text that is safe to show.

## Component map (brief name to file)

| Brief | File |
| --- | --- |
| CareerSidebar / CareerTopbar | `components/clarity/CareerSidebar.tsx`, `CareerTopbar.tsx` |
| ProfileCompletionCard | `ProfileCompletionCard.tsx` |
| AssessmentCard / AssessmentQuestion | `AssessmentCard.tsx`, `AssessmentQuestion.tsx` |
| CareerMatchCard | `CareerMatchCard.tsx` |
| SkillRadarChart / ProgressChart | `SkillRadarChart.tsx`, `ProgressChart.tsx` (Recharts, each with a screen-reader table) |
| SkillGapMatrix | `SkillGapMatrix.tsx` |
| CareerRoadmapTimeline | `CareerRoadmapTimeline.tsx` |
| LearningResourceCard | `LearningResourceCard.tsx` |
| AIChatPanel / AgentActivityPanel | `AIChatPanel.tsx`, `AgentActivityPanel.tsx` (also exports `ReviewBadge`) |
| EmptyState / ErrorState / LoadingSkeleton | `States.tsx` (also `PsychometricNotice`, `MockDataBanner`, `PageHeader`) |

## Behaviour notes

* **Autosave** (`assessments/useAutosave.ts`): debounced 800 ms, sends only changed answers, flushes on review, submit and unmount, keeps failed batches for "Retry save".
* **Validation** (`assessments/validation.ts`): required, text length and scale range. Next is blocked on an unanswered required question; submit is disabled on the review step until none are missing; server `fieldErrors` from a 422 are mapped back to questions.
* **Roadmap ticks** are optimistic and roll back with a toast if the PATCH fails.
* **Copilot** polls `GET /agents/runs/{id}` every second until `completed`, `failed` or `awaiting_review`.
* **Confirmation dialogs**: submitting an assessment, completing a milestone.

## Accessibility and motion

* Skip link, landmarks (`nav`, `main`), `aria-current="page"`, visible focus rings, native radios/checkboxes for every choice control.
* Mobile navigation is a Radix dialog drawer (focus trap, Escape, focus return).
* Charts are `role="img"` with a hidden data table; progress bars use `role="progressbar"`; loading uses `role="status"`; errors use `role="alert"`.
* Reduced motion: `MotionConfig reducedMotion="user"`, a global `prefers-reduced-motion` rule, and spinners/shimmer disabled with `motion-reduce`.
* Motion is limited to responses to actions (new chat turns, progress changes) and one soft transition on progress bars.

## Design tokens

Palette comes from the homepage: ink `#1b1340`, muted `#554c7a`, lavender `#f1edff`, violet scale from `#9b6bff` to `#231352`. Type is Bricolage Grotesque (headings) and Plus Jakarta Sans (body), both self-hosted through `@fontsource-variable` so there is no runtime font request. Tokens live in `tailwind.config.ts` and `src/app/globals.css`.
