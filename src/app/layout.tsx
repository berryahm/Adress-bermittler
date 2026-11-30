import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { Einwilligung } from "@/components/Einwilligung";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://www.finsion.ch"),
  title: {
    default: "Finsion: Versicherungen, Vorsorge, Hypotheken und Steuern",
    template: "%s | Finsion",
  },
  description:
    "Unabhängige Beratung zu Krankenkasse, Versicherungen, Säule 3a, Hypothek, Steuererklärung und KMU. Erstgespräch kostenlos.",
  openGraph: {
    title: "Finsion: Klarheit für deine Finanzen",
    description:
      "Unabhängige Beratung zu Krankenkasse, Versicherungen, Säule 3a, Hypothek, Steuererklärung und KMU.",
    siteName: "Finsion",
    locale: "de_CH",
    type: "website",
  },
  robots: { index: true, follow: true },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="de-CH"
      data-scroll-behavior="smooth"
      className={`${inter.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-white text-brand-900">
        {children}
        <Einwilligung />
      </body>
    </html>
  );
}
