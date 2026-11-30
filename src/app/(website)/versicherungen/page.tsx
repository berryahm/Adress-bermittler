import type { Metadata } from "next";
import Link from "next/link";
import {
  IconArrowRight,
  IconBike,
  IconCar,
  IconCheck,
  IconChevronDown,
  IconHandshake,
  IconHouse,
  IconPaw,
  IconPhone,
  IconPin,
  IconPlane,
  IconRestart,
  IconScale,
  IconShield,
  IconSofa,
  IconUsers,
  IconVideo,
} from "@/components/website/Icons";
import { ServiceIllustration } from "@/components/website/Illustrations";
import { FMark } from "@/components/website/Logo";
import { Eyebrow, SectionHeading } from "@/components/website/Section";
import { VersicherungsCheck } from "@/components/website/VersicherungsCheck";
import { COMPANY } from "@/lib/constants";
import { VERSICHERUNG_FAQ, type Faq as FaqEintrag } from "@/lib/faq";
import { HOME_PATH, PHONE_HREF, SITE_URL } from "@/lib/site";
import { JsonLd, serviceJsonLd } from "@/lib/structured-data";

const PAGE_URL = `${SITE_URL}/versicherungen`;
const DESCRIPTION =
  "Hausrat, Haftpflicht, Auto, Rechtsschutz, Reise, Gebäude und Tiere: Wir prüfen deine Policen auf Lücken und Doppelungen. Kostenlos, auch bei dir zu Hause.";

export const metadata: Metadata = {
  title: { absolute: "Versicherungen vergleichen: kostenloser Policen-Check | Finsion" },
  description: DESCRIPTION,
  alternates: { canonical: PAGE_URL },
  openGraph: {
    title: "Versicherungen vergleichen: kostenloser Policen-Check | Finsion",
    description: DESCRIPTION,
    url: PAGE_URL,
    siteName: "Finsion",
    locale: "de_CH",
    type: "website",
  },
  // Vorschau: nicht indexieren. Beim Go-live entfernen.
  robots: { index: false, follow: false },
};

type Icon = (p: { className?: string }) => React.ReactNode;

export default function VersicherungenPage() {
  return (
    <>
      <JsonLd
        data={serviceJsonLd({
          pageUrl: PAGE_URL,
          name: "Versicherungs-Check und Policen-Check",
          description: DESCRIPTION,
          serviceType: "Versicherungsberatung für Privatpersonen",
          breadcrumb: "Versicherungen",
          faq: VERSICHERUNG_FAQ,
        })}
      />
      <Hero />
      <Sparten />
      <Luecken />
      <Ablauf />
      <Pflicht />
      <Faq faq={VERSICHERUNG_FAQ} />
      <Schluss />
      <Rechtliches />
    </>
  );
}

/* ------------------------------------------------------------------ */
function Hero() {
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
            / <span className="text-navy-900">Versicherungen</span>
          </nav>

          <h1 className="mt-6 text-balance font-display text-[40px] font-semibold leading-[1.04] tracking-tight text-navy-900 sm:text-6xl">
            Versicherungen vergleichen: Lücken schliessen, nichts{" "}
            <span className="relative inline-block">
              <span className="relative z-10">doppelt zahlen.</span>
              <span aria-hidden className="slant absolute -inset-x-1 bottom-[0.08em] z-0 h-[0.3em] bg-sky-200" />
            </span>
          </h1>

          <p className="mx-auto mt-6 max-w-xl text-pretty text-lg leading-relaxed text-navy-900/70 lg:mx-0">
            Mach den Versicherungs-Check und sieh in 2 Minuten, wo dir Schutz fehlt und was du
            vielleicht doppelt bezahlst. Danach schauen wir deine Policen mit dir an: kostenlos, bei
            dir zu Hause, in Dübendorf oder per Video.
          </p>

          <HeroFakten className="hidden lg:block" />
        </div>

        <div id="rechner" className="scroll-mt-24">
          <div className="relative rounded-[32px] border border-mist-200 bg-white p-6 shadow-2xl shadow-navy-900/10 sm:p-8">
            <div className="mb-6 flex items-center justify-between gap-4">
              <div>
                <p className="font-display text-2xl font-semibold text-navy-900">Versicherungs-Check</p>
                <p className="mt-0.5 text-sm text-navy-900/55">Lücken und Doppelungen in 2 Minuten</p>
              </div>
              <ServiceIllustration id="versicherungen" className="hidden h-14 w-[74px] shrink-0 sm:block" />
            </div>
            <VersicherungsCheck />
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
          "Policen-Check kostenlos und unverbindlich",
          "Wir kommen zu dir nach Hause",
          "Angebote verschiedener Versicherer im Vergleich",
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
          <dt className="mt-1 text-sm text-navy-900/60">kostet dich der Policen-Check</dt>
          <dd className="font-display text-3xl font-semibold text-navy-900">CHF 0</dd>
        </div>
        <div className="flex flex-col-reverse border-l-2 border-navy-900 pl-4">
          <dt className="mt-1 text-sm text-navy-900/60">Sparten für Privatpersonen</dt>
          <dd className="font-display text-3xl font-semibold text-navy-900">{SPARTEN.length}</dd>
        </div>
      </dl>
    </div>
  );
}

