"use client";

import Link from "next/link";
import { useState } from "react";
import type { PdfBericht, Ton } from "@/lib/pdf/bericht";
import { HOME_PATH, SERVICES, type ServiceId } from "@/lib/site";
import { PREFILL_EVENT, type PrefillDetail } from "./CallbackForm";
import { IconArrowRight, IconRestart } from "./Icons";
import { PdfDownload } from "./PdfDownload";
import { ServiceIllustration } from "./Illustrations";

type Answers = {
  alter?: "u30" | "30-49" | "50-64" | "65+";
  wohnen?: "miete" | "eigentum" | "kauf";
  haushalt?: "allein" | "paar" | "kinder";
  beruf?: "angestellt" | "selbstaendig" | "ausbildung" | "nicht";
  kk?: "jahr" | "1-3" | "lange" | "unklar";
  s3a?: "max" | "teil" | "nein" | "unklar";
  auto?: "ja" | "nein";
};

type Question = {
  id: keyof Answers;
  q: string;
  options: { value: string; label: string }[];
};

const QUESTIONS: Question[] = [
  {
    id: "alter",
    q: "Wie alt bist du?",
    options: [
      { value: "u30", label: "Unter 30" },
      { value: "30-49", label: "30 bis 49" },
      { value: "50-64", label: "50 bis 64" },
      { value: "65+", label: "65 oder älter" },
    ],
  },
  {
    id: "wohnen",
    q: "Wie wohnst du?",
    options: [
      { value: "miete", label: "Zur Miete" },
      { value: "eigentum", label: "Im Eigenheim" },
      { value: "kauf", label: "Kauf geplant" },
    ],
  },
  {
    id: "haushalt",
    q: "Wer lebt in deinem Haushalt?",
    options: [
      { value: "allein", label: "Nur ich" },
      { value: "paar", label: "Mit Partner:in" },
      { value: "kinder", label: "Familie mit Kindern" },
    ],
  },
  {
    id: "beruf",
    q: "Was machst du beruflich?",
    options: [
      { value: "angestellt", label: "Angestellt" },
      { value: "selbstaendig", label: "Selbständig / Unternehmer:in" },
      { value: "ausbildung", label: "In Ausbildung / Studium" },
      { value: "nicht", label: "Pensioniert / nicht erwerbstätig" },
    ],
  },
  {
    id: "kk",
    q: "Wann hast du deine Krankenkasse zuletzt verglichen?",
    options: [
      { value: "jahr", label: "Dieses Jahr" },
      { value: "1-3", label: "Vor 1 bis 3 Jahren" },
      { value: "lange", label: "Ist schon länger her" },
      { value: "unklar", label: "Noch nie / weiss nicht" },
    ],
  },
  {
    id: "s3a",
    q: "Zahlst du in die Säule 3a ein?",
    options: [
      { value: "max", label: "Ja, den Maximalbetrag" },
      { value: "teil", label: "Ja, aber weniger" },
      { value: "nein", label: "Nein" },
      { value: "unklar", label: "Was ist die Säule 3a?" },
    ],
  },
  {
    id: "auto",
    q: "Hast du ein Auto oder Motorrad?",
    options: [
      { value: "ja", label: "Ja" },
      { value: "nein", label: "Nein" },
    ],
  },
];

type Priority = "hoch" | "mittel" | "tipp";
type Reco = { service: ServiceId; title: string; text: string; priority: Priority };

