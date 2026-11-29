import { createClarityClient, type ClarityClient, type ClarityClientOptions } from './client';
import { readConfig } from './config';
import { createMockTransport } from './mock/transport';

export * from './client';
export * from './config';
export * from './errors';

/** Builds the app-wide client according to the integration switch (see .env.example). */
export function createConfiguredClient(overrides: Partial<ClarityClientOptions> = {}): ClarityClient {
  const cfg = readConfig();
  return createClarityClient({
    baseUrl: cfg.baseUrl,
    transport: cfg.mode === 'mock' ? createMockTransport() : undefined,
    ...overrides,
  });
}
