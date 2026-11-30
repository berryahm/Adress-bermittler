import type { Metadata } from "next";
import Link from "next/link";
import {
  IconArrowRight,
  IconCalendar,
  IconChat,
  IconCheck,
  IconChevronDown,
  IconCompare,
  IconDocCheck,
  IconPhone,
} from "@/components/website/Icons";
import { ServiceIllustration } from "@/components/website/Illustrations";
import { KuendigungsHinweis } from "@/components/website/KuendigungsHinweis";
import { FMark } from "@/components/website/Logo";
import { PraemienRechner } from "@/components/website/PraemienRechner";
import { Eyebrow, SectionHeading } from "@/components/website/Section";
import { COMPANY } from "@/lib/constants";
import { KRANKENKASSE_FAQ } from "@/lib/faq";
import { alleVersicherer, PRAEMIEN_JAHR } from "@/lib/praemien";
import {
  HOME_PATH,
  PHONE_HREF,
  PRAEMIENRECHNER_MODUS,
  SITE_URL,
} from "@/lib/site";
import { JsonLd, serviceJsonLd } from "@/lib/structured-data";

const PAGE_URL = `${SITE_URL}/krankenkasse`;
const TITLE = `Krankenkasse vergleichen ${PRAEMIEN_JAHR}: alle Prämien & Wechselservice | Finsion`;
const DESCRIPTION = `Vergleiche die offiziellen Krankenkassenprämien ${PRAEMIEN_JAHR} aller Kassen für deinen Wohnort. Persönliche Beratung, Wechsel inklusive und jährlicher Wechselservice.`;

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: PAGE_URL },
  openGraph: {
    title: `Krankenkasse ${PRAEMIEN_JAHR} vergleichen | Finsion`,
    description: DESCRIPTION,
    url: PAGE_URL,
    siteName: "Finsion",
    locale: "de_CH",
    type: "website",
  },
  // Vorschau: nicht indexieren. Beim Go-live entfernen.
  robots: { index: false, follow: false },
};

export default async function KrankenkassePage() {
  const versicherer = await alleVersicherer();
  return (
    <>
      <JsonLd
        data={serviceJsonLd({
          pageUrl: PAGE_URL,
          name: `Krankenkassenvergleich ${PRAEMIEN_JAHR} und Wechselservice`,
          description: DESCRIPTION,
          serviceType: "Krankenkassenvergleich",
          breadcrumb: "Krankenkasse",
          faq: KRANKENKASSE_FAQ,
        })}
      />
      <Hero versicherer={versicherer} />
      <Ablauf />
      <Wechselservice />
      <GutZuWissen />
      <Faq />
      <Schluss />
    </>
  );
}

/* ------------------------------------------------------------------ */
function Hero({ versicherer }: { versicherer: string[] }) {
  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-sky-50 via-white to-white">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 [background-image:radial-gradient(var(--color-mist-300)_1px,transparent_1px)] [background-size:22px_22px] [mask-image:radial-gradient(ellipse_60%_50%_at_20%_20%,black,transparent)] opacity-70"
      />
      <div className="relative mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)] gap-10 px-5 min-[380px]:px-6 pb-20 pt-8 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,520px)] lg:gap-14 lg:px-8 lg:pt-14">
        <div className="text-center lg:pt-6 lg:text-left">
          <nav aria-label="Brotkrumen" className="text-sm text-navy-900/55">
            <Link href={HOME_PATH} className="hover:text-navy-900">
              Startseite
            </Link>{" "}
            / <span className="text-navy-900">Krankenkasse</span>
          </nav>

          <h1 className="mt-6 text-balance font-display text-[40px] font-semibold leading-[1.04] tracking-tight text-navy-900 sm:text-6xl">
            Krankenkasse {PRAEMIEN_JAHR} vergleichen:{" "}
            <span className="relative inline-block">
              <span className="relative z-10">gleiche Leistung,</span>
              <span
                aria-hidden
                className="slant absolute -inset-x-1 bottom-[0.08em] z-0 h-[0.3em] bg-sky-200"
              />
            </span>{" "}
            tiefere Prämie.
          </h1>

          <p className="mx-auto mt-6 max-w-xl text-pretty text-lg leading-relaxed text-navy-900/70 lg:mx-0">
            Die Leistungen der Grundversicherung sind bei allen Kassen
            gesetzlich gleich, die Prämien nicht. In derselben Region bezahlst
            du je nach Kasse mehrere hundert Franken pro Jahr mehr oder weniger.
            Vergleiche alle Kassen mit den offiziellen Prämien {PRAEMIEN_JAHR}{" "}
            und lass uns den Wechsel erledigen.
          </p>

          <div className="mt-6">
            <KuendigungsHinweis />
          </div>

          <HeroFakten className="hidden lg:block" />
        </div>

        <div id="rechner" className="scroll-mt-24">
          <div className="relative rounded-[32px] border border-mist-200 bg-white p-6 shadow-2xl shadow-navy-900/10 sm:p-8">
            <div className="mb-6 flex items-center justify-between gap-4">
              <div>
                <p className="font-display text-2xl font-semibold text-navy-900">
                  Prämienrechner {PRAEMIEN_JAHR}
                </p>
                <p className="mt-0.5 text-sm text-navy-900/55">
                  Grundversicherung, alle Kassen und Modelle
                </p>
              </div>
              <ServiceIllustration
                id="krankenkasse"
                className="hidden h-14 w-[74px] shrink-0 sm:block"
              />
            </div>
            <PraemienRechner
              versicherer={versicherer}
              modus={PRAEMIENRECHNER_MODUS}
            />
          </div>
        </div>

        <HeroFakten className="lg:hidden" />
      </div>
    </section>
  );
}

