import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { createClarityClient, type Transport } from '@/services/clarity/client';
import { createMockTransport } from '@/services/clarity/mock/transport';
import { ClarityProvider } from '@/modules/clarity/ClarityProvider';
import { ProfileProvider } from '@/modules/clarity/ProfileContext';

export const FIXED_NOW = new Date('2026-11-27T10:00:00Z');

/** A client wired to the in-memory mock backend with no delay and no persistence. */
export function mockClient(transportOverride?: (inner: Transport) => Transport) {
  const inner = createMockTransport({ latencyMs: 0, storage: null, now: () => FIXED_NOW });
  return createClarityClient({ transport: transportOverride ? transportOverride(inner) : inner });
}

export function renderApp(ui: ReactElement, client = mockClient()) {
  return { client, ...render(<ClarityProvider client={client} mode="live"><ProfileProvider>{ui}</ProfileProvider></ClarityProvider>) };
}
