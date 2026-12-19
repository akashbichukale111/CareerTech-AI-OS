export type ApiMode = 'mock' | 'live';

export interface ClarityConfig {
  mode: ApiMode;
  baseUrl: string;
}

/** Reads the integration switch. Unknown values fall back to "live" so production never serves mock data by accident. */
// Next.js only inlines NEXT_PUBLIC_* values for *literal* `process.env.NAME` reads, so they are listed explicitly here.
const buildTimeEnv: Record<string, string | undefined> = {
  NEXT_PUBLIC_CLARITY_API_MODE: process.env.NEXT_PUBLIC_CLARITY_API_MODE,
  NEXT_PUBLIC_API_BASE_URL: process.env.NEXT_PUBLIC_API_BASE_URL,
};

export function readConfig(env: Record<string, string | undefined> = buildTimeEnv): ClarityConfig {
  const raw = env.NEXT_PUBLIC_CLARITY_API_MODE;
  const useSameOriginProxy = env === buildTimeEnv && typeof window !== 'undefined';
  return {
    mode: raw === 'mock' ? 'mock' : 'live',
    baseUrl: useSameOriginProxy ? '' : (env.NEXT_PUBLIC_API_BASE_URL ?? '').replace(/\/+$/, ''),
  };
}
