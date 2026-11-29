import { Outfit } from "next/font/google";
import { Footer } from "@/components/website/Footer";
import { Header } from "@/components/website/Header";
import { Kontaktleiste } from "@/components/website/Kontaktleiste";

/** Display-Schrift: geometrisch wie die Finsion-Wortmarke (rundes O, offene Formen). */
const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  display: "swap",
});

export default function WebsiteLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className={`${outfit.variable} flex flex-1 flex-col bg-white text-navy-900`}>
      <a
        href="#inhalt"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-navy-900 focus:px-4 focus:py-2 focus:text-white"
      >
        Zum Inhalt springen
      </a>
      <Header />
      <main id="inhalt" className="flex-1">
        {children}
      </main>
      <Footer />

      {/* Sticky Kontaktleiste auf dem Smartphone */}
      <Kontaktleiste />
    </div>
  );
}
