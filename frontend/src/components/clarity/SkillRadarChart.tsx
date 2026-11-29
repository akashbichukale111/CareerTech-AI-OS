'use client';
import { PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer, Legend } from 'recharts';

export interface RadarDatum { label: string; current: number; required?: number }

interface Props { data: RadarDatum[]; max?: number; currentName?: string; requiredName?: string; ariaLabel: string; height?: number }

/** Radar of current vs required levels. Also renders a text table for screen readers. */
export function SkillRadarChart({ data, max = 5, currentName = 'Your level', requiredName = 'Role needs', ariaLabel, height = 300 }: Props) {
  const hasRequired = data.some((d) => d.required !== undefined);
  return (
    <figure>
      <div role="img" aria-label={ariaLabel} style={{ height }} className="w-full">
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <RadarChart data={data} outerRadius="58%" margin={{ top: 8, right: 44, bottom: 8, left: 44 }}>
            <PolarGrid stroke="rgba(91,33,182,.18)" />
            <PolarAngleAxis dataKey="label" tick={{ fill: '#554c7a', fontSize: 12 }} tickFormatter={(v: string) => (v.length > 16 ? `${v.slice(0, 15)}…` : v)} />
            <PolarRadiusAxis angle={90} domain={[0, max]} tickCount={max + 1} tick={false} axisLine={false} />
            {hasRequired && <Radar name={requiredName} dataKey="required" stroke="#231352" strokeDasharray="5 4" fill="#231352" fillOpacity={0.05} isAnimationActive={false} />}
            <Radar name={currentName} dataKey="current" stroke="#7c3aed" fill="#8b5cf6" fillOpacity={0.35} isAnimationActive={false} />
            <Legend wrapperStyle={{ fontSize: 12, color: '#554c7a' }} />
          </RadarChart>
        </ResponsiveContainer>
      </div>
      <figcaption className="sr-only">
        <table>
          <caption>{ariaLabel}</caption>
          <thead><tr><th>Area</th><th>{currentName}</th>{hasRequired && <th>{requiredName}</th>}</tr></thead>
          <tbody>{data.map((d) => <tr key={d.label}><td>{d.label}</td><td>{d.current}</td>{hasRequired && <td>{d.required ?? ''}</td>}</tr>)}</tbody>
        </table>
      </figcaption>
    </figure>
  );
}
