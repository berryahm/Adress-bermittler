import type { Metadata } from "next";
import Link from "next/link";
import {
  IconArrowRight,
  IconCalendar,
  IconCheck,
  IconChevronDown,
  IconDocCheck,
  IconHandshake,
  IconPhone,
  IconPin,
  IconSpark,
  IconVideo,
} from "@/components/website/Icons";
import { ServiceIllustration } from "@/components/website/Illustrations";
import { FMark } from "@/components/website/Logo";
import { Eyebrow, SectionHeading } from "@/components/website/Section";
import { SteuerCheck } from "@/components/website/SteuerCheck";
import { SteuerFrist } from "@/components/website/SteuerFrist";
import { COMPANY } from "@/lib/constants";
import { steuerFaq, type Faq as FaqEintrag } from "@/lib/faq";
import { KANTONE, limitsFuer, schweizerJahr } from "@/lib/saeule3a";
import { HOME_PATH, PHONE_HREF, SITE_URL } from "@/lib/site";
import { ABZUG_JAHR, aktuellesSteuerjahr, KANTON_FRIST, PREISE } from "@/lib/steuern";
import { JsonLd, serviceJsonLd } from "@/lib/structured-data";

/** Steuerjahr und Fristen werden stündlich neu berechnet. */
export const revalidate = 3600;

const PAGE_URL = `${SITE_URL}/steuererklaerung`;
const DESCRIPTION =
  "Wir füllen deine Steuererklärung aus, nutzen alle Abzüge und reichen sie ein. Fixpreis ab CHF 49, wir kommen zu dir nach Hause, im Preis inbegriffen. Ganze Deutschschweiz.";

const fmt = (n: number) => new Intl.NumberFormat("de-CH").format(n).replace(/’/g, "'");
const chf = (n: number) => `CHF ${fmt(n)}`;

export async function generateMetadata(): Promise<Metadata> {
  const jahr = aktuellesSteuerjahr();
  return {
    title: { absolute: `Steuererklärung ${jahr} ausfüllen lassen ab CHF 49 | Finsion` },
    description: DESCRIPTION,
    alternates: { canonical: PAGE_URL },
    openGraph: {
      title: `Steuererklärung ${jahr} ausfüllen lassen | Finsion`,
      description: DESCRIPTION,
      url: PAGE_URL,
      siteName: "Finsion",
      locale: "de_CH",
      type: "website",
    },
    // Vorschau: nicht indexieren. Beim Go-live entfernen.
    robots: { index: false, follow: false },
  };
}

export default function SteuererklaerungPage() {
  const steuerjahr = aktuellesSteuerjahr();
  const faq = steuerFaq(steuerjahr);
  return (
    <>
      <JsonLd
        data={serviceJsonLd({
          pageUrl: PAGE_URL,
          name: "Steuererklärung ausfüllen lassen",
          description: DESCRIPTION,
          serviceType: "Steuererklärung für Privatpersonen",
          breadcrumb: "Steuererklärung",
          faq,
        })}
      />
      <Hero steuerjahr={steuerjahr} />
      <Preise />
      <Ablauf />
      <Abzuege />
      <Fristen steuerjahr={steuerjahr} />
      <Faq faq={faq} />
      <Schluss />
    </>
  );
}

