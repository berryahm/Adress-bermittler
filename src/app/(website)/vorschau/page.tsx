import type { Metadata } from "next";
import Link from "next/link";
import { CallbackForm } from "@/components/website/CallbackForm";
import { DeadlineRadar } from "@/components/website/DeadlineRadar";
import { FinanzCheck } from "@/components/website/FinanzCheck";
import { FristBadge } from "@/components/website/FristBadge";
import {
  IconArrowRight,
  IconChat,
  IconCheck,
  IconChevronDown,
  IconCompare,
  IconDocCheck,
  IconEye,
  IconHandshake,
  IconLayers,
  IconMail,
  IconPhone,
  IconPin,
  IconShield,
  IconUser,
  IconVideo,
} from "@/components/website/Icons";
import {
  ConsultScene,
  HeroScene,
  ServiceIllustration,
} from "@/components/website/Illustrations";
import { FMark } from "@/components/website/Logo";
import { Eyebrow, SectionHeading } from "@/components/website/Section";
import { Saeule3aRechner } from "@/components/website/Saeule3aRechner";
import { SloganAnimation } from "@/components/website/SloganAnimation";
import { COMPANY } from "@/lib/constants";
import { HOME_FAQ } from "@/lib/faq";
import { HYPO } from "@/lib/hypothek";
import { PRAEMIEN_JAHR } from "@/lib/praemien";
import { limitsFuer, schweizerJahr } from "@/lib/saeule3a";
import { PREISE } from "@/lib/steuern";
import {
  HOME_PATH,
  MAIL_HREF,
  MAPS_HREF,
  PHONE_HREF,
  SERVICES,
  SITE_URL,
  type ServiceId,
} from "@/lib/site";
import { homeJsonLd, JsonLd } from "@/lib/structured-data";

/** Jahresabhängige Werte (3a-Höchstbetrag) stündlich neu rechnen. */
export const revalidate = 3600;

const TITLE = "Unabhängige Versicherungs- & Finanzberatung in Zürich | Finsion";
const DESCRIPTION =
  "Krankenkasse, Versicherungen, Säule 3a, Hypothek & Steuern: Finsion vergleicht unabhängig und berät dich persönlich in Dübendorf. Erstgespräch kostenlos.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: `${SITE_URL}/` },
  openGraph: {
    title: "Klarheit für deine Finanzen | Finsion",
    description: DESCRIPTION,
    url: `${SITE_URL}/`,
    siteName: "Finsion",
    locale: "de_CH",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Klarheit für deine Finanzen | Finsion",
    description: DESCRIPTION,
  },
  // Vorschau-Route: nicht indexieren. Beim Go-live (Seite nach "/") entfernen.
  robots: { index: false, follow: false },
};

export default function HomePage() {
  return (
    <>
      <JsonLd data={homeJsonLd({ faq: HOME_FAQ, pageUrl: `${SITE_URL}/` })} />
      <Hero />
      <Deadlines />
      <Services />
      <CheckSection />
      <PillarSection />
      <Process />
      <WhyFinsion />
      <FaqSection />
      <Contact />
    </>
  );
}

/* ------------------------------------------------------------------ */

