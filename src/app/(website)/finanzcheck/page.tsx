import type { Metadata } from "next";
import Link from "next/link";
import { FinanzCheck } from "@/components/website/FinanzCheck";
import { IconArrowRight, IconCheck } from "@/components/website/Icons";
import { ServiceIllustration } from "@/components/website/Illustrations";
import { KontaktSektion } from "@/components/website/KontaktSektion";
import { SectionHeading } from "@/components/website/Section";
import { HOME_PATH, SERVICES, SITE_URL } from "@/lib/site";
import { JsonLd, seiteJsonLd } from "@/lib/structured-data";

const PAGE_URL = `${SITE_URL}/finanzcheck`;
const TITLE = "Finanzcheck in 60 Sekunden: Wo verschenkst du Geld? | Finsion";
const DESCRIPTION =
  "Der Finanzcheck von Finsion: sieben kurze Fragen zu Krankenkasse, Säule 3a, Wohnen und Familie. Du siehst sofort, wo du sparen oder besser vorsorgen kannst. Kostenlos, ohne Anmeldung, mit PDF.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: PAGE_URL },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: PAGE_URL,
    siteName: "Finsion",
    locale: "de_CH",
    type: "website",
  },
};

const SCHRITTE = [
  {
    titel: "Sieben Fragen beantworten",
    text: "Alter, Wohnsituation, Haushalt, Beruf, Krankenkasse, Säule 3a und Auto. Ohne Namen und ohne Anmeldung.",
  },
  {
    titel: "Deine Themen sehen",
    text: "Du siehst sofort, wo du am meisten Potenzial hast, sortiert nach Wichtigkeit. Auf Wunsch als PDF.",
  },
  {
    titel: "Kostenlos besprechen",
    text: "Im Erstgespräch rechnen wir konkret durch, was das für dich bedeutet. Persönlich, per Video oder bei dir zu Hause.",
  },
];

export default function FinanzcheckSeite() {
  return (
    <>
      <JsonLd data={seiteJsonLd({ pageUrl: PAGE_URL, name: "Finanzcheck", description: DESCRIPTION, breadcrumb: "Finanzcheck" })} />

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
              / <span className="text-navy-900">Finanzcheck</span>
            </nav>
            <h1 className="mt-6 text-balance font-display text-[40px] font-semibold leading-[1.04] tracking-tight text-navy-900 sm:text-6xl">
              Finanzcheck: Wo verschenkst du{" "}
              <span className="relative inline-block">
                <span className="relative z-10">Geld?</span>
                <span aria-hidden className="slant absolute -inset-x-1 bottom-[0.08em] z-0 h-[0.3em] bg-sky-200" />
              </span>
            </h1>
            <p className="mx-auto mt-6 max-w-xl text-pretty text-lg leading-relaxed text-navy-900/70 lg:mx-0">
              Sieben kurze Fragen, ein persönliches Ergebnis in 60 Sekunden. Du siehst, wo sich ein
              genauer Blick lohnt: Krankenkasse, Säule 3a, Versicherungen, Hypothek, Steuern oder
              Vorsorge.
            </p>
            <ul className="mt-6 flex flex-wrap justify-center gap-2 lg:justify-start">
              {["7 Fragen", "Sofort-Ergebnis", "Ohne Anmeldung", "Ergebnis als PDF"].map((t) => (
                <li
                  key={t}
                  className="inline-flex items-center gap-2 rounded-full border border-mist-200 bg-white px-4 py-2 text-sm font-medium text-navy-900/75"
                >
                  <IconCheck className="h-4 w-4 text-navy-900" />
                  {t}
                </li>
              ))}
            </ul>
          </div>

          <div
            id="finanz-check"
            className="relative mt-12 scroll-mt-24 overflow-hidden rounded-[32px] border border-mist-200 bg-white p-6 shadow-2xl shadow-navy-900/[0.07] sm:p-10 lg:p-12"
          >
            <FinanzCheck />
          </div>
        </div>
      </section>

      <section aria-labelledby="ablauf-title" className="py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-5 min-[380px]:px-6 sm:px-6 lg:px-8">
          <SectionHeading id="ablauf-title" eyebrow="So funktioniert es" title="In drei Schritten zu mehr Klarheit." />
          <ol className="mt-12 grid grid-cols-[minmax(0,1fr)] gap-5 md:grid-cols-3">
            {SCHRITTE.map((s, i) => (
              <li key={s.titel} className="rounded-3xl border border-mist-200 bg-white p-6 sm:p-7">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-navy-900 font-display text-lg font-semibold text-white">
                  {i + 1}
                </span>
                <h3 className="mt-5 font-display text-xl font-semibold text-navy-900">{s.titel}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-navy-900/70">{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section aria-labelledby="themen-title" className="bg-sky-50 py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-5 min-[380px]:px-6 sm:px-6 lg:px-8">
          <SectionHeading
            id="themen-title"
            eyebrow="Diese Themen prüft der Check"
            title="Alles rund um deine Finanzen."
            lead="Zu jedem Thema findest du einen eigenen Rechner und alle Infos auf einer Seite."
          />
          <ul className="mt-12 grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {SERVICES.map((s) => (
              <li key={s.id}>
                <Link
                  href={s.href}
                  className="group flex h-full items-center gap-4 rounded-3xl border border-sky-200 bg-white p-5 transition hover:border-navy-900/30"
                >
                  <ServiceIllustration id={s.id} className="h-12 w-16 shrink-0" />
                  <span className="min-w-0 flex-1">
                    <span className="block hyphens-auto font-display text-lg font-semibold text-navy-900 [overflow-wrap:anywhere]">
                      {s.title}
                    </span>
                    <span className="mt-0.5 block text-sm leading-snug text-navy-900/65">{s.claim}</span>
                  </span>
                  <IconArrowRight className="h-5 w-5 shrink-0 text-navy-900 transition group-hover:translate-x-1" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <KontaktSektion />
    </>
  );
}
