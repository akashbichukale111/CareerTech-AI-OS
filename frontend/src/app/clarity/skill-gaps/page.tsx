import { Suspense } from 'react';
import { SkillGapsPage } from '@/modules/clarity/skill-gaps/SkillGapsPage';
import { LoadingSkeleton } from '@/components/clarity/States';
export const metadata = { title: 'Skill gaps' };
export default function Page() { return <Suspense fallback={<LoadingSkeleton variant="page" />}><SkillGapsPage /></Suspense>; }
