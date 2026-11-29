const dateFmt = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
const timeFmt = new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit' });
const monthFmt = new Intl.DateTimeFormat('en-IN', { month: 'short', year: '2-digit' });

export const formatDate = (iso: string) => { const d = new Date(iso); return Number.isNaN(d.getTime()) ? '' : dateFmt.format(d); };
export const formatTime = (iso: string) => { const d = new Date(iso); return Number.isNaN(d.getTime()) ? '' : timeFmt.format(d); };
export const formatMonth = (iso: string) => { const d = new Date(iso); return Number.isNaN(d.getTime()) ? '' : monthFmt.format(d); };

export function greeting(date = new Date()): string {
  const h = date.getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}
