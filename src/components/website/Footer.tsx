import Link from "next/link";
import { COMPANY } from "@/lib/constants";
import {
  HOME_PATH,
  MAIL_HREF,
  MAPS_HREF,
  PHONE_HREF,
  SERVICES,
  TOOLS,
  VAG_PDF,
} from "@/lib/site";
import { Wordmark } from "./Logo";
import { CookieEinstellungen } from "@/components/Einwilligung";
import { StartLink } from "./StartLink";
import { IconMail, IconPhone, IconPin } from "./Icons";

export function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="relative overflow-hidden bg-navy-950 pb-[calc(6rem+env(safe-area-inset-bottom))] text-white md:pb-0">
      {/* data-nosnippet: Google soll Adresse und Firmenangaben nicht als Suchtext zeigen */}
      <div data-nosnippet="" className="relative mx-auto max-w-7xl px-5 min-[380px]:px-6 pt-16 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-[1.3fr_1fr_1fr_1.2fr]">
          <div>
            <StartLink aria-label="Zur Startseite von Finsion">
              <Wordmark className="h-5 w-auto text-white" />
            </StartLink>
            <p className="mt-5 max-w-xs text-sm leading-relaxed text-white/65">
              Unabhängige Beratung für Versicherungen, Vorsorge, Hypotheken und
              Steuern. Für Privatpersonen und KMU in der ganzen Schweiz.
            </p>
          </div>

          <FooterCol title="Leistungen">
            {SERVICES.map((s) => (
              <li key={s.id}>
                <Link href={s.href} className="hover:text-white">
                  {s.title}
                </Link>
              </li>
            ))}
          </FooterCol>

          <FooterCol title="Rechner & Tools">
            {TOOLS.map((t) => (
              <li key={t.href}>
                <Link href={t.href} className="hover:text-white">
                  {t.title}
                </Link>
              </li>
            ))}
            <li>
              <Link href={`${HOME_PATH}#faq`} className="hover:text-white">
                Häufige Fragen
              </Link>
            </li>
          </FooterCol>

          <div>
            <p className="font-display text-sm font-semibold uppercase tracking-[0.14em] text-white/50">
              Kontakt
            </p>
            <address className="mt-4 space-y-3 text-sm not-italic text-white/80">
              <a
                href={MAPS_HREF}
                target="_blank"
                rel="noopener noreferrer"
                className="flex gap-3 hover:text-white"
              >
                <IconPin className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  {COMPANY.name}
                  <br />
                  {COMPANY.street}
                  <br />
                  {COMPANY.zip} {COMPANY.city}
                </span>
              </a>
              <a href={PHONE_HREF} className="flex items-center gap-3 hover:text-white">
                <IconPhone className="h-4 w-4 shrink-0" />
                {COMPANY.phone}
              </a>
              <a href={MAIL_HREF} className="flex items-center gap-3 hover:text-white">
                <IconMail className="h-4 w-4 shrink-0" />
                {COMPANY.email}
              </a>
            </address>
          </div>
        </div>

        <div className="mt-14 flex flex-col gap-4 border-t border-white/10 py-6 text-xs text-white/50 md:flex-row md:items-center md:justify-between">
          <div className="space-y-1">
            <p>
              © {year} {COMPANY.name} · Sitz: {COMPANY.legalSeat.street},{" "}
              {COMPANY.legalSeat.zip} {COMPANY.legalSeat.city} · UID {COMPANY.uid}
            </p>
            <p>
              Ungebundene Versicherungsvermittlerin, im Register der FINMA
              eingetragen (Registernummer {COMPANY.finmaNr})
            </p>
          </div>
          <ul className="flex flex-wrap gap-x-5 gap-y-2">
            <li>
              <Link href="/impressum" className="hover:text-white">
                Impressum
              </Link>
            </li>
            <li>
              <Link href="/datenschutz" className="hover:text-white">
                Datenschutz
              </Link>
            </li>
            <li>
              <Link href="/agb" className="hover:text-white">
                AGB
              </Link>
            </li>
            <li>
              <CookieEinstellungen className="hover:text-white" />
            </li>
            <li>
              <a
                href={VAG_PDF}
                target="_blank"
                rel="noopener"
                type="application/pdf"
                className="hover:text-white"
              >
                Art. 45 VAG
              </a>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <p className="font-display text-sm font-semibold uppercase tracking-[0.14em] text-white/50">
        {title}
      </p>
      <ul className="mt-4 space-y-2.5 text-sm text-white/80">{children}</ul>
    </div>
  );
}