function recommend(a: Answers): Reco[] {
  const r: Reco[] = [];
  const working = a.beruf === "angestellt" || a.beruf === "selbstaendig";

  if (a.kk === "lange" || a.kk === "unklar")
    r.push({
      service: "krankenkasse",
      priority: "hoch",
      title: "Krankenkasse vergleichen",
      text: "Die Leistungen der Grundversicherung sind bei allen Kassen gesetzlich identisch, die Prämien hingegen nicht. Ein Vergleich lohnt sich fast immer.",
    });
  else if (a.kk === "1-3")
    r.push({
      service: "krankenkasse",
      priority: "mittel",
      title: "Prämie & Franchise prüfen",
      text: "Prämien ändern sich jedes Jahr. Mit passender Franchise und dem richtigen Modell sparst du oft mehr als gedacht.",
    });
  else if (a.kk === "jahr")
    r.push({
      service: "krankenkasse",
      priority: "tipp",
      title: "Zusatzversicherungen checken",
      text: "Die Grundversicherung ist erledigt? Bei Zusatzversicherungen finden wir häufig Doppeldeckungen oder Lücken.",
    });

  if (working && (a.s3a === "nein" || a.s3a === "unklar"))
    r.push({
      service: "vorsorge",
      priority: "hoch",
      title: "Mit der Säule 3a Steuern sparen",
      text:
        a.beruf === "selbstaendig"
          ? "Ohne Pensionskasse kannst du bis 20 % deines Einkommens (max. CHF 36’288) einzahlen und vollständig abziehen."
          : "Jeder Franken bis CHF 7’258 pro Jahr ist vom steuerbaren Einkommen abziehbar und arbeitet für deine Pension.",
    });
  else if (working && a.s3a === "teil")
    r.push({
      service: "vorsorge",
      priority: "mittel",
      title: "3a-Potenzial ausschöpfen",
      text: "Mit dem Maximalbetrag und einer Anlage in Wertschriften statt Konto holst du langfristig deutlich mehr heraus.",
    });
  else if (a.s3a === "max" && a.alter !== "65+")
    r.push({
      service: "vorsorge",
      priority: "tipp",
      title: "3a-Bezug clever staffeln",
      text: "Mit mehreren 3a-Konten kannst du den Bezug später auf mehrere Jahre verteilen und so Steuern sparen.",
    });

  if (a.alter === "50-64")
    r.push({
      service: "vorsorge",
      priority: "hoch",
      title: "Pensionierung planen",
      text: "Rente oder Kapital? Pensionskassen-Einkauf? Je früher du planst, desto mehr Spielraum und Steuervorteile hast du.",
    });
  if (a.alter === "65+")
    r.push({
      service: "vorsorge",
      priority: "mittel",
      title: "Vermögen & Nachlass ordnen",
      text: "Wir helfen bei Anlagestrategie, Kapitalverzehr und der Absicherung deiner Liebsten.",
    });

  if (a.beruf === "selbstaendig")
    r.push({
      service: "kmu",
      priority: "hoch",
      title: "Als Selbständige:r Lücken schliessen",
      text: "Du bist nicht automatisch über UVG und BVG versichert. Wir sichern Unfall, Krankheit und Vorsorge passend ab.",
    });

  if (a.wohnen === "kauf")
    r.push({
      service: "hypothek",
      priority: "hoch",
      title: "Tragbarkeit & Hypothek klären",
      text: "Wie viel Eigenheim liegt drin? Wir rechnen Tragbarkeit und Eigenmittel mit dir durch, inklusive Vorbezug aus Pensionskasse und Säule 3a.",
    });
  else if (a.wohnen === "eigentum")
    r.push({
      service: "hypothek",
      priority: "mittel",
      title: "Hypothek rechtzeitig vergleichen",
      text: "Läuft deine Hypothek in den nächsten zwei Jahren aus? Mit einem frühen Vergleich sicherst du dir bessere Konditionen.",
    });
  else if (a.wohnen === "miete")
    r.push({
      service: "versicherungen",
      priority: "mittel",
      title: "Hausrat & Privathaftpflicht",
      text: "Viele Vermieter verlangen eine Privathaftpflicht. Wir prüfen, ob Deckung und Versicherungssumme zu deinem Haushalt passen.",
    });

  if (a.haushalt === "kinder")
    r.push({
      service: "vorsorge",
      priority: "hoch",
      title: "Familie finanziell absichern",
      text: "Was passiert bei Tod oder Erwerbsunfähigkeit? Eine Risikoversicherung schützt deine Familie vor finanziellen Engpässen.",
    });
  else if (a.haushalt === "paar")
    r.push({
      service: "vorsorge",
      priority: "mittel",
      title: "Partner:in gegenseitig absichern",
      text: "Unverheiratete Paare sind bei AHV und Pensionskasse schlechter gestellt. Begünstigungen müssen deshalb aktiv geregelt werden.",
    });

  if (a.auto === "ja")
    r.push({
      service: "versicherungen",
      priority: "mittel",
      title: "Autoversicherung vergleichen",
      text: "Die Haftpflicht ist obligatorisch. Bei Teil- und Vollkasko unterscheiden sich Prämien und Leistungen jedoch stark.",
    });

  if (a.beruf !== "nicht")
    r.push({
      service: "steuern",
      priority: "tipp",
      title: "Steuererklärung optimieren",
      text: "Berufsauslagen, Weiterbildung, 3a, Spenden: Wir finden die Abzüge, die oft vergessen gehen.",
    });

  const order: Record<Priority, number> = { hoch: 0, mittel: 1, tipp: 2 };
  return r.sort((x, y) => order[x.priority] - order[y.priority]).slice(0, 6);
}

