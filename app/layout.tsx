import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/ThemeProvider";
import { MotionRoot } from "@/components/MotionRoot";

/**
 * Plex is IBM's typeface and a punch card is an IBM object, so the voice of
 * the app is the voice of a printed form: precise, industrial, no gloss.
 */
const plexSans = IBM_Plex_Sans({
  variable: "--font-plex-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
});

/** The deployed origin, used for canonical links and social cards. */
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Habits: track daily habits, streaks and consistency",
    template: "%s · Habits",
  },
  description:
    "Track daily habits, streaks, and consistency in one calm place. Check in each day, watch your year fill in, and keep every note with the habit it belongs to.",
  applicationName: "Habits",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: "/",
    siteName: "Habits",
    title: "Habits: track daily habits, streaks and consistency",
    description:
      "Check in each day, watch your year fill in, and keep every note with the habit it belongs to.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Habits: track daily habits, streaks and consistency",
    description:
      "Check in each day, watch your year fill in, and keep every note with the habit it belongs to.",
  },
  robots: { index: true, follow: true },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Habits",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#efeee8" },
    { media: "(prefers-color-scheme: dark)", color: "#141510" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${plexSans.variable} ${plexMono.variable} h-full antialiased w-full max-w-full overflow-x-hidden`}
      suppressHydrationWarning
    >
      <body className="flex min-h-full flex-col font-sans w-full max-w-full overflow-x-hidden">
        <a
          href="#main"
          className="fixed left-4 top-1 z-50 -translate-y-24 rounded-[3px] border border-foreground bg-card px-4 py-2 font-mono text-xs uppercase tracking-[0.08em] text-foreground shadow-[0_2px_0_0_var(--border)] transition-transform duration-200 focus:translate-y-0 motion-reduce:transition-none"
        >
          Skip to content
        </a>
        <ThemeProvider>
          <MotionRoot>{children}</MotionRoot>
        </ThemeProvider>
      </body>
    </html>
  );
}
