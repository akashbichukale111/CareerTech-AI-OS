import type { ReactNode } from 'react';
import { VisibilityShell } from '@/modules/visibility/VisibilityShell';

export default function VisibilityLayout({ children }: { children: ReactNode }) {
  return <VisibilityShell>{children}</VisibilityShell>;
}
