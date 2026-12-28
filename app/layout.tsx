// app/layout.tsx
import React, { Suspense } from "react";
import TanstackProvider from "@/app/providers/TanstackProvider";
import { MangaProvider } from "@/app/providers/MangaContext";
import "./globals.css";
import TopNavbar from "./Components/TopNavbar";
import { ThemeProviderClient } from "./providers/ThemeProviderClient";
import { PreferencesProvider } from "./providers/PreferencesContext";
import { GoogleAnalytics } from "@next/third-parties/google";
import dynamic from "next/dynamic";
import {getMeasurementId} from "./lib/gtag"
import { pageMetadata, SITE_URL } from "./lib/seo";
import { SITE_NAME } from "./util/pageTitles";
import { Analytics } from "@vercel/analytics/next"
import { SpeedInsights } from "@vercel/speed-insights/next"
// Dynamic import with proper loading state
const AnalyticsClient = dynamic(() => import("./Components/AnalyticsClient"));

const DEFAULT_TITLE = "AI Manga Reader — Read Manga, Manhwa & Manhua with OCR & TTS";
const DEFAULT_DESCRIPTION =
  "AI Manga Reader: Browse, read, translate and listen to manga, manhwa and manhua. OCR translations, TTS, MangaDex integration, Latest Activity feed, and multiple reading modes.";

export const metadata = {
  // Its own address as canonical, share image and previews. Pages with a title of their own
  // replace these with their own pageMetadata.
  ...pageMetadata({ title: DEFAULT_TITLE, description: DEFAULT_DESCRIPTION }),
  metadataBase: new URL(SITE_URL),
  title: {
    default: DEFAULT_TITLE,
    template: '%s | AI Manga Reader',
  },
  keywords: "manga, manhwa, manhua, manga reader, OCR, translation, TTS, MangaDex, read manga online, manga list",
  authors: [{ name: "AI Manga Reader" }],
  creator: "AI Manga Reader",
  publisher: "AI Manga Reader",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  icons: {
    icon: '/logo.svg',
    apple: '/apple-icon-180x180.png',
  },
  manifest: '/site.webmanifest',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    url: SITE_URL,
    name: SITE_NAME,
    description: DEFAULT_DESCRIPTION,
    publisher: {
      "@type": "Organization",
      name: SITE_NAME,
    },
    potentialAction: {
      "@type": "SearchAction",
      target: `${SITE_URL}/search?query={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };

  return (
    <html lang="en">
      <head>
        <link rel="dns-prefetch" href="https://www.googletagmanager.com" />

        {/* JSON-LD structured data */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body cz-shortcut-listen="true">
        {/* No Suspense around the whole page: it sent an empty loading screen with a success
            status before the page was known, so missing manga never returned a 404. */}
        <TanstackProvider>
          <MangaProvider>
            <ThemeProviderClient>
              <PreferencesProvider>
                <TopNavbar />
                {/* Its own boundary: it reads the URL query, which otherwise turned every
                    prebuilt page into an empty loading screen. */}
                <Suspense fallback={null}>
                  <AnalyticsClient />
                </Suspense>
                {children}
              </PreferencesProvider>
            </ThemeProviderClient>
          </MangaProvider>
        </TanstackProvider>
        <Analytics/>
        <SpeedInsights/>
        <GoogleAnalytics gaId={getMeasurementId()} />
      </body>
    </html>
  );
}