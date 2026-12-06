import type { Metadata } from "next";
import Link from "next/link";
import { Einzahlungsfrist } from "@/components/website/Einzahlungsfrist";
import {
  IconArrowRight,
  IconChat,
  IconCheck,
  IconChevronDown,
  IconClock,
  IconCompare,
  IconDocCheck,
  IconEye,
  IconLayers,
  IconPhone,
  IconShield,
  IconSpark,
} from "@/components/website/Icons";
import { ServiceIllustration } from "@/components/website/Illustrations";
import { FMark } from "@/components/website/Logo";
import { Saeule3aVergleich } from "@/components/website/Saeule3aVergleich";
import { Eyebrow, SectionHeading } from "@/components/website/Section";
import { COMPANY } from "@/lib/constants";
import { vorsorgeFaq, type Faq as FaqEintrag } from "@/lib/faq";
import {
  aufteilung,
  kapitalVerlauf,
  KONFIG,
  LIMITS,
  limitsFuer,
  monatsMax,
  schweizerJahr,
  steuerSpanne,
} from "@/lib/saeule3a";
import { HOME_PATH, PHONE_HREF, SITE_URL } from "@/lib/site";
import { JsonLd, serviceJsonLd } from "@/lib/structured-data";

/** Steuerjahr, Höchstbeträge und Fristen werden stündlich neu berechnet. */
export const revalidate = 3600;

const PAGE_URL = `${SITE_URL}/vorsorge`;
const DESCRIPTION =
  "Finsion vergleicht 3a-Konto, Wertschriften und 3a-Versicherung passend zu Alter und Risikoprofil: Kapital bis 65, Steuerersparnis und ideale Aufteilung. Kostenlos.";
/** Redaktioneller Stand des Ratgebers */
const RATGEBER_STAND = "November 2026";

const fmt = (n: number) => new Intl.NumberFormat("de-CH").format(n).replace(/’/g, "'");
const chf = (n: number) => `CHF ${fmt(n)}`;
const pct = (r: number) => `${(r * 100).toFixed(1)} %`;

export async function generateMetadata(): Promise<Metadata> {
  const jahr = schweizerJahr();
  return {
    title: { absolute: `Vorsorge und Vermögen: Säule 3a Vergleich ${jahr} | Finsion` },
    description: DESCRIPTION,
    alternates: { canonical: PAGE_URL },
    openGraph: {
      title: `Säule 3a vergleichen ${jahr} | Finsion`,
      description: DESCRIPTION,
      url: PAGE_URL,
      siteName: "Finsion",
      locale: "de_CH",
      type: "website",
    },
  };
}

export default function VorsorgePage() {
  const jahr = schweizerJahr();
  const faq = vorsorgeFaq(jahr);
  return (
    <>
      <JsonLd
        data={serviceJsonLd({
          pageUrl: PAGE_URL,
          name: "Säule-3a-Vergleich und Vorsorgeberatung",
          description: DESCRIPTION,
          serviceType: "Vorsorgeberatung Säule 3a",
          breadcrumb: "Vorsorge",
          faq,
        })}
      />
      <Hero jahr={jahr} />
      <WarumVergleichen jahr={jahr} />
      <Ablauf />
      <Empfehlung jahr={jahr} />
      <WasWirVergleichen />
      <Ueberblick />
      <Ratgeber jahr={jahr} />
      <Faq faq={faq} />
      <Schluss />
      <Rechtliches />
    </>
  );
}