/* ------------------------------------------------------------------ */
function Hero({ steuerjahr }: { steuerjahr: number }) {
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
            / <span className="text-navy-900">Steuererklärung</span>
          </nav>

          <h1 className="mt-6 text-balance font-display text-[40px] font-semibold leading-[1.04] tracking-tight text-navy-900 sm:text-6xl">
            Steuererklärung ausfüllen lassen: Fixpreis und{" "}
            <span className="relative inline-block">
              <span className="relative z-10">alle Abzüge.</span>
              <span aria-hidden className="slant absolute -inset-x-1 bottom-[0.08em] z-0 h-[0.3em] bg-sky-200" />
            </span>
          </h1>

          <p className="mx-auto mt-6 max-w-xl text-pretty text-lg leading-relaxed text-navy-900/70 lg:mx-0">
            Wir füllen deine Steuererklärung {steuerjahr} aus, prüfen jeden Abzug und reichen sie
            für dich ein. Fixpreis ab {chf(PREISE.ausbildung)}. Wir kommen zu dir nach Hause, im
            Preis inbegriffen. Du kannst uns auch in Dübendorf besuchen oder den Termin per Video
            machen.
          </p>

          <div className="mt-6">
            <SteuerFrist steuerjahr={steuerjahr} />
          </div>

          <HeroFakten className="hidden lg:block" />
        </div>

        <div id="rechner" className="scroll-mt-24">
          <div className="relative rounded-[32px] border border-mist-200 bg-white p-6 shadow-2xl shadow-navy-900/10 sm:p-8">
            <div className="mb-6 flex items-center justify-between gap-4">
              <div>
                <p className="font-display text-2xl font-semibold text-navy-900">Steuer-Check</p>
                <p className="mt-0.5 text-sm text-navy-900/55">Abzüge, Preis und Frist in 2 Minuten</p>
              </div>
              <ServiceIllustration id="steuern" className="hidden h-14 w-[74px] shrink-0 sm:block" />
            </div>
            <SteuerCheck steuerjahr={steuerjahr} kalenderjahr={schweizerJahr()} />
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
          `Fixpreis ab ${chf(PREISE.ausbildung)}, ohne Überraschungen`,
          "Wir kommen zu dir nach Hause, im Preis inbegriffen",
          "Für alle Kantone der Deutschschweiz",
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
          <dt className="mt-1 text-sm text-navy-900/60">für Einzelpersonen, Fixpreis</dt>
          <dd className="font-display text-3xl font-semibold text-navy-900">{chf(PREISE.einzelperson)}</dd>
        </div>
        <div className="flex flex-col-reverse border-l-2 border-navy-900 pl-4">
          <dt className="mt-1 text-sm text-navy-900/60">Kantone der Deutschschweiz</dt>
          <dd className="font-display text-3xl font-semibold text-navy-900">{Object.keys(KANTON_FRIST).length}</dd>
        </div>
      </dl>
    </div>
  );
}

