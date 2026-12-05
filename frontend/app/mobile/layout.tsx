import type { Metadata, Viewport } from 'next';

export const metadata: Metadata = {
  title: 'Strong Mobile — care in your pocket',
  description: 'A touch-friendly, synthetic-data mobile app demo for the people you care for.',
  manifest: '/mobile/manifest.webmanifest',
  appleWebApp: { capable: true, title: 'Strong', statusBarStyle: 'default' },
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#f7f7f2' };

export default function MobileLayout({ children }: { children: React.ReactNode }) {
  return children;
}
