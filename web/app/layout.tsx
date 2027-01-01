import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono, Space_Grotesk } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-space-grotesk",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://quonx.vercel.app"),
  title: "Quonx — Post-Quantum Wallet Guard for X Layer",
  description:
    "See what you sign in plain English and lock risky crypto moves with FIPS-204 ML-DSA-65 post-quantum keys on X Layer (Chain 196). 100% free and open source.",
  icons: {
    icon: "/icon.svg",
  },
  openGraph: {
    title: "Quonx — Post-Quantum Wallet Guard for X Layer",
    description:
      "See what you sign. Lock risky moves with post-quantum keys. Verified on X Layer (Chain 196) with native ML-DSA-65 precompile.",
    url: "https://quonx.vercel.app",
    siteName: "Quonx",
    type: "website",
    images: [
      {
        url: "/brand/og.png",
        width: 1200,
        height: 630,
        alt: "Quonx — Post-Quantum Wallet Guard for X Layer",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Quonx — Post-Quantum Wallet Guard for X Layer",
    description:
      "See what you sign. Lock risky moves with post-quantum keys on X Layer (Chain 196).",
    images: ["/brand/og.png"],
  },
};

export const viewport: Viewport = {
  colorScheme: "dark",
  themeColor: "#07080A",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`dark ${spaceGrotesk.variable} ${inter.variable} ${jetbrainsMono.variable}`}
      style={{ colorScheme: "only dark", backgroundColor: "#07080A" }}
    >
      <head>
        <meta name="color-scheme" content="only dark" />
      </head>
      <body
        className="font-sans antialiased bg-[#07080A] text-[#F4F5F0] min-h-screen flex flex-col selection:bg-[#C8FF3D]/25"
        style={{ colorScheme: "only dark", backgroundColor: "#07080A", color: "#F4F5F0" }}
      >
        <Navbar />
        <main className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
