import Link from "next/link";
import { COMPANY } from "@/lib/constants";
import { HOME_PATH, PHONE_HREF, SERVICES } from "@/lib/site";
import { Wordmark } from "./Logo";
import { StartLink } from "./StartLink";
import { IconArrowRight, IconChevronDown, IconPhone } from "./Icons";
import { ServiceIllustration } from "./Illustrations";
import { MobileNav } from "./MobileNav";

export function Header() {
  // Bewusst ohne backdrop-filter: der würde zum Containing Block für das
  // fixierte Mobile-Menü und es auf Header-Höhe abschneiden.
  return (
    <header className="sticky top-0 z-40 border-b border-mist-200/80 bg-white/[0.97]">
      <div className="mx-auto flex h-[72px] max-w-7xl items-center gap-6 px-5 min-[380px]:px-6 sm:px-6 lg:px-8">
        <StartLink className="shrink-0 text-navy-900" aria-label="Zur Startseite von Finsion">
          <Wordmark className="h-[18px] w-auto sm:h-5" />
        </StartLink>

        <nav
          aria-label="Hauptnavigation"
          className="ml-6 hidden flex-1 items-center gap-1 lg:flex"
        >
          {/* Mega-Menü Leistungen – öffnet per Hover und Tastatur-Fokus */}
          <div className="group relative">
            <button
              type="button"
              className="inline-flex h-10 items-center gap-1 rounded-full px-4 text-[15px] font-medium text-navy-900 transition hover:bg-mist-100 group-focus-within:bg-mist-100"
              aria-haspopup="true"
            >
              Leistungen
              <IconChevronDown className="h-4 w-4 transition group-hover:rotate-180 group-focus-within:rotate-180" />
            </button>
            <div className="invisible absolute left-0 top-full w-[720px] pt-3 opacity-0 transition duration-200 group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
              <div className="grid grid-cols-2 gap-1 rounded-3xl border border-mist-200 bg-white p-3 shadow-2xl shadow-navy-900/10">
                {SERVICES.map((s) => (
                  <Link
                    key={s.id}
                    href={s.href}
                    className="flex items-center gap-4 rounded-2xl p-3 transition hover:bg-sky-50 focus-visible:bg-sky-50"
                  >
                    <ServiceIllustration
                      id={s.id}
                      className="h-14 w-[74px] shrink-0"
                    />
                    <span>
                      <span className="block font-display text-base font-semibold text-navy-900">
                        {s.title}
                      </span>
                      <span className="block text-sm leading-snug text-navy-900/65">
                        {s.claim}
                      </span>
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          </div>
          <NavLink href={`${HOME_PATH}#finanz-check`}>Finanz-Check</NavLink>
          <NavLink href={`${HOME_PATH}#saeule-3a-rechner`}>3a-Rechner</NavLink>
          <NavLink href={`${HOME_PATH}#warum-finsion`}>Über uns</NavLink>
          <NavLink href={`${HOME_PATH}#faq`}>FAQ</NavLink>
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <a
            href={PHONE_HREF}
            className="hidden items-center gap-2 rounded-full px-3 py-2 text-sm font-semibold text-navy-900 transition hover:bg-mist-100 xl:inline-flex"
          >
            <IconPhone className="h-4 w-4" />
            {COMPANY.phone}
          </a>
          <Link
            href={`${HOME_PATH}#kontakt`}
            className="hidden h-11 items-center gap-2 rounded-full bg-navy-900 px-5 text-sm font-semibold text-white shadow-lg shadow-navy-900/15 transition hover:bg-navy-800 sm:inline-flex"
          >
            Kostenlose Beratung
            <IconArrowRight className="h-4 w-4" />
          </Link>
          <MobileNav />
        </div>
      </div>
    </header>
  );
}

function NavLink({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className="inline-flex h-10 items-center rounded-full px-4 text-[15px] font-medium text-navy-900 transition hover:bg-mist-100"
    >
      {children}
    </Link>
  );
}
