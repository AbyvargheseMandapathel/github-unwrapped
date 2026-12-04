import { Archivo, Caveat, Fraunces, Figtree, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const display = Fraunces({ subsets: ['latin'], axes: ['SOFT', 'opsz'], variable: '--font-display' });
const body = Figtree({ subsets: ['latin'], variable: '--font-body' });
const mono = JetBrains_Mono({ subsets: ['latin'], weight: ['400', '600'], variable: '--font-mono' });
const hero = Archivo({ subsets: ['latin'], axes: ['wdth'], style: ['normal', 'italic'], variable: '--font-hero' });
const hand = Caveat({ subsets: ['latin'], weight: ['700'], variable: '--font-hand' });

export const metadata = {
  title: 'Git Wrapped: your year in code',
  description: 'Replay your GitHub year as a story: commits, streaks, languages, and a card to share.',
};

export const viewport = { themeColor: '#07090A' };

// Set the theme before paint so there is no flash of the wrong theme.
const themeScript = `document.documentElement.dataset.theme = localStorage.getItem('theme') || 'dark';`;

export default function RootLayout({ children }) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning className={`${display.variable} ${body.variable} ${mono.variable} ${hero.variable} ${hand.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
