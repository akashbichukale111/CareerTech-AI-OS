import type { CareerMatch } from '@/types/clarity';

export function CompareTable({ matches }: { matches: CareerMatch[] }) {
  const rows: { label: string; cell: (m: CareerMatch) => React.ReactNode }[] = [
    { label: 'Rank', cell: (m) => `#${m.rank}` },
    { label: 'Category', cell: (m) => m.category },
    { label: 'Server score', cell: (m) => (typeof m.score === 'number' ? Math.round(m.score) : 'Not calculated') },
    { label: 'Where you line up', cell: (m) => (m.strengths.length ? <ul className="list-disc space-y-1 pl-4">{m.strengths.map((s) => <li key={s.name}>{s.name}</li>)}</ul> : 'None listed') },
    { label: 'Still to build', cell: (m) => (m.missing.length ? <ul className="list-disc space-y-1 pl-4">{m.missing.map((s) => <li key={s.name}>{s.name}</li>)}</ul> : 'None') },
  ];
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[34rem] text-left text-sm">
        <caption className="sr-only">Comparison of {matches.map((m) => m.title).join(', ')}</caption>
        <thead><tr className="border-b border-violet-900/10"><td className="w-36" />{matches.map((m) => <th key={m.careerId} scope="col" className="px-3 py-2 font-display text-base font-bold text-ink">{m.title}</th>)}</tr></thead>
        <tbody>{rows.map((r) => (
          <tr key={r.label} className="border-b border-violet-900/5 align-top last:border-0">
            <th scope="row" className="py-3 pr-3 text-xs font-bold text-mute">{r.label}</th>
            {matches.map((m) => <td key={m.careerId} className="px-3 py-3 text-ink">{r.cell(m)}</td>)}
          </tr>
        ))}</tbody>
      </table>
    </div>
  );
}
