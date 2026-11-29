import type { ReactNode } from 'react';
import { GrowthShell } from '@/modules/founder_growth/GrowthShell';

export default function FounderGrowthLayout({ children }: { children: ReactNode }) {
  return <GrowthShell>{children}</GrowthShell>;
}
