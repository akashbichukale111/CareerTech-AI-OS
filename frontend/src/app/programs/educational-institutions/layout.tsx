import type { ReactNode } from 'react';
import { InstitutionShell } from '@/modules/institutions/InstitutionShell';

export default function EducationalInstitutionsLayout({ children }: { children: ReactNode }) {
  return <InstitutionShell>{children}</InstitutionShell>;
}
