import type { Metadata, Viewport } from 'next';
import { Share_Tech_Mono } from 'next/font/google';
import localFont from 'next/font/local';
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from '@/lib/seo';
import './globals.css';

// Google folded Saira Stencil One into a differently drawn variable font, so the original is kept here.
const stencil = localFont({ src: './fonts/saira-stencil-one-latin.woff2', weight: '400', variable: '--font-stencil', display: 'swap' });
const mono = Share_Tech_Mono({ weight: '400', subsets: ['latin'], variable: '--font-mono', display: 'swap' });

const title = 'Very Good Pizza: Shak’s gaming stream, live on Twitch';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: title, template: `%s | ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  authors: [{ name: 'Shak', url: SITE_URL }],
  creator: 'Shak',
  keywords: ['Very Good Pizza', 'verygoodpizza', 'Shak', 'Twitch streamer', 'Counter-Strike 1.6', 'Minecraft', 'PEAK', 'Slay the Spire 2', 'gaming clips'],
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-video-preview': -1, 'max-snippet': -1 } },
  icons: {
    icon: [
      { url: '/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
      { url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
    ],
    apple: '/apple-touch-icon.png',
  },
  openGraph: {
    title,
    description: SITE_DESCRIPTION,
    url: SITE_URL,
    siteName: SITE_NAME,
    locale: 'en_US',
    type: 'website',
  },
  twitter: { card: 'summary_large_image', title, description: SITE_DESCRIPTION },
};

export const viewport: Viewport = { themeColor: '#1b2016' };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${stencil.variable} ${mono.variable}`}>
      <body>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
