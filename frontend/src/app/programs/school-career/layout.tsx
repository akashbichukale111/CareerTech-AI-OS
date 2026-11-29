import type { ReactNode } from 'react';
import { SchoolShell } from '@/modules/school_career/SchoolShell';

export default function SchoolCareerLayout({ children }: { children: ReactNode }) {
  return <SchoolShell>{children}</SchoolShell>;
}
