import type { Metadata } from "next";
import { IBM_Plex_Mono, Noto_Sans_Devanagari, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-ui",
  display: "swap",
});

const notoDevanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari"],
  weight: ["400", "500", "600"],
  variable: "--font-devanagari",
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://vaanidoc-lac.vercel.app"),
  title: "VaaniDoc: Every patient heard, in their own voice",
  description:
    "Pre-visit voice intake assistant for outpatient clinics in India supporting Marathi, Hindi, and English.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    title: "VaaniDoc: Every patient heard, in their own voice",
    description:
      "Pre-visit voice intake assistant for outpatient clinics in India supporting Marathi, Hindi, and English.",
    url: "https://vaanidoc-lac.vercel.app/",
    siteName: "VaaniDoc",
    images: ["/logo.png"],
  },
  icons: {
    icon: "/favicon.svg",
  },
};

const JSON_LD = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "VaaniDoc",
  applicationCategory: "HealthApplication",
  operatingSystem: "Web",
  url: "https://vaanidoc-lac.vercel.app/",
  inLanguage: ["mr", "hi", "en"],
  description:
    "Pre-visit voice intake assistant for outpatient clinics in India supporting Marathi, Hindi, and English.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${notoDevanagari.variable} ${ibmPlexMono.variable}`}
    >
      <body className="min-h-dvh bg-[var(--bg-canvas)] text-[var(--text-primary)] antialiased selection:bg-[var(--brand-tint)] selection:text-[var(--brand-accent-ink)]">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }}
        />
        {children}
      </body>
    </html>
  );
}