const PRIORITY_TON: Record<Priority, Ton> = { hoch: "navy", mittel: "blau", tipp: "grau" };

const PRIORITY_STYLE: Record<Priority, { label: string; cls: string }> = {
  hoch: { label: "Hohes Potenzial", cls: "bg-navy-900 text-white" },
  mittel: { label: "Lohnt sich", cls: "bg-sky-200 text-navy-900" },
  tipp: { label: "Tipp", cls: "border border-mist-300 text-navy-900/70" },
};

export function FinanzCheck() {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Answers>({});
  const done = step >= QUESTIONS.length;
  const current = QUESTIONS[Math.min(step, QUESTIONS.length - 1)];
  const progress = Math.round((Math.min(step, QUESTIONS.length) / QUESTIONS.length) * 100);

  const choose = (value: string) => {
    setAnswers((prev) => ({ ...prev, [current.id]: value }));
    setStep((s) => s + 1);
  };

  const reset = () => {
    setAnswers({});
    setStep(0);
  };

  if (done) {
    const recos = recommend(answers);
    const high = recos.filter((r) => r.priority === "hoch").length;

    const titel =
      high > 0 ? `${high} ${high === 1 ? "Thema" : "Themen"} mit hohem Potenzial` : "Gut aufgestellt, mit ein paar Tipps";
    const bericht = (): PdfBericht => ({
      dateiname: "finsion-finanz-check.pdf",
      art: "Finanz-Check",
      titel: "Dein Finanz-Check",
      bloecke: [
        {
          art: "highlight",
          label: "Dein Ergebnis",
          titel,
          text: "Basierend auf deinen Antworten. Im kostenlosen Erstgespräch rechnen wir konkret durch, was das für dich bedeutet.",
        },
        { art: "ueberschrift", text: "Deine Themen" },
        {
          art: "status",
          items: recos.map((r) => ({
            titel: r.title,
            text: r.text,
            status: PRIORITY_STYLE[r.priority].label,
            ton: PRIORITY_TON[r.priority],
          })),
        },
        { art: "ueberschrift", text: "Deine Antworten" },
        {
          art: "tabelle",
          spalten: [
            { titel: "Frage", anteil: 3 },
            { titel: "Antwort", anteil: 2, fett: true },
          ],
          zeilen: QUESTIONS.filter((q) => answers[q.id]).map((q) => ({
            zellen: [q.q, q.options.find((o) => o.value === answers[q.id])?.label ?? ""],
          })),
        },
      ],
      rechtliches: [
        "Allgemeine Einschätzung auf Basis deiner Antworten, ohne Gewähr und keine Beratung im Einzelfall.",
      ],
      kontaktText:
        "Im kostenlosen Erstgespräch rechnen wir konkret durch, was das für dich bedeutet. So erreichst du uns:",
    });

    const discuss = () => {
      const detail: PrefillDetail = {
        topic: "check",
        message: `Mein Finanz-Check ergab folgende Themen: ${recos
          .map((r) => r.title)
          .join(", ")}.`,
      };
      window.dispatchEvent(new CustomEvent(PREFILL_EVENT, { detail }));
    };

    return (
      <div aria-live="polite">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.14em] text-navy-900/50">
              Dein Ergebnis
            </p>
            <h3 className="mt-2 font-display text-3xl font-semibold text-navy-900 sm:text-4xl">{titel}</h3>
            <p className="mt-2 max-w-xl text-navy-900/65">
              Basierend auf deinen Antworten. Im kostenlosen Erstgespräch
              rechnen wir konkret durch, was das für dich bedeutet.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 self-start md:self-auto">
            <PdfDownload bericht={bericht} label="Ergebnis als PDF" />
            <button
              type="button"
              onClick={reset}
              className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold text-navy-900/70 transition hover:bg-mist-100"
            >
              <IconRestart className="h-4 w-4" />
              Neu starten
            </button>
          </div>
        </div>

        <ul className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {recos.map((r) => {
            const service = SERVICES.find((s) => s.id === r.service)!;
            const p = PRIORITY_STYLE[r.priority];
            return (
              <li
                key={r.title}
                className="flex flex-col rounded-3xl border border-mist-200 bg-white p-6"
              >
                <div className="flex items-start justify-between gap-3">
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${p.cls}`}>
                    {p.label}
                  </span>
                  <ServiceIllustration id={r.service} className="-mr-2 -mt-2 h-12 w-16" />
                </div>
                <h4 className="mt-3 font-display text-lg font-semibold text-navy-900">
                  {r.title}
                </h4>
                <p className="mt-1.5 flex-1 text-sm leading-relaxed text-navy-900/65">
                  {r.text}
                </p>
                <Link
                  href={service.href}
                  className="group mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-navy-900"
                >
                  Mehr zu {service.title}
                  <IconArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
                </Link>
              </li>
            );
          })}
        </ul>

        <div className="mt-8 flex flex-col items-start gap-4 rounded-3xl bg-navy-900 p-6 text-white sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <p className="font-display text-xl font-semibold">
            Willst du wissen, wie viel du konkret sparen kannst?
          </p>
          <a
            href={`${HOME_PATH}#kontakt`}
            onClick={discuss}
            className="inline-flex h-12 shrink-0 items-center gap-2 rounded-full bg-white px-6 font-semibold text-navy-900 transition hover:bg-sky-100"
          >
            Ergebnis gratis besprechen
            <IconArrowRight className="h-4 w-4" />
          </a>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between text-sm font-medium text-navy-900/60">
        <span>
          Frage {step + 1} von {QUESTIONS.length}
        </span>
        {step > 0 && (
          <button
            type="button"
            onClick={() => setStep((s) => s - 1)}
            className="rounded-full px-3 py-1 font-semibold text-navy-900/70 transition hover:bg-mist-100"
          >
            ← Zurück
          </button>
        )}
      </div>
      <div
        className="mt-3 h-2 overflow-hidden rounded-full bg-mist-100"
        role="progressbar"
        aria-valuenow={progress}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Fortschritt Finanz-Check"
      >
        <div
          className="h-full rounded-full bg-navy-900 transition-[width] duration-500"
          style={{ width: `${Math.max(progress, 4)}%` }}
        />
      </div>

      <fieldset key={current.id} className="mt-8 animate-[fadeIn_.35s_ease-out]">
        <legend className="font-display text-2xl font-semibold text-navy-900 sm:text-3xl">
          {current.q}
        </legend>
        <div
          className={`mt-6 grid gap-3 ${
            current.options.length === 4 ? "sm:grid-cols-2" : current.options.length === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2"
          }`}
        >
          {current.options.map((o) => {
            const selected = answers[current.id] === o.value;
            return (
              <button
                key={o.value}
                type="button"
                onClick={() => choose(o.value)}
                aria-pressed={selected}
                className={`group flex min-h-16 items-center justify-between gap-3 rounded-2xl border px-5 py-4 text-left text-base font-semibold transition ${
                  selected
                    ? "border-navy-900 bg-navy-900 text-white"
                    : "border-mist-300 bg-white text-navy-900 hover:border-navy-900 hover:bg-sky-50"
                }`}
              >
                {o.label}
                <IconArrowRight
                  className={`h-4 w-4 shrink-0 transition group-hover:translate-x-1 ${
                    selected ? "text-white" : "text-navy-900/30 group-hover:text-navy-900"
                  }`}
                />
              </button>
            );
          })}
        </div>
      </fieldset>
    </div>
  );
}
