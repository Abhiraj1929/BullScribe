import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";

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
    default: "AlphaPicks — Stock recommendations with a plan",
    template: "%s — AlphaPicks",
  },
  description:
    "Research-backed stock recommendations with buy range, target price and stop-loss levels. Monthly, annual and lifetime plans powered by Razorpay.",
  openGraph: {
    title: "AlphaPicks — Stock recommendations with a plan",
    description:
      "Research-backed stock recommendations with buy range, target price and stop-loss levels.",
    url: siteUrl,
    siteName: "AlphaPicks",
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
        <Toaster position="top-center" richColors />
      </body>
    </html>
  );
}
