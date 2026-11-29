# Test results

Run on 27 Nov 2026 in the build sandbox (Node 22, Chromium 157). Re-run them yourself before relying on this.

## Automated (Vitest, jsdom): 81 tests, 6 files, all passing

| File | Tests | Covers |
| --- | --- | --- |
| `services/clarity/client.test.ts` | 21 | every endpoint's method and URL, bearer token, JSON body, query params, `ApiError` with field errors, non-JSON errors, `NetworkError`, aborts, 204, the mock/live switch defaulting to live (all through a **mocked transport**) |
| `services/clarity/mock/transport.test.ts` | 8 | mock backend rules: scores are always `null`, correct answers never sent, 422 on incomplete submit, results computed from answers, save/resume, milestone status, 404/422, agent step progression and review state |
| `modules/clarity/assessments/validation.test.ts` | 6 | **form validation**: required, text length, scale range, review descriptions |
| `components/clarity/components.test.tsx` | 20 | question types and keyboard use, match card (score only when the server sent one), gap matrix, state components, review badges, **axe checks** on 7 components |
| `modules/clarity/navigation.test.tsx` | 7 | **navigation**: route table, active link, sidebar axe check, mobile drawer open / Escape / close on choose, skip link, every link present |
| `modules/clarity/flows.test.tsx` | 19 | full assessment flow (resume, autosave, review, confirm dialog, results), failed autosave and retry, hub, matches (shortlist persistence, compare, empty state), roadmap (save, rollback on failure, confirm), copilot (validation, steps, suggestions), dashboard, learning filters |

`tsc --noEmit` (strict): no errors. `next build`: compiled, 15 static/dynamic routes generated.

## Responsive and console check (Playwright, real Chromium)

`npm run verify:responsive` opened all 13 screens at 1440, 1100, 768 and 390 px (52 page loads): **no horizontal overflow and no console errors**. Screenshots for desktop (1440) and mobile (390) are in `docs/screenshots/`.
This script found and led to fixes for: mobile overflow from grid children that could not shrink, a favicon 404, and clipped radar-chart labels.

## Not done, so not claimed

* **No test against a real backend.** Response shapes are assumptions (see `INTEGRATION.md`). Run the integration tests against staging once the backend exists.
* **axe in jsdom does not check colour contrast** (jsdom has no layout engine). Contrast was chosen by hand from the palette but not machine-verified. Run axe or Lighthouse in a real browser.
* **No screen-reader testing** (NVDA, VoiceOver, TalkBack). Semantics and labels were tested with Testing Library queries only.
* **No ESLint config** is included, so lint was not run.
* **Only Chromium** was used; Safari and Firefox were not checked. Tablet (768) and laptop (1100) were checked for overflow but screenshots were kept only for desktop and mobile.
* **The mock backend is not a model of real scoring.** Its ranking and results exist so the screens can be built and tested.
* **Real fonts** are bundled, but visual polish was judged from screenshots by the author only, not reviewed by a designer.

Because of these gaps this is a tested frontend ready for backend integration, not a production-ready release.
