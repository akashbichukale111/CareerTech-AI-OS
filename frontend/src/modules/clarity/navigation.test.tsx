import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'vitest-axe';
import { beforeEach, describe, expect, it } from 'vitest';
import { CareerSidebar } from '@/components/clarity/CareerSidebar';
import { nav } from '@/test/setup';
import { mockClient } from '@/test/utils';
import { ClarityShell } from './ClarityShell';
import { CLARITY_BASE, NAV_ITEMS, isActive, titleFor } from './routes';

describe('route table', () => {
  it('has unique hrefs that all live under the module base', () => {
    const hrefs = NAV_ITEMS.map((n) => n.href);
    expect(new Set(hrefs).size).toBe(hrefs.length);
    expect(hrefs.every((h) => h === CLARITY_BASE || h.startsWith(`${CLARITY_BASE}/`))).toBe(true);
    expect(NAV_ITEMS).toHaveLength(10);
  });
  it('marks nested routes active without lighting up the dashboard', () => {
    expect(isActive('/clarity/discovery', '/clarity/discovery/ml-engineer')).toBe(true);
    expect(isActive('/clarity', '/clarity/discovery')).toBe(false);
    expect(titleFor('/clarity/assessments/asm-1')).toBe('Assessments');
  });
});

describe('CareerSidebar', () => {
  it('renders one link per item and marks the current page', async () => {
    const { container } = render(<CareerSidebar pathname="/clarity/roadmap" />);
    const nav = screen.getByRole('navigation', { name: 'Career Clarity' });
    expect(within(nav).getAllByRole('link')).toHaveLength(NAV_ITEMS.length);
    expect(within(nav).getByRole('link', { name: 'Roadmap' })).toHaveAttribute('aria-current', 'page');
    expect(within(nav).getByRole('link', { name: 'Dashboard' })).not.toHaveAttribute('aria-current');
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe('ClarityShell mobile navigation', () => {
  beforeEach(() => { nav.pathname = '/clarity/learning'; });
  const renderShell = () => render(<ClarityShell client={mockClient()} mode="mock"><p>Page body</p></ClarityShell>);

  it('shows the dev-data banner in mock mode and a skip link', async () => {
    renderShell();
    expect(await screen.findByText(/Nothing on this screen comes from the real backend/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Skip to content' })).toHaveAttribute('href', '#clarity-main');
  });

  it('opens the drawer from the menu button, traps it as a dialog, and closes with Escape', async () => {
    renderShell();
    const open = await screen.findByRole('button', { name: 'Open navigation menu' });
    expect(open).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(open);
    const dialog = await screen.findByRole('dialog', { name: 'Career Clarity navigation' });
    expect(within(dialog).getByRole('link', { name: 'Learning' })).toHaveAttribute('aria-current', 'page');
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('closes the drawer after choosing a destination', async () => {
    renderShell();
    await userEvent.click(await screen.findByRole('button', { name: 'Open navigation menu' }));
    const dialog = await screen.findByRole('dialog');
    await userEvent.click(within(dialog).getByRole('link', { name: 'Progress' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('every sidebar link points at a real route', async () => {
    renderShell();
    await act(async () => {});
    const links = screen.getAllByRole('link').map((a) => a.getAttribute('href'));
    for (const item of NAV_ITEMS) expect(links).toContain(item.href);
  });
});
