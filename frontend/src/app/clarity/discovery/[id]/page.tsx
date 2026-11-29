import { CareerDetailPage } from '@/modules/clarity/discovery/CareerDetailPage';
export const metadata = { title: 'Role details' };
export default async function Page({ params }: { params: Promise<{ id: string }> }) { const { id } = await params; return <CareerDetailPage id={id} />; }
