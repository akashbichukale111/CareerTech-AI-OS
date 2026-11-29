import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { MobileBottomNav } from '@/components/mobile/MobileBottomNav';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'Career Clarity Engine | CareerTech AI OS', template: '%s | Career Clarity' },
  description: 'Discover careers that fit your interests and skills, close skill gaps and follow a personal roadmap.',
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'CareerTech AI OS',
  },
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#f1edff' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="pb-16 md:pb-0">
        {children}
        <MobileBottomNav />
      </body>
    </html>
  );
}
