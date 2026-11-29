import type { ReactNode } from 'react';
import { ClarityShell } from '@/modules/clarity/ClarityShell';

export default function ClarityLayout({ children }: { children: ReactNode }) { return <ClarityShell>{children}</ClarityShell>; }
