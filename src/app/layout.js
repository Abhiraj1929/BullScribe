import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";
import { DisclaimerPopup } from "@/components/disclaimer-popup";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const FALLBACK_URL = "http://localhost:3000";

function toURL(value) {
  try {
    return new URL(value);
  } catch {
    return new URL(FALLBACK_URL);
  }
}

const siteUrl = toURL(process.env.NEXT_PUBLIC_SITE_URL || FALLBACK_URL).toString();

export const metadata = {
  metadataBase: toURL(siteUrl),
  title: {
    default: "Bullscribe — Stock recommendations with a plan",
    template: "%s — Bullscribe",
  },
  description:
    "Research-backed stock recommendations with buy range, target price and stop-loss levels. Monthly, annual and lifetime plans powered by Razorpay.",
  openGraph: {
    title: "Bullscribe — Stock recommendations with a plan",
    description:
      "Research-backed stock recommendations with buy range, target price and stop-loss levels.",
    url: siteUrl,
    siteName: "Bullscribe",
    locale: "en_IN",
    type: "website",
  },
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full`}
    >
      <body className="flex min-h-svh flex-col bg-background font-sans text-foreground antialiased">
        {children}
        <DisclaimerPopup />
        <Toaster position="top-center" richColors />
      </body>
    </html>
  );
}
