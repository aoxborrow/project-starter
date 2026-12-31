import './globals.css';
import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import type { ReactNode } from 'react';
import { ALLOW_INDEXING } from '@/indexing';
import { cn } from '@/lib/utils';

const inter = Inter({ subsets: ['latin'], variable: '--font-sans' });

export const metadata: Metadata = {
  title: { template: '%s | new-project', default: 'new-project' },
  description: 'The new-project site.',
  robots: ALLOW_INDEXING ? undefined : { index: false },
};

// suppressHydrationWarning: /stylebook's theme switch puts its class on <html> before React
// starts (app/stylebook/[[...path]]/page.dev.tsx)
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={cn('h-full', inter.variable)} suppressHydrationWarning>
      <body className="flex min-h-full flex-col antialiased">{children}</body>
    </html>
  );
}