/* ------------------------------------------------------------------ */
const SPARTEN: { icon: Icon; titel: string; stufe: string; pflicht?: boolean; text: string; pruefen: string[] }[] = [
  {
    icon: IconSofa,
    titel: "Hausrat",
    stufe: "Empfohlen",
    text: "Deine Einrichtung bei Feuer, Wasser, Einbruch, Glasbruch und Elementarschäden.",
    pruefen: ["Versicherungssumme", "Diebstahl auswärts", "Grobfahrlässigkeit"],
  },
  {
    icon: IconUsers,
    titel: "Privathaftpflicht",
    stufe: "Empfohlen",
    text: "Schäden, die du oder deine Familie anderen zufügen, auch an der Mietwohnung.",
    pruefen: ["Deckungssumme", "Mieterschäden", "Fremde Autos lenken"],
  },
  {
    icon: IconCar,
    titel: "Auto und Motorrad",
    stufe: "Pflicht",
    pflicht: true,
    text: "Die Haftpflicht deckt Schäden an Dritten. Teil- und Vollkasko decken dein eigenes Fahrzeug.",
    pruefen: ["Kasko passend zum Fahrzeug", "Parkschaden", "Bonusschutz"],
  },
  {
    icon: IconScale,
    titel: "Rechtsschutz",
    stufe: "Freiwillig",
    text: "Anwalts- und Gerichtskosten bei Streit mit Vermieter, Arbeitgeber oder nach einem Unfall.",
    pruefen: ["Privat und Verkehr", "Versicherungssumme", "Wartefristen"],
  },
  {
    icon: IconPlane,
    titel: "Reise",
    stufe: "Freiwillig",
    text: "Annullationskosten, Hilfe und Rücktransport im Ausland.",
    pruefen: ["Doppelt mit Kreditkarte", "Doppelt mit Krankenkasse", "Deckung für die Familie"],
  },
  {
    icon: IconHouse,
    titel: "Gebäude",
    stufe: "Meist Pflicht",
    pflicht: true,
    text: "Dein Haus bei Feuer und Elementarschäden, ergänzt um Wasser, Glas und Haftpflicht als Eigentümer.",
    pruefen: ["Versicherungswert", "Gebäudewasser", "Eigentümerhaftpflicht"],
  },
  {
    icon: IconPaw,
    titel: "Tiere",
    stufe: "Freiwillig",
    text: "Tierarztkosten für Hund und Katze, zum Beispiel nach einem Unfall oder bei einer Operation.",
    pruefen: ["Selbstbehalt", "Wartefristen", "Höchstalter beim Abschluss"],
  },
];

