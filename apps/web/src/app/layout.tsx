import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque } from "next/font/google";
import { Providers } from "@/components/providers";
import { SITE_URL } from "@/lib/env";
import "./globals.css";

/** One family, used across width/weight/optical-size axes. */
const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  axes: ["opsz", "wdth"],
  variable: "--font-bricolage",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "RateFlix — rate, review and discover movies", template: "%s · RateFlix" },
  description:
    "Rate movies on a 1–10 scale, write reviews, keep a watchlist and see what people you follow are watching.",
  openGraph: { siteName: "RateFlix", type: "website" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#1a1630" },
    { media: "(prefers-color-scheme: light)", color: "#f6f3fc" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${bricolage.variable} dark h-full`} suppressHydrationWarning>
      <body className="flex min-h-full flex-col">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
