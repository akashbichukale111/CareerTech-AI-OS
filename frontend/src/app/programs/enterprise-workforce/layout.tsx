import type { ReactNode } from 'react';
import { EnterpriseShell } from '@/modules/enterprise_workforce/EnterpriseShell';

export default function EnterpriseWorkforceLayout({ children }: { children: ReactNode }) {
  return <EnterpriseShell>{children}</EnterpriseShell>;
}