function Sparten() {
  return (
    <section id="sparten" aria-labelledby="sparten-title" className="scroll-mt-20 py-20 lg:py-24">
      <div className="mx-auto max-w-7xl px-5 min-[380px]:px-6 sm:px-6 lg:px-8">
        <SectionHeading
          id="sparten-title"
          eyebrow="Sparten"
          title="Sieben Versicherungen, ein Termin."
          lead="Wir prüfen deine bestehenden Policen und holen bei Bedarf Offerten verschiedener Versicherer ein. Für Mieter, Eigentümer und Familien."
        />
        <ul className="mt-12 grid grid-cols-[minmax(0,1fr)] gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {SPARTEN.map((s) => (
            <li key={s.titel} className="flex flex-col rounded-3xl border border-mist-200 bg-white p-6">
              <div className="flex items-start justify-between gap-3">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-sky-100 text-navy-900">
                  <s.icon className="h-6 w-6" />
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    s.pflicht ? "bg-navy-900 text-white" : "bg-mist-100 text-navy-900/70"
                  }`}
                >
                  {s.stufe}
                </span>
              </div>
              <h3 className="mt-4 font-display text-lg font-semibold text-navy-900">{s.titel}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-navy-900/65">{s.text}</p>
              <p className="mt-5 text-xs font-semibold uppercase tracking-[0.12em] text-navy-900/45">Das prüfen wir</p>
              <ul className="mt-2 grid gap-1.5 text-sm text-navy-900/75">
                {s.pruefen.map((t) => (
                  <li key={t} className="flex items-center gap-2">
                    <IconCheck className="h-4 w-4 shrink-0 text-navy-900" />
                    {t}
                  </li>
                ))}
              </ul>
            </li>
          ))}
          <li className="relative flex flex-col justify-between overflow-hidden rounded-3xl bg-navy-900 p-6 text-white">
            <FMark className="pointer-events-none absolute -bottom-10 -right-8 h-44 w-auto text-mist-300/[0.07]" />
            <div className="relative">
              <h3 className="font-display text-xl font-semibold">Alles in einem Termin</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-white/70">
                Wir schauen alle Policen zusammen an. Für dich kostenlos.
              </p>
            </div>
            <a
              href="#rechner"
              className="relative mt-6 inline-flex h-12 items-center justify-center gap-2 rounded-full bg-white px-5 text-sm font-semibold text-navy-900 transition hover:bg-sky-100"
            >
              Check starten
              <IconArrowRight className="h-4 w-4" />
            </a>
          </li>
        </ul>

        <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div className="rounded-3xl bg-sky-50 p-6">
            <p className="font-semibold text-navy-900">Warum ist der Policen-Check kostenlos?</p>
            <p className="mt-2 text-[15px] leading-relaxed text-navy-900/70">
              Schliesst du über uns eine Versicherung ab, zahlt uns die Versicherungsgesellschaft
              eine Entschädigung (Courtage). Für den Check selbst bezahlst du nichts. Über die
              Entschädigung informieren wir dich transparent.
            </p>
          </div>
          <div className="rounded-3xl border border-mist-200 p-6">
            <p className="font-semibold text-navy-900">Du hast eine Firma?</p>
            <p className="mt-2 text-[15px] leading-relaxed text-navy-900/65">
              Betriebs- und Sachversicherungen, BVG und Krankentaggeld für dein KMU besprechen wir
              separat mit dir.
            </p>
            <Link
              href="/kmu"
              className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-navy-900 underline underline-offset-2"
            >
              Zu den KMU-Lösungen
              <IconArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
const LUECKEN: { icon: Icon; titel: string; text: string }[] = [
  {
    icon: IconSofa,
    titel: "Hausrat zu tief versichert",
    text: "Nach Umzug, Heirat oder neuen Möbeln ist deine Einrichtung mehr wert, die Police bleibt gleich. Im Schadenfall kürzt die Versicherung dann anteilig.",
  },
  {
    icon: IconUsers,
    titel: "Haftpflicht mit tiefer Summe",
    text: "Bei Personenschäden entstehen schnell Kosten in Millionenhöhe. Wir empfehlen eine Deckung von mindestens CHF 5 Millionen.",
  },
  {
    icon: IconShield,
    titel: "Grobfahrlässigkeit nicht gedeckt",
    text: "Ohne diesen Zusatz darf die Versicherung kürzen, etwa wenn du eine Kerze unbeaufsichtigt brennen lässt. Der Zusatz kostet meist wenig.",
  },
  {
    icon: IconPin,
    titel: "Diebstahl unterwegs",
    text: "Wird dein Velo oder Handy auswärts gestohlen, zahlt die Hausratversicherung nur mit dem Zusatz «einfacher Diebstahl auswärts».",
  },
  {
    icon: IconPlane,
    titel: "Reiseschutz doppelt",
    text: "Kreditkarte, Reiseversicherung und Krankenkasse decken oft dasselbe. Wir zeigen dir, welche Deckung du wirklich brauchst.",
  },
  {
    icon: IconCar,
    titel: "Vollkasko fürs ältere Auto",
    text: "Bei einem älteren Auto lohnt sich die Vollkasko oft nicht mehr. Mit der Teilkasko zahlst du weniger Prämie.",
  },
  {
    icon: IconBike,
    titel: "Schnelles E-Bike",
    text: "E-Bikes bis 45 km/h brauchen ein gelbes Kontrollschild mit Vignette. Die Privathaftpflicht deckt sie nicht.",
  },
  {
    icon: IconRestart,
    titel: "Policen nie angepasst",
    text: "Auto verkauft, Kinder ausgezogen, zusammengezogen: Deine Policen passen sich nicht von selbst an.",
  },
];

function Luecken() {
  return (
    <section id="luecken" aria-labelledby="luecken-title" className="scroll-mt-20 bg-mist-50 py-20 lg:py-28">
      <div className="mx-auto max-w-7xl px-5 min-[380px]:px-6 sm:px-6 lg:px-8">
        <SectionHeading
          id="luecken-title"
          eyebrow="Ratgeber"
          title="Die häufigsten Lücken und Doppelungen."
          lead="Das finden wir beim Policen-Check am häufigsten. Prüfe selbst, ob etwas davon auf dich zutrifft."
        />
        <ul className="mt-12 grid grid-cols-[minmax(0,1fr)] gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {LUECKEN.map((k) => (
            <li key={k.titel} className="rounded-3xl border border-mist-200 bg-white p-6">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sky-100 text-navy-900">
                <k.icon className="h-5 w-5" />
              </span>
              <h3 className="mt-4 font-display text-lg font-semibold text-navy-900">{k.titel}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-navy-900/65">{k.text}</p>
            </li>
          ))}
        </ul>
        <a
          href="#rechner"
          className="mt-10 flex h-14 w-full items-center justify-center gap-2 sm:inline-flex sm:w-auto rounded-full bg-navy-900 px-7 font-semibold text-white transition hover:-translate-y-0.5 hover:bg-navy-800"
        >
          Meine Versicherungen prüfen
          <IconArrowRight className="h-5 w-5" />
        </a>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
function Ablauf() {
  const orte = [
    { icon: <IconPin className="h-6 w-6" />, titel: "Bei dir zu Hause", text: "Wir kommen zu dir, kostenlos. Deine Ordner bleiben, wo sie sind." },
    { icon: <IconHandshake className="h-6 w-6" />, titel: "Bei uns in Dübendorf", text: `${COMPANY.street}, ${COMPANY.zip} ${COMPANY.city}` },
    { icon: <IconVideo className="h-6 w-6" />, titel: "Digital per Video", text: "Policen am Bildschirm zeigen, ganz ohne Weg." },
  ];
  const schritte = [
    { titel: "Check machen", text: "In 2 Minuten siehst du mögliche Lücken. Du kannst uns auch direkt anrufen." },
    { titel: "Policen zeigen", text: "Beim Termin, auf Papier oder digital. Wir schauen jede Police mit dir an." },
    { titel: "Offerten vergleichen", text: "Wir holen Angebote verschiedener Versicherer ein und zeigen dir die Unterschiede." },
    { titel: "Du entscheidest", text: "Wechselst du, übernehmen wir den Antrag und die Kündigung der alten Police." },
  ];
  return (
    <section aria-labelledby="ablauf-title" className="relative overflow-hidden bg-navy-900 py-20 text-white lg:py-28">
      <FMark className="pointer-events-none absolute -bottom-24 -right-16 h-[520px] w-auto text-mist-300/[0.05]" />
      <div className="relative mx-auto max-w-7xl px-5 min-[380px]:px-6 sm:px-6 lg:px-8">
        <div className="text-center sm:text-left">
          <Eyebrow tone="light">So funktioniert&apos;s</Eyebrow>
          <h2 id="ablauf-title" className="mx-auto mt-4 max-w-3xl text-balance font-display sm:mx-0 text-[34px] font-semibold leading-[1.08] tracking-tight sm:text-5xl">
            Persönlich statt Kleingedrucktes. Wir kommen zu dir nach Hause.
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
type Ton = "pflicht" | "teils" | "frei";
const PFLICHT: { titel: string; status: string; ton: Ton; wer: string; info: React.ReactNode }[] = [
  {
    titel: "Krankengrundversicherung",
    status: "Pflicht",
    ton: "pflicht",
    wer: "Alle mit Wohnsitz in der Schweiz",
    info: (
      <>
        Leistungen überall gleich, Prämien sehr unterschiedlich.{" "}
        <Link href="/krankenkasse" className="font-semibold text-navy-900 underline underline-offset-2">
          Prämien vergleichen
        </Link>
      </>
    ),
  },
  {
    titel: "Unfallversicherung",
    status: "Pflicht für Angestellte",
    ton: "pflicht",
    wer: "Über den Arbeitgeber",
    info: "Ab 8 Stunden pro Woche auch Freizeitunfälle. Ohne Anstellung deckt die Krankenkasse den Unfall.",
  },
  {
    titel: "Motorfahrzeughaftpflicht",
    status: "Pflicht",
    ton: "pflicht",
    wer: "Halter von Auto, Motorrad, Roller und schnellem E-Bike",
    info: "Teil- und Vollkasko sind freiwillig.",
  },
  {
    titel: "Gebäudeversicherung",
    status: "In 22 Kantonen Pflicht",
    ton: "pflicht",
    wer: "Eigentümer",
    info: "In 19 Kantonen bei der kantonalen Gebäudeversicherung, in Uri, Schwyz und Obwalden bei einer Versicherung deiner Wahl. Freiwillig in Genf, Tessin, Wallis und Appenzell Innerrhoden (ausser Bezirk Oberegg).",
  },
  {
    titel: "Hausrat",
    status: "In 4 Kantonen Pflicht",
    ton: "teils",
    wer: "Alle Haushalte",
    info: "Feuer- und Elementarschäden sind in Nidwalden, Freiburg, Waadt und Jura obligatorisch versichert.",
  },
  {
    titel: "Haftpflicht für Hunde",
    status: "In vielen Kantonen Pflicht",
    ton: "teils",
    wer: "Hundehalter",
    info: "Meist in der Privathaftpflicht eingeschlossen.",
  },
  {
    titel: "Privathaftpflicht",
    status: "Freiwillig",
    ton: "frei",
    wer: "Alle",
    info: "Dringend empfohlen, von Vermietern oft verlangt.",
  },
  {
    titel: "Rechtsschutz, Reise, Tiere",
    status: "Freiwillig",
    ton: "frei",
    wer: "Je nach Lebenssituation",
    info: "Wir prüfen, ob sie sich für dich lohnen.",
  },
];

const TON_STIL: Record<Ton, string> = {
  pflicht: "bg-navy-900 text-white",
  teils: "bg-sky-100 text-navy-900",
  frei: "bg-mist-100 text-navy-900/70",
};

function Pflicht() {
  return (
    <section id="pflicht" aria-labelledby="pflicht-title" className="scroll-mt-20 py-20 lg:py-28">
      <div className="mx-auto max-w-7xl px-5 min-[380px]:px-6 sm:px-6 lg:px-8">
        <SectionHeading
          id="pflicht-title"
          eyebrow="Übersicht"
          title="Welche Versicherungen sind in der Schweiz Pflicht?"
          lead="Für Privatpersonen. Je nach Kanton gelten andere Regeln, der Versicherungs-Check berücksichtigt deinen Wohnort."
        />

        {/* Desktop: Tabelle */}
        <div className="mt-12 hidden overflow-hidden rounded-3xl border border-mist-200 bg-white lg:block">
          <table className="w-full table-fixed text-left text-[15px]">
            <caption className="sr-only">Obligatorische und freiwillige Versicherungen für Privatpersonen</caption>
            <thead className="bg-mist-50 text-sm text-navy-900/60">
              <tr>
                <th scope="col" className="w-[24%] p-5 font-semibold">Versicherung</th>
                <th scope="col" className="w-[20%] p-5 font-semibold">Pflicht?</th>
                <th scope="col" className="w-[22%] p-5 font-semibold">Gilt für</th>
                <th scope="col" className="p-5 font-semibold">Gut zu wissen</th>
              </tr>
            </thead>
            <tbody>
              {PFLICHT.map((z) => (
                <tr key={z.titel} className="border-t border-mist-200 align-top">
                  <th scope="row" className="p-5 font-semibold text-navy-900">
                    {z.titel}
                  </th>
                  <td className="p-5">
                    <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${TON_STIL[z.ton]}`}>{z.status}</span>
                  </td>
                  <td className="p-5 text-navy-900/70">{z.wer}</td>
                  <td className="p-5 text-navy-900/70">{z.info}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Mobile und Tablet: Karten */}
        <ul className="mt-10 grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2 lg:hidden">
          {PFLICHT.map((z) => (
            <li key={z.titel} className="rounded-3xl border border-mist-200 bg-white p-5">
              <h3 className="font-display text-lg font-semibold text-navy-900">{z.titel}</h3>
              <span className={`mt-2 inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${TON_STIL[z.ton]}`}>{z.status}</span>
              <dl className="mt-3 grid gap-2 text-[15px]">
                <div className="border-t border-mist-200 pt-2">
                  <dt className="text-sm text-navy-900/50">Gilt für</dt>
                  <dd className="text-navy-900/80">{z.wer}</dd>
                </div>
                <div className="border-t border-mist-200 pt-2">
                  <dt className="text-sm text-navy-900/50">Gut zu wissen</dt>
                  <dd className="text-navy-900/80">{z.info}</dd>
                </div>
              </dl>
            </li>
          ))}
        </ul>
        <p className="mt-5 text-sm text-navy-900/55">
          Allgemeine Übersicht, Stand 2026. Massgebend sind die Gesetze deines Kantons und die
          Bedingungen deiner Versicherung.
        </p>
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
          <SectionHeading id="faq-title" eyebrow="Häufige Fragen" title="Häufige Fragen zu Versicherungen." />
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
          <p className="font-display text-3xl font-semibold sm:text-4xl">Gut versichert, nichts doppelt bezahlt.</p>
          <p className="mt-2 max-w-xl text-white/70">
            Der Policen-Check ist kostenlos, auf Wunsch bei dir zu Hause. Starte den
            Versicherungs-Check oder ruf uns direkt an.
          </p>
        </div>
        <div className="relative mt-6 flex shrink-0 flex-col gap-3 whitespace-nowrap sm:flex-row lg:mt-0">
          <a
            href="#rechner"
            className="inline-flex h-14 items-center justify-center gap-2 rounded-full bg-white px-7 font-semibold text-navy-900 transition hover:bg-sky-100"
          >
            <IconShield className="h-5 w-5" />
            Versicherungs-Check starten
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

/* ------------------------------------------------------------------ */
function Rechtliches() {
  return (
    <section aria-label="Rechtliche Hinweise" className="px-5 min-[380px]:px-6 pb-20 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl border-t border-mist-200 pt-6 text-xs leading-relaxed text-navy-900/50">
        <p>
          Die Informationen auf dieser Seite sind allgemein und ohne Gewähr. Sie ersetzen keine
          Beratung im Einzelfall. Massgebend sind die Gesetze deines Kantons und die Bedingungen der
          jeweiligen Versicherung. Der Policen-Check ist für dich kostenlos. Schliesst du über uns
          eine Versicherung ab, werden wir von der Versicherungsgesellschaft entschädigt (Courtage).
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
