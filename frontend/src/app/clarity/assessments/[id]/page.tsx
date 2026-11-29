import { AssessmentWorkspace } from '@/modules/clarity/assessments/AssessmentWorkspace';
export const metadata = { title: 'Assessment' };
export default async function Page({ params }: { params: Promise<{ id: string }> }) { const { id } = await params; return <AssessmentWorkspace id={id} />; }