/* ------------------------------------------------------------------ */
function Hero({ jahr }: { jahr: number }) {
  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-sky-50 via-white to-white">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 [background-image:radial-gradient(var(--color-mist-300)_1px,transparent_1px)] [background-size:22px_22px] [mask-image:radial-gradient(ellipse_60%_50%_at_20%_20%,black,transparent)] opacity-70"
      />
      <div className="relative mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)] gap-6 px-5 min-[380px]:px-6 pb-20 pt-5 sm:gap-10 sm:px-6 sm:pt-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,520px)] lg:gap-14 lg:px-8 lg:pt-14">
        <div className="text-center lg:pt-6 lg:text-left">
          <nav aria-label="Brotkrumen" className="hidden text-sm text-navy-900/55 sm:block">
            <Link href={HOME_PATH} className="hover:text-navy-900">
              Startseite
            </Link>{" "}
            / <span className="text-navy-900">Vorsorge</span>
          </nav>

          <h1 className="text-balance font-display text-[32px] font-semibold leading-[1.08] tracking-tight text-navy-900 sm:mt-6 sm:text-6xl sm:leading-[1.04]">
            Säule 3a vergleichen und jedes Jahr{" "}
            <span className="relative inline-block">
              <span className="relative z-10">Steuern sparen.</span>
              <span
                aria-hidden
                className="slant absolute -inset-x-1 bottom-[0.08em] z-0 h-[0.3em] bg-sky-200"
              />
            </span>
          </h1>

          <p className="mx-auto mt-6 hidden max-w-xl text-pretty text-lg leading-relaxed text-navy-900/70 sm:block lg:mx-0">
            Vergleiche 3a-Konten, Wertschriftenlösungen und 3a-Versicherungen
            passend zu deinem Alter und deiner Risikobereitschaft. Kostenlos,
            unverbindlich und in rund 2 Minuten.
          </p>

          <div className="mt-4 sm:mt-6">
            <Einzahlungsfrist />
          </div>

          <HeroFakten className="hidden lg:block" />
        </div>

        {/* Auf dem Handy ohne Kopf der Karte: Der Titel steht direkt darüber, so ist die erste Frage gleich im Bild */}
        <div id="rechner" className="scroll-mt-24">
          <div className="relative rounded-[32px] border border-mist-200 bg-white p-5 shadow-2xl shadow-navy-900/10 sm:p-8">
            <div className="mb-6 hidden items-center justify-between gap-4 sm:flex">
              <div>
                <p className="font-display text-2xl font-semibold text-navy-900">
                  3a-Vergleichsrechner
                </p>
                <p className="mt-0.5 text-sm text-navy-900/55">
                  Konto · Wertschriften · Versicherung
                </p>
              </div>
              <ServiceIllustration
                id="vorsorge"
                className="hidden h-14 w-[74px] shrink-0 sm:block"
              />
            </div>
            <Saeule3aVergleich jahr={jahr} />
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
          "Dein Vorsorgekapital bis zur Pensionierung berechnen",
          "Steuerersparnis pro Jahr abschätzen",
          "Bank und Versicherung optimal kombinieren",
        ].map((t) => (
          <li key={t} className="flex items-center gap-3">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-navy-900 text-white">
              <IconCheck className="h-3.5 w-3.5" />
            </span>
            {t}
          </li>
        ))}
      </ul>
      <p className="mt-10 text-xs font-semibold uppercase tracking-[0.14em] text-navy-900/50">
        Im Vergleich
      </p>
      <ul className="mt-3 flex flex-wrap gap-2">
        {["3a-Sparkonten", "Wertschriften & ETFs", "3a-Versicherungen", "Digitale 3a-Apps"].map(
          (t) => (
            <li
              key={t}
              className="rounded-full border border-mist-200 bg-white px-3.5 py-1.5 text-sm font-medium text-navy-900/80"
            >
              {t}
            </li>
          ),
        )}
      </ul>
    </div>
  );
}

/* ------------------------------------------------------------------ */
function WarumVergleichen({ jahr }: { jahr: number }) {
  const { max } = limitsFuer(jahr);
  const steuerMax = Math.floor(steuerSpanne(max)[1] / 500) * 500;
  const unterschied =
    Math.floor(
      (kapitalVerlauf(0.03, 30, max)[30] - kapitalVerlauf(KONFIG.kontoZins, 30, max)[30]) / 10_000,
    ) * 10_000;
  const zahlen = [
    {
      wert: chf(max),
      titel: `Maximaler Beitrag ${jahr}`,
      text: `So viel können Angestellte mit Pensionskasse ${jahr} einzahlen und vollständig vom steuerbaren Einkommen abziehen.`,
    },
    {
      wert: `bis ca. ${chf(steuerMax)}`,
      titel: "Steuerersparnis pro Jahr",
      text: "Je nach Einkommen und Wohnkanton senkt die volle Einzahlung deine Steuerrechnung spürbar.",
    },
    {
      wert: `über ${chf(unterschied)}`,
      titel: "Unterschied über 30 Jahre*",
      text: "So viel kann zwischen einem reinen 3a-Sparkonto und einer passenden Wertschriftenlösung liegen.",
    },
  ];
  return (
    <section aria-labelledby="warum-title" className="py-20 lg:py-24">
      <div className="mx-auto max-w-7xl px-5 min-[380px]:px-6 sm:px-6 lg:px-8">
        <SectionHeading
          id="warum-title"
          eyebrow="Warum vergleichen?"
          title="Die richtige 3a-Lösung macht den Unterschied."
          lead="Gebühren, Strategie und Anbieter entscheiden darüber, wie viel dir bei der Pensionierung bleibt."
        />
        <ul className="mt-12 grid gap-5 md:grid-cols-3">
          {zahlen.map((z) => (
            <li key={z.titel} className="rounded-3xl border border-mist-200 bg-white p-7">
              <p className="font-display text-4xl font-semibold tracking-tight text-navy-900">
                {z.wert}
              </p>
              <h3 className="mt-4 font-display text-lg font-semibold text-navy-900">{z.titel}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-navy-900/65">{z.text}</p>
            </li>
          ))}
        </ul>
        <p className="mt-5 text-xs leading-relaxed text-navy-900/50">
          *Beispielrechnung: {chf(max)} jährlich über 30 Jahre, {pct(KONFIG.kontoZins)} gegenüber
          3.0 % Rendite p.a. nach Kosten. Keine Garantie für zukünftige Erträge.
        </p>
      </div>
    </section>
  );
}


