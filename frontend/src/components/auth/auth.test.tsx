import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { HomePage } from '@/components/home/HomePage';
import SignInPage from '@/app/signin/page';
import SignUpPage from '@/app/signup/page';

describe('Homepage & Auth UI', () => {
  it('renders Sign In and Get Started Free in the homepage navbar', () => {
    render(<HomePage />);
    expect(screen.getAllByRole('link', { name: 'Sign In' }).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByRole('link', { name: 'Get Started Free' }).length).toBeGreaterThanOrEqual(1);
    const exploreLinks = screen.getAllByRole('link', { name: 'Explore Engine' });
    expect(exploreLinks.map((el) => el.getAttribute('href'))).toEqual(['/clarity', '/positioning', '/visibility']);
  });

  it('validates Sign In email before sending OTP', async () => {
    const user = userEvent.setup();
    render(<SignInPage />);
    await user.click(screen.getByRole('button', { name: /send email otp/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/valid registered email/i);
  });

  it('validates Sign Up full name and email before requesting OTP', async () => {
    const user = userEvent.setup();
    render(<SignUpPage />);
    await user.click(screen.getByRole('button', { name: /continue with email otp/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/full name/i);
  });
});