/* ------------------------------------------------------------------ */
function Preise() {
  const karten = [
    { titel: "Lernende und Studierende", preis: PREISE.ausbildung, text: "Für deine erste eigene Steuererklärung." },
    { titel: "Einzelperson", preis: PREISE.einzelperson, text: "Angestellt oder pensioniert, auch im Konkubinat pro Person." },
    { titel: "Ehepaar und Familie", preis: PREISE.familie, text: "Gemeinsame Steuererklärung, mit oder ohne Kinder.", hervor: true },
    { titel: "Pro Liegenschaft", preis: PREISE.liegenschaft, text: "Eigenheim oder vermietete Wohnung, zusätzlich.", plus: true },
  ];
  return (
    <section id="preise" aria-labelledby="preise-title" className="scroll-mt-20 py-20 lg:py-24">
      <div className="mx-auto max-w-7xl px-5 min-[380px]:px-6 sm:px-6 lg:px-8">
        <SectionHeading
          id="preise-title"
          eyebrow="Preise"
          title="Fixpreise, die du vorher kennst."
          lead="Kein Stundenansatz, keine Überraschung auf der Rechnung. Du weisst vor dem Termin, was deine Steuererklärung kostet."
        />
        <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {karten.map((k) => (
            <li
              key={k.titel}
              className={`rounded-3xl border p-7 ${k.hervor ? "border-navy-900 bg-navy-900 text-white" : "border-mist-200 bg-white"}`}
            >
              <h3 className={`font-display text-lg font-semibold ${k.hervor ? "text-white" : "text-navy-900"}`}>{k.titel}</h3>
              <p className={`mt-3 font-display text-4xl font-semibold tabular-nums ${k.hervor ? "text-white" : "text-navy-900"}`}>
                {k.plus ? "+ " : ""}
                {chf(k.preis)}
              </p>
              <p className={`mt-3 text-[15px] leading-relaxed ${k.hervor ? "text-white/70" : "text-navy-900/65"}`}>{k.text}</p>
            </li>
          ))}
        </ul>
        <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div className="rounded-3xl bg-sky-50 p-6">
            <p className="font-semibold text-navy-900">Immer inklusive</p>
            <ul className="mt-3 grid gap-2 text-[15px] text-navy-900/75 sm:grid-cols-2">
              {[
                "Hausbesuch bei dir zu Hause",
                "Alle Abzüge geprüft",
                "Fristverlängerung, wenn nötig",
                "Einreichung beim Steueramt",
              ].map((t) => (
                <li key={t} className="flex items-center gap-2.5">
                  <IconCheck className="h-4 w-4 shrink-0 text-navy-900" />
                  {t}
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-3xl border border-mist-200 p-6">
            <p className="font-semibold text-navy-900">Selbständig?</p>
            <p className="mt-2 text-[15px] leading-relaxed text-navy-900/65">
              Bei Selbständigen hängt der Aufwand von Buchhaltung und Abschluss ab. Du erhältst
              vorab eine klare Offerte.
            </p>
            <a href="#rechner" className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-navy-900 underline underline-offset-2">
              Offerte anfragen
              <IconArrowRight className="h-4 w-4" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
function Ablauf() {
  const orte = [
    { icon: <IconPin className="h-6 w-6" />, titel: "Bei dir zu Hause", text: "Wir kommen zu dir, im Preis inbegriffen. Du musst nichts herumtragen." },
    { icon: <IconHandshake className="h-6 w-6" />, titel: "Bei uns in Dübendorf", text: `${COMPANY.street}, ${COMPANY.zip} ${COMPANY.city}` },
    { icon: <IconVideo className="h-6 w-6" />, titel: "Digital per Video", text: "Unterlagen digital übergeben, Termin am Bildschirm." },
  ];
  const schritte = [
    { titel: "Termin vereinbaren", text: "Mit dem Steuer-Check oder per Telefon. Du wählst, wo wir uns treffen." },
    { titel: "Unterlagen übergeben", text: "Persönlich beim Termin, auf Papier oder digital. Deine Checkliste hilft dir dabei." },
    { titel: "Wir erstellen alles", text: "Wir füllen die Steuererklärung aus und prüfen jeden Abzug für Bund und Kanton." },
    { titel: "Prüfen und einreichen", text: "Du kontrollierst und unterschreibst, wir reichen fristgerecht ein." },
  ];
  return (
    <section aria-labelledby="ablauf-title" className="relative overflow-hidden bg-navy-900 py-20 text-white lg:py-28">
      <FMark className="pointer-events-none absolute -bottom-24 -right-16 h-[520px] w-auto text-mist-300/[0.05]" />
      <div className="relative mx-auto max-w-7xl px-5 min-[380px]:px-6 sm:px-6 lg:px-8">
        <div className="text-center sm:text-left">
          <Eyebrow tone="light">So funktioniert&apos;s</Eyebrow>
          <h2 id="ablauf-title" className="mx-auto mt-4 max-w-3xl text-balance font-display sm:mx-0 text-[34px] font-semibold leading-[1.08] tracking-tight sm:text-5xl">
            Persönlich statt Belegchaos. Wir kommen zu dir nach Hause.
          </h2>
        </div>
        <ul className="mt-12 grid gap-4 md:grid-cols-3">
          {orte.map((o) => (
            <li key={o.titel} className="flex items-start gap-4 rounded-3xl border border-white/10 bg-white/[0.05] p-5">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white text-navy-900">{o.icon}</span>
              <span>
                <span className="block font-display text-lg font-semibold">{o.titel}</span>
                <span className="mt-1 block text-[15px] leading-relaxed text-white/65">{o.text}</span>
              </span>
            </li>
          ))}
        </ul>
        <ol className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {schritte.map((s, i) => (
            <li key={s.titel}>
              <span className="relative flex h-10 w-16 items-center justify-center">
                <span aria-hidden className="slant absolute inset-0 rounded bg-white" />
                <span className="relative font-display font-semibold text-navy-900">{String(i + 1).padStart(2, "0")}</span>
              </span>
              <h3 className="mt-4 font-display text-xl font-semibold">{s.titel}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-white/65">{s.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
function Abzuege() {
  const max3a = limitsFuer(ABZUG_JAHR).max;
  const karten = [
    { titel: "Weiterbildung", betrag: `bis ${chf(13000)}`, text: "Kurse, Studiengebühren und Material für die berufliche Aus- und Weiterbildung nach der Lehre oder Matura." },
    { titel: "Kinderbetreuung", betrag: `bis ${chf(25800)} pro Kind`, text: "Kita, Hort und Tageseltern für Kinder unter 14 Jahren, wenn du arbeitest oder in Ausbildung bist." },
    { titel: "Säule 3a", betrag: `bis ${chf(max3a)}`, text: "Einzahlungen bis 31. Dezember sind vollständig abziehbar (Angestellte mit Pensionskasse)." },
    { titel: "Arbeitsweg", betrag: `bis ${chf(3300)}`, text: "ÖV-Abo, Velo oder Auto (CHF 0.75 pro Kilometer). Viele Kantone erlauben mehr als der Bund." },
    { titel: "Auswärts essen", betrag: `bis ${chf(3200)}`, text: "CHF 15 pro Arbeitstag, wenn du nicht zu Hause essen kannst. Mit Kantine die Hälfte." },
    { titel: "Krankheitskosten", betrag: "über 5 % des Einkommens", text: "Franchise, Selbstbehalt, Zahnarzt und Brille, soweit sie 5 % des Nettoeinkommens übersteigen." },
    { titel: "Spenden", betrag: "ab CHF 100", text: "Spenden an gemeinnützige Organisationen in der Schweiz, bis 20 % des Nettoeinkommens." },
    { titel: "Verrechnungssteuer", betrag: "35 % zurück", text: "Auf Zinsen und Dividenden werden 35 % abgezogen. Mit der Steuererklärung holst du sie zurück." },
  ];
  return (
    <section id="abzuege" aria-labelledby="abzuege-title" className="scroll-mt-20 bg-mist-50 py-20 lg:py-28">
      <div className="mx-auto max-w-7xl px-5 min-[380px]:px-6 sm:px-6 lg:px-8">
        <SectionHeading
          id="abzuege-title"
          eyebrow="Ratgeber"
          title="Diese Abzüge werden oft vergessen."
          lead={`Beträge der direkten Bundessteuer ${ABZUG_JAHR} gemäss ESTV. Die Kantone haben eigene Beträge, wir prüfen beide für dich.`}
        />
        <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {karten.map((k) => (
            <li key={k.titel} className="rounded-3xl border border-mist-200 bg-white p-6">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sky-100 text-navy-900">
                <IconSpark className="h-5 w-5" />
              </span>
              <h3 className="mt-4 font-display text-lg font-semibold text-navy-900">{k.titel}</h3>
              <p className="mt-1 font-semibold text-navy-900">{k.betrag}</p>
              <p className="mt-2 text-[15px] leading-relaxed text-navy-900/65">{k.text}</p>
            </li>
          ))}
        </ul>
        <a
          href="#rechner"
          className="mt-10 flex h-14 w-full items-center justify-center gap-2 sm:inline-flex sm:w-auto rounded-full bg-navy-900 px-7 font-semibold text-white transition hover:-translate-y-0.5 hover:bg-navy-800"
        >
          Meine Abzüge prüfen
          <IconArrowRight className="h-5 w-5" />
        </a>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
function Fristen({ steuerjahr }: { steuerjahr: number }) {
  const gruppen = new Map<string, string[]>();
  for (const [kanton, datum] of Object.entries(KANTON_FRIST)) {
    const key = datum ?? "Datum auf dem Formular, meist Ende\u00a0März";
    gruppen.set(key, [...(gruppen.get(key) ?? []), kanton]);
  }
  const reihenfolge = [
    "15.\u00a0März",
    "31.\u00a0März",
    "Datum auf dem Formular, meist Ende\u00a0März",
    "30.\u00a0April",
  ];
  return (
    <section id="fristen" aria-labelledby="fristen-title" className="scroll-mt-20 py-20 lg:py-28">
      <div className="mx-auto grid max-w-7xl gap-12 px-5 min-[380px]:px-6 sm:px-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:px-8">
        <div>
          <SectionHeading
            id="fristen-title"
            eyebrow="Fristen"
            title={`Bis wann muss die Steuererklärung ${steuerjahr} eingereicht sein?`}
            lead={`In den meisten Kantonen der Deutschschweiz gilt der 31. März ${steuerjahr + 1}. Eine Verlängerung ist überall möglich, oft kostenlos online. Wir beantragen sie für dich.`}
          />
          <p className="mt-5 text-sm text-navy-900/55">
            Übliche Fristen für Angestellte, Stand Steuererklärung {steuerjahr - 1}. Massgebend ist
            das Datum auf deinem Formular.
          </p>
        </div>
        <ul className="grid gap-3 self-start">
          {reihenfolge
            .filter((k) => gruppen.has(k))
            .map((k) => (
              <li key={k} className="flex items-start gap-4 rounded-3xl border border-mist-200 p-5">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-sky-100 text-navy-900">
                  <IconCalendar className="h-6 w-6" />
                </span>
                <span className="min-w-0">
                  <span className="block font-display text-lg font-semibold text-navy-900">{k}</span>
                  <span className="mt-1 block text-[15px] leading-relaxed text-navy-900/65">
                    {gruppen
                      .get(k)!
                      .map((c) => KANTONE[c] ?? c)
                      .sort((a, b) => a.localeCompare(b, "de-CH"))
                      .join(", ")}
                  </span>
                </span>
              </li>
            ))}
        </ul>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
function Faq({ faq }: { faq: FaqEintrag[] }) {
  return (
    <section id="faq" aria-labelledby="faq-title" className="scroll-mt-20 bg-mist-50 py-20 lg:py-28">
      <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)] gap-12 px-5 min-[380px]:px-6 sm:px-6 lg:grid-cols-[0.8fr_1.2fr] lg:px-8">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <SectionHeading id="faq-title" eyebrow="Häufige Fragen" title="Häufige Fragen zur Steuererklärung." />
        </div>
        <div className="divide-y divide-mist-200 border-y border-mist-200">
          {faq.map((f, i) => (
            <details key={f.q} className="group py-1" open={i === 0}>
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 font-display text-lg font-semibold text-navy-900 sm:text-xl [&::-webkit-details-marker]:hidden">
                <h3 className="min-w-0 hyphens-auto [overflow-wrap:anywhere]">{f.q}</h3>
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-mist-300 transition group-open:rotate-180 group-open:border-navy-900 group-open:bg-navy-900 group-open:text-white">
                  <IconChevronDown className="h-4 w-4" />
                </span>
              </summary>
              <p className="pb-6 pr-12 text-[15px] leading-relaxed text-navy-900/70 sm:text-base">{f.a}</p>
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
    <section className="px-5 min-[380px]:px-6 py-20 sm:px-6 lg:px-8 lg:py-28">
      <div className="relative mx-auto max-w-7xl overflow-hidden rounded-[32px] bg-navy-900 px-6 py-12 text-white sm:px-12 lg:flex lg:items-center lg:justify-between lg:gap-10">
        <FMark className="pointer-events-none absolute -right-10 -top-16 h-[340px] w-auto text-mist-300/[0.06]" />
        <div className="relative">
          <p className="font-display text-3xl font-semibold sm:text-4xl">Steuererklärung abgeben, Kopf frei.</p>
          <p className="mt-2 max-w-xl text-white/70">
            Fixpreis ab {chf(PREISE.ausbildung)}, Hausbesuch inbegriffen. Mach den Steuer-Check
            oder ruf uns direkt an.
          </p>
        </div>
        <div className="relative mt-6 flex shrink-0 flex-col gap-3 whitespace-nowrap sm:flex-row lg:mt-0">
          <a
            href="#rechner"
            className="inline-flex h-14 items-center justify-center gap-2 rounded-full bg-white px-7 font-semibold text-navy-900 transition hover:bg-sky-100"
          >
            <IconDocCheck className="h-5 w-5" />
            Steuer-Check starten
          </a>
          <a
            href={PHONE_HREF}
            className="inline-flex h-14 items-center justify-center gap-2 rounded-full border border-white/25 px-7 font-semibold text-white transition hover:border-white"
          >
            <IconPhone className="h-5 w-5" />
            {COMPANY.phone}
          </a>
        </div>
      </div>
    </section>
  );
}
