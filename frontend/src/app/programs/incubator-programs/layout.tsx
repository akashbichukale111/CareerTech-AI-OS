import type { ReactNode } from 'react';
import { IncubatorShell } from '@/modules/incubators/IncubatorShell';

export default function IncubatorProgramsLayout({ children }: { children: ReactNode }) {
  return <IncubatorShell>{children}</IncubatorShell>;
}
