'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, CheckCircle2, CloudOff, Loader2, Pencil } from 'lucide-react';
import { toast } from 'sonner';
import type { Assessment, ResponseMap, ResponseValue } from '@/types/clarity';
import { ApiError, toUserMessage } from '@/services/clarity/errors';
import { AssessmentQuestion } from '@/components/clarity/AssessmentQuestion';
import { ErrorState, LoadingSkeleton, PageHeader, PsychometricNotice } from '@/components/clarity/States';
import { Button, buttonClass } from '@/components/clarity/ui/Button';
import { Card, SectionCard } from '@/components/clarity/ui/Card';
import { ConfirmDialog } from '@/components/clarity/ui/ConfirmDialog';
import { ProgressBar } from '@/components/clarity/ui/ProgressBar';
import { useApi } from '../hooks/useApi';
import { useClarity } from '../ClarityProvider';
import { useProfile } from '../ProfileContext';
import { CLARITY_BASE } from '../routes';
import { formatTime } from '../format';
import { QuestionNavigator } from './QuestionNavigator';
import { ResultsView } from './ResultsView';
import { useAutosave, type SaveStatus } from './useAutosave';
import { describeAnswer, flattenQuestions, isAnswered, validateAll, validateQuestion } from './validation';

function SaveIndicator({ status, onRetry }: { status: SaveStatus; onRetry: () => void }) {
  return (
    <p className="flex items-center gap-2 text-sm text-mute" role="status" aria-live="polite">
      {status.kind === 'saving' && <><Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden />Saving</>}
      {status.kind === 'saved' && <><CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden />Saved at {formatTime(status.at)}</>}
      {status.kind === 'idle' && <>Your answers save automatically</>}
      {status.kind === 'error' && <><CloudOff className="h-4 w-4 text-rose-600" aria-hidden /><span className="font-semibold text-rose-700">{status.message}</span><Button size="sm" variant="ghost" onClick={onRetry}>Retry save</Button></>}
    </p>
  );
}