/* ------------------------------------------------------------------ */
/* Hero                                                                */
/* ------------------------------------------------------------------ */
function Hero() {
  const jahr = schweizerJahr();
  const richtzins = `${(HYPO.richtzins.fest * 100).toFixed(1)}\u00a0%`;
  const kacheln: { id: ServiceId; href: string; titel: string; hook: React.ReactNode }[] = [
    { id: "krankenkasse", href: "/krankenkasse#rechner", titel: "Krankenkasse", hook: <>Prämien <Zahl>{PRAEMIEN_JAHR}</Zahl> vergleichen</> },
    { id: "versicherungen", href: "/versicherungen#rechner", titel: "Versicherungen", hook: <>Lücken finden in <Zahl>2 Min.</Zahl></> },
    { id: "vorsorge", href: "/vorsorge#rechner", titel: "Säule 3a", hook: <>Bis <Zahl>CHF {fmtChf(limitsFuer(jahr).max)}</Zahl> abziehen</> },
    { id: "hypothek", href: "/hypothek#rechner", titel: "Hypothek", hook: <>Festhypothek ab <Zahl>{richtzins}</Zahl></> },
    { id: "steuern", href: "/steuererklaerung#rechner", titel: "Steuern", hook: <>Erklärung ab <Zahl>CHF {PREISE.ausbildung}</Zahl></> },
    { id: "kmu", href: "/kmu#rechner", titel: "KMU", hook: <><Zahl>50+</Zahl> Pensionskassen im Vergleich</> },
  ];
  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-sky-50 via-white to-white">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 [background-image:radial-gradient(var(--color-mist-300)_1px,transparent_1px)] [background-size:22px_22px] [mask-image:radial-gradient(ellipse_70%_60%_at_70%_30%,black,transparent)] opacity-70"
      />
      <div className="relative mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)] items-center gap-10 px-5 min-[380px]:px-6 pb-10 pt-10 sm:px-6 sm:pt-14 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] md:gap-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-8 lg:px-8 lg:pb-12 lg:pt-14">
        <div className="text-center md:text-left">
          <FristBadge />

          <h1 className="mt-7 text-navy-900">
            <span className="sr-only">Deine Finanzen. Deine Vision. Finsion.</span>
            <SloganAnimation ausrichtung="mitte" className="mx-auto block h-auto w-full max-w-[640px] md:hidden" />
            <SloganAnimation className="hidden h-auto w-full max-w-[640px] md:block" />
          </h1>

          <p className="mx-auto mt-6 max-w-xl text-pretty text-lg leading-relaxed text-navy-900/70 sm:text-xl md:mx-0">
            Krankenkasse, Versicherungen, Vorsorge, Hypothek, Steuern und KMU: Wir vergleichen
            Angebote für dich, erklären alles ohne Fachchinesisch und erledigen den Papierkram.
            Persönlich bei dir zu Hause, in Dübendorf oder per Video.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center md:flex-col md:justify-start lg:flex-row">
            <Link
              href={`${HOME_PATH}#kontakt`}
              className="inline-flex h-14 items-center justify-center gap-2 rounded-full bg-navy-900 px-7 text-base font-semibold text-white shadow-xl shadow-navy-900/20 transition hover:-translate-y-0.5 hover:bg-navy-800"
            >
              Kostenloses Erstgespräch
              <IconArrowRight className="h-5 w-5" />
            </Link>
            <Link
              href={`${HOME_PATH}#finanz-check`}
              className="inline-flex h-14 items-center justify-center gap-2 rounded-full border border-mist-300 bg-white px-7 text-base font-semibold text-navy-900 transition hover:border-navy-900"
            >
              60-Sekunden-Check starten
            </Link>
          </div>

          <ul className="mx-auto mt-8 grid w-fit gap-2.5 text-left text-[15px] text-navy-900/75 sm:grid-cols-2 md:mx-0 md:w-auto">
            {[
              "Erstgespräch kostenlos & unverbindlich",
              "Ungebunden und keiner Bank verpflichtet",
              "Wir kommen zu dir nach Hause",
              "Wechsel & Papierkram erledigen wir",
            ].map((t) => (
              <li key={t} className="flex items-center gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-navy-900 text-white">
                  <IconCheck className="h-3 w-3" />
                </span>
                {t}
              </li>
            ))}
          </ul>
        </div>

        <div className="hidden md:block">
          <HeroVisual />
        </div>
      </div>

      {/* Bereiche als Kacheln */}
      <div className="relative mx-auto max-w-7xl px-5 min-[380px]:px-6 pb-12 sm:px-6 lg:px-8 lg:pb-16">
        <p className="mb-3 text-center text-sm font-semibold text-navy-900/60 md:text-left">Was möchtest du heute erledigen?</p>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6 lg:gap-4">
          {kacheln.map((k, i) => (
            <li key={k.id} className="motion-safe:animate-rise" style={{ animationDelay: `${150 + i * 70}ms` }}>
              <Link
                href={k.href}
                className="group relative flex h-full flex-col rounded-3xl border border-mist-200 bg-white p-3.5 shadow-lg shadow-navy-900/[0.06] transition duration-300 hover:-translate-y-1 hover:border-navy-900/20 hover:shadow-2xl hover:shadow-navy-900/10 sm:p-4"
              >
                <span className="flex h-16 items-center justify-center overflow-hidden rounded-2xl bg-sky-50">
                  <ServiceIllustration id={k.id} className="h-14 w-auto transition duration-500 group-hover:scale-110" />
                </span>
                <span
                  aria-hidden
                  className="absolute right-2.5 top-2.5 flex h-7 w-7 items-center justify-center rounded-full bg-navy-900 text-white shadow-md transition group-hover:translate-x-0.5"
                >
                  <IconArrowRight className="h-3.5 w-3.5" />
                </span>
                <span className="mt-3 block min-w-0 hyphens-auto font-display text-base font-semibold text-navy-900 [overflow-wrap:anywhere] sm:text-lg lg:text-base xl:text-lg">
                  {k.titel}
                </span>
                <span className="mt-1 text-sm leading-snug text-navy-900/65">{k.hook}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>

      {/* Kennzahlen */}
      <div className="relative border-y border-mist-200 bg-white/70 backdrop-blur">
        <dl className="mx-auto grid max-w-7xl grid-cols-2 gap-y-6 px-5 min-[380px]:px-6 py-8 sm:px-6 lg:grid-cols-4 lg:px-8">
          {[
            ["15+", "Jahre Erfahrung im Team"],
            ["6", "Themen, eine Ansprechperson"],
            ["93 %", "würden uns weiterempfehlen"],
            ["30 Min.", "Erstgespräch gratis"],
          ].map(([n, l]) => (
            <div key={l} className="flex flex-col gap-1 border-l-2 border-navy-900 pl-4">
              <dt className="order-2 text-sm text-navy-900/60">{l}</dt>
              <dd className="order-1 font-display text-3xl font-semibold text-navy-900 sm:text-4xl">
                {n}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

/** Hervorgehobene Zahl in den Kacheln */
function Zahl({ children }: { children: React.ReactNode }) {
  return <b className="whitespace-nowrap rounded-md bg-sun-400/30 px-1 font-semibold text-navy-900">{children}</b>;
}

const fmtChf = (n: number) => new Intl.NumberFormat("de-CH").format(n).replace(/\u2019/g, "'");

function HeroVisual() {
  return (
    <div className="mx-auto w-full max-w-[560px] lg:max-w-[500px]">
      <div className="relative">
        <HeroScene className="h-auto w-full" />

        <FloatCard className="left-0 top-[34%] animate-float sm:-left-8">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-navy-900 text-white">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden>
              <path d="M12 20.5c-5.3-3.8-8.5-6.6-8.5-10.1A4.4 4.4 0 0 1 12 8a4.4 4.4 0 0 1 8.5 2.4c0 3.5-3.2 6.3-8.5 10.1Z" />
            </svg>
          </span>
          <span>
            <span className="block text-xs text-navy-900/55">Krankenkasse</span>
            <span className="block text-sm font-semibold text-navy-900">Prämien verglichen</span>
          </span>
          <Tick />
        </FloatCard>

        <FloatCard align="right" className="right-0 top-[3%] animate-float-slow [animation-delay:-2s] sm:-right-4 sm:top-[50%]">
          <span className="flex h-10 items-end gap-1" aria-hidden>
            {[40, 58, 72, 100].map((h, i) => (
              <span
                key={h}
                className={`w-2.5 rounded-sm ${i === 3 ? "bg-sun-400" : "bg-sky-300"}`}
                style={{ height: `${h}%` }}
              />
            ))}
          </span>
          <span>
            <span className="block text-xs text-navy-900/55">Säule 3a</span>
            <span className="block text-sm font-semibold text-navy-900">Steuern gespart</span>
          </span>
          <Tick />
        </FloatCard>

        <FloatCard className="bottom-[3%] left-[4%] animate-float-alt [animation-delay:-4s]">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-navy-900">
            <IconCompare className="h-5 w-5" />
          </span>
          <span>
            <span className="block text-xs text-navy-900/55">Hypothek</span>
            <span className="block text-sm font-semibold text-navy-900">Offerten verglichen</span>
          </span>
          <Tick />
        </FloatCard>

        {/* Ab Tablet schwebend über der Illustration */}
        <ConsultChip className="absolute bottom-[10%] right-[2%] hidden animate-float [animation-delay:-3s] lg:flex" />
      </div>
      {/* Auf dem Handy unterhalb, damit nichts überlappt */}
      <ConsultChip className="mx-auto mt-5 flex w-fit animate-float [animation-delay:-3s] sm:hidden" />
    </div>
  );
}

function ConsultChip({ className }: { className: string }) {
  return (
    <div
      className={`items-center gap-2 rounded-full bg-navy-900 px-4 py-2 text-xs font-semibold text-white shadow-lg ${className}`}
    >
      <IconVideo className="h-4 w-4" />
      Erstgespräch · 30 Min. · kostenlos
    </div>
  );
}

function FloatCard({
  className = "",
  align = "left",
  children,
}: {
  className?: string;
  /** Verankerung beim Verkleinern auf dem Handy (bündig am Rand bleiben). */
  align?: "left" | "right";
  children: React.ReactNode;
}) {
  return (
    <div
      aria-hidden
      className={`absolute flex ${align === "right" ? "origin-right" : "origin-left"} scale-[0.78] items-center gap-3 rounded-2xl border border-white bg-white/95 p-3 pr-4 shadow-xl shadow-navy-900/10 backdrop-blur sm:scale-100 ${className}`}
    >
      {children}
    </div>
  );
}

function Tick() {
  return (
    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-sky-100 text-navy-900">
      <IconCheck className="h-3.5 w-3.5" />
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Fristen-Radar                                                       */
/* ------------------------------------------------------------------ */
function Deadlines() {
  return (
    <section aria-labelledby="fristen-title" className="mx-auto max-w-7xl px-5 min-[380px]:px-6 py-20 sm:px-6 lg:px-8 lg:py-24">
      <div className="flex flex-col items-center gap-6 sm:items-start lg:flex-row lg:items-end lg:justify-between">
        <SectionHeading
          id="fristen-title"
          eyebrow="Fristen-Radar"
          title="Diese Termine sparen dir bares Geld."
          lead="Wer eine Frist verpasst, zahlt oft ein ganzes Jahr zu viel. Hier siehst du, was als Nächstes ansteht."
        />
        <Link
          href={`${HOME_PATH}#kontakt`}
          className="group inline-flex shrink-0 items-center gap-2 font-semibold text-navy-900"
        >
          Wir erinnern dich gerne
          <IconArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
        </Link>
      </div>
      <div className="mt-10">
        <DeadlineRadar />
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Leistungen                                                          */
/* ------------------------------------------------------------------ */
function Services() {
  return (
    <section
      id="leistungen"
      aria-labelledby="leistungen-title"
      className="scroll-mt-24 bg-mist-50 py-20 lg:py-28"
    >
      <div className="mx-auto max-w-7xl px-5 min-[380px]:px-6 sm:px-6 lg:px-8">
        <SectionHeading
          id="leistungen-title"
          eyebrow="Leistungen"
          title={
            <>
              Alles, was deine Finanzen brauchen.{" "}
              <span className="text-navy-900/40">Aus einer Hand.</span>
            </>
          }
          lead="Ob Privatperson oder Unternehmen: Wir betrachten deine Finanzen als Ganzes. Denn Krankenkasse, Vorsorge, Hypothek und Steuern hängen enger zusammen, als man denkt."
        />

        <ul className="mt-14 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {SERVICES.map((s) => (
            <li key={s.id}>
              <Link
                href={s.href}
                className="group flex h-full flex-col rounded-[28px] border border-mist-200 bg-white p-3 transition duration-300 hover:-translate-y-1 hover:border-navy-900/20 hover:shadow-2xl hover:shadow-navy-900/10"
              >
                <div className="relative flex h-44 items-center justify-center overflow-hidden rounded-[20px] bg-sky-50">
                  <ServiceIllustration
                    id={s.id}
                    className="h-36 w-auto transition duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="flex flex-1 flex-col p-4 pt-5">
                  <h3 className="font-display text-2xl font-semibold text-navy-900">
                    {s.title}
                  </h3>
                  <p className="mt-1 font-medium text-navy-900">{s.claim}</p>
                  <p className="mt-3 flex-1 text-[15px] leading-relaxed text-navy-900/65">
                    {s.text}
                  </p>
                  <ul className="mt-5 flex flex-wrap gap-2">
                    {s.topics.map((t) => (
                      <li
                        key={t}
                        className="rounded-full bg-mist-100 px-3 py-1 text-xs font-medium text-navy-900/70"
                      >
                        {t}
                      </li>
                    ))}
                  </ul>
                  <span className="mt-6 inline-flex items-center gap-2 font-semibold text-navy-900">
                    Mehr erfahren
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-navy-900 text-white transition group-hover:translate-x-1">
                      <IconArrowRight className="h-4 w-4" />
                    </span>
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Finanz-Check                                                        */
/* ------------------------------------------------------------------ */
function CheckSection() {
  return (
    <section
      id="finanz-check"
      aria-labelledby="check-title"
      className="scroll-mt-20 py-20 lg:py-28"
    >
      <div className="mx-auto max-w-7xl px-5 min-[380px]:px-6 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-[1fr_auto] lg:items-end">
          <SectionHeading
            id="check-title"
            eyebrow="Finanz-Check"
            title="Wo verschenkst du Geld? Finde es in 60 Sekunden heraus."
            lead="Sieben kurze Fragen, ein persönliches Ergebnis. Anonym und ohne Anmeldung."
          />
          <ul className="flex flex-wrap gap-2 lg:justify-end">
            {["7 Fragen", "Sofort-Ergebnis", "Ohne Anmeldung"].map((t) => (
              <li
                key={t}
                className="inline-flex items-center gap-2 rounded-full border border-mist-200 px-4 py-2 text-sm font-medium text-navy-900/75"
              >
                <IconCheck className="h-4 w-4 text-navy-900" />
                {t}
              </li>
            ))}
          </ul>
        </div>

        <div className="relative mt-12 overflow-hidden rounded-[32px] border border-mist-200 bg-white p-6 shadow-2xl shadow-navy-900/[0.07] sm:p-10 lg:p-12">
          <FinanzCheck />
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Säule-3a-Rechner                                                    */
/* ------------------------------------------------------------------ */
function PillarSection() {
  return (
    <section
      id="saeule-3a-rechner"
      aria-labelledby="pillar-title"
      className="scroll-mt-20 bg-sky-50 py-20 lg:py-28"
    >
      <div className="mx-auto max-w-7xl px-5 min-[380px]:px-6 sm:px-6 lg:px-8">
        <SectionHeading
          id="pillar-title"
          eyebrow="Säule-3a-Rechner"
          title="So viel bringt dir die Säule 3a wirklich."
          lead="Steuern sparen und gleichzeitig fürs Alter vorsorgen: Spiel mit den Werten und sieh, was Zeit und die richtige Anlage ausmachen."
        />
        <div className="mt-12 rounded-[32px] bg-white p-6 shadow-2xl shadow-navy-900/[0.07] sm:p-10">
          <Saeule3aRechner />
        </div>

        <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-5 md:grid-cols-2">
          {[
            {
              href: "/vorsorge#rechner",
              title: "Säule-3a-Vergleich",
              text: "Konto, Wertschriften oder Versicherung? Dein persönlicher 3a-Vergleich mit Kapital bis 65 und Steuerersparnis, in 2 Minuten.",
              icon: <IconCompare className="h-6 w-6" />,
            },
            {
              href: "/hypothek#rechner",
              title: "Hypothekenrechner",
              text: "Wie viel Eigenheim kannst du dir leisten? Tragbarkeit und Eigenmittel auf einen Blick.",
              icon: <IconLayers className="h-6 w-6" />,
            },
          ].map((t) => (
            <Link
              key={t.href}
              href={t.href}
              className="group flex items-center gap-4 rounded-3xl border border-sky-200 bg-white/70 p-5 transition hover:border-navy-900/30 hover:bg-white sm:gap-5 sm:p-6"
            >
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-navy-900 text-white sm:h-14 sm:w-14">
                {t.icon}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block hyphens-auto font-display text-xl font-semibold text-navy-900 [overflow-wrap:anywhere]">
                  {t.title}
                </span>
                <span className="mt-1 block text-sm leading-relaxed text-navy-900/65">
                  {t.text}
                </span>
              </span>
              <IconArrowRight className="h-5 w-5 shrink-0 text-navy-900 transition group-hover:translate-x-1" />
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Ablauf                                                              */
/* ------------------------------------------------------------------ */
function Process() {
  const steps = [
    {
      icon: <IconChat className="h-6 w-6" />,
      title: "Kennenlernen",
      text: "Im kostenlosen Erstgespräch (30 Min.) erzählst du uns im Büro oder per Video, was dich beschäftigt.",
    },
    {
      icon: <IconCompare className="h-6 w-6" />,
      title: "Analyse & Vergleich",
      text: "Wir prüfen deine bestehenden Verträge und vergleichen den Markt unabhängig und gründlich.",
    },
    {
      icon: <IconDocCheck className="h-6 w-6" />,
      title: "Klare Empfehlung",
      text: "Du erhältst eine verständliche Übersicht mit konkreten Vorschlägen. Entscheiden tust du.",
    },
    {
      icon: <IconHandshake className="h-6 w-6" />,
      title: "Umsetzung & Begleitung",
      text: "Kündigungen, Anträge, Papierkram: Wir erledigen alles und bleiben langfristig für dich da.",
    },
  ];
  return (
    <section aria-labelledby="ablauf-title" className="py-20 lg:py-28">
      <div className="mx-auto max-w-7xl px-5 min-[380px]:px-6 sm:px-6 lg:px-8">
        <SectionHeading
          id="ablauf-title"
          eyebrow="So arbeiten wir"
          title="In vier Schritten zu mehr Klarheit."
          center
        />
        <ol className="relative mt-16 grid gap-10 md:grid-cols-2 lg:grid-cols-4 lg:gap-6">
          <span
            aria-hidden
            className="absolute left-[12%] right-[12%] top-7 hidden h-px bg-[repeating-linear-gradient(90deg,var(--color-mist-400)_0_8px,transparent_8px_16px)] lg:block"
          />
          {steps.map((s, i) => (
            <li key={s.title} className="relative text-center">
              <div className="relative mx-auto flex h-14 w-24 items-center justify-center">
                <span aria-hidden className="slant absolute inset-0 rounded-md bg-navy-900" />
                <span className="relative font-display text-2xl font-semibold text-white">
                  {String(i + 1).padStart(2, "0")}
                </span>
              </div>
              <div className="mx-auto mt-6 flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-100 text-navy-900">
                {s.icon}
              </div>
              <h3 className="mt-4 font-display text-xl font-semibold text-navy-900">
                {s.title}
              </h3>
              <p className="mx-auto mt-2 max-w-xs text-[15px] leading-relaxed text-navy-900/65">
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
/* Warum Finsion                                                       */
/* ------------------------------------------------------------------ */
function WhyFinsion() {
  const points = [
    {
      icon: <IconShield className="h-6 w-6" />,
      title: "Ungebunden",
      text: "Wir vertreten deine Interessen und nicht jene von Banken oder Versicherungen.",
    },
    {
      icon: <IconLayers className="h-6 w-6" />,
      title: "Alles aus einer Hand",
      text: "Versicherung, Vorsorge, Hypothek und Steuern perfekt aufeinander abgestimmt.",
    },
    {
      icon: <IconEye className="h-6 w-6" />,
      title: "Volle Transparenz",
      text: "Verständliche Erklärungen, ehrliche Empfehlungen, keine versteckten Überraschungen.",
    },
    {
      icon: <IconUser className="h-6 w-6" />,
      title: "Persönlich & digital",
      text: "Eine feste Ansprechperson für dich, ob vor Ort in Dübendorf oder flexibel per Video.",
    },
  ];
  return (
    <section
      id="warum-finsion"
      aria-labelledby="warum-title"
      className="relative scroll-mt-20 overflow-hidden bg-navy-900 py-20 text-white lg:py-28"
    >
      <FMark className="pointer-events-none absolute -bottom-24 -right-16 h-[520px] w-auto text-mist-300/[0.05]" />
      <div className="relative mx-auto grid max-w-7xl gap-14 px-5 min-[380px]:px-6 sm:px-6 lg:grid-cols-[1fr_1.15fr] lg:items-center lg:px-8">
        <div>
          <div className="text-center sm:text-left">
            <Eyebrow tone="light">Warum Finsion</Eyebrow>
            <h2
              id="warum-title"
              className="mt-4 text-balance font-display text-[34px] font-semibold leading-[1.08] tracking-tight sm:text-5xl"
            >
              Nicht Verträge, sondern Menschen.
            </h2>
            <p className="mx-auto mt-6 max-w-lg text-pretty text-lg leading-relaxed text-white/70 sm:mx-0">
              Schluss mit Fachwörtern und Verkaufsdruck. Wir nehmen uns Zeit,
              deine Situation zu verstehen. So finden wir die Lösung, die
              wirklich zu dir passt. Deine Sicherheit, deine Zukunft, deine Entscheidung.
            </p>
          </div>
          <Link
            href={`${HOME_PATH}#kontakt`}
            className="mt-8 flex h-14 w-full items-center justify-center gap-2 sm:inline-flex sm:w-auto rounded-full bg-white px-7 font-semibold text-navy-900 transition hover:-translate-y-0.5 hover:bg-sky-100"
          >
            Lerne uns kennen
            <IconArrowRight className="h-5 w-5" />
          </Link>
        </div>
        <ul className="grid gap-4 sm:grid-cols-2">
          {points.map((p) => (
            <li
              key={p.title}
              className="rounded-3xl border border-white/10 bg-white/[0.05] p-7 backdrop-blur transition hover:bg-white/[0.08]"
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-navy-900">
                {p.icon}
              </span>
              <h3 className="mt-5 font-display text-xl font-semibold">{p.title}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-white/65">{p.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* FAQ                                                                 */
/* ------------------------------------------------------------------ */
function FaqSection() {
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
            title="Gut zu wissen."
            lead="Die wichtigsten Antworten rund um Versicherungen, Vorsorge und unsere Beratung."
          />
          <div className="mt-8 rounded-3xl bg-sky-50 p-6">
            <p className="font-display text-lg font-semibold text-navy-900">
              Deine Frage ist nicht dabei?
            </p>
            <p className="mt-1 text-sm text-navy-900/65">
              Ruf uns an oder schreib uns. Wir antworten gerne persönlich.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <a
                href={PHONE_HREF}
                className="inline-flex h-11 items-center gap-2 rounded-full bg-navy-900 px-5 text-sm font-semibold text-white"
              >
                <IconPhone className="h-4 w-4" />
                {COMPANY.phone}
              </a>
              <a
                href={MAIL_HREF}
                className="inline-flex h-11 items-center gap-2 rounded-full border border-mist-300 bg-white px-5 text-sm font-semibold text-navy-900"
              >
                <IconMail className="h-4 w-4" />
                E-Mail
              </a>
            </div>
          </div>
        </div>

        <div className="divide-y divide-mist-200 border-y border-mist-200">
          {HOME_FAQ.map((f, i) => (
            <details key={f.q} className="group py-1" open={i === 0}>
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 font-display text-lg font-semibold text-navy-900 sm:text-xl [&::-webkit-details-marker]:hidden">
                <h3 className="min-w-0 hyphens-auto [overflow-wrap:anywhere]">{f.q}</h3>
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-mist-300 transition group-open:rotate-180 group-open:border-navy-900 group-open:bg-navy-900 group-open:text-white">
                  <IconChevronDown className="h-4 w-4" />
                </span>
              </summary>
              <div className="pb-6 pr-12">
                <p className="text-[15px] leading-relaxed text-navy-900/70 sm:text-base">
                  {f.a}
                </p>
                {f.link && (
                  <a
                    href={f.link.href}
                    target="_blank"
                    rel="noopener"
                    type="application/pdf"
                    className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-navy-900 underline decoration-mist-300 underline-offset-4 transition hover:decoration-navy-900"
                  >
                    <IconDocCheck className="h-4 w-4 shrink-0" />
                    {f.link.label}
                  </a>
                )}
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Kontakt                                                             */
/* ------------------------------------------------------------------ */
function Contact() {
  return (
    <section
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
          </span>
          <span className="block font-semibold text-navy-900">{children}</span>
        </span>
      </a>
    </li>
  );
}
