import type { ReactNode } from 'react';
import { GraduateShell } from '@/modules/graduate_launch/GraduateShell';

export default function GraduateLaunchLayout({ children }: { children: ReactNode }) {
  return <GraduateShell>{children}</GraduateShell>;
}
