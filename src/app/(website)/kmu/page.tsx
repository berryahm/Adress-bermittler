import type { Metadata } from "next";
import Link from "next/link";
import {
  IconArrowRight,
  IconCheck,
  IconChevronDown,
  IconDocCheck,
  IconHandshake,
  IconLayers,
  IconPhone,
  IconPin,
  IconShield,
  IconSpark,
  IconUsers,
  IconVideo,
} from "@/components/website/Icons";
import { ServiceIllustration } from "@/components/website/Illustrations";
import { KmuCheck } from "@/components/website/KmuCheck";
import { FMark } from "@/components/website/Logo";
import { Eyebrow, SectionHeading } from "@/components/website/Section";
import { COMPANY } from "@/lib/constants";
import { kmuFaq, type Faq as FaqEintrag } from "@/lib/faq";
import { BRANCHEN, BVG_GRENZEN, bvgFuer, LEISTUNGEN, type Thema } from "@/lib/kmu";
import { schweizerJahr } from "@/lib/saeule3a";
import { HOME_PATH, PHONE_HREF, SITE_URL } from "@/lib/site";
import { JsonLd, serviceJsonLd } from "@/lib/structured-data";

/** BVG-Grenzwerte wechseln am 1. Januar, deshalb stündlich neu rechnen. */
export const revalidate = 3600;

const PAGE_URL = `${SITE_URL}/kmu`;
const DESCRIPTION =
  "Versicherungen und Vorsorge für KMU: Betriebsversicherungen, BVG, UVG, Krankentaggeld, Geschäftsabsicherung und Firmengründung. Kostenlose Erstanalyse, auch bei dir im Betrieb.";

const fmt = (n: number) => new Intl.NumberFormat("de-CH", { maximumFractionDigits: 0 }).format(n).replace(/’/g, "'");
const chf = (n: number) => `CHF ${fmt(n)}`;

