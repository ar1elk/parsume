import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import { Analytics } from '@vercel/analytics/next';
import { Toaster } from '@/components/ui/sonner';
import AccessibilityButton from '@/components/accessibility-button';
import './globals.css';

const geist = Geist({ subsets: ['latin'], variable: '--font-sans' });
const geistMono = Geist_Mono({ subsets: ['latin'], variable: '--font-mono' });

export const metadata: Metadata = {
  metadataBase: new URL('https://cheetah-res.com'),
  title: 'Cheetah-Res — AI Resume Parsing & Analysis API',
  description:
    'Add AI-powered resume parsing, job matching, skill gap analysis, and ATS scoring to your applications with a simple API.',
  icons: {
    icon: [
      {
        url: '/icon-light-32x32.png',
        media: '(prefers-color-scheme: light)',
      },
      {
        url: '/icon-dark-32x32.png',
        media: '(prefers-color-scheme: dark)',
      },
      {
        url: '/icon.svg',
        type: 'image/svg+xml',
      },
    ],
    apple: '/apple-icon.png',
  },
  openGraph: {
    title: 'Cheetah-Res — AI Resume Parsing & Analysis API',
    description:
      'Add AI-powered resume parsing, job matching, skill gap analysis, and ATS scoring to your applications with a simple API.',
    url: 'https://cheetah-res.com',
    siteName: 'Cheetah-Res',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Cheetah-Res — AI Resume Parsing & Analysis API',
    description:
      'Add AI-powered resume parsing, job matching, skill gap analysis, and ATS scoring to your applications with a simple API.',
  },
  alternates: {
    canonical: 'https://cheetah-res.com',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${geist.variable} ${geistMono.variable}`}>
      <body className="font-sans antialiased">
        {children}
        <AccessibilityButton />
        <Toaster />
        <Analytics />
      </body>
    </html>
  );
}
