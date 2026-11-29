'use client';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

export interface SeriesPoint { label: string; value: number }
interface Props { data: SeriesPoint[]; variant?: 'area' | 'bar'; max?: number; ariaLabel: string; height?: number; unit?: string }

export function ProgressChart({ data, variant = 'area', max, ariaLabel, height = 220, unit = '' }: Props) {
  const axis = { fill: '#554c7a', fontSize: 12 };
  return (
    <figure>
      <div role="img" aria-label={ariaLabel} style={{ height }} className="w-full">
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          {variant === 'area' ? (
            <AreaChart data={data} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
              <defs><linearGradient id="pc-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#8b5cf6" stopOpacity={0.45} /><stop offset="100%" stopColor="#8b5cf6" stopOpacity={0.02} /></linearGradient></defs>
              <CartesianGrid stroke="rgba(91,33,182,.1)" vertical={false} />
              <XAxis dataKey="label" tick={axis} tickLine={false} axisLine={false} />
              <YAxis tick={axis} tickLine={false} axisLine={false} domain={[0, max ?? 'auto']} allowDecimals={false} />
              <Tooltip formatter={(v: number) => [`${v}${unit}`, 'Level']} />
              <Area type="monotone" dataKey="value" stroke="#6d28d9" strokeWidth={2.5} fill="url(#pc-fill)" isAnimationActive={false} dot={{ r: 3, fill: '#6d28d9' }} />
            </AreaChart>
          ) : (
            <BarChart data={data} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
              <CartesianGrid stroke="rgba(91,33,182,.1)" vertical={false} />
              <XAxis dataKey="label" tick={axis} tickLine={false} axisLine={false} />
              <YAxis tick={axis} tickLine={false} axisLine={false} domain={[0, max ?? 'auto']} allowDecimals={false} />
              <Tooltip formatter={(v: number) => [`${v}${unit}`, 'Completed']} />
              <Bar dataKey="value" fill="#7c3aed" radius={[8, 8, 0, 0]} isAnimationActive={false} />
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>
      <figcaption className="sr-only">
        <table><caption>{ariaLabel}</caption><thead><tr><th>Item</th><th>Value</th></tr></thead>
          <tbody>{data.map((d) => <tr key={d.label}><td>{d.label}</td><td>{d.value}{unit}</td></tr>)}</tbody></table>
      </figcaption>
    </figure>
  );
}
