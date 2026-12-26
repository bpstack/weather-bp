import type { Metadata, Viewport } from "next";
import { Poppins } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import Script from "next/script";
import ServiceWorkerRegister from "./components/ServiceWorkerRegister";
import UpdateNotification from "./components/UpdateNotification";
import InstallPrompt from "./components/InstallPrompt";
import ErrorMonitor from "./components/ErrorMonitor";
import { THEME_SCRIPT } from "@/components/ui/theme-script";
import { SITE_URL } from "./site";
import "./globals.css";

// Google Analytics measurement ID. Not a secret — it ships to every browser —
// but keeping it in an env var means a fork or a local build does not report
// into someone else's property. Unset (dev, forks) simply skips the scripts.
const GA_ID = process.env.NEXT_PUBLIC_GA_ID;

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-poppins",
  display: "swap",
});

const DESCRIPTION =
  "Previsión por horas y a 16 días, alertas de lluvia y calidad del aire para cualquier ciudad. Gratis, sin cuenta y también sin conexión.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Weather BP — El tiempo por horas y a 16 días",
  description: DESCRIPTION,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "es_ES",
    siteName: "Weather BP",
    title: "Weather BP — El tiempo por horas y a 16 días",
    description: DESCRIPTION,
    url: "/",
    images: [{ url: "/og.png", width: 1200, height: 630 }],
  },
  twitter: { card: "summary_large_image" },
  icons: {
    icon: [
      { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon.ico", sizes: "any" },
      { url: "/favicon.svg", type: "image/svg+xml" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }],
  },
  appleWebApp: {
    capable: true,
    title: "Weather BP",
    statusBarStyle: "black-translucent",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fafafa" },
    { media: "(prefers-color-scheme: dark)", color: "#09090b" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        <link rel="manifest" href="/manifest.json" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="mobile-web-app-capable" content="yes" />
      </head>
      <body
        className={`${poppins.variable} antialiased bg-background text-foreground`}
      >
        {children}
        <Analytics />
        <SpeedInsights />
        {GA_ID && (
          <>
            <Script
              strategy="afterInteractive"
              src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`}
            />
            <Script id="google-analytics" strategy="afterInteractive">
              {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            if (['localhost','127.0.0.1','[::1]'].indexOf(location.hostname) !== -1) window['ga-disable-${GA_ID}'] = true;
            gtag('js', new Date());
            gtag('config', '${GA_ID}');
          `}
            </Script>
          </>
        )}
        <ErrorMonitor />
        <ServiceWorkerRegister />
        <UpdateNotification />
        <InstallPrompt />
      </body>
    </html>
  );
}
