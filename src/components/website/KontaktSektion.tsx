import { COMPANY } from "@/lib/constants";
import { MAIL_HREF, MAPS_HREF, PHONE_HREF } from "@/lib/site";
import { CallbackForm } from "./CallbackForm";
import { IconMail, IconPhone, IconPin } from "./Icons";
import { ConsultScene } from "./Illustrations";
import { SectionHeading } from "./Section";

/**
 * Kontaktbereich mit Rückruf-Formular (id «kontakt»). Auf der Startseite und
 * auf den Rechner-Seiten, damit «Ergebnis besprechen» auf derselben Seite
 * bleibt und das Formular vorausgefüllt werden kann.
 */
export function KontaktSektion() {
  return (
    <section
      data-nosnippet=""
      id="kontakt"
      aria-labelledby="kontakt-title"
      className="scroll-mt-20 bg-gradient-to-b from-sky-50 to-white py-20 lg:py-28"
    >
      <div className="mx-auto grid max-w-7xl gap-12 px-5 min-[380px]:px-6 sm:px-6 lg:grid-cols-[0.9fr_1.1fr] lg:px-8">
        <div>
          <SectionHeading
            id="kontakt-title"
            eyebrow="Kontakt"
            title="Lass uns über deine Finanzen reden."
            lead="Dein Erstgespräch ist kostenlos, unverbindlich und dauert rund 30 Minuten. Danach weisst du, wo du stehst. Versprochen."
          />
          <ConsultScene className="mt-8 h-auto w-full max-w-md" />
          <ul className="mt-8 space-y-4">
            <ContactRow icon={<IconPhone className="h-5 w-5" />} label="Telefon" href={PHONE_HREF}>
              {COMPANY.phone}
            </ContactRow>
            <ContactRow icon={<IconMail className="h-5 w-5" />} label="E-Mail" href={MAIL_HREF}>
              {COMPANY.email}
            </ContactRow>
            <ContactRow icon={<IconPin className="h-5 w-5" />} label="Büro" href={MAPS_HREF} external>
              {COMPANY.street}, {COMPANY.zip} {COMPANY.city}
            </ContactRow>
          </ul>
        </div>

        <div className="rounded-[32px] border border-mist-200 bg-white p-6 shadow-2xl shadow-navy-900/[0.08] sm:p-10">
          <h3 className="font-display text-2xl font-semibold text-navy-900">
            Kostenloses Erstgespräch anfragen
          </h3>
          <p className="mt-1 text-navy-900/60">
            Wir melden uns persönlich bei dir.
          </p>
          <div className="mt-8">
            <CallbackForm />
          </div>
        </div>
      </div>
    </section>
  );
}

function ContactRow({
  icon,
  label,
  href,
  external,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  href: string;
  external?: boolean;
  children: React.ReactNode;
}) {
  return (
    <li>
      <a
        href={href}
        {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        className="group flex items-center gap-4"
      >
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white text-navy-900 shadow-sm ring-1 ring-mist-200 transition group-hover:bg-navy-900 group-hover:text-white">
          {icon}
        </span>
        <span>
          <span className="block text-xs font-semibold uppercase tracking-[0.14em] text-navy-900/50">
            {label}
            {/* Trenner für Suchmaschinen-Auszüge («Telefon: +41 …» statt «Telefon+41 …») */}
            <span className="sr-only">: </span>
          </span>
          <span className="block font-semibold text-navy-900">{children}</span>
        </span>
      </a>
    </li>
  );
}
