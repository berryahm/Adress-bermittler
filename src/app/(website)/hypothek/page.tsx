import type { Metadata } from "next";
import Link from "next/link";
import { HypothekCheck } from "@/components/website/HypothekCheck";
import {
  IconArrowRight,
  IconCalendar,
  IconCheck,
  IconChevronDown,
  IconCompare,
  IconHandshake,
  IconHouse,
  IconKey,
  IconLayers,
  IconPhone,
  IconPin,
  IconSpark,
  IconVideo,
} from "@/components/website/Icons";
import { ServiceIllustration } from "@/components/website/Illustrations";
import { FMark } from "@/components/website/Logo";
import { Eyebrow, SectionHeading } from "@/components/website/Section";
import { COMPANY } from "@/lib/constants";
import { hypothekFaq, type Faq as FaqEintrag } from "@/lib/faq";
import { HYPO, tragbarkeit } from "@/lib/hypothek";
import { HOME_PATH, PHONE_HREF, SITE_URL } from "@/lib/site";
import { JsonLd, serviceJsonLd } from "@/lib/structured-data";

const PAGE_URL = `${SITE_URL}/hypothek`;
const RICHTZINS = `ab ${(HYPO.richtzins.fest * 100).toFixed(1)}\u00a0%`;
const DESCRIPTION = `Hypothek vergleichen mit über 15 Banken: Tragbarkeit berechnen, Festhypotheken ${RICHTZINS}, Verlängerung und Erhöhung. Kostenlose Beratung, auch bei dir zu Hause.`;

const fmt = (n: number) => new Intl.NumberFormat("de-CH", { maximumFractionDigits: 0 }).format(n).replace(/’/g, "'");
const chf = (n: number) => `CHF ${fmt(n)}`;

