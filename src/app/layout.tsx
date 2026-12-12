import type { Metadata } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import { publicIndexingEnabled, siteMetadataBase } from "@/lib/site-metadata";
import "./globals.css";
import "./customer-ux.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});
const playfair = Playfair_Display({
  style: ["normal", "italic"],
  variable: "--font-playfair",
  subsets: ["latin"],
  display: "swap",
});

const metadata: Metadata = {
  title: { default: "YUGMA", template: "%s | YUGMA" },
  description: "Thoughtfully crafted digital invitations.",
  icons: {
    icon: [
      { url: "/brand/yugma-brandmark-forest.svg", type: "image/svg+xml" },
      { url: "/brand/favicon.ico", sizes: "any" },
    ],
    apple: [{ url: "/brand/apple-touch-icon.png", sizes: "180x180" }],
  },
  manifest: "/brand/site.webmanifest",
};

export function generateMetadata(): Metadata {
  return {
    ...metadata,
    metadataBase: siteMetadataBase(),
    robots: publicIndexingEnabled()
      ? undefined
      : { index: false, follow: false },
  };
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${playfair.variable} h-full antialiased`}
    >
      <body className="min-h-full">{children}</body>
    </html>
  );
}
