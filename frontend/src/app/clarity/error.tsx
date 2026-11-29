'use client';
import { ErrorState } from '@/components/clarity/States';

export default function ClarityError({ reset }: { error: Error; reset: () => void }) {
  return <ErrorState title="This screen hit a problem" message="Something went wrong while showing this page. Your saved answers are safe." onRetry={reset} />;
}
