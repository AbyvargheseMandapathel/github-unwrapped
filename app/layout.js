import Script from 'next/script';
import { Archivo, Caveat, Fraunces, Figtree, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const display = Fraunces({ subsets: ['latin'], axes: ['SOFT', 'opsz'], variable: '--font-display' });
const body = Figtree({ subsets: ['latin'], variable: '--font-body' });
const mono = JetBrains_Mono({ subsets: ['latin'], weight: ['400', '600'], variable: '--font-mono' });
const hero = Archivo({ subsets: ['latin'], axes: ['wdth'], style: ['normal', 'italic'], variable: '--font-hero' });
const hand = Caveat({ subsets: ['latin'], weight: ['700'], variable: '--font-hand' });

import { SITE } from '@/lib/site';
const DESCRIPTION = 'Replay your GitHub year as a story: commits, streaks, languages, and a card to share.';

export const metadata = {
  metadataBase: new URL(SITE),
  title: { default: 'Git Wrapped: your year in code', template: '%s · Git Wrapped' },
  description: DESCRIPTION,
  applicationName: 'Git Wrapped',
  keywords: ['GitHub wrapped', 'GitHub year in review', 'developer stats', 'contribution graph', 'GitHub unwrapped'],
  openGraph: { type: 'website', siteName: 'Git Wrapped', title: 'Git Wrapped: your year in code', description: DESCRIPTION, url: '/' },
  twitter: { card: 'summary_large_image', title: 'Git Wrapped: your year in code', description: DESCRIPTION, creator: '@abyvarghese2000' },
  alternates: { canonical: '/' },
};

export const viewport = { themeColor: '#050505', colorScheme: 'dark light' };

// Set the theme before paint so there is no flash of the wrong theme.
const themeScript = `document.documentElement.dataset.theme = localStorage.getItem('theme') || 'dark';`;

export default function RootLayout({ children }) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning className={`${display.variable} ${body.variable} ${mono.variable} ${hero.variable} ${hand.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        {/* Umami analytics (self-hosted, no cookies). Off in local dev so test visits are not counted. */}
        {process.env.NODE_ENV === 'production' && (
          <script defer src="https://analytics.rankbid.online/script.js" data-website-id="69456166-3f51-4389-93e1-6acdd5995208" data-domains="gitwrapped.site,www.gitwrapped.site" />
        )}
      </head>
      <body>
        {children}
        {/* Minilytics: analytics and Dodo revenue attribution (sets ml_vid / ml_sid cookies). */}
        {process.env.NODE_ENV === 'production' && (
          <Script defer data-website-id="2x4k5g6e6s55686n" src="https://minilytics.trendingdevtools.online/js/script.js" strategy="afterInteractive" />
        )}
      </body>
    </html>
  );
}