function Runner({ assessment, onSubmitted }: { assessment: Assessment; onSubmitted: (a: Assessment) => void }) {
  const { client } = useClarity();
  const profile = useProfile();
  const questions = useMemo(() => flattenQuestions(assessment), [assessment]);
  const [responses, setResponses] = useState<ResponseMap>(assessment.responses);
  const [index, setIndex] = useState(() => Math.max(0, questions.findIndex((q) => !isAnswered(q, assessment.responses[q.id]))));
  const [reviewing, setReviewing] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [confirm, setConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const { status, queue, flush } = useAutosave(assessment.id, true);
  const q = questions[index];

  useEffect(() => { document.getElementById('assessment-heading')?.focus(); }, [reviewing, index]);

  function answer(value: ResponseValue) {
    if (!q) return;
    setResponses((r) => ({ ...r, [q.id]: value }));
    setErrors((e) => { const { [q.id]: _gone, ...rest } = e; return rest; });
    queue(q.id, value);
  }
  function next() {
    if (!q) return;
    const msg = validateQuestion(q, responses[q.id]);
    if (msg) { setErrors((e) => ({ ...e, [q.id]: msg })); return; }
    if (index === questions.length - 1) { void flush(); setReviewing(true); } else setIndex(index + 1);
  }
  function jump(i: number) { setReviewing(false); setIndex(i); }

  const reviewErrors = useMemo(() => validateAll(questions, responses), [questions, responses]);
  const answered = questions.filter((x) => isAnswered(x, responses[x.id])).length;

  async function submit() {
    setSubmitting(true);
    try {
      await flush();
      const done = await client.submitAssessment(assessment.id);
      toast.success('Assessment submitted');
      profile.reload();
      onSubmitted(done);
    } catch (e) {
      if (e instanceof ApiError && e.fieldErrors) setErrors(e.fieldErrors);
      toast.error(toUserMessage(e));
      setConfirm(false);
    } finally { setSubmitting(false); }
  }

  if (!q) return <ErrorState title="No questions" message="This assessment has no questions yet." />;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_16rem]">
      <div className="min-w-0 space-y-5">
        <Card className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-semibold text-mute">{answered} of {questions.length} answered</p>
            <SaveIndicator status={status} onRetry={() => void flush()} />
          </div>
          <ProgressBar value={answered} max={questions.length} label={`${assessment.title} progress`} />
        </Card>

        {!reviewing ? (
          <Card className="space-y-6">
            <h2 id="assessment-heading" tabIndex={-1} className="sr-only focus:outline-none">{assessment.title}, question {index + 1} of {questions.length}</h2>
            <AssessmentQuestion question={q} value={responses[q.id]} onChange={answer} error={errors[q.id]} position={`Question ${index + 1} of ${questions.length}`} />
            <div className="flex items-center justify-between gap-3 border-t border-violet-900/10 pt-5">
              <Button variant="secondary" disabled={index === 0} onClick={() => setIndex(index - 1)}><ArrowLeft className="h-4 w-4" aria-hidden />Previous</Button>
              <Button onClick={next}>{index === questions.length - 1 ? 'Review answers' : 'Next'}<ArrowRight className="h-4 w-4" aria-hidden /></Button>
            </div>
          </Card>
        ) : (
          <SectionCard title="Review your answers" description="Check everything before you submit. You cannot change answers after submitting.">
            <h3 id="assessment-heading" tabIndex={-1} className="sr-only focus:outline-none">Review answers</h3>
            {Object.keys(reviewErrors).length > 0 && (
              <p role="alert" className="mb-4 rounded-2xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-800">{Object.keys(reviewErrors).length} required question{Object.keys(reviewErrors).length === 1 ? ' needs' : 's need'} an answer before you can submit.</p>
            )}
            <ol className="divide-y divide-violet-900/10">
              {questions.map((x, i) => (
                <li key={x.id} className="flex items-start justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-ink">{i + 1}. {x.prompt}</p>
                    <p className={`mt-0.5 text-sm ${reviewErrors[x.id] ? 'font-semibold text-rose-700' : 'text-mute'}`}>{describeAnswer(x, responses[x.id])}</p>
                  </div>
                  <Button size="sm" variant="ghost" onClick={() => jump(i)}><Pencil className="h-3.5 w-3.5" aria-hidden />Edit<span className="sr-only"> question {i + 1}</span></Button>
                </li>
              ))}
            </ol>
            <div className="mt-5 flex flex-wrap justify-between gap-3">
              <Button variant="secondary" onClick={() => jump(questions.length - 1)}>Back to questions</Button>
              <Button disabled={Object.keys(reviewErrors).length > 0} onClick={() => setConfirm(true)}>Submit assessment</Button>
            </div>
          </SectionCard>
        )}
      </div>

      <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
        <Card className="p-4 sm:p-4">
          <p className="mb-3 text-sm font-bold text-ink">Questions</p>
          <QuestionNavigator questions={questions} responses={responses} current={index} onJump={jump} reviewing={reviewing} />
          <Button className="mt-4 w-full" size="sm" variant="secondary" onClick={() => { void flush(); setReviewing(true); }}>Review answers</Button>
        </Card>
        <Link href={`${CLARITY_BASE}/assessments`} className={buttonClass('ghost', 'sm', 'w-full')}>Save and finish later</Link>
      </aside>

      <ConfirmDialog open={confirm} onOpenChange={setConfirm} title="Submit this assessment?" description="Your answers will be sent for scoring and cannot be changed afterwards." confirmLabel="Submit answers" cancelLabel="Keep reviewing" loading={submitting} onConfirm={submit} />
    </div>
  );
}

export function AssessmentWorkspace({ id }: { id: string }) {
  const state = useApi((c, signal) => c.getAssessment(id, { signal }), [id]);
  const [submitted, setSubmitted] = useState<Assessment | null>(null);
  const a = submitted ?? state.data;
  const done = a && (a.status === 'completed' || a.status === 'submitted');

  return (
    <>
      <PageHeader title={a?.title ?? 'Assessment'} description={a && !done ? a.description : undefined} actions={<Link href={`${CLARITY_BASE}/assessments`} className={buttonClass('ghost', 'sm')}><ArrowLeft className="h-4 w-4" aria-hidden />All assessments</Link>} />
      {state.loading && !submitted && <LoadingSkeleton variant="page" label="Loading assessment" />}
      {state.error && !submitted && <ErrorState message={state.error} onRetry={state.reload} />}
      {a && (
        <>
          {!done && <PsychometricNotice className="mb-5" />}
          {done ? <ResultsView assessment={a} onReload={state.reload} /> : <Runner assessment={a} onSubmitted={setSubmitted} />}
        </>
      )}
    </>
  );
}