function HeroFakten({ className }: { className: string }) {
  return (
    <div className={className}>
      <ul className="mx-auto mt-8 grid w-fit gap-3 text-left text-[15px] text-navy-900/75 lg:mx-0">
        {[
          `Offizielle Prämien ${PRAEMIEN_JAHR} des Bundesamts für Gesundheit, alle Kassen`,
          "Persönliche Beratung statt Callcenter",
          "Kündigung und Anmeldung erledigen wir für dich",
        ].map((t) => (
          <li key={t} className="flex items-center gap-3">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-navy-900 text-white">
              <IconCheck className="h-3.5 w-3.5" />
            </span>
            {t}
          </li>
        ))}
      </ul>

      <dl className="mx-auto mt-10 grid max-w-md grid-cols-2 gap-6 text-left lg:mx-0">
        <div className="flex flex-col-reverse border-l-2 border-navy-900 pl-4">
          <dt className="mt-1 text-sm text-navy-900/60">
            mittlerer Prämienanstieg {PRAEMIEN_JAHR} (BAG)
          </dt>
          <dd className="font-display text-3xl font-semibold text-navy-900">
            +5,0 %
          </dd>
        </div>
        <div className="flex flex-col-reverse border-l-2 border-navy-900 pl-4">
          <dt className="mt-1 text-sm text-navy-900/60">
            Kündigungsfrist für den Wechsel per 1. Januar
          </dt>
          <dd className="font-display text-3xl font-semibold text-navy-900">
            30. Nov.
          </dd>
        </div>
      </dl>
    </div>
  );
}

