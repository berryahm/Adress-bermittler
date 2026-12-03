import type { Metadata } from "next";
import Link from "next/link";
import { IconArrowRight, IconCalendar, IconCompare, IconDocCheck, IconPercent } from "@/components/website/Icons";
import { KontaktSektion } from "@/components/website/KontaktSektion";
import { Saeule3aRechner } from "@/components/website/Saeule3aRechner";
import { SectionHeading } from "@/components/website/Section";
import { limitsFuer, schweizerJahr } from "@/lib/saeule3a";
import { HOME_PATH, SITE_URL } from "@/lib/site";
import { JsonLd, seiteJsonLd } from "@/lib/structured-data";

/** Jahresabhängige Werte (3a-Höchstbetrag) stündlich neu rechnen. */
export const revalidate = 3600;

const PAGE_URL = `${SITE_URL}/3a-rechner`;
const DESCRIPTION =
  "Berechne mit dem 3a-Rechner von Finsion, wie viel Steuern du mit Einzahlungen in die Säule 3a sparen kannst und wie viel Kapital bis zur Pensionierung entsteht. Konto und Wertschriften im Vergleich, mit PDF.";

const fmt = (n: number) => new Intl.NumberFormat("de-CH").format(n);

export function generateMetadata(): Metadata {
  const jahr = schweizerJahr();
  const titel = `3a-Rechner ${jahr}: Steuerersparnis und Kapital berechnen | Finsion`;
  return {
    title: { absolute: titel },
    description: DESCRIPTION,
    alternates: { canonical: PAGE_URL },
    openGraph: {
      title: titel,
      description: DESCRIPTION,
      url: PAGE_URL,
      siteName: "Finsion",
      locale: "de_CH",
      type: "website",
    },
  };
}

export default function DreiARechnerSeite() {
  const jahr = schweizerJahr();
  const limit = limitsFuer(jahr);
  const fakten = [
    {
      icon: <IconPercent className="h-6 w-6" />,
      titel: `Bis CHF ${fmt(limit.max)} pro Jahr`,
      text: `So viel dürfen Angestellte mit Pensionskasse ${limit.jahr} einzahlen und vom Einkommen abziehen. Selbständige ohne Pensionskasse bis 20 % des Erwerbseinkommens, höchstens CHF ${fmt(limit.noPK)}.`,
    },
    {
      icon: <IconCalendar className="h-6 w-6" />,
      titel: "Einzahlen bis 31. Dezember",
      text: "Abziehen kannst du, was bis Ende Jahr auf deinem 3a-Konto gutgeschrieben ist. Überweise deshalb ein paar Tage früher.",
    },
    {
      icon: <IconCompare className="h-6 w-6" />,
      titel: "Konto oder Wertschriften",
      text: "Wertschriften bringen langfristig meist mehr, schwanken aber. Wir zeigen dir, was zu deinem Profil und deinem Anlagehorizont passt.",
    },
  ];
  const weiter = [
    {
      href: "/vorsorge#rechner",
      titel: "Säule-3a-Vergleich",
      text: "Bank, Versicherung oder beides? Dein persönlicher Vergleich mit Szenarien bis 65.",
      icon: <IconCompare className="h-6 w-6" />,
    },
    {
      href: "/steuererklaerung",
      titel: "Steuererklärung",
      text: "Wir füllen sie für dich aus und prüfen alle Abzüge, auch die Säule 3a.",
      icon: <IconDocCheck className="h-6 w-6" />,
    },
  ];

  return (
    <>
      <JsonLd data={seiteJsonLd({ pageUrl: PAGE_URL, name: "3a-Rechner", description: DESCRIPTION, breadcrumb: "3a-Rechner" })} />

      <section className="relative overflow-hidden bg-gradient-to-b from-sky-50 via-white to-white">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 [background-image:radial-gradient(var(--color-mist-300)_1px,transparent_1px)] [background-size:22px_22px] [mask-image:radial-gradient(ellipse_60%_50%_at_20%_20%,black,transparent)] opacity-70"
        />
        <div className="relative mx-auto max-w-7xl px-5 pb-20 pt-8 min-[380px]:px-6 sm:px-6 lg:px-8 lg:pt-14">
          <div className="mx-auto max-w-3xl text-center lg:mx-0 lg:text-left">
            <nav aria-label="Brotkrumen" className="text-sm text-navy-900/55">
              <Link href={HOME_PATH} className="hover:text-navy-900">
                Startseite
              </Link>{" "}
              / <span className="text-navy-900">3a-Rechner</span>
            </nav>
            <h1 className="mt-6 text-balance font-display text-[40px] font-semibold leading-[1.04] tracking-tight text-navy-900 sm:text-6xl">
              3a-Rechner: So viel bringt dir die{" "}
              <span className="relative inline-block">
                <span className="relative z-10">Säule 3a.</span>
                <span aria-hidden className="slant absolute -inset-x-1 bottom-[0.08em] z-0 h-[0.3em] bg-sky-200" />
              </span>
            </h1>
            <p className="mx-auto mt-6 max-w-xl text-pretty text-lg leading-relaxed text-navy-900/70 lg:mx-0">
              Steuern sparen und gleichzeitig fürs Alter vorsorgen: Spiel mit Einzahlung, Alter und
              Steuersatz und sieh, was Zeit und die richtige Anlage ausmachen. Die Rechnung kannst du
              als PDF speichern.
            </p>
          </div>

          <div
            id="saeule-3a-rechner"
            className="mt-12 scroll-mt-24 rounded-[32px] bg-white p-6 shadow-2xl shadow-navy-900/[0.07] ring-1 ring-mist-200 sm:p-10"
          >
            <Saeule3aRechner jahr={jahr} />
          </div>
        </div>
      </section>

      <section aria-labelledby="fakten-title" className="py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-5 min-[380px]:px-6 sm:px-6 lg:px-8">
          <SectionHeading id="fakten-title" eyebrow={`Säule 3a ${jahr}`} title="Das Wichtigste in Kürze." />
          <ul className="mt-12 grid grid-cols-[minmax(0,1fr)] gap-5 md:grid-cols-3">
            {fakten.map((f) => (
              <li key={f.titel} className="rounded-3xl border border-mist-200 bg-white p-6 sm:p-7">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-navy-900 text-white">
                  {f.icon}
                </span>
                <h3 className="mt-5 font-display text-xl font-semibold text-navy-900">{f.titel}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-navy-900/70">{f.text}</p>
              </li>
            ))}
          </ul>

          <div className="mt-10 grid grid-cols-[minmax(0,1fr)] gap-5 md:grid-cols-2">
            {weiter.map((t) => (
              <Link
                key={t.href}
                href={t.href}
                className="group flex items-center gap-4 rounded-3xl border border-sky-200 bg-sky-50/60 p-5 transition hover:border-navy-900/30 hover:bg-white sm:gap-5 sm:p-6"
              >
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-navy-900 text-white sm:h-14 sm:w-14">
                  {t.icon}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block hyphens-auto font-display text-xl font-semibold text-navy-900 [overflow-wrap:anywhere]">
                    {t.titel}
                  </span>
                  <span className="mt-1 block text-sm leading-relaxed text-navy-900/65">{t.text}</span>
                </span>
                <IconArrowRight className="h-5 w-5 shrink-0 text-navy-900 transition group-hover:translate-x-1" />
              </Link>
            ))}
          </div>
        </div>
      </section>

      <KontaktSektion />
    </>
  );
}