export const metadata: Metadata = {
  title: { absolute: "KMU-Versicherungen, BVG und Firmengründung | Finsion" },
  description: DESCRIPTION,
  alternates: { canonical: PAGE_URL },
  openGraph: {
    title: "KMU-Versicherungen, BVG und Firmengründung | Finsion",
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
const ICONS: Record<Thema, Icon> = {
  betrieb: IconShield,
  bvg: IconUsers,
  absicherung: IconHandshake,
  analyse: IconDocCheck,
  startup: IconSpark,
  gruendung: IconLayers,
};

export default function KmuPage() {
  const jahr = schweizerJahr();
  const faq = kmuFaq(jahr);
  return (
    <>
      <JsonLd
        data={serviceJsonLd({
          pageUrl: PAGE_URL,
          name: "Versicherungen und Vorsorge für KMU",
          description: DESCRIPTION,
          serviceType: "Versicherungs- und Vorsorgeberatung für Unternehmen",
          breadcrumb: "KMU",
          faq,
        })}
      />
      <Hero />
      <Leistungen />
      <Pflichten jahr={jahr} />
      <Branchen />
      <Ablauf />
      <Faq faq={faq} />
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
            / <span className="text-navy-900">KMU</span>
          </nav>

          <h1 className="mt-6 text-balance font-display text-[40px] font-semibold leading-[1.04] tracking-tight text-navy-900 sm:text-6xl">
            Versicherungen und Vorsorge für dein KMU aus{" "}
            <span className="relative inline-block">
              <span className="relative z-10">einer Hand.</span>
              <span aria-hidden className="slant absolute -inset-x-1 bottom-[0.08em] z-0 h-[0.3em] bg-sky-200" />
            </span>
          </h1>

          <p className="mx-auto mt-6 max-w-xl text-pretty text-lg leading-relaxed text-navy-900/70 lg:mx-0">
            Gründen, absichern, vorsorgen: Mach den KMU-Check und sieh in 2 Minuten, was für dein
            Unternehmen Pflicht ist und wo Lücken sind. Die Erstanalyse ist kostenlos, wir kommen auch
            zu dir in den Betrieb.
          </p>

          <HeroFakten className="hidden lg:block" />
        </div>

        <div id="rechner" className="scroll-mt-24">
          <div className="relative rounded-[32px] border border-mist-200 bg-white p-6 shadow-2xl shadow-navy-900/10 sm:p-8">
            <div className="mb-6 flex items-center justify-between gap-4">
              <div>
                <p className="font-display text-2xl font-semibold text-navy-900">KMU-Check</p>
                <p className="mt-0.5 text-sm text-navy-900/55">Pflichten und Lücken in 2 Minuten</p>
              </div>
              <ServiceIllustration id="kmu" className="hidden h-14 w-[74px] shrink-0 sm:block" />
            </div>
            <KmuCheck />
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
          "Kostenlose Erstanalyse, auch bei dir im Betrieb",
          "Vom Start-up bis zum etablierten KMU",
          "Über 50 Pensionskassen im Vergleich",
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
        {[
          ["15+", "Jahre Erfahrung im Team"],
          ["93 %", "würden uns weiterempfehlen"],
          ["50+", "Pensionskassen im Vergleich"],
          [String(Object.keys(BRANCHEN).length), "Branchen mit eigenen Lösungen"],
        ].map(([zahl, text]) => (
          <div key={text} className="flex flex-col-reverse border-l-2 border-navy-900 pl-4">
            <dt className="mt-1 text-sm text-navy-900/60">{text}</dt>
            <dd className="font-display text-3xl font-semibold text-navy-900">{zahl}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/* ------------------------------------------------------------------ */
function Leistungen() {
  return (
    <section id="leistungen" aria-labelledby="leistungen-title" className="scroll-mt-20 py-20 lg:py-24">
      <div className="mx-auto max-w-7xl px-5 min-[380px]:px-6 sm:px-6 lg:px-8">
        <SectionHeading
          id="leistungen-title"
          eyebrow="Unsere KMU-Leistungen"
          title="Gründen. Absichern. Vorsorgen. Beraten."
          lead="Lösungen für jede Unternehmensgrösse und Branche, vom Start-up bis zum etablierten KMU, mit über 15 Jahren Erfahrung im Team."
        />
        <ul className="mt-12 grid grid-cols-[minmax(0,1fr)] gap-5 md:grid-cols-2 lg:grid-cols-3">
          {LEISTUNGEN.map((l) => {
            const Icon = ICONS[l.id];
            return (
              <li key={l.id} className="flex flex-col rounded-3xl border border-mist-200 bg-white p-7">
                <div className="flex items-start justify-between gap-3">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-sky-100 text-navy-900">
                    <Icon className="h-6 w-6" />
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      l.kostenpflichtig ? "bg-mist-100 text-navy-900/70" : "bg-navy-900 text-white"
                    }`}
                  >
                    {l.kostenpflichtig ? "Preis individuell" : "Beratung kostenlos"}
                  </span>
                </div>
                <h3 className="mt-4 font-display text-xl font-semibold text-navy-900">{l.titel}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-navy-900/65">{l.text}</p>
                <ul className="mt-5 grid gap-2 text-[15px] text-navy-900/80">
                  {l.punkte.map((p) => (
                    <li key={p} className="flex items-start gap-2.5">
                      <IconCheck className="mt-0.5 h-4 w-4 shrink-0 text-navy-900" />
                      {p}
                    </li>
                  ))}
                </ul>
              </li>
            );
          })}
        </ul>
        <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div className="rounded-3xl bg-sky-50 p-6">
            <p className="font-semibold text-navy-900">Warum ist die Beratung kostenlos?</p>
            <p className="mt-2 text-[15px] leading-relaxed text-navy-900/70">
              Kommt über uns ein Vertrag zustande, werden wir vom Versicherer oder von der
              Pensionskasse entschädigt (Courtage). Für Analyse und Beratung bezahlst du nichts. Über
              die Entschädigung informieren wir dich transparent.
            </p>
          </div>
          <div className="rounded-3xl border border-mist-200 p-6">
            <p className="font-semibold text-navy-900">Firmengründung</p>
            <p className="mt-2 text-[15px] leading-relaxed text-navy-900/65">
              Businessplan, Finanzplanung und steuerliche Erstberatung sind kostenpflichtig. Den Preis
              legen wir individuell fest und besprechen ihn mit dir, bevor wir starten.
            </p>
            <a href="#rechner" className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-navy-900 underline underline-offset-2">
              Gründung anfragen
              <IconArrowRight className="h-4 w-4" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
type Ton = "pflicht" | "teils" | "frei";
const TON_STIL: Record<Ton, string> = {
  pflicht: "bg-navy-900 text-white",
  teils: "bg-sky-100 text-navy-900",
  frei: "bg-mist-100 text-navy-900/70",
};

function Pflichten({ jahr }: { jahr: number }) {
  const bvg = bvgFuer(jahr);
  const naechstes = BVG_GRENZEN[bvg.jahr + 1];
  const zeilen: { titel: string; status: string; ton: Ton; wer: string; info: string }[] = [
    {
      titel: "AHV, IV, EO, ALV und Familienzulagen",
      status: "Pflicht",
      ton: "pflicht",
      wer: "Alle Arbeitgeber und Selbständigen",
      info: "Anmeldung bei der AHV-Ausgleichskasse. Wir zeigen dir, was es dafür braucht.",
    },
    {
      titel: "Unfallversicherung UVG",
      status: "Pflicht",
      ton: "pflicht",
      wer: "Alle Angestellten",
      info: "Berufsunfälle, ab 8 Stunden pro Woche auch Freizeitunfälle. Je nach Branche bei der Suva oder einem privaten Versicherer.",
    },
    {
      titel: "Pensionskasse BVG",
      status: "Pflicht",
      ton: "pflicht",
      wer: `Mitarbeitende ab einem Jahreslohn über ${chf(bvg.eintritt)}`,
      info: `Grenzwert ${bvg.jahr}${naechstes ? `, ab ${bvg.jahr + 1} über ${chf(naechstes.eintritt)}` : ""}. Für Selbständige ohne Angestellte freiwillig.`,
    },
    {
      titel: "Krankentaggeld KTG",
      status: "Oft per GAV Pflicht",
      ton: "teils",
      wer: "Angestellte",
      info: "Sonst gilt die Lohnfortzahlung nach Obligationenrecht. Die KTG nimmt deinem Unternehmen dieses Risiko ab.",
    },
    {
      titel: "Motorfahrzeughaftpflicht",
      status: "Pflicht",
      ton: "pflicht",
      wer: "Firmenfahrzeuge",
      info: "Teil- und Vollkasko sind freiwillig.",
    },
    {
      titel: "Gebäudeversicherung",
      status: "In 22 Kantonen Pflicht",
      ton: "pflicht",
      wer: "Eigene Geschäftsliegenschaften",
      info: "Meist bei der kantonalen Gebäudeversicherung.",
    },
    {
      titel: "Berufshaftpflicht",
      status: "Für manche Berufe Pflicht",
      ton: "teils",
      wer: "Zum Beispiel Gesundheitsberufe",
      info: "Sonst freiwillig, aber für Beratung und Dienstleistungen dringend empfohlen.",
    },
    {
      titel: "Betriebshaftpflicht, Sach, Cyber, Rechtsschutz",
      status: "Freiwillig",
      ton: "frei",
      wer: "Alle Unternehmen",
      info: "Wir prüfen mit dir, was dein Unternehmen wirklich braucht.",
    },
  ];
  return (
    <section id="pflichten" aria-labelledby="pflichten-title" className="scroll-mt-20 bg-mist-50 py-20 lg:py-28">
      <div className="mx-auto max-w-7xl px-5 min-[380px]:px-6 sm:px-6 lg:px-8">
        <SectionHeading
          id="pflichten-title"
          eyebrow="Übersicht"
          title="Welche Versicherungen sind für Arbeitgeber Pflicht?"
          lead="Was du als Unternehmen in der Schweiz abschliessen musst und was freiwillig ist."
        />

        <div className="mt-12 hidden overflow-hidden rounded-3xl border border-mist-200 bg-white lg:block">
          <table className="w-full table-fixed text-left text-[15px]">
            <caption className="sr-only">Pflichtversicherungen und freiwillige Versicherungen für Unternehmen</caption>
            <thead className="bg-mist-50 text-sm text-navy-900/60">
              <tr>
                <th scope="col" className="w-[26%] p-5 font-semibold">Versicherung</th>
                <th scope="col" className="w-[20%] p-5 font-semibold">Pflicht?</th>
                <th scope="col" className="w-[22%] p-5 font-semibold">Gilt für</th>
                <th scope="col" className="p-5 font-semibold">Gut zu wissen</th>
              </tr>
            </thead>
            <tbody>
              {zeilen.map((z) => (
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

        <ul className="mt-10 grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2 lg:hidden">
          {zeilen.map((z) => (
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
          Allgemeine Übersicht. Massgebend sind die Gesetze, dein Gesamtarbeitsvertrag und die
          Bedingungen der Versicherer.
        </p>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
function Branchen() {
  return (
    <section id="branchen" aria-labelledby="branchen-title" className="scroll-mt-20 py-20 lg:py-28">
      <div className="mx-auto max-w-7xl px-5 min-[380px]:px-6 sm:px-6 lg:px-8">
        <SectionHeading
          id="branchen-title"
          eyebrow="Branchenerfahrung"
          title="Wir kennen die Risiken deiner Branche."
          lead="Jede Branche braucht andere Versicherungen. Diese Spezialdeckungen prüfen wir zusätzlich zum Grundschutz."
        />
        <ul className="mt-12 grid grid-cols-[minmax(0,1fr)] gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {Object.values(BRANCHEN).map((b) => (
            <li key={b.titel} className="rounded-3xl border border-mist-200 bg-white p-6">
              <h3 className="font-display text-lg font-semibold text-navy-900">{b.titel}</h3>
              <ul className="mt-4 grid gap-2 text-[15px] text-navy-900/75">
                {b.punkte.map((p) => (
                  <li key={p} className="flex items-start gap-2.5">
                    <IconCheck className="mt-0.5 h-4 w-4 shrink-0 text-navy-900" />
                    {p}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
        <a
          href="#rechner"
          className="mt-10 flex h-14 w-full items-center justify-center gap-2 sm:inline-flex sm:w-auto rounded-full bg-navy-900 px-7 font-semibold text-white transition hover:-translate-y-0.5 hover:bg-navy-800"
        >
          KMU-Check für meine Branche
          <IconArrowRight className="h-5 w-5" />
        </a>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
function Ablauf() {
  const orte = [
    { icon: <IconPin className="h-6 w-6" />, titel: "Bei dir im Betrieb", text: "Wir kommen zu dir, kostenlos. So sehen wir dein Unternehmen vor Ort." },
    { icon: <IconHandshake className="h-6 w-6" />, titel: "Bei uns in Dübendorf", text: `${COMPANY.street}, ${COMPANY.zip} ${COMPANY.city}` },
    { icon: <IconVideo className="h-6 w-6" />, titel: "Digital per Video", text: "Policen und Unterlagen am Bildschirm anschauen." },
  ];
  const schritte = [
    { titel: "Kostenlose Erstanalyse", text: "Wir schauen deine Versicherungen und die Vorsorge an und zeigen dir Lücken und Doppelungen." },
    { titel: "Individuelles Konzept", text: "Du erhältst ein Konzept mit klaren Empfehlungen und transparenten Kosten. Dafür holen wir Offerten ein." },
    { titel: "Umsetzung und Betreuung", text: "Wir setzen alles um und bleiben dein Ansprechpartner, mit jährlichem Review und Anpassungen." },
  ];
  return (
    <section aria-labelledby="ablauf-title" className="relative overflow-hidden bg-navy-900 py-20 text-white lg:py-28">
      <FMark className="pointer-events-none absolute -bottom-24 -right-16 h-[520px] w-auto text-mist-300/[0.05]" />
      <div className="relative mx-auto max-w-7xl px-5 min-[380px]:px-6 sm:px-6 lg:px-8">
        <div className="text-center sm:text-left">
          <Eyebrow tone="light">Unser Prozess</Eyebrow>
          <h2 id="ablauf-title" className="mx-auto mt-4 max-w-3xl text-balance font-display sm:mx-0 text-[34px] font-semibold leading-[1.08] tracking-tight sm:text-5xl">
            So starten wir mit deinem KMU.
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
        <ol className="mt-12 grid gap-6 md:grid-cols-3">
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
function Faq({ faq }: { faq: FaqEintrag[] }) {
  return (
    <section id="faq" aria-labelledby="faq-title" className="scroll-mt-20 bg-mist-50 py-20 lg:py-28">
      <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)] gap-12 px-5 min-[380px]:px-6 sm:px-6 lg:grid-cols-[0.8fr_1.2fr] lg:px-8">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <SectionHeading id="faq-title" eyebrow="Häufige Fragen" title="Häufige Fragen für KMU." />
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
          <p className="font-display text-3xl font-semibold sm:text-4xl">Dein KMU in guten Händen.</p>
          <p className="mt-2 max-w-xl text-white/70">
            Die Erstanalyse ist kostenlos, auf Wunsch bei dir im Betrieb. Starte den KMU-Check oder ruf
            uns direkt an.
          </p>
        </div>
        <div className="relative mt-6 flex shrink-0 flex-col gap-3 whitespace-nowrap sm:flex-row lg:mt-0">
          <a
            href="#rechner"
            className="inline-flex h-14 items-center justify-center gap-2 rounded-full bg-white px-7 font-semibold text-navy-900 transition hover:bg-sky-100"
          >
            <IconShield className="h-5 w-5" />
            KMU-Check starten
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
          Beratung im Einzelfall. Analyse und Beratung zu Versicherungen und Vorsorge sind kostenlos.
          Kommt über uns ein Vertrag zustande, werden wir vom Versicherer oder von der Pensionskasse
          entschädigt (Courtage). Die Begleitung bei der Firmengründung ist kostenpflichtig, der Preis
          wird individuell vereinbart.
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
