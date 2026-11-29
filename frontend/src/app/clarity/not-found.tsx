import Link from 'next/link';
import { EmptyState } from '@/components/clarity/States';
import { buttonClass } from '@/components/clarity/ui/Button';

export default function NotFound() {
  return <EmptyState title="We could not find that page" description="The link may be old or mistyped." action={<Link href="/clarity" className={buttonClass('primary')}>Back to dashboard</Link>} />;
}
