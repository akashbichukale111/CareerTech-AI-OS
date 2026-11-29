import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { nav } from '@/test/setup';
import { mockClient, renderApp } from '@/test/utils';
import type { Transport } from '@/services/clarity/client';
import { AssessmentWorkspace } from './assessments/AssessmentWorkspace';
import { AssessmentsPage } from './assessments/AssessmentsPage';
import { CopilotPage } from './copilot/CopilotPage';
import { MatchesPage } from './matches/MatchesPage';
import { RoadmapPage } from './roadmap/RoadmapPage';
import { DashboardPage } from './dashboard/DashboardPage';
import { LearningPage } from './learning/LearningPage';

beforeEach(() => { window.localStorage.clear(); nav.push.mockClear(); });

describe('assessment workspace', () => {
  it('resumes at the first unanswered question and blocks Next until a required question is answered', async () => {
    renderApp(<AssessmentWorkspace id="asm-3" />);
    expect(await screen.findByText('Question 3 of 5')).toBeInTheDocument();
    expect(screen.getByText(/2 of 5 answered/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /Next/ }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Answer this question to continue.');
    expect(screen.getByText('Question 3 of 5')).toBeInTheDocument();
  });

  it('always shows the not-a-diagnosis notice while answering', async () => {
    renderApp(<AssessmentWorkspace id="asm-3" />);
    expect(await screen.findByText(/not a clinical or scientifically validated diagnosis/i)).toBeInTheDocument();
  });

  it('answers, autosaves, reviews, confirms and shows results', async () => {
    const user = userEvent.setup();
    const { client } = renderApp(<AssessmentWorkspace id="asm-3" />);
    const save = vi.spyOn(client, 'saveResponses');
    await screen.findByText('Question 3 of 5');

    await user.click(screen.getByRole('radio', { name: '2' }));       // apt-3 correct
    await user.click(screen.getByRole('button', { name: 'Next' }));
    await user.click(await screen.findByRole('radio', { name: 'Brief' }));
    await user.click(screen.getByRole('button', { name: 'Next' }));
    await user.click(await screen.findByRole('radio', { name: '12' }));
    await user.click(screen.getAllByRole('button', { name: 'Review answers' })[0]!);

    expect(await screen.findByRole('heading', { name: 'Review your answers' })).toBeInTheDocument();
    await waitFor(() => expect(save).toHaveBeenCalled());
    const sent = save.mock.calls.flatMap((c) => c[1].responses.map((r) => r.questionId));
    expect(sent).toEqual(expect.arrayContaining(['apt-3', 'apt-4', 'apt-5']));
    expect(await screen.findByText(/Saved at/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Submit assessment' }));
    const dialog = await screen.findByRole('dialog', { name: 'Submit this assessment?' });
    await user.click(within(dialog).getByRole('button', { name: 'Submit answers' }));

    expect(await screen.findByRole('heading', { name: 'Your results' })).toBeInTheDocument();
    expect(screen.getAllByText('Numerical reasoning').length).toBeGreaterThan(0);
    expect(screen.getByText(/describes your answers only and is not a diagnosis/i)).toBeInTheDocument();
  });

  it('disables submit on the review step while required answers are missing', async () => {
    const user = userEvent.setup();
    renderApp(<AssessmentWorkspace id="asm-3" />);
    await screen.findByText('Question 3 of 5');
    await user.click(screen.getAllByRole('button', { name: 'Review answers' })[0]!);
    expect(await screen.findByText(/3 required questions need an answer/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Submit assessment' })).toBeDisabled();
  });

  it('shows saved results for a completed assessment instead of questions', async () => {
    renderApp(<AssessmentWorkspace id="asm-1" />);
    expect(await screen.findByRole('heading', { name: 'Your results' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Next' })).not.toBeInTheDocument();
  });

  it('shows an error state with retry when the assessment cannot load', async () => {
    renderApp(<AssessmentWorkspace id="missing" />);
    expect(await screen.findByRole('alert')).toHaveTextContent(/could not find that assessment/i);
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });

  it('reports a failed autosave and offers a retry', async () => {
    const user = userEvent.setup();
    let failSaves = true;
    const client = mockClient((inner): Transport => async (url, init) => (failSaves && url.endsWith('/responses') ? new Response('{}', { status: 500 }) : inner(url, init)));
    renderApp(<AssessmentWorkspace id="asm-3" />, client);
    await screen.findByText('Question 3 of 5');
    await user.click(screen.getByRole('radio', { name: '2' }));
    await user.click(screen.getByRole('button', { name: 'Next' }));      // moves on; autosave debounce still pending
    await user.click(screen.getAllByRole('button', { name: 'Review answers' })[0]!); // flushes
    expect(await screen.findByText(/Something went wrong on our side/)).toBeInTheDocument();
    failSaves = false;
    await user.click(screen.getByRole('button', { name: 'Retry save' }));
    expect(await screen.findByText(/Saved at/)).toBeInTheDocument();
  });
});

describe('assessments hub', () => {
  it('lists all four assessments with the right call to action', async () => {
    renderApp(<AssessmentsPage />);
    expect(await screen.findByRole('group', { name: 'Interest assessment' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Resume Aptitude assessment/ })).toHaveAttribute('href', '/clarity/assessments/asm-3');
    expect(screen.getByRole('link', { name: /View results Interest assessment/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Start Work-style questionnaire/ })).toBeInTheDocument();
  });
  it('starts a new assessment and navigates to it', async () => {
    renderApp(<AssessmentsPage />);
    await userEvent.click(await screen.findByRole('button', { name: /Start Work-style questionnaire/ }));
    await waitFor(() => expect(nav.push).toHaveBeenCalledWith(expect.stringMatching(/^\/clarity\/assessments\/asm-\d+$/)));
  });
});

describe('career matches', () => {
  it('lists ranked careers and persists the shortlist locally', async () => {
    const user = userEvent.setup();
    renderApp(<MatchesPage />);
    const first = await screen.findByRole('article', { name: 'AI / ML engineer' });
    expect(within(first).getByLabelText('Rank 1')).toBeInTheDocument();
    expect(screen.queryByText('Server score')).not.toBeInTheDocument();
    await user.click(within(first).getByRole('button', { name: /Shortlist AI \/ ML engineer/ }));
    expect(JSON.parse(window.localStorage.getItem('clarity.shortlist.v1')!)).toEqual(['ml-engineer']);
    await user.click(screen.getByRole('radio', { name: /Shortlist \(1\)/ }));
    expect(screen.getAllByRole('article')).toHaveLength(1);
  });
  it('compares two careers side by side', async () => {
    const user = userEvent.setup();
    renderApp(<MatchesPage />);
    await user.click(await screen.findByRole('checkbox', { name: /Compare AI \/ ML engineer/ }));
    expect(screen.getByRole('status')).toHaveTextContent('Pick one more career');
    await user.click(screen.getByRole('checkbox', { name: /Compare Software engineer/ }));
    const table = await screen.findByRole('table', { name: /Comparison of/ });
    expect(within(table).getAllByRole('columnheader').map((h) => h.textContent)).toEqual(expect.arrayContaining(['AI / ML engineer', 'Software engineer']));
    expect(within(table).getAllByText('Not calculated')).toHaveLength(2);
  });
  it('shows an empty state with a way forward when nothing is matched yet', async () => {
    const client = mockClient((inner): Transport => async (url, init) => (url.endsWith('/career-matches') ? new Response(JSON.stringify({ basedOnAssessmentIds: [], matches: [] })) : inner(url, init)));
    renderApp(<MatchesPage />, client);
    expect(await screen.findByText('No career matches yet')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Go to assessments' })).toHaveAttribute('href', '/clarity/assessments');
  });
});

describe('roadmap', () => {
  it('ticks a task and saves it', async () => {
    const user = userEvent.setup();
    const { client } = renderApp(<RoadmapPage />);
    const patch = vi.spyOn(client, 'updateMilestone');
    const boxes = await screen.findAllByRole('checkbox');
    const target = boxes.find((b) => !(b as HTMLInputElement).checked)!;
    await user.click(target);
    await waitFor(() => expect(patch).toHaveBeenCalledTimes(1));
    expect(patch.mock.calls[0]![2]).toMatchObject({ tasks: [{ done: true }] });
    await waitFor(() => expect(target).toBeChecked());
  });
  it('rolls the tick back and tells the person when saving fails', async () => {
    const user = userEvent.setup();
    const client = mockClient((inner): Transport => async (url, init) => (init?.method === 'PATCH' ? new Response('{}', { status: 500 }) : inner(url, init)));
    renderApp(<RoadmapPage />, client);
    const target = (await screen.findAllByRole('checkbox')).find((b) => !(b as HTMLInputElement).checked)!;
    await user.click(target);
    await waitFor(() => expect(target).not.toBeChecked());
  });
  it('asks for confirmation before completing a milestone', async () => {
    const user = userEvent.setup();
    const { client } = renderApp(<RoadmapPage />);
    const patch = vi.spyOn(client, 'updateMilestone');
    await user.click((await screen.findAllByRole('button', { name: /Mark milestone complete/ }))[0]!);
    const dialog = await screen.findByRole('dialog', { name: 'Mark this milestone complete?' });
    expect(patch).not.toHaveBeenCalled();
    await user.click(within(dialog).getByRole('button', { name: 'Go back' }));
    expect(patch).not.toHaveBeenCalled();
    await user.click((await screen.findAllByRole('button', { name: /Mark milestone complete/ }))[0]!);
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Mark complete' }));
    await waitFor(() => expect(patch).toHaveBeenCalledWith(expect.any(String), expect.any(String), { status: 'completed' }));
  });
});

describe('copilot', () => {
  it('validates the message, sends it, and shows steps, evidence and review state', async () => {
    const user = userEvent.setup();
    const { client } = renderApp(<CopilotPage />);
    await user.click(await screen.findByRole('button', { name: 'Send' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Write a question first.');

    const create = vi.spyOn(client, 'createAgentRun');
    await user.type(screen.getByRole('textbox', { name: /question for the Career Copilot/ }), 'What next?{Enter}');
    await waitFor(() => expect(create).toHaveBeenCalled());
    expect(create.mock.calls[0]![0]).toMatchObject({ agent: 'career_copilot', input: { message: 'What next?' } });
    expect(await screen.findByRole('region', { name: 'Agent activity' })).toBeInTheDocument();
    expect(screen.getByRole('log')).toHaveTextContent('What next?');
  });
  it('offers suggestions based on the top match', async () => {
    renderApp(<CopilotPage />);
    expect(await screen.findByRole('button', { name: 'Why is AI / ML engineer ranked first for me?' })).toBeInTheDocument();
  });
});

describe('dashboard and learning', () => {
  it('greets the person and shows server-calculated completion only', async () => {
    renderApp(<DashboardPage />);
    expect(await screen.findByRole('heading', { level: 1, name: /Akash/ })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /Profile 83 percent complete/ })).toBeInTheDocument();
    expect(await screen.findByRole('link', { name: /AI \/ ML engineer/ })).toBeInTheDocument();
  });
  it('filters learning resources by type and search with an empty-result state', async () => {
    const user = userEvent.setup();
    renderApp(<LearningPage />);
    await screen.findAllByRole('article');
    await user.click(screen.getByRole('radio', { name: 'Projects' }));
    expect(screen.getAllByRole('article').every((a) => /Project/.test(a.textContent ?? ''))).toBe(true);
    await user.type(screen.getByRole('searchbox', { name: 'Search resources' }), 'zzzz');
    expect(await screen.findByText('Nothing matches')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect((await screen.findAllByRole('article')).length).toBeGreaterThan(3);
  });
});
