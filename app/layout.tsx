import type { Metadata, Viewport } from "next";
import "@fontsource-variable/manrope";
import "@fontsource/instrument-serif/400.css";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "PaisaPulse — See where your salary really goes",
    template: "%s · PaisaPulse",
  },
  description:
    "A calmer way to understand your money. Daily spending budgets, automatic categorisation, nightly recaps and a financial assistant grounded in your actual transactions.",
  applicationName: "PaisaPulse",
  keywords: [
    "personal finance India",
    "daily budget",
    "expense tracker",
    "UPI spending",
    "money manager",
  ],
  authors: [{ name: "PaisaPulse" }],
  openGraph: {
    title: "PaisaPulse — Your money has a story",
    description:
      "See where your salary goes, one day at a time. Built for Indian salaries, UPI and real life.",
    type: "website",
    locale: "en_IN",
    siteName: "PaisaPulse",
  },
  robots: { index: true, follow: true },
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "PaisaPulse",
    statusBarStyle: "black-translucent",
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#08111f",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-IN">
      <body>{children}</body>
    </html>
  );
}
