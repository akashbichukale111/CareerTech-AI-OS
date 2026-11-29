'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Bot, CheckCircle2, RefreshCw } from 'lucide-react';
import { visClient } from '@/modules/visibility/client';
import { toUserMessage } from '@/services/clarity';

export default function PresenceAdvisorPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await visClient.getAdvisor();
      setData(res);
    } catch (err) {
      toast.error(toUserMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  if (loading) return <div className="h-48 animate-pulse rounded-3xl bg-white" />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-teal-900/10 bg-white p-6 shadow-xs">
        <div className="flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-teal-50 text-teal-600">
            <Bot className="h-6 w-6" />
          </span>
          <div>
            <h2 className="font-display text-lg font-extrabold text-ink">AI Digital Presence Advisor</h2>
            <p className="text-sm text-mute">Personalized guidance across Career Clarity (M01), Positioning (M02), and Visibility (M03).</p>
          </div>
        </div>
        <button
          type="button"
          onClick={load}
          className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Refresh Advice
        </button>
      </div>

      <div className="rounded-3xl border border-teal-200 bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-ink">Portfolio Status</h3>
          <span className="rounded-full bg-teal-100 px-3 py-1 text-xs font-extrabold uppercase text-teal-800">
            {data?.portfolioStatus || 'Not Created'}
          </span>
        </div>
        {(data?.recommendations || []).length === 0 ? (
          <p className="text-sm text-ink/90 leading-relaxed">
            Your digital visibility foundation looks solid! Keep adding measurable project case studies and sharing your public portfolio link.
          </p>
        ) : (
          <ul className="space-y-2.5">
            {(data?.recommendations || []).map((item: any, i: number) => (
              <li key={i} className="flex items-start justify-between gap-3 rounded-2xl bg-teal-50/70 p-3.5 text-sm text-ink">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
                  <div>
                    {typeof item === 'string' ? (
                      <span>{item}</span>
                    ) : (
                      <>
                        <p className="font-bold text-ink">{item.issue}</p>
                        {item.why && <p className="text-xs text-mute mt-0.5">{item.why}</p>}
                        {item.suggestion && <p className="text-xs font-medium text-teal-800 mt-1">{item.suggestion}</p>}
                      </>
                    )}
                  </div>
                </div>
                {typeof item === 'object' && item?.actionHref && (
                  <Link href={item.actionHref} className="shrink-0 rounded-xl bg-white px-3 py-1.5 text-xs font-bold text-teal-700 border border-teal-200 hover:bg-teal-50">
                    Open →
                  </Link>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
