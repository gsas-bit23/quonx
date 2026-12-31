import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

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
  title: "QuantumShield — Post-Quantum Wallet Guard for X Layer",
  description:
    "See what you're signing in plain English and lock risky crypto moves with FIPS-204 ML-DSA-65 post-quantum keys on X Layer (Chain 196). 100% free and open source.",
  icons: {
    icon: "/icon.svg",
  },
};

export const viewport: Viewport = {
  colorScheme: "dark",
  themeColor: "#090A0F",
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
      className={`dark ${inter.variable} ${jetbrainsMono.variable}`}
      style={{ colorScheme: "only dark", backgroundColor: "#090A0F" }}
    >
      <head>
        <meta name="color-scheme" content="only dark" />
      </head>
      <body
        className="font-sans antialiased bg-[#090A0F] text-[#F8FAFC] min-h-screen flex flex-col selection:bg-[#38BDF8]/30"
        style={{ colorScheme: "only dark", backgroundColor: "#090A0F", color: "#F8FAFC" }}
      >
        <Navbar />
        <main className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