/* ------------------------------------------------------------------ */
function Ablauf() {
  const schritte = [
    {
      icon: <IconCompare className="h-6 w-6" />,
      titel: "Vergleichen",
      text: "In einer Minute siehst du dein Sparpotenzial mit den offiziellen Prämien aller Kassen.",
    },
    {
      icon: <IconChat className="h-6 w-6" />,
      titel: "Gemeinsam besprechen",
      text: "Wir melden uns persönlich, prüfen Modell, Franchise und Zusatzversicherungen und zeigen dir die beste Lösung.",
    },
    {
      icon: <IconDocCheck className="h-6 w-6" />,
      titel: "Wechsel erledigen",
      text: "Wir kümmern uns um die fristgerechte Kündigung und die Anmeldung bei der neuen Kasse.",
    },
  ];
  return (
    <section aria-labelledby="ablauf-title" className="py-20 lg:py-24">
      <div className="mx-auto max-w-7xl px-5 min-[380px]:px-6 sm:px-6 lg:px-8">
        <SectionHeading
          id="ablauf-title"
          eyebrow="So funktioniert's"
          title="In drei Schritten zur günstigeren Krankenkasse."
          center
        />
        <ol className="mt-14 grid gap-6 md:grid-cols-3">
          {schritte.map((s, i) => (
            <li
              key={s.titel}
              className="rounded-3xl border border-mist-200 bg-white p-7"
            >
              <div className="flex items-center justify-between">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-100 text-navy-900">
                  {s.icon}
                </span>
                <span className="relative flex h-10 w-16 items-center justify-center">
                  <span
                    aria-hidden
                    className="slant absolute inset-0 rounded bg-navy-900"
                  />
                  <span className="relative font-display font-semibold text-white">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                </span>
              </div>
              <h3 className="mt-5 font-display text-xl font-semibold text-navy-900">
                {s.titel}
              </h3>
              <p className="mt-2 text-[15px] leading-relaxed text-navy-900/65">
                {s.text}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
function Wechselservice() {
  const zeitstrahl = [
    { wann: "Ende September", was: "Der Bund publiziert die neuen Prämien." },
    {
      wann: "Oktober",
      was: "Du erhältst deinen persönlichen Vergleich von uns.",
    },
    {
      wann: "Bis 30. November",
      was: "Wir erledigen Kündigung und Wechsel, falls er sich lohnt.",
    },
    {
      wann: "1. Januar",
      was: "Du startest mit der günstigeren Prämie ins neue Jahr.",
    },
  ];
  return (
    <section
      id="wechselservice"
      aria-labelledby="ws-title"
      className="relative scroll-mt-20 overflow-hidden bg-navy-900 py-20 text-white lg:py-28"
    >
      <FMark className="pointer-events-none absolute -bottom-24 -right-16 h-[520px] w-auto text-mist-300/[0.05]" />
      <div className="relative mx-auto grid max-w-7xl gap-14 px-5 min-[380px]:px-6 sm:px-6 lg:grid-cols-2 lg:items-center lg:px-8">
        <div>
          <div className="text-center sm:text-left">
            <Eyebrow tone="light">Wechselservice</Eyebrow>
            <h2
              id="ws-title"
              className="mt-4 text-balance font-display text-[34px] font-semibold leading-[1.08] tracking-tight sm:text-5xl"
            >
              Nie mehr zu viel bezahlen. Wir behalten deine Prämie im Blick.
            </h2>
            <p className="mx-auto mt-6 max-w-lg text-pretty text-lg leading-relaxed text-white/70 sm:mx-0">
              Jedes Jahr steigen die Prämien, {PRAEMIEN_JAHR} im Schnitt um 5,0 %.
              Zudem ist jedes Jahr eine andere Kasse am günstigsten. Mit dem
              kostenlosen Wechselservice prüfen wir jedes Jahr für dich, welche
              Grundversicherung am günstigsten ist. Rechtzeitig vor der
              Kündigungsfrist melden wir uns bei dir. So dämpfst du den
              Prämienanstieg Jahr für Jahr.
            </p>
          </div>
          <ul className="mt-6 grid gap-2.5 text-white/80">
            {[
              "Kostenlos und jederzeit abbestellbar",
              "Du entscheidest, wir erledigen den Rest",
              "Grundversicherung und Zusatzversicherungen im Blick",
            ].map((t) => (
              <li key={t} className="flex items-center gap-3">
                <IconCheck className="h-5 w-5 shrink-0 text-sky-300" />
                {t}
              </li>
            ))}
          </ul>
          <a
            href="#rechner"
            className="mt-8 flex h-14 w-full items-center justify-center gap-2 sm:inline-flex sm:w-auto rounded-full bg-white px-7 font-semibold text-navy-900 transition hover:-translate-y-0.5 hover:bg-sky-100"
          >
            Vergleichen und Wechselservice aktivieren
            <IconArrowRight className="h-5 w-5" />
          </a>
        </div>

        <ol className="relative grid gap-4 before:absolute before:bottom-6 before:left-[27px] before:top-6 before:w-px before:bg-white/15">
          {zeitstrahl.map((z, i) => (
            <li
              key={z.wann}
              className="relative flex gap-5 rounded-3xl border border-white/10 bg-white/[0.05] p-5 backdrop-blur"
            >
              <span className="relative z-10 flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white text-navy-900">
                {i === zeitstrahl.length - 1 ? (
                  <IconCheck className="h-6 w-6" />
                ) : (
                  <IconCalendar className="h-6 w-6" />
                )}
              </span>
              <span>
                <span className="block font-display text-lg font-semibold">
                  {z.wann}
                </span>
                <span className="mt-1 block text-[15px] leading-relaxed text-white/65">
                  {z.was}
                </span>
              </span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
function GutZuWissen() {
  const karten = [
    {
      titel: "Modelle: freie Arztwahl, Hausarzt, HMO, Telmed",
      text: "Im Standardmodell wählst du jede Ärztin frei. Beim Hausarzt-, HMO- oder Telmed-Modell gehst du zuerst zu deiner Hausärztin, in eine Gruppenpraxis oder rufst eine medizinische Beratung an. Dafür ist die Prämie meist deutlich tiefer.",
    },
    {
      titel: "Franchise: so wählst du richtig",
      text: "Die Franchise ist der Betrag, den du pro Jahr selbst zahlst, bevor die Kasse übernimmt. Erwachsene wählen zwischen CHF 300 und 2'500. Je höher die Franchise, desto tiefer die Prämie. Eine tiefere Franchise musst du bis 30. November melden, eine höhere bis 31. Dezember.",
    },
    {
      titel: "Unfalldeckung",
      text: "Wer mindestens 8 Stunden pro Woche angestellt ist, ist über den Arbeitgeber gegen Unfall versichert. Dann kannst du die Unfalldeckung in der Grundversicherung ausschliessen und sparst Prämie.",
    },
    {
      titel: "Grund- und Zusatzversicherung trennen",
      text: "Du kannst die Grundversicherung wechseln und deine Zusatzversicherungen behalten. Kündige eine Zusatzversicherung erst, wenn die neue schriftlich zugesagt ist.",
    },
  ];
  return (
    <section
      aria-labelledby="wissen-title"
      className="bg-mist-50 py-20 lg:py-28"
    >
      <div className="mx-auto max-w-7xl px-5 min-[380px]:px-6 sm:px-6 lg:px-8">
        <SectionHeading
          id="wissen-title"
          eyebrow="Gut zu wissen"
          title="Mehr sparen mit dem richtigen Modell und der passenden Franchise."
          lead="Neben der Kasse entscheiden Modell, Franchise und Unfalldeckung über deine Prämie. Das Wichtigste in Kürze:"
        />
        <ul className="mt-12 grid gap-5 md:grid-cols-2">
          {karten.map((k) => (
            <li
              key={k.titel}
              className="rounded-3xl border border-mist-200 bg-white p-7"
            >
              <h3 className="font-display text-xl font-semibold text-navy-900">
                {k.titel}
              </h3>
              <p className="mt-3 text-[15px] leading-relaxed text-navy-900/65">
                {k.text}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
function Faq() {
  return (
    <section
      id="faq"
      aria-labelledby="faq-title"
      className="scroll-mt-20 py-20 lg:py-28"
    >
      <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)] gap-12 px-5 min-[380px]:px-6 sm:px-6 lg:grid-cols-[0.8fr_1.2fr] lg:px-8">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <SectionHeading
            id="faq-title"
            eyebrow="Häufige Fragen"
            title="Krankenkasse wechseln: die wichtigsten Antworten."
          />
        </div>
        <div className="divide-y divide-mist-200 border-y border-mist-200">
          {KRANKENKASSE_FAQ.map((f, i) => (
            <details key={f.q} className="group py-1" open={i === 0}>
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 font-display text-lg font-semibold text-navy-900 sm:text-xl [&::-webkit-details-marker]:hidden">
                <h3 className="min-w-0 hyphens-auto [overflow-wrap:anywhere]">{f.q}</h3>
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-mist-300 transition group-open:rotate-180 group-open:border-navy-900 group-open:bg-navy-900 group-open:text-white">
                  <IconChevronDown className="h-4 w-4" />
                </span>
              </summary>
              <p className="pb-6 pr-12 text-[15px] leading-relaxed text-navy-900/70 sm:text-base">
                {f.a}
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
function Schluss() {
  return (
    <section className="px-5 min-[380px]:px-6 pb-20 sm:px-6 lg:px-8 lg:pb-28">
      <div className="relative mx-auto max-w-7xl overflow-hidden rounded-[32px] bg-sky-50 px-6 py-12 sm:px-12 lg:flex lg:items-center lg:justify-between lg:gap-10">
        <div>
          <p className="font-display text-3xl font-semibold text-navy-900 sm:text-4xl">
            Lieber direkt sprechen?
          </p>
          <p className="mt-2 max-w-xl text-navy-900/65">
            Ruf uns an. Wir vergleichen gemeinsam mit dir und prüfen auch gleich
            Zusatzversicherungen und Franchise.
          </p>
        </div>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row lg:mt-0">
          <a
            href={PHONE_HREF}
            className="inline-flex h-14 items-center justify-center gap-2 rounded-full bg-navy-900 px-7 font-semibold text-white"
          >
            <IconPhone className="h-5 w-5" />
            {COMPANY.phone}
          </a>
          <a
            href="#rechner"
            className="inline-flex h-14 items-center justify-center gap-2 rounded-full border border-mist-300 bg-white px-7 font-semibold text-navy-900"
          >
            Zum Prämienrechner
          </a>
        </div>
      </div>
    </section>
  );
}