/* ------------------------------------------------------------------ */
function Ablauf() {
  const schritte = [
    {
      icon: <IconCompare className="h-6 w-6" />,
      titel: "Fragen beantworten",
      text: "Alter, Anlegerprofil, Risikobereitschaft und Sparbetrag angeben. Das dauert rund 2 Minuten.",
    },
    {
      icon: <IconSpark className="h-6 w-6" />,
      titel: "Vergleich erhalten",
      text: "Du siehst sofort dein Potenzial bis zur Pensionierung und deine empfohlene Aufteilung zwischen Bank und Versicherung.",
    },
    {
      icon: <IconChat className="h-6 w-6" />,
      titel: "Persönlich besprechen",
      text: "Wir besprechen konkrete Angebote für deine Aufteilung mit dir, kostenlos und unverbindlich.",
    },
  ];
  return (
    <section aria-labelledby="ablauf-title" className="bg-mist-50 py-20 lg:py-24">
      <div className="mx-auto max-w-7xl px-5 min-[380px]:px-6 sm:px-6 lg:px-8">
        <SectionHeading
          id="ablauf-title"
          eyebrow="So funktioniert's"
          title="In drei Schritten zur passenden Säule 3a."
          center
        />
        <ol className="mt-14 grid gap-6 md:grid-cols-3">
          {schritte.map((s, i) => (
            <li key={s.titel} className="rounded-3xl border border-mist-200 bg-white p-7">
              <div className="flex items-center justify-between">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-100 text-navy-900">
                  {s.icon}
                </span>
                <span className="relative flex h-10 w-16 items-center justify-center">
                  <span aria-hidden className="slant absolute inset-0 rounded bg-navy-900" />
                  <span className="relative font-display font-semibold text-white">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                </span>
              </div>
              <h3 className="mt-5 font-display text-xl font-semibold text-navy-900">{s.titel}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-navy-900/65">{s.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
function Empfehlung({ jahr }: { jahr: number }) {
  const { max } = limitsFuer(jahr);
  const monat = monatsMax(max);
  const beispiel = aufteilung(monat, "ausgewogen");
  const anteil = Math.round((beispiel.versicherung / monat) * 100);
  const karten = [
    {
      titel: "3a-Versicherung",
      sub: "Für Absicherung und Planbarkeit",
      icon: <IconShield className="h-6 w-6" />,
      punkte: [
        "Prämienbefreiung: Wirst du erwerbsunfähig, zahlt die Versicherung deine Beiträge weiter (je nach Produkt)",
        "Kapital für deine Familie im Todesfall",
        "Fester Sparplan bis zur Pensionierung, für mehr Disziplin beim Sparen",
      ],
    },
    {
      titel: "Bank-3a",
      sub: "Für Flexibilität und Rendite",
      icon: <IconLayers className="h-6 w-6" />,
      punkte: [
        "Einzahlen, wann und wie viel du möchtest, auch mal aussetzen",
        "Als Sparkonto oder mit Wertschriften, passend zu deinem Risikoprofil",
        "Mehrere Konten für einen gestaffelten, steuergünstigen Bezug",
      ],
    },
  ];
  return (
    <section
      aria-labelledby="empfehlung-title"
      className="relative overflow-hidden bg-navy-900 py-20 text-white lg:py-28"
    >
      <FMark className="pointer-events-none absolute -bottom-24 -right-16 h-[520px] w-auto text-mist-300/[0.05]" />
      <div className="relative mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)] gap-12 px-5 min-[380px]:px-6 sm:px-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-center lg:px-8">
        <div>
          <div className="text-center sm:text-left">
            <Eyebrow tone="light">Unsere Empfehlung</Eyebrow>
            <h2
              id="empfehlung-title"
              className="mt-4 text-balance font-display text-[34px] font-semibold leading-[1.08] tracking-tight sm:text-5xl"
            >
              Säule 3a: Bank und Versicherung kombinieren.
            </h2>
            <p className="mx-auto mt-6 max-w-lg text-pretty text-lg leading-relaxed text-white/70 sm:mx-0">
              Mit zwei 3a-Lösungen verbindest du Flexibilität und Rendite mit
              Absicherung und nutzt trotzdem den vollen Steuerabzug.
            </p>
          </div>

          <div className="mt-8 max-w-lg rounded-3xl border border-white/10 bg-white/[0.05] p-5">
            <p className="text-sm text-white/70">
              Beispiel: <strong className="text-white">{chf(monat)} pro Monat</strong>{" "}
              (Maximalbetrag {jahr})
            </p>
            <div
              className="mt-3 flex h-3 overflow-hidden rounded-full bg-white/10"
              role="img"
              aria-label={`${chf(beispiel.versicherung)} in die 3a-Versicherung, ${chf(beispiel.bank)} auf das Bank-3a`}
            >
              <span className="h-full bg-white" style={{ width: `${anteil}%` }} />
              <span className="h-full bg-sky-300" style={{ width: `${100 - anteil}%` }} />
            </div>
            <div className="mt-3 flex flex-wrap justify-between gap-x-6 gap-y-1 text-sm">
              <span className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-white" />
                <span>
                  <strong>{chf(beispiel.versicherung)}</strong> in die 3a-Versicherung
                </span>
              </span>
              <span className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-sky-300" />
                <span>
                  <strong>{chf(beispiel.bank)}</strong> auf das Bank-3a
                </span>
              </span>
            </div>
          </div>

          <a
            href="#rechner"
            className="mt-8 flex h-14 w-full items-center justify-center gap-2 sm:inline-flex sm:w-auto rounded-full bg-white px-7 font-semibold text-navy-900 transition hover:-translate-y-0.5 hover:bg-sky-100"
          >
            Meine Aufteilung berechnen
            <IconArrowRight className="h-5 w-5" />
          </a>
        </div>

        <ul className="grid grid-cols-[minmax(0,1fr)] gap-5 sm:grid-cols-2">
          {karten.map((k, i) => (
            <li
              key={k.titel}
              className={`rounded-3xl border border-white/10 bg-white/[0.05] p-6 backdrop-blur ${
                i === 1 ? "sm:mt-10" : ""
              }`}
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-navy-900">
                {k.icon}
              </span>
              <h3 className="mt-5 font-display text-xl font-semibold">{k.titel}</h3>
              <p className="mt-1 text-sm text-white/60">{k.sub}</p>
              <ul className="mt-4 grid gap-2.5 text-[15px] leading-relaxed text-white/80">
                {k.punkte.map((p) => (
                  <li key={p} className="flex items-start gap-2.5">
                    <IconCheck className="mt-1 h-4 w-4 shrink-0 text-sky-300" />
                    {p}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
function WasWirVergleichen() {
  const punkte = [
    {
      icon: <IconEye className="h-6 w-6" />,
      titel: "Gebühren & Kosten",
      text: "Verwaltungs-, Depot- und Produktkosten: oft der grösste Hebel für deine Rendite.",
    },
    {
      icon: <IconLayers className="h-6 w-6" />,
      titel: "Anlagestrategie",
      text: "Aktienanteil von 0 bis über 90 %, passend zu Alter und Risikobereitschaft.",
    },
    {
      icon: <IconCompare className="h-6 w-6" />,
      titel: "Banken, Versicherungen & Apps",
      text: "Klassische 3a-Konten, Wertschriftenlösungen und 3a-Policen im direkten Vergleich.",
    },
    {
      icon: <IconSpark className="h-6 w-6" />,
      titel: "Nachhaltigkeit",
      text: "Auf Wunsch nur Lösungen mit ESG- bzw. Nachhaltigkeitsfokus.",
    },
    {
      icon: <IconClock className="h-6 w-6" />,
      titel: "Flexibilität",
      text: "Einzahlungen, Übertrag, gestaffelter Bezug und Vorbezug für Wohneigentum.",
    },
    {
      icon: <IconShield className="h-6 w-6" />,
      titel: "Risikoschutz",
      text: "Absicherung bei Erwerbsunfähigkeit oder im Todesfall, bei Versicherungslösungen.",
    },
  ];
  return (
    <section aria-labelledby="vergleich-title" className="py-20 lg:py-28">
      <div className="mx-auto max-w-7xl px-5 min-[380px]:px-6 sm:px-6 lg:px-8">
        <SectionHeading
          id="vergleich-title"
          eyebrow="Was wir vergleichen"
          title="Alles, was bei der Säule 3a zählt."
          center
        />
        <ul className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {punkte.map((p) => (
            <li key={p.titel} className="rounded-3xl border border-mist-200 bg-white p-7">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-100 text-navy-900">
                {p.icon}
              </span>
              <h3 className="mt-5 font-display text-xl font-semibold text-navy-900">{p.titel}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-navy-900/65">{p.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
const LOESUNGEN = [
  { titel: "Kombination", sub: "Bank + Versicherung", empfohlen: true },
  { titel: "3a-Sparkonto", sub: "Bank, Zinskonto" },
  { titel: "Wertschriften-3a", sub: "Fonds & ETFs" },
  { titel: "3a-Versicherung", sub: "Sparen + Absicherung" },
];
const KRITERIEN: { titel: string; werte: string[] }[] = [
  {
    titel: "Renditechancen",
    werte: ["Mittel bis hoch", "Tief", "Mittel bis hoch", "Mittel bis hoch bei fondsgebundenen Policen"],
  },
  {
    titel: "Kursschwankungen",
    werte: ["Je nach Aufteilung", "Keine", "Je nach Aktienanteil", "Je nach Produkt"],
  },
  {
    titel: "Flexible Einzahlungen",
    werte: ["Ja, beim Bank-Teil", "Ja", "Ja", "Meist fixe Prämien"],
  },
  {
    titel: "Schutz bei Invalidität und Tod",
    werte: ["Ja, über die Versicherung", "Nein", "Nein", "Ja"],
  },
  {
    titel: "Geeignet für",
    werte: [
      "Vermögensaufbau mit Absicherung",
      "Kurzen Anlagehorizont",
      "Langfristigen Vermögensaufbau",
      "Sparen mit Absicherung",
    ],
  },
];

function Ueberblick() {
  return (
    <section aria-labelledby="ueberblick-title" className="bg-mist-50 py-20 lg:py-28">
      <div className="mx-auto max-w-7xl px-5 min-[380px]:px-6 sm:px-6 lg:px-8">
        <SectionHeading
          id="ueberblick-title"
          eyebrow="Überblick"
          title="3a-Konto, Wertschriften, 3a-Versicherung oder kombiniert?"
          lead="Die drei Arten der Säule 3a im Vergleich und warum wir eine Kombination empfehlen."
        />

        {/* Desktop: Tabelle */}
        <div className="mt-12 hidden overflow-hidden rounded-3xl border border-mist-200 bg-white lg:block">
          <table className="w-full table-fixed text-left text-[15px]">
            <caption className="sr-only">Arten der Säule 3a im Vergleich</caption>
            <thead>
              <tr>
                <td className="w-[19%] p-5" />
                {LOESUNGEN.map((l) => (
                  <th
                    key={l.titel}
                    scope="col"
                    className={`p-5 align-bottom ${l.empfohlen ? "bg-navy-900 text-white" : "text-navy-900"}`}
                  >
                    {l.empfohlen && (
                      <span className="mb-2 inline-block rounded-full bg-sun-400 px-2.5 py-0.5 text-xs font-semibold text-navy-900">
                        Unsere Empfehlung
                      </span>
                    )}
                    <span className="block font-display text-lg font-semibold">{l.titel}</span>
                    <span
                      className={`block text-sm font-normal ${l.empfohlen ? "text-white/65" : "text-navy-900/55"}`}
                    >
                      {l.sub}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {KRITERIEN.map((k) => (
                <tr key={k.titel} className="border-t border-mist-200">
                  <th scope="row" className="p-5 font-semibold text-navy-900">
                    {k.titel}
                  </th>
                  {k.werte.map((w, i) => (
                    <td
                      key={i}
                      className={`p-5 ${i === 0 ? "bg-sky-50 font-semibold text-navy-900" : "text-navy-900/70"}`}
                    >
                      {w}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Mobile und Tablet: Karten */}
        <ul className="mt-10 grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2 lg:hidden">
          {LOESUNGEN.map((l, i) => (
            <li
              key={l.titel}
              className={`rounded-3xl border p-6 ${
                l.empfohlen ? "border-navy-900 bg-navy-900 text-white" : "border-mist-200 bg-white"
              }`}
            >
              {l.empfohlen && (
                <span className="mb-2 inline-block rounded-full bg-sun-400 px-2.5 py-0.5 text-xs font-semibold text-navy-900">
                  Unsere Empfehlung
                </span>
              )}
              <h3 className="font-display text-xl font-semibold">{l.titel}</h3>
              <p className={`text-sm ${l.empfohlen ? "text-white/65" : "text-navy-900/55"}`}>{l.sub}</p>
              <dl className="mt-4 grid gap-2.5 text-[15px]">
                {KRITERIEN.map((k) => (
                  <div
                    key={k.titel}
                    className={`flex justify-between gap-4 border-t pt-2.5 ${l.empfohlen ? "border-white/15" : "border-mist-200"}`}
                  >
                    <dt className={l.empfohlen ? "text-white/65" : "text-navy-900/55"}>{k.titel}</dt>
                    <dd className="text-right font-medium">{k.werte[i]}</dd>
                  </div>
                ))}
              </dl>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
type Artikel = { id: string; nav: string; titel: string; inhalt: React.ReactNode };

function ratgeberArtikel(jahr: number): Artikel[] {
  const akt = limitsFuer(jahr);
  const neu = LIMITS[jahr + 1];
  const p = "mt-3 text-[15px] leading-relaxed text-navy-900/70 sm:text-base";
  const liste = (punkte: string[]) => (
    <ul className="mt-3 grid gap-2 text-[15px] text-navy-900/70 sm:text-base">
      {punkte.map((t) => (
        <li key={t} className="flex items-start gap-2.5">
          <IconCheck className="mt-1 h-4 w-4 shrink-0 text-navy-900" />
          {t}
        </li>
      ))}
    </ul>
  );

  const maximalbetrag: Artikel = neu
    ? {
        id: "maximalbetrag",
        nav: `Maximalbetrag ${jahr + 1}`,
        titel: `Säule 3a ${jahr + 1}: ${neu.max > akt.max ? "höhere Maximalbeträge" : "die Maximalbeträge"}`,
        inhalt: (
          <>
            <p className={p}>
              Ab dem 1. Januar {jahr + 1} können Angestellte mit Pensionskasse bis{" "}
              {chf(neu.max)} pro Jahr in die Säule 3a einzahlen
              {neu.max > akt.max ? `, ${chf(neu.max - akt.max)} mehr als ${jahr}` : ""}. Ohne
              Pensionskasse liegt der Höchstbetrag bei {chf(neu.noPK)} (maximal 20 % des
              Erwerbseinkommens).
            </p>
            <p className={p}>
              Für das Steuerjahr {jahr} gilt noch der Betrag von {chf(akt.max)}. Hast du ihn noch
              nicht ausgeschöpft, zahle bis Ende Dezember ein. Viele Anbieter haben interne Fristen
              schon Mitte Dezember.
            </p>
          </>
        ),
      }
    : {
        id: "maximalbetrag",
        nav: `Maximalbetrag ${jahr}`,
        titel: `Säule 3a ${jahr}: die Maximalbeträge`,
        inhalt: (
          <>
            <p className={p}>
              {jahr} können Angestellte mit Pensionskasse bis {chf(akt.max)} pro Jahr in die
              Säule 3a einzahlen. Ohne Pensionskasse sind es bis 20 % des Erwerbseinkommens,
              höchstens {chf(akt.noPK)}.
            </p>
            <p className={p}>
              Massgebend ist, dass deine Einzahlung bis 31. Dezember gutgeschrieben ist. Viele
              Anbieter haben interne Fristen schon Mitte Dezember.
            </p>
          </>
        ),
      };

  return [
    maximalbetrag,
    {
      id: "steuern",
      nav: "Mit der Säule 3a Steuern sparen",
      titel: "So sparst du mit der Säule 3a Steuern",
      inhalt: (
        <>
          <p className={p}>
            Einzahlungen in die Säule 3a kannst du vollständig vom steuerbaren Einkommen abziehen.
            Wie viel Steuern du damit sparst, hängt von deinem Einkommen, deinem Wohnkanton und
            deiner Gemeinde ab. Ein Beispiel: Bei einem Grenzsteuersatz von 25 % bringt die volle
            Einzahlung von {chf(akt.max)} jedes Jahr rund{" "}
            {chf(Math.round((akt.max * 0.25) / 100) * 100)} weniger Steuern.
          </p>
          <p className={p}>
            Bei der Auszahlung wird das 3a-Guthaben getrennt vom übrigen Einkommen und zu einem
            reduzierten Satz besteuert. Unter dem Strich bleibt so in den meisten Fällen ein
            deutlicher Steuervorteil.
          </p>
        </>
      ),
    },
    {
      id: "bank-oder-versicherung",
      nav: "Bank oder Versicherung?",
      titel: "Säule 3a: Bank oder Versicherung?",
      inhalt: (
        <>
          <p className={p}>
            Ein Bank-3a ist flexibel: Du entscheidest jedes Jahr selbst, wie viel du einzahlst.
            Dabei wählst du zwischen Zinskonto und Wertschriften. Eine 3a-Versicherung verbindet
            das Sparen mit Risikoschutz: Wirst du erwerbsunfähig, übernimmt die Versicherung je
            nach Produkt die Prämien. Im Todesfall erhalten deine Angehörigen ein Kapital. Dafür
            sind die Prämien meist fix. Ein vorzeitiger Ausstieg kann Kosten verursachen.
          </p>
          <p className={p}>
            Deshalb ist die Kombination für viele ideal: ein fester Betrag in die 3a-Versicherung
            für die Absicherung, der Rest flexibel auf ein Bank-3a. Wie die Aufteilung für dich
            aussehen könnte, zeigt der{" "}
            <a href="#rechner" className="font-semibold text-navy-900 underline underline-offset-2">
              3a-Rechner
            </a>
            .
          </p>
        </>
      ),
    },
    {
      id: "bezug",
      nav: "3a-Guthaben beziehen",
      titel: "Wann kannst du dein 3a-Guthaben beziehen?",
      inhalt: (
        <>
          <p className={p}>
            Frühestens fünf Jahre vor dem AHV-Referenzalter und spätestens bei dessen Erreichen.
            Bist du weiterhin erwerbstätig, kannst du den Bezug um bis zu fünf Jahre aufschieben.
            Vorzeitig ist ein Bezug unter anderem möglich:
          </p>
          {liste([
            "für selbstbewohntes Wohneigentum (Kauf, Bau oder Rückzahlung der Hypothek)",
            "beim Start in die Selbständigkeit",
            "bei definitivem Wegzug aus der Schweiz",
            "für einen Einkauf in die Pensionskasse",
          ])}
          <p className={p}>
            Ein 3a-Konto lässt sich grundsätzlich nur als Ganzes beziehen. Mit mehreren Konten
            staffelst du die Auszahlung über mehrere Jahre und brichst so die Steuerprogression.
          </p>
        </>
      ),
    },
    {
      id: "nachzahlen",
      nav: "3a-Beiträge nachzahlen",
      titel: `${jahr <= 2026 ? "Neu seit 2026: " : ""}Fehlende 3a-Beiträge nachzahlen`,
      inhalt: (
        <>
          <p className={p}>
            Hast du in einem Jahr nichts oder nicht den vollen Betrag einbezahlt, kannst du diese
            Lücke seit 2026 nachträglich schliessen. Das gilt für Beitragslücken ab dem Jahr 2025,
            bis zu zehn Jahre rückwirkend. Die Nachzahlung kannst du wie eine normale Einzahlung
            vom steuerbaren Einkommen abziehen. Die wichtigsten Voraussetzungen:
          </p>
          {liste([
            "AHV-pflichtiges Erwerbseinkommen im Lückenjahr und im Jahr der Nachzahlung",
            "Der Maximalbetrag des laufenden Jahres ist bereits voll einbezahlt",
            "Es wurde noch kein 3a-Guthaben für das Alter bezogen",
            `Pro Jahr ist eine Nachzahlung möglich, höchstens in der Höhe des «kleinen» Maximalbetrags (${jahr}: ${chf(akt.max)})`,
          ])}
        </>
      ),
    },
    {
      id: "selbstaendige",
      nav: "Säule 3a für Selbständige",
      titel: "Säule 3a für Selbständige",
      inhalt: (
        <>
          <p className={p}>
            Bist du keiner Pensionskasse angeschlossen, darfst du bis zu 20 % deines
            Erwerbseinkommens in die Säule 3a einzahlen, {jahr} höchstens {chf(akt.noPK)}. Für
            Selbständige ist die Säule 3a damit einer der wichtigsten Bausteine der Altersvorsorge
            und der grösste Steuerhebel.
          </p>
          <p className={p}>
            Weil ohne Pensionskasse oft auch der Schutz bei Erwerbsunfähigkeit fehlt, lohnt sich
            hier ein genauer Blick auf eine 3a-Lösung mit Risikoschutz.
          </p>
        </>
      ),
    },
  ];
}

function Ratgeber({ jahr }: { jahr: number }) {
  const artikel = ratgeberArtikel(jahr);
  return (
    <section id="ratgeber" aria-labelledby="ratgeber-title" className="scroll-mt-20 py-20 lg:py-28">
      <div className="mx-auto max-w-7xl px-5 min-[380px]:px-6 sm:px-6 lg:px-8">
        <SectionHeading
          id="ratgeber-title"
          eyebrow="Ratgeber"
          title={`Säule 3a ${jahr}: das Wichtigste im Überblick.`}
          lead={`Steuern, Bezug, Nachzahlung sowie Bank oder Versicherung, kurz erklärt. Stand: ${RATGEBER_STAND}`}
        />
        <div className="mt-12 grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-16">
          <nav aria-label="Inhalt Ratgeber" className="lg:sticky lg:top-28 lg:self-start">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-navy-900/50">Inhalt</p>
            <ol className="mt-3 flex flex-wrap gap-2 lg:grid lg:gap-1">
              {artikel.map((a) => (
                <li key={a.id}>
                  <a
                    href={`#${a.id}`}
                    className="inline-flex rounded-full border border-mist-200 px-3.5 py-1.5 text-sm font-medium text-navy-900/75 transition hover:border-navy-900 hover:text-navy-900 lg:rounded-xl lg:border-0 lg:px-3 lg:py-2 lg:hover:bg-mist-50"
                  >
                    {a.nav}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
          <div className="grid gap-10">
            {artikel.map((a) => (
              <article key={a.id} id={a.id} className="scroll-mt-28 border-t border-mist-200 pt-8 first:border-t-0 first:pt-0">
                <h3 className="font-display text-2xl font-semibold text-navy-900">{a.titel}</h3>
                {a.inhalt}
              </article>
            ))}
            <a
              href="#rechner"
              className="inline-flex h-14 w-fit items-center gap-2 rounded-full bg-navy-900 px-7 font-semibold text-white transition hover:-translate-y-0.5 hover:bg-navy-800"
            >
              Jetzt 3a-Vergleich starten
              <IconArrowRight className="h-5 w-5" />
            </a>
          </div>
        </div>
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
          <SectionHeading id="faq-title" eyebrow="Häufige Fragen" title="Häufige Fragen zur Säule 3a." />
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
          <p className="font-display text-3xl font-semibold sm:text-4xl">
            Dein persönlicher 3a-Vergleich in 2 Minuten.
          </p>
          <p className="mt-2 max-w-xl text-white/70">
            Kostenlos, unverbindlich und passend zu deinem Profil. Du kannst uns auch direkt anrufen.
          </p>
        </div>
        <div className="relative mt-6 flex shrink-0 flex-col gap-3 whitespace-nowrap sm:flex-row lg:mt-0">
          <a
            href="#rechner"
            className="inline-flex h-14 items-center justify-center gap-2 rounded-full bg-white px-7 font-semibold text-navy-900 transition hover:bg-sky-100"
          >
            <IconDocCheck className="h-5 w-5" />
            Jetzt vergleichen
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

function Rechtliches() {
  return (
    <section aria-label="Rechtliche Hinweise" className="px-5 min-[380px]:px-6 pb-20 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl border-t border-mist-200 pt-6 text-xs leading-relaxed text-navy-900/50">
        <p>
          Die Informationen auf dieser Seite dienen ausschliesslich Informationszwecken und stellen
          keine Anlage-, Steuer- oder Rechtsberatung dar. Renditeangaben sind Beispielrechnungen.
          Vergangene oder erwartete Renditen sind keine Garantie für zukünftige Entwicklungen. Wir
          vermitteln 3a-Versicherungen und werden bei einem Abschluss von der jeweiligen
          Versicherungsgesellschaft entschädigt. Bank-3a-Lösungen vermitteln wir nicht.
        </p>
        <p className="mt-2">
          Versicherungsvermittlung: {COMPANY.name}, {COMPANY.legalSeat.street},{" "}
          {COMPANY.legalSeat.zip} {COMPANY.legalSeat.city} · Ungebundene
          Versicherungsvermittlerin, im Register der FINMA eingetragen (Registernummer{" "}
          {COMPANY.finmaNr})
        </p>
      </div>
    </section>
  );
}