export const metadata: Metadata = {
  title: { absolute: "Hypothek vergleichen: Tragbarkeitsrechner und Beratung | Finsion" },
  description: DESCRIPTION,
  alternates: { canonical: PAGE_URL },
  openGraph: {
    title: "Hypothek vergleichen: Tragbarkeitsrechner und Beratung | Finsion",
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

export default function HypothekPage() {
  const faq = hypothekFaq();
  return (
    <>
      <JsonLd
        data={serviceJsonLd({
          pageUrl: PAGE_URL,
          name: "Hypothekenberatung und Hypothekenvergleich",
          description: DESCRIPTION,
          serviceType: "Hypothekarvermittlung für Privatpersonen",
          breadcrumb: "Hypothek",
          faq,
        })}
      />
      <Hero />
      <Situationen />
      <Regeln />
      <Ablauf />
      <Modelle />
      <Vorsorgegeld />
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
            / <span className="text-navy-900">Hypothek</span>
          </nav>

          <h1 className="mt-6 text-balance font-display text-[40px] font-semibold leading-[1.04] tracking-tight text-navy-900 sm:text-6xl">
            Hypothek vergleichen: über 15 Banken,{" "}
            <span className="relative inline-block">
              <span className="relative z-10">ein Termin.</span>
              <span aria-hidden className="slant absolute -inset-x-1 bottom-[0.08em] z-0 h-[0.3em] bg-sky-200" />
            </span>
          </h1>

          <p className="mx-auto mt-6 max-w-xl text-pretty text-lg leading-relaxed text-navy-900/70 lg:mx-0">
            Rechne in 2 Minuten aus, was du dir leisten kannst oder wie viel du bei der Verlängerung
            sparst. Danach holen wir Offerten bei über 15 Banken ein: kostenlos, bei dir zu Hause, in
            Dübendorf oder per Video.
          </p>

          <HeroFakten className="hidden lg:block" />
        </div>

        <div id="rechner" className="scroll-mt-24">
          <div className="relative rounded-[32px] border border-mist-200 bg-white p-6 shadow-2xl shadow-navy-900/10 sm:p-8">
            <div className="mb-6 flex items-center justify-between gap-4">
              <div>
                <p className="font-display text-2xl font-semibold text-navy-900">Hypotheken-Check</p>
                <p className="mt-0.5 text-sm text-navy-900/55">Tragbarkeit, Zins und Spielraum in 2 Minuten</p>
              </div>
              <ServiceIllustration id="hypothek" className="hidden h-14 w-[74px] shrink-0 sm:block" />
            </div>
            <HypothekCheck />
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
          "Beratung kostenlos, die Bank entschädigt uns",
          "Angebote von über 15 Banken im Vergleich",
          "Wir kommen zu dir nach Hause",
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
          <dt className="mt-1 text-sm text-navy-900/60">Richtzins Festhypothek, Stand {HYPO.richtzins.stand}</dt>
          <dd className="font-display text-3xl font-semibold text-navy-900">{RICHTZINS}</dd>
        </div>
        <div className="flex flex-col-reverse border-l-2 border-navy-900 pl-4">
          <dt className="mt-1 text-sm text-navy-900/60">Banken im Vergleich</dt>
          <dd className="font-display text-3xl font-semibold text-navy-900">15+</dd>
        </div>
      </dl>
    </div>
  );
}

/* ------------------------------------------------------------------ */
const SITUATIONEN: { icon: Icon; titel: string; text: string }[] = [
  { icon: IconKey, titel: "Eigenheim kaufen", text: "Wir rechnen Tragbarkeit und Eigenmittel und finden die passende Finanzierung." },
  { icon: IconHouse, titel: "Neu bauen", text: "Vom Baukredit bis zur Hypothek: Wir planen die Finanzierung mit dir." },
  { icon: IconCalendar, titel: "Verlängern", text: "12 bis 18 Monate vor Ablauf vergleichen und den Zins mit einer Forward-Hypothek sichern." },
  { icon: IconCompare, titel: "Bank wechseln", text: "Läuft deine Festhypothek aus, wechselst du ohne Vorfälligkeitsentschädigung." },
  { icon: IconSpark, titel: "Erhöhen und renovieren", text: "Mehr Geld für Renovation, Sanierung oder Ausbau, wenn Belehnung und Tragbarkeit stimmen." },
  { icon: IconLayers, titel: "Ferienwohnung und Renditeobjekt", text: "Hier gelten strengere Regeln. Wir zeigen dir, was möglich ist." },
];

function Situationen() {
  return (
    <section id="situationen" aria-labelledby="situationen-title" className="scroll-mt-20 py-20 lg:py-24">
      <div className="mx-auto max-w-7xl px-5 min-[380px]:px-6 sm:px-6 lg:px-8">
        <SectionHeading
          id="situationen-title"
          eyebrow="Für jede Situation"
          title="Kaufen, verlängern oder erhöhen."
          lead="Wir beraten dich bei jeder Hypothek für Privatpersonen in der Deutschschweiz, vom ersten Eigenheim bis zum Renditeobjekt."
        />
        <ul className="mt-12 grid grid-cols-[minmax(0,1fr)] gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {SITUATIONEN.map((s) => (
            <li key={s.titel} className="flex items-start gap-4 rounded-3xl border border-mist-200 bg-white p-6">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-sky-100 text-navy-900">
                <s.icon className="h-6 w-6" />
              </span>
              <span className="min-w-0">
                <h3 className="font-display text-lg font-semibold text-navy-900">{s.titel}</h3>
                <p className="mt-1.5 text-[15px] leading-relaxed text-navy-900/65">{s.text}</p>
              </span>
            </li>
          ))}
        </ul>
        <div className="mt-6 rounded-3xl bg-sky-50 p-6">
          <p className="font-semibold text-navy-900">Warum ist die Beratung kostenlos?</p>
          <p className="mt-2 max-w-3xl text-[15px] leading-relaxed text-navy-900/70">
            Kommt eine Hypothek über uns zustande, zahlt uns die Bank eine Entschädigung. Für die
            Beratung selbst bezahlst du nichts. Über die Entschädigung informieren wir dich
            transparent.
          </p>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
function Regeln() {
  const beispiel = tragbarkeit({ hypothek: 800_000, wert: 1_000_000, einkommen: 1, verpflichtungenMonat: 0, alter: 40 });
  const regeln = [
    { zahl: "20 %", titel: "Eigenmittel", text: "Die Bank finanziert höchstens 80 % des Werts. Mindestens 10 % müssen aus eigenem Geld stammen, nicht aus der Pensionskasse." },
    { zahl: "33 %", titel: "Tragbarkeit", text: "Zins, Amortisation und Unterhalt dürfen höchstens einen Drittel deines Bruttoeinkommens ausmachen." },
    { zahl: "5 %", titel: "Kalkulatorischer Zins", text: "Gerechnet wird mit 5 %, auch wenn der Zins heute tiefer ist. So bleibt die Hypothek auch bei steigenden Zinsen tragbar." },
    { zahl: "15 Jahre", titel: "Amortisation", text: "Alles über zwei Drittel des Werts zahlst du innert 15 Jahren ab, meist spätestens bis zur Pensionierung. Direkt oder über die Säule 3a." },
  ];
  return (
    <section id="tragbarkeit" aria-labelledby="regeln-title" className="scroll-mt-20 bg-mist-50 py-20 lg:py-28">
      <div className="mx-auto max-w-7xl px-5 min-[380px]:px-6 sm:px-6 lg:px-8">
        <SectionHeading
          id="regeln-title"
          eyebrow="Ratgeber"
          title="So rechnen die Banken."
          lead="Die wichtigsten Regeln für deine Hypothek, nach den Mindestanforderungen der Schweizerischen Bankiervereinigung und üblicher Bankpraxis."
        />
        <div className="mt-12 grid gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <ul className="grid grid-cols-[minmax(0,1fr)] gap-5 sm:grid-cols-2">
            {regeln.map((r) => (
              <li key={r.titel} className="rounded-3xl border border-mist-200 bg-white p-6">
                <p className="font-display text-3xl font-semibold text-navy-900">{r.zahl}</p>
                <h3 className="mt-1 font-display text-lg font-semibold text-navy-900">{r.titel}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-navy-900/65">{r.text}</p>
              </li>
            ))}
          </ul>
          <div className="self-start rounded-3xl bg-navy-900 p-6 text-white sm:p-8">
            <p className="text-sm font-semibold uppercase tracking-[0.14em] text-white/55">Beispiel</p>
            <p className="mt-2 font-display text-2xl font-semibold">Eigenheim für CHF 1 Mio.</p>
            <p className="mt-1 text-sm text-white/65">Eigenmittel CHF 200&apos;000, Hypothek CHF 800&apos;000</p>
            <dl className="mt-5 grid gap-2 text-[15px]">
              {[
                ["Zins kalkulatorisch 5 %", beispiel.zins],
                [`Amortisation, ${chf(beispiel.zweiteHypothek)} in 15 Jahren`, beispiel.amortisation],
                ["Unterhalt 1 %", beispiel.unterhalt],
              ].map(([l, w]) => (
                <div key={l as string} className="flex items-baseline justify-between gap-4 text-white/75">
                  <dt>{l}</dt>
                  <dd className="shrink-0 tabular-nums">{chf(w as number)}</dd>
                </div>
              ))}
              <div className="flex items-baseline justify-between gap-4 border-t border-white/15 pt-2 font-semibold">
                <dt>Total pro Jahr</dt>
                <dd className="shrink-0 tabular-nums">{chf(beispiel.total)}</dd>
              </div>
            </dl>
            <p className="mt-5 rounded-2xl bg-white/[0.07] p-4 text-sm leading-relaxed text-white/80">
              Nötig ist ein Bruttoeinkommen von rund{" "}
              <strong className="text-white">{chf(Math.round(beispiel.noetigesEinkommen / 1000) * 1000)}</strong>, damit die
              Kosten einen Drittel nicht übersteigen.
            </p>
            <a
              href="#rechner"
              className="mt-6 inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 text-sm font-semibold text-navy-900 transition hover:bg-sky-100"
            >
              Meine Tragbarkeit berechnen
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
    { icon: <IconPin className="h-6 w-6" />, titel: "Bei dir zu Hause", text: "Wir kommen zu dir, kostenlos. Ideal, wenn ihr zu zweit entscheidet." },
    { icon: <IconHandshake className="h-6 w-6" />, titel: "Bei uns in Dübendorf", text: `${COMPANY.street}, ${COMPANY.zip} ${COMPANY.city}` },
    { icon: <IconVideo className="h-6 w-6" />, titel: "Digital per Video", text: "Unterlagen digital teilen, Termin am Bildschirm." },
  ];
  const schritte = [
    { titel: "Check machen", text: "In 2 Minuten siehst du, was möglich ist. Du kannst uns auch direkt anrufen." },
    { titel: "Unterlagen bereitstellen", text: "Lohnausweis, Steuererklärung, Betreibungsauszug, Pensionskassenausweis und Objektunterlagen. Wir sagen dir, was es braucht." },
    { titel: "Offerten vergleichen", text: "Wir holen Angebote bei über 15 Banken ein und verhandeln für dich." },
    { titel: "Du entscheidest", text: "Wir begleiten dich bis zur Unterschrift. Die Beratung ist für dich kostenlos." },
  ];
  return (
    <section aria-labelledby="ablauf-title" className="relative overflow-hidden bg-navy-900 py-20 text-white lg:py-28">
      <FMark className="pointer-events-none absolute -bottom-24 -right-16 h-[520px] w-auto text-mist-300/[0.05]" />
      <div className="relative mx-auto max-w-7xl px-5 min-[380px]:px-6 sm:px-6 lg:px-8">
        <div className="text-center sm:text-left">
          <Eyebrow tone="light">So funktioniert&apos;s</Eyebrow>
          <h2 id="ablauf-title" className="mx-auto mt-4 max-w-3xl text-balance font-display sm:mx-0 text-[34px] font-semibold leading-[1.08] tracking-tight sm:text-5xl">
            Ein Termin statt zehn Bankgespräche.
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
function Modelle() {
  const modelle = [
    {
      titel: "Festhypothek",
      zins: `${RICHTZINS} Richtzins`,
      punkte: ["Fester Zins für meist 2 bis 15 Jahre", "Planbare Kosten, Schutz vor steigenden Zinsen", "Vorzeitiger Ausstieg kostet eine Entschädigung"],
    },
    {
      titel: "SARON-Hypothek",
      zins: "Zins folgt dem SARON",
      punkte: ["Referenzzinssatz SARON plus Marge der Bank", "Oft günstiger, aber die Kosten können steigen", "Meist mit einer festen Rahmenlaufzeit"],
    },
    {
      titel: "Kombination",
      zins: "Risiko verteilen",
      punkte: ["Aufteilen in mehrere Tranchen", "Verschiedene Laufzeiten, gestaffelte Abläufe", "Wir stellen die Mischung mit dir zusammen"],
    },
  ];
  return (
    <section id="modelle" aria-labelledby="modelle-title" className="scroll-mt-20 py-20 lg:py-28">
      <div className="mx-auto max-w-7xl px-5 min-[380px]:px-6 sm:px-6 lg:px-8">
        <SectionHeading
          id="modelle-title"
          eyebrow="Hypothekarmodelle"
          title="Festhypothek oder SARON?"
          lead="Welches Modell passt, hängt von deinem Budget, deiner Risikobereitschaft und deinen Plänen ab. Wir zeigen dir die Unterschiede."
        />
        <ul className="mt-12 grid grid-cols-[minmax(0,1fr)] gap-5 md:grid-cols-3">
          {modelle.map((m, i) => (
            <li key={m.titel} className={`rounded-3xl border p-7 ${i === 0 ? "border-navy-900 bg-navy-900 text-white" : "border-mist-200 bg-white"}`}>
              <h3 className={`font-display text-xl font-semibold ${i === 0 ? "text-white" : "text-navy-900"}`}>{m.titel}</h3>
              <p className={`mt-1 text-sm font-semibold ${i === 0 ? "text-sky-200" : "text-navy-900/55"}`}>{m.zins}</p>
              <ul className={`mt-5 grid gap-2.5 text-[15px] ${i === 0 ? "text-white/75" : "text-navy-900/70"}`}>
                {m.punkte.map((p) => (
                  <li key={p} className="flex items-start gap-2.5">
                    <IconCheck className={`mt-0.5 h-4 w-4 shrink-0 ${i === 0 ? "text-white" : "text-navy-900"}`} />
                    {p}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
        <div className="mt-6 rounded-3xl border border-mist-200 p-6">
          <p className="font-semibold text-navy-900">Forward-Hypothek</p>
          <p className="mt-2 max-w-3xl text-[15px] leading-relaxed text-navy-900/65">
            Läuft deine Hypothek erst in ein bis zwei Jahren aus, kannst du dir den heutigen Zins schon
            jetzt sichern, gegen einen Aufschlag. Das lohnt sich, wenn du mit steigenden Zinsen rechnest.
          </p>
        </div>
        <p className="mt-5 text-sm text-navy-900/55">
          Richtzins {RICHTZINS} für Festhypotheken, Stand {HYPO.richtzins.stand}. Dein Zins hängt von
          Laufzeit, Belehnung und Bonität ab.
        </p>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
function Vorsorgegeld() {
  const spalten = [
    {
      titel: "Vorbezug aus der Pensionskasse",
      punkte: [
        `Mehr Eigenmittel, tiefere Hypothek, ab ${chf(HYPO.pkVorbezugMin)}`,
        "Höchstens alle 5 Jahre, ab 50 begrenzt",
        "Wird besteuert und senkt die Rente",
        "Nach einem Einkauf 3 Jahre gesperrt",
      ],
    },
    {
      titel: "Verpfändung der Pensionskasse",
      punkte: [
        "Das Guthaben bleibt in der Vorsorge",
        "Die Bank finanziert mehr, ohne dass du Geld beziehst",
        "Keine Steuern, die Rente bleibt",
        "Dafür eine höhere Hypothek und mehr Zins",
      ],
    },
    {
      titel: "Säule 3a",
      punkte: [
        "Zählt als eigenes Geld, nicht als Pensionskasse",
        "Bezug oder Verpfändung fürs Eigenheim möglich",
        "Ideal für die indirekte Amortisation",
        "Einzahlungen kannst du von den Steuern abziehen",
      ],
    },
  ];
  return (
    <section id="vorsorgegeld" aria-labelledby="vorsorgegeld-title" className="scroll-mt-20 bg-mist-50 py-20 lg:py-28">
      <div className="mx-auto max-w-7xl px-5 min-[380px]:px-6 sm:px-6 lg:px-8">
        <SectionHeading
          id="vorsorgegeld-title"
          eyebrow="Vorsorge fürs Eigenheim"
          title="Pensionskasse und Säule 3a richtig einsetzen."
          lead="Für selbst bewohntes Wohneigentum darfst du Vorsorgegeld nutzen. Ob Vorbezug oder Verpfändung besser passt, rechnen wir mit dir durch."
        />
        <ul className="mt-12 grid grid-cols-[minmax(0,1fr)] gap-5 md:grid-cols-3">
          {spalten.map((s) => (
            <li key={s.titel} className="rounded-3xl border border-mist-200 bg-white p-7">
              <h3 className="font-display text-lg font-semibold text-navy-900">{s.titel}</h3>
              <ul className="mt-4 grid gap-2.5 text-[15px] text-navy-900/70">
                {s.punkte.map((p) => (
                  <li key={p} className="flex items-start gap-2.5">
                    <IconCheck className="mt-0.5 h-4 w-4 shrink-0 text-navy-900" />
                    {p}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
        <p className="mt-6 text-sm text-navy-900/55">
          Für Ferienwohnungen und Renditeobjekte ist Vorsorgegeld nicht erlaubt. Mehr zur Säule 3a im{" "}
          <Link href="/vorsorge" className="font-semibold text-navy-900 underline underline-offset-2">
            Säule-3a-Vergleich
          </Link>
          .
        </p>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
function Faq({ faq }: { faq: FaqEintrag[] }) {
  return (
    <section id="faq" aria-labelledby="faq-title" className="scroll-mt-20 py-20 lg:py-28">
      <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)] gap-12 px-5 min-[380px]:px-6 sm:px-6 lg:grid-cols-[0.8fr_1.2fr] lg:px-8">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <SectionHeading id="faq-title" eyebrow="Häufige Fragen" title="Häufige Fragen zur Hypothek." />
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
    <section className="px-5 min-[380px]:px-6 pb-20 sm:px-6 lg:px-8 lg:pb-28">
      <div className="relative mx-auto max-w-7xl overflow-hidden rounded-[32px] bg-navy-900 px-6 py-12 text-white sm:px-12 lg:flex lg:items-center lg:justify-between lg:gap-10">
        <FMark className="pointer-events-none absolute -right-10 -top-16 h-[340px] w-auto text-mist-300/[0.06]" />
        <div className="relative">
          <p className="font-display text-3xl font-semibold sm:text-4xl">Dein Eigenheim, gut finanziert.</p>
          <p className="mt-2 max-w-xl text-white/70">
            Die Beratung ist kostenlos, auf Wunsch bei dir zu Hause. Starte den Hypotheken-Check oder
            ruf uns direkt an.
          </p>
        </div>
        <div className="relative mt-6 flex shrink-0 flex-col gap-3 whitespace-nowrap sm:flex-row lg:mt-0">
          <a
            href="#rechner"
            className="inline-flex h-14 items-center justify-center gap-2 rounded-full bg-white px-7 font-semibold text-navy-900 transition hover:bg-sky-100"
          >
            <IconKey className="h-5 w-5" />
            Hypotheken-Check starten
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
          Unverbindliche Berechnungen nach den Mindestanforderungen der Schweizerischen
          Bankiervereinigung (gültig ab 1. Januar 2025) und üblicher Bankpraxis. Jede Bank entscheidet
          selbst über Finanzierung und Konditionen. Der Richtzins {RICHTZINS} gilt für Festhypotheken,
          Stand {HYPO.richtzins.stand}, je nach Laufzeit, Belehnung und Bonität. Die Beratung ist für
          dich kostenlos. Kommt eine Hypothek über uns zustande, werden wir von der Bank entschädigt.
        </p>
        <p className="mt-2">
          Hypothekarvermittlung: {COMPANY.name}, {COMPANY.legalSeat.street}, {COMPANY.legalSeat.zip}{" "}
          {COMPANY.legalSeat.city}
        </p>
      </div>
    </section>
  );
}
