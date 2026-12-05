import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = { title: 'Strong — care, connected.', description: 'One place for your family’s health. A synthetic-data interactive UI mockup.', manifest: '/manifest.webmanifest', icons: { icon: '/icon.svg', apple: '/icon-192.png' } };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><head><meta name="theme-color" content="#294c40"/></head><body>{children}</body></html>; }
