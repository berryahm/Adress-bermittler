import { Outfit } from "next/font/google";
import Link from "next/link";
import { Footer } from "@/components/website/Footer";
import { Header } from "@/components/website/Header";
import { IconChat, IconPhone } from "@/components/website/Icons";
import { HOME_PATH, PHONE_HREF } from "@/lib/site";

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
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-mist-200 bg-white/95 p-3 backdrop-blur md:hidden">
        <div className="grid grid-cols-2 gap-2">
          <a
            href={PHONE_HREF}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-mist-300 font-semibold text-navy-900"
          >
            <IconPhone className="h-4 w-4" />
            Anrufen
          </a>
          <Link
            href={`${HOME_PATH}#kontakt`}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-navy-900 font-semibold text-white"
          >
            <IconChat className="h-4 w-4" />
            Beratung
          </Link>
        </div>
      </div>
    </div>
  );
}
