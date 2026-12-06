"use client";

import { useActionState, useEffect, useId, useMemo, useRef, useState } from "react";
import {
  submitPraemienLead,
  type PraemienLeadState,
} from "@/app/(website)/praemien-actions";
import { COMPANY } from "@/lib/constants";
import { gruppenMitglieder, kassenAuswahl, kassenName } from "@/lib/kassen";
import type { PdfBericht } from "@/lib/pdf/bericht";
import { PHONE_HREF } from "@/lib/site";
import { meldeConversion, type KontaktFuerMessung } from "@/lib/tracking";
import { wirktWieBot } from "@/lib/validation";
import {
  IconArrowRight,
  IconCheck,
  IconLock,
  IconPhone,
  IconRestart,
  IconShield,
} from "./Icons";
import { PdfDownload } from "./PdfDownload";
import { naechsterTermin, useTodayKey } from "./useToday";

/**
 * Darstellung der Ergebnisse:
 *  - "teaser":    Sparpotenzial + Top 10 mit verdeckten Namen → Kontakt → voller Vergleich
 *  - "verborgen": keine Zahlen; nach dem Kontakt melden wir uns mit dem Vergleich
 *  - "offen":     voller Vergleich sofort, darunter Kontakt + Wechselservice
 */
export type ErgebnisModus = "teaser" | "verborgen" | "offen";

const JAHR = 2027;
const FRANCHISEN_ERW = [300, 500, 1000, 1500, 2000, 2500];
const FRANCHISEN_KIND = [0, 100, 200, 300, 400, 500, 600];

type Resultat = {
  rang: number;
  versicherer: string;
  modell: string;
  modellName: string;
  tarif: string | null;
  praemieMonat: number;
  praemieJahr: number;
  mehrkostenJahr: number;
};
type ApiOk = {
  status: "ok";
  quelle: string;
  anfrage: {
    plz: string;
    ort: string;
    gemeinde: string | null;
    kanton: string;
    region: number;
    altersgruppe: string;
    franchise: number;
    unfall: boolean;
  };
  anzahl: number;
  statistik: {
    guenstigsteMonat: number;
    teuersteMonat: number;
    durchschnittMonat: number;
    sparpotenzialJahr: number;
  } | null;
  aktuell: {
    versicherer: string;
    modell: string;
    modellName: string;
    tarif: string | null;
    praemieMonat: number;
    ersparnisJahr: number;
  } | null;
  resultate: Resultat[];
};
type Option = {
  bfs: number;
  gemeinde: string;
  ort: string;
  kanton: string;
  region: number;
};

type Eingaben = {
  plz: string;
  geburtsjahr: string;
  franchise: string;
  unfall: "ja" | "nein";
  modell: "alle" | "standard";
  kasse: string;
  kassenmodell: string;
  /** Gewähltes Produkt der heutigen Kasse: «Versicherer|MODELL|Tarif» */
  produkt: string;
  bfs: string;
};

/** Modell → Parameter für API und Server Action */
const MODELL_PARAM: Record<string, string> = {
  STANDARD: "standard",
  PRAXIS: "hausarzt",
  TELMED: "telmed",
  FLEX: "flex",
  APOTHEKE: "apotheke",
};
const produktKey = (r: {
  versicherer: string;
  modell: string;
  tarif: string | null;
  praemieMonat: number;
}) => `${r.versicherer}|${r.modell}|${r.tarif ?? ""}|${r.praemieMonat}`;

/** Gruppierte Auswahl der Krankenkassen (Visana-Gruppe, Groupe Mutuel, weitere) */
function KassenOptionen({ versicherer }: { versicherer: string[] }) {
  return (
    <>
      {kassenAuswahl(versicherer).map((g) => (
        <optgroup key={g.label} label={g.label}>
          {g.kassen.map((k) => (
            <option key={k} value={k}>
              {kassenName(k)}
            </option>
          ))}
        </optgroup>
      ))}
    </>
  );
}

/** Kurze Modellnamen für Listen (auch auf schmalen Bildschirmen lesbar) */
const MODELL_KURZ: Record<string, string> = {
  STANDARD: "Freie Arztwahl",
  PRAXIS: "Hausarzt/HMO",
  TELMED: "Telmed",
  FLEX: "Flexibel",
  APOTHEKE: "Apotheke",
};

const fmt2 = new Intl.NumberFormat("de-CH", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const fmt0 = new Intl.NumberFormat("de-CH", { maximumFractionDigits: 0 });

function istKind(geburtsjahr: string) {
  const j = Number(geburtsjahr);
  return geburtsjahr.length === 4 && JAHR - j <= 18;
}

type RechnerProps = { versicherer: string[]; modus?: ErgebnisModus };

export function PraemienRechner(props: RechnerProps) {
  // Neuer Schlüssel = frischer Rechner inkl. zurückgesetztem Formularstatus
  const [runde, setRunde] = useState(0);
  return (
    <Rechner key={runde} {...props} onReset={() => setRunde((r) => r + 1)} />
  );
}

function Rechner({
  versicherer,
  modus = "teaser",
  onReset,
}: RechnerProps & { onReset: () => void }) {
  const [eingaben, setEingaben] = useState<Eingaben>({
    plz: "",
    geburtsjahr: "",
    franchise: "",
    unfall: "ja",
    modell: "alle",
    kasse: "",
    kassenmodell: "standard",
    produkt: "",
    bfs: "",
  });
  const [schritt, setSchritt] = useState<
    "eingabe" | "gemeinde" | "ergebnis" | "kontakt"
  >("eingabe");
  const [optionen, setOptionen] = useState<Option[]>([]);
  const [daten, setDaten] = useState<ApiOk | null>(null);
  const [laden, setLaden] = useState(false);
  const [fehler, setFehler] = useState<string | null>(null);
  const [state, formAction, pending] = useActionState<
    PraemienLeadState,
    FormData
  >(submitPraemienLead, { ok: false });
  const topRef = useRef<HTMLDivElement>(null);
  const ids = useId();
  // Für die erweiterten Conversions: E-Mail und Telefon beim Absenden merken
  const kontaktRef = useRef<KontaktFuerMessung | null>(null);
  // Bot im versteckten Feld: Der Server meldet «ok», gezählt wird aber nichts
  const botRef = useRef(false);
  const absenden = (fd: FormData) => {
    kontaktRef.current = { email: String(fd.get("email") ?? ""), telefon: String(fd.get("phone") ?? "") };
    botRef.current = wirktWieBot(fd.get("company_website"));
    formAction(fd);
  };

  useEffect(() => {
    if (state.ok && !botRef.current) meldeConversion("krankenkasse", kontaktRef.current);
  }, [state.ok]);

  const kind = istKind(eingaben.geburtsjahr);
  const franchisen = kind ? FRANCHISEN_KIND : FRANCHISEN_ERW;

  const setze = <K extends keyof Eingaben>(k: K, v: Eingaben[K]) =>
    setEingaben((e) => {
      const neu = { ...e, [k]: v };
      if (k === "geburtsjahr") {
        const liste = istKind(String(v)) ? FRANCHISEN_KIND : FRANCHISEN_ERW;
        if (neu.franchise && !liste.includes(Number(neu.franchise)))
          neu.franchise = "";
      }
      if (k === "plz") neu.bfs = "";
      if (k === "kasse" || k === "kassenmodell") neu.produkt = "";
      return neu;
    });

  const nachOben = () =>
    requestAnimationFrame(() =>
      topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }),
    );

  async function vergleichen(bfs?: string, aenderung?: Partial<Eingaben>) {
    setFehler(null);
    const e = { ...eingaben, ...aenderung };
    const j = Number(e.geburtsjahr);
    if (!/^\d{4}$/.test(e.plz))
      return setFehler("Bitte gib eine 4-stellige PLZ ein.");
    if (!(j >= 1900 && j <= JAHR))
      return setFehler("Bitte gib ein gültiges Geburtsjahr ein, z. B. 1988.");
    if (!e.franchise)
      return setFehler("Bitte wähle deine Franchise. Sie steht auf deiner Police.");
    setLaden(true);
    const params = new URLSearchParams({
      plz: e.plz,
      geburtsjahr: e.geburtsjahr,
      franchise: e.franchise,
      unfall: e.unfall,
      modell: e.modell,
      kassenmodell: e.kassenmodell,
    });
    if (e.kasse) params.set("kasse", e.kasse);
    const b = bfs ?? e.bfs;
    if (b) params.set("bfs", b);
    try {
      const res = await fetch(`/api/praemien?${params}`);
      const json = await res.json();
      if (json.status === "gemeinde_waehlen") {
        setOptionen(json.optionen);
        setSchritt("gemeinde");
      } else if (json.status === "ok") {
        setDaten(json);
        setEingaben((alt) => ({ ...alt, ...aenderung, bfs: b ?? "" }));
        setSchritt(modus === "verborgen" ? "kontakt" : "ergebnis");
      } else {
        setFehler(
          json.fehler ?? "Der Vergleich ist im Moment nicht verfügbar.",
        );
      }
    } catch {
      setFehler(
        "Der Vergleich ist im Moment nicht erreichbar. Bitte versuche es nochmals.",
      );
    } finally {
      setLaden(false);
      nachOben();
    }
  }

  // Gewähltes Produkt der heutigen Kasse übersteuert die Annahme des Servers
  const datenEff = useMemo(() => {
    if (!daten?.aktuell || !daten.statistik || !eingaben.produkt) return daten;
    const wahl = daten.resultate.find((r) => produktKey(r) === eingaben.produkt);
    if (!wahl) return daten;
    const g = daten.statistik.guenstigsteMonat;
    return {
      ...daten,
      aktuell: {
        versicherer: wahl.versicherer,
        modell: wahl.modell,
        modellName: wahl.modellName,
        tarif: wahl.tarif,
        praemieMonat: wahl.praemieMonat,
        ersparnisJahr: Math.round(Math.max(0, wahl.praemieMonat - g) * 1200) / 100,
      },
    };
  }, [daten, eingaben.produkt]);

  const neuStarten = () => {
    setSchritt("eingabe");
    setDaten(null);
    nachOben();
  };

  return (
    <div ref={topRef} className="scroll-mt-28">
      {state.ok ? (
        <Danke
          vorname={state.firstName}
          wechselservice={state.wechselservice}
          daten={modus === "verborgen" ? null : datenEff}
          onNeu={onReset}
        />
      ) : schritt === "eingabe" ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            vergleichen();
          }}
          className="grid gap-5"
          noValidate
        >
          <div className="grid grid-cols-2 gap-3">
            <Feld label="PLZ Wohnort" htmlFor={`${ids}-plz`}>
              <input
                id={`${ids}-plz`}
                inputMode="numeric"
                autoComplete="postal-code"
                maxLength={4}
                placeholder="8600"
                value={eingaben.plz}
                onChange={(e) =>
                  setze("plz", e.target.value.replace(/\D/g, ""))
                }
                className={inputCls}
              />
            </Feld>
            <Feld label="Geburtsjahr" htmlFor={`${ids}-jg`}>
              <input
                id={`${ids}-jg`}
                inputMode="numeric"
                maxLength={4}
                placeholder="1988"
                value={eingaben.geburtsjahr}
                onChange={(e) =>
                  setze("geburtsjahr", e.target.value.replace(/\D/g, ""))
                }
                className={inputCls}
              />
            </Feld>
          </div>

          <Feld
            label="Franchise"
            htmlFor={`${ids}-fr`}
            hint={
              kind
                ? "Steht auf der Police. Kinder: CHF 0 bis 600"
                : "Steht auf deiner Police. Je höher, desto tiefer die Prämie"
            }
          >
            <select
              id={`${ids}-fr`}
              value={eingaben.franchise}
              onChange={(e) => setze("franchise", e.target.value)}
              className={inputCls}
            >
              <option value="" disabled>
                Franchise wählen …
              </option>
              {franchisen.map((f) => (
                <option key={f} value={f}>
                  CHF {fmt0.format(f)}
                </option>
              ))}
            </select>
          </Feld>

          <div>
            <p className="text-sm font-semibold text-navy-900">Unfalldeckung</p>
            <div
              className="mt-1.5 grid grid-cols-2 gap-1 rounded-full bg-mist-100 p-1"
              role="radiogroup"
            >
              {(["ja", "nein"] as const).map((u) => (
                <button
                  key={u}
                  type="button"
                  role="radio"
                  aria-checked={eingaben.unfall === u}
                  onClick={() => setze("unfall", u)}
                  className={`h-10 rounded-full text-sm font-semibold transition ${
                    eingaben.unfall === u
                      ? "bg-white text-navy-900 shadow-sm"
                      : "text-navy-900/60"
                  }`}
                >
                  {u === "ja" ? "Mit Unfall" : "Ohne Unfall"}
                </button>
              ))}
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-navy-900/55">
              Angestellt mit mindestens 8 Stunden pro Woche? Dann bist du über
              den Arbeitgeber gegen Unfall versichert und wählst «Ohne Unfall».
            </p>
          </div>

          <details className="group rounded-2xl border border-mist-200 bg-mist-50 px-4 py-3">
            <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-semibold text-navy-900 [&::-webkit-details-marker]:hidden">
              Heutige Kasse angeben (für deine Ersparnis)
              <span className="text-navy-900/40 transition group-open:rotate-45">
                +
              </span>
            </summary>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <Feld label="Heutige Krankenkasse" htmlFor={`${ids}-kasse`}>
                <select
                  id={`${ids}-kasse`}
                  value={eingaben.kasse}
                  onChange={(e) => setze("kasse", e.target.value)}
                  className={inputCls}
                >
                  <option value="">Keine Angabe</option>
                  <KassenOptionen versicherer={versicherer} />
                </select>
              </Feld>
              <Feld label="Heutiges Modell" htmlFor={`${ids}-km`}>
                <select
                  id={`${ids}-km`}
                  value={eingaben.kassenmodell}
                  onChange={(e) => setze("kassenmodell", e.target.value)}
                  className={inputCls}
                >
                  <option value="standard">Freie Arztwahl / weiss nicht</option>
                  <option value="hausarzt">Hausarzt oder HMO</option>
                  <option value="telmed">Telmed</option>
                  <option value="flex">Flexibles Modell</option>
                </select>
              </Feld>
              <label className="flex items-center gap-2.5 text-sm text-navy-900/80 sm:col-span-2">
                <input
                  type="checkbox"
                  checked={eingaben.modell === "standard"}
                  onChange={(e) =>
                    setze("modell", e.target.checked ? "standard" : "alle")
                  }
                  className="h-4 w-4 accent-navy-900"
                />
                Nur freie Arztwahl vergleichen (ohne Hausarzt-, HMO- und
                Telmed-Modelle)
              </label>
            </div>
          </details>

          {fehler && (
            <p
              className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800"
              role="alert"
            >
              {fehler}
            </p>
          )}

          <button type="submit" disabled={laden} className={primaryBtn}>
            {laden ? "Vergleiche alle Kassen …" : "Jetzt Prämien vergleichen"}
            {!laden && <IconArrowRight className="h-5 w-5" />}
          </button>
          <p className="flex items-center justify-center gap-2 text-xs text-navy-900/55">
            <IconShield className="h-4 w-4" />
            Offizielle Prämien {JAHR} des BAG · alle Krankenkassen · kostenlos
          </p>
        </form>
      ) : schritt === "gemeinde" ? (
        <div>
          <p className="font-display text-xl font-semibold text-navy-900">
            In welcher Gemeinde wohnst du?
          </p>
          <p className="mt-1 text-sm text-navy-900/60">
            Die PLZ {eingaben.plz} liegt in mehreren Prämienregionen.
          </p>
          <div className="mt-5 grid gap-2">
            {optionen.map((o) => (
              <button
                key={o.bfs}
                type="button"
                onClick={() => vergleichen(String(o.bfs))}
                disabled={laden}
                className="flex items-center justify-between rounded-2xl border border-mist-300 px-5 py-4 text-left font-semibold text-navy-900 transition hover:border-navy-900 hover:bg-sky-50"
              >
                <span>
                  {o.gemeinde}{" "}
                  <span className="font-normal text-navy-900/55">
                    ({o.kanton})
                  </span>
                </span>
                <IconArrowRight className="h-4 w-4 text-navy-900/40" />
              </button>
            ))}
          </div>
          <ZurueckLink onClick={neuStarten} />
        </div>
      ) : (
        datenEff && (
          <div aria-live="polite">
            {modus !== "offen" && (
              <Fortschritt schritt={schritt === "kontakt" ? 2 : 1} />
            )}
            <Zusammenfassung daten={datenEff} onNeu={neuStarten} />

            {schritt === "ergebnis" && modus === "teaser" && (
              <Teaser
                daten={datenEff}
                versicherer={versicherer}
                kasse={eingaben.kasse}
                produkt={eingaben.produkt}
                laden={laden}
                onKasse={(kasse) => vergleichen(undefined, { kasse, produkt: "" })}
                onProdukt={(r) =>
                  setEingaben((e) => ({
                    ...e,
                    kasse: r.versicherer,
                    kassenmodell: MODELL_PARAM[r.modell] ?? "standard",
                    produkt: produktKey(r),
                  }))
                }
                onFreischalten={() => {
                  setSchritt("kontakt");
                  nachOben();
                }}
              />
            )}

            {modus === "offen" && <Ergebnisliste daten={datenEff} />}

            {(schritt === "kontakt" || modus === "offen") && (
              <KontaktFormular
                eingaben={eingaben}
                daten={datenEff}
                modus={modus}
                state={state}
                formAction={absenden}
                pending={pending}
                onZurueck={
                  modus === "teaser"
                    ? () => {
                        setSchritt("ergebnis");
                        nachOben();
                      }
                    : undefined
                }
              />
            )}
          </div>
        )
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */

const inputCls =
  "mt-1.5 block h-12 w-full rounded-xl border border-mist-300 bg-white px-3.5 text-base text-navy-900 outline-none transition placeholder:text-navy-900/35 focus:border-navy-900 focus:ring-4 focus:ring-sky-100";
const primaryBtn =
  "inline-flex h-14 w-full items-center justify-center gap-2 rounded-full bg-navy-900 px-7 text-base font-semibold text-white shadow-xl shadow-navy-900/20 transition hover:bg-navy-800 disabled:cursor-wait disabled:opacity-70";

function Feld({
  label,
  htmlFor,
  hint,
  children,
}: {
  label: string;
  htmlFor: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label
        htmlFor={htmlFor}
        className="block text-sm font-semibold text-navy-900"
      >
        {label}
      </label>
      {children}
      {hint && <p className="mt-1.5 text-xs text-navy-900/55">{hint}</p>}
    </div>
  );
}

function ZurueckLink({
  onClick,
  label = "Angaben ändern",
}: {
  onClick: () => void;
  label?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-navy-900/60 hover:text-navy-900"
    >
      <IconRestart className="h-4 w-4" />
      {label}
    </button>
  );
}

function Zusammenfassung({
  daten,
  onNeu,
}: {
  daten: ApiOk;
  onNeu: () => void;
}) {
  const a = daten.anfrage;
  const alter =
    a.altersgruppe === "kinder"
      ? "Kind"
      : a.altersgruppe === "junge_erwachsene"
        ? "Junge Erwachsene"
        : "Erwachsene";
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-mist-50 px-4 py-3 text-sm text-navy-900/70">
      <span>
        <strong className="font-semibold text-navy-900">
          {a.gemeinde ?? a.ort} ({a.kanton})
        </strong>{" "}
        · {alter} · Franchise CHF {fmt0.format(a.franchise)} ·{" "}
        {a.unfall ? "mit" : "ohne"} Unfall
      </span>
      <button
        type="button"
        onClick={onNeu}
        className="font-semibold text-navy-900 underline underline-offset-2"
      >
        ändern
      </button>
    </div>
  );
}

function Fortschritt({ schritt }: { schritt: number }) {
  const labels = ["Angaben", "Ergebnis", "Freischalten"];
  return (
    <ol
      className="mb-5 grid grid-cols-3 gap-2"
      aria-label={`Schritt ${Math.min(schritt + 1, 3)} von 3`}
    >
      {labels.map((l, i) => (
        <li key={l} className="min-w-0">
          <span
            className={`block h-1.5 rounded-full ${i <= schritt ? "bg-navy-900" : "bg-mist-200"}`}
          />
          <span
            className={`mt-1.5 flex items-center gap-1 truncate text-xs font-semibold ${
              i <= schritt ? "text-navy-900" : "text-navy-900/40"
            }`}
          >
            {i < schritt && <IconCheck className="h-3 w-3 shrink-0" />}
            {l}
          </span>
        </li>
      ))}
    </ol>
  );
}

/** Zwei Balken zum direkten Preisvergleich (Anker: heute vs. günstigstes) */
function Balken({
  oben,
  unten,
}: {
  oben: { label: string; wert: number };
  unten: { label: string; wert: number };
}) {
  const max = Math.max(oben.wert, unten.wert);
  return (
    <div className="mt-5 grid grid-cols-[minmax(0,1fr)] gap-3">
      <p className="text-xs font-semibold uppercase tracking-[0.12em] text-white/45">
        Prämie pro Monat
      </p>
      {[oben, unten].map((z, i) => (
        <div key={z.label}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="min-w-0 truncate text-white/75">{z.label}</span>
            <span className="shrink-0 font-semibold tabular-nums">
              CHF {fmt2.format(z.wert)}
            </span>
          </div>
          <div className="mt-1.5 h-2.5 rounded-full bg-white/10">
            <div
              className={`h-full rounded-full ${i === 0 ? "bg-white/45" : "bg-sun-400"}`}
              style={{ width: `${Math.max(6, (z.wert / max) * 100)}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

function FristHinweis({ kontext }: { kontext: "ergebnis" | "danke" }) {
  const today = useTodayKey();
  if (!today) return null;
  const frist = naechsterTermin(today, 11, 30);
  const dringend = frist.tage <= 45;
  const text = dringend
    ? frist.tage === 0
      ? "Heute ist der letzte Tag: Die Kündigung muss bis 30. November bei deiner Kasse eintreffen."
      : `Noch ${frist.tage} ${frist.tage === 1 ? "Tag" : "Tage"} bis zur Kündigungsfrist am 30. November. ${
          kontext === "ergebnis"
            ? `Schalte jetzt frei, dann kümmern wir uns sofort um deinen Wechsel per 1. Januar ${frist.jahr + 1}.`
            : "Ruf uns am besten direkt an, damit die Kündigung rechtzeitig eintrifft."
        }`
    : `Nächster Wechsel per 1. Januar ${frist.jahr + 1}, Kündigung bis 30. November ${frist.jahr}. Mit dem Wechselservice erinnern wir dich rechtzeitig.`;
  return (
    <p
      className={`mt-4 flex items-start gap-3 rounded-2xl px-4 py-3 text-sm font-medium ${
        dringend
          ? "border border-sun-400/60 bg-sun-400/15 text-navy-900"
          : "bg-mist-50 text-navy-900/75"
      }`}
    >
      <span className="relative mt-1.5 flex h-2.5 w-2.5 shrink-0">
        {dringend && (
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-sun-400 opacity-75" />
        )}
        <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-sun-400" />
      </span>
      {text}
    </p>
  );
}

function FreischaltenButton({ onClick }: { onClick: () => void }) {
  return (
    <div className="mt-5">
      <button type="button" onClick={onClick} className={primaryBtn}>
        <IconLock className="h-5 w-5" />
        Kassennamen kostenlos freischalten
      </button>
      <ul className="mt-3 flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs font-medium text-navy-900/60">
        {[
          "Kostenlos & unverbindlich",
          "Persönlich, kein Callcenter",
          "Wechsel erledigen wir",
        ].map((t) => (
          <li key={t} className="flex items-center gap-1">
            <IconCheck className="h-3.5 w-3.5 text-navy-900" />
            {t}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Teaser({
  daten,
  versicherer,
  kasse,
  produkt,
  laden,
  onKasse,
  onProdukt,
  onFreischalten,
}: {
  daten: ApiOk;
  versicherer: string[];
  kasse: string;
  produkt: string;
  laden: boolean;
  onKasse: (kasse: string) => void;
  onProdukt: (r: Resultat) => void;
  onFreischalten: () => void;
}) {
  const s = daten.statistik;
  const akt = daten.aktuell;
  const ids = useId();
  if (!s)
    return (
      <p className="mt-6 text-navy-900/70">
        Für diese Angaben haben wir keine Prämien gefunden.
      </p>
    );

  const top = daten.resultate.slice(0, 10);
  const weitere = daten.anzahl - top.length;
  const rangHeute = akt
    ? daten.resultate.filter((r) => r.praemieMonat < akt.praemieMonat).length +
      1
    : 0;
  const gleichesModell = akt
    ? daten.resultate.find((r) => r.modell === akt.modell)
    : undefined;
  const ersparnisGleichesModell =
    akt && gleichesModell
      ? Math.max(0, (akt.praemieMonat - gleichesModell.praemieMonat) * 12)
      : 0;

  return (
    <div className="mt-5">
      <div className="rounded-3xl bg-navy-900 p-6 text-white">
        {akt && akt.ersparnisJahr > 0 ? (
          <>
            <p className="text-sm text-white/70">
              Mit einem Wechsel sparst du pro Jahr bis zu
            </p>
            <p className="mt-1 whitespace-nowrap font-display text-5xl font-semibold tabular-nums">
              <span className="text-2xl font-medium text-white/70">CHF</span>{" "}
              {fmt0.format(akt.ersparnisJahr)}
            </p>
            <p className="mt-1 text-sm text-white/70">
              bei gleichen Leistungen der Grundversicherung
            </p>
            <Balken
              oben={{
                label: `Heute: ${kassenName(akt.versicherer)}`,
                wert: akt.praemieMonat,
              }}
              unten={{ label: "Günstigstes Angebot", wert: s.guenstigsteMonat }}
            />
            <p className="mt-5 border-t border-white/10 pt-4 text-sm leading-relaxed text-white/80">
              Deine heutige Kasse liegt auf{" "}
              <strong className="font-semibold text-white">
                Platz {rangHeute} von {daten.anzahl}
              </strong>
              .
              {ersparnisGleichesModell >= 1 &&
                ` Schon ohne Modellwechsel sparst du ca. CHF ${fmt0.format(ersparnisGleichesModell)} pro Jahr.`}
            </p>
          </>
        ) : akt ? (
          <>
            <p className="font-display text-2xl font-semibold">
              Sehr gut: {kassenName(akt.versicherer)} gehört zu den günstigsten
              Angeboten in deiner Region.
            </p>
            <p className="mt-2 text-sm text-white/70">
              Bei Franchise und Zusatzversicherungen steckt oft trotzdem noch
              Sparpotenzial. Wir prüfen das gerne für dich.
            </p>
          </>
        ) : (
          <>
            <p className="text-sm text-white/70">
              So gross ist der Unterschied in deiner Region pro Jahr
            </p>
            <p className="mt-1 whitespace-nowrap font-display text-5xl font-semibold tabular-nums">
              <span className="text-2xl font-medium text-white/70">CHF</span>{" "}
              {fmt0.format(s.sparpotenzialJahr)}
            </p>
            <p className="mt-1 text-sm text-white/70">
              für die gleichen Leistungen der Grundversicherung
            </p>
            <Balken
              oben={{ label: "Teuerstes Angebot", wert: s.teuersteMonat }}
              unten={{ label: "Günstigstes Angebot", wert: s.guenstigsteMonat }}
            />
          </>
        )}
      </div>

      {akt && (
        <HeuteKasse
          daten={daten}
          versicherer={versicherer}
          produkt={produkt}
          laden={laden}
          onKasse={onKasse}
          onProdukt={onProdukt}
        />
      )}

      {!akt && (
        <div className="mt-4 rounded-2xl border-2 border-navy-900 bg-sky-50 p-4">
          <label
            htmlFor={`${ids}-kasse-teaser`}
            className="block font-semibold text-navy-900"
          >
            Wie viel sparst du persönlich?
          </label>
          <p className="text-sm text-navy-900/65">
            Wähle deine heutige Kasse, wir rechnen es dir sofort aus.
          </p>
          <select
            id={`${ids}-kasse-teaser`}
            value={kasse}
            disabled={laden}
            onChange={(e) => e.target.value && onKasse(e.target.value)}
            className={inputCls}
          >
            <option value="">Kasse wählen …</option>
            <KassenOptionen versicherer={versicherer} />
          </select>
          {kasse && !laden && (
            <p className="mt-2 text-xs text-navy-900/60">
              Für {kasse} haben wir in deiner Region keine passende Prämie
              gefunden.
            </p>
          )}
        </div>
      )}

      <FristHinweis kontext="ergebnis" />
      <FreischaltenButton onClick={onFreischalten} />

      <p className="mt-8 font-display text-xl font-semibold text-navy-900">
        Deine 10 günstigsten Angebote
      </p>
      <p className="mt-1 flex justify-between gap-3 text-xs text-navy-900/50">
        <span>Namen nach Freischaltung</span>
        <span className="text-right">CHF pro Monat</span>
      </p>
      <ol className="mt-3 grid grid-cols-[minmax(0,1fr)] gap-2">
        {top.map((r) => {
          const spart = akt ? (akt.praemieMonat - r.praemieMonat) * 12 : 0;
          return (
            <li key={`${r.rang}-${r.versicherer}-${r.tarif}`}>
              <button
                type="button"
                onClick={onFreischalten}
                className="flex w-full items-center gap-3 rounded-2xl border border-mist-200 bg-white px-4 py-3 text-left transition hover:border-navy-900/30 hover:bg-sky-50"
              >
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-display font-semibold ${
                    r.rang <= 3
                      ? "bg-navy-900 text-white"
                      : "bg-sky-100 text-navy-900"
                  }`}
                >
                  {r.rang}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5">
                    <IconLock className="h-3.5 w-3.5 shrink-0 text-navy-900/50" />
                    <span
                      aria-hidden
                      className="block select-none truncate font-semibold text-navy-900 blur-[5px]"
                    >
                      Krankenkasse {"■".repeat(5 + (r.rang % 4))}
                    </span>
                    <span className="sr-only">
                      Name nach Freischaltung sichtbar
                    </span>
                  </span>
                  <span className="block truncate text-xs text-navy-900/55">
                    {MODELL_KURZ[r.modell] ?? r.modellName}
                  </span>
                </span>
                <span className="shrink-0 text-right">
                  <span className="block font-display text-lg font-semibold tabular-nums text-navy-900">
                    {fmt2.format(r.praemieMonat)}
                  </span>
                  {spart >= 1 && (
                    <span className="block text-xs font-semibold tabular-nums text-navy-700">
                      spart {fmt0.format(spart)} / Jahr
                    </span>
                  )}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
      {weitere > 0 && (
        <button
          type="button"
          onClick={onFreischalten}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-mist-400 px-4 py-3 text-sm font-semibold text-navy-900 transition hover:border-navy-900 hover:bg-sky-50"
        >
          <IconLock className="h-4 w-4" />+ {weitere} weitere Angebote mit Namen
          ansehen
        </button>
      )}
      <FreischaltenButton onClick={onFreischalten} />
      <Quelle daten={daten} />
    </div>
  );
}

function Ergebnisliste({ daten }: { daten: ApiOk }) {
  const [sichtbar, setSichtbar] = useState(10);
  const liste = daten.resultate.slice(0, sichtbar);
  const rest = daten.resultate.length - liste.length;
  const akt = daten.aktuell;
  return (
    <div className="mt-6">
      {akt && (
        <div className="mb-4 rounded-2xl bg-sky-50 px-4 py-3 text-sm text-navy-900/80">
          Heute bei{" "}
          <strong className="font-semibold text-navy-900">
            {kassenName(akt.versicherer)}
          </strong>
          , {akt.tarif ?? akt.modellName} (Franchise CHF{" "}
          {fmt0.format(daten.anfrage.franchise)},{" "}
          {daten.anfrage.unfall ? "mit" : "ohne"} Unfall): ca. CHF{" "}
          {fmt2.format(akt.praemieMonat)} pro Monat
          {akt.ersparnisJahr > 0 && (
            <>
              {" "}
              · Mit dem günstigsten Angebot sparst du{" "}
              <strong className="font-semibold text-navy-900">
                ca. CHF {fmt0.format(akt.ersparnisJahr)} pro Jahr
              </strong>
            </>
          )}
        </div>
      )}
      <p className="mb-2 flex justify-between gap-3 px-4 text-xs font-semibold uppercase tracking-[0.12em] text-navy-900/45">
        <span>Kasse und Modell</span>
        <span className="text-right">CHF pro Monat</span>
      </p>
      <ol className="divide-y divide-mist-200 overflow-hidden rounded-2xl border border-mist-200">
        {liste.map((r) => {
          const istHeute =
            akt &&
            r.versicherer === akt.versicherer &&
            r.praemieMonat === akt.praemieMonat;
          const spart = akt ? (akt.praemieMonat - r.praemieMonat) * 12 : 0;
          return (
            <li
              key={`${r.rang}-${r.versicherer}-${r.tarif}`}
              className={`flex items-start gap-3 px-4 py-3 ${istHeute ? "bg-sky-50" : "bg-white"}`}
            >
              <span className="w-6 shrink-0 pt-0.5 text-sm font-semibold text-navy-900/40 tabular-nums">
                {r.rang}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold leading-snug text-navy-900">
                  {r.versicherer}
                  {istHeute && (
                    <span className="ml-2 rounded-full bg-navy-900 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
                      heute
                    </span>
                  )}
                </span>
                <span className="mt-0.5 block text-xs leading-snug text-navy-900/55">
                  {MODELL_KURZ[r.modell] ?? r.modellName}
                  {r.tarif ? ` · ${r.tarif}` : ""}
                </span>
              </span>
              <span className="shrink-0 text-right">
                <span className="block font-semibold tabular-nums text-navy-900">
                  {fmt2.format(r.praemieMonat)}
                </span>
                <span className="block text-xs tabular-nums text-navy-900/50">
                  {spart >= 1
                    ? `spart ${fmt0.format(spart)} / Jahr`
                    : r.mehrkostenJahr > 0
                      ? `+ ${fmt0.format(r.mehrkostenJahr)} / Jahr`
                      : "günstigstes"}
                </span>
              </span>
            </li>
          );
        })}
      </ol>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        {rest > 0 && (
          <button
            type="button"
            onClick={() => setSichtbar((n) => n + 10)}
            className="inline-flex h-11 items-center gap-2 rounded-full border border-mist-300 px-5 text-sm font-semibold text-navy-900 transition hover:border-navy-900"
          >
            {Math.min(10, rest)} weitere anzeigen
            <span className="font-normal text-navy-900/50">(noch {rest})</span>
          </button>
        )}
        {sichtbar > 10 && (
          <button
            type="button"
            onClick={() => setSichtbar(10)}
            className="text-sm font-semibold text-navy-900/60 underline underline-offset-2"
          >
            Nur Top 10 zeigen
          </button>
        )}
      </div>
      <Quelle daten={daten} />
    </div>
  );
}

function Quelle({ daten }: { daten: ApiOk }) {
  return (
    <p className="mt-3 text-[11px] leading-relaxed text-navy-900/45">{QUELLE_TEXT(daten.quelle)}</p>
  );
}

/** Heutige Kasse mit Produkt, Franchise und Unfall; Produkt genau wählbar */
function HeuteKasse({
  daten,
  versicherer,
  produkt,
  laden,
  onKasse,
  onProdukt,
}: {
  daten: ApiOk;
  versicherer: string[];
  produkt: string;
  laden: boolean;
  onKasse: (kasse: string) => void;
  onProdukt: (r: Resultat) => void;
}) {
  const ids = useId();
  const akt = daten.aktuell!;
  const gruppe = gruppenMitglieder(akt.versicherer);
  const produkte = daten.resultate.filter((r) => gruppe.includes(r.versicherer));
  const wert =
    produkt ||
    produktKey(
      produkte.find(
        (r) =>
          r.versicherer === akt.versicherer &&
          r.modell === akt.modell &&
          (r.tarif ?? null) === (akt.tarif ?? null),
      ) ?? { versicherer: "", modell: "", tarif: null, praemieMonat: 0 },
    );
  return (
    <div className="mt-4 rounded-2xl border border-mist-200 bg-white p-4">
      <p className="text-sm leading-relaxed text-navy-900/75">
        Gerechnet mit{" "}
        <strong className="font-semibold text-navy-900">{kassenName(akt.versicherer)}</strong>,{" "}
        {akt.tarif ?? akt.modellName}:{" "}
        <strong className="whitespace-nowrap font-semibold text-navy-900">
          CHF {fmt2.format(akt.praemieMonat)}
        </strong>{" "}
        pro Monat (Franchise CHF {fmt0.format(daten.anfrage.franchise)},{" "}
        {daten.anfrage.unfall ? "mit" : "ohne"} Unfall).
      </p>
      <p className="mt-1 text-xs text-navy-900/55">
        Stimmt nicht mit deiner Police überein? Wähle deine Kasse und dein genaues Produkt.
      </p>
      <div className="mt-3 grid grid-cols-[minmax(0,1fr)] gap-2 sm:grid-cols-2">
        <Feld label="Kasse" htmlFor={`${ids}-hk`}>
          <select
            id={`${ids}-hk`}
            value={akt.versicherer}
            disabled={laden}
            onChange={(e) => onKasse(e.target.value)}
            className={inputCls}
          >
            <KassenOptionen versicherer={versicherer} />
          </select>
        </Feld>
        <Feld label="Produkt" htmlFor={`${ids}-hp`}>
          <select
            id={`${ids}-hp`}
            value={wert}
            onChange={(e) => {
              const r = produkte.find((x) => produktKey(x) === e.target.value);
              if (r) onProdukt(r);
            }}
            className={inputCls}
          >
            {produkte.map((r) => (
              <option key={produktKey(r)} value={produktKey(r)}>
                {gruppe.length > 1 ? `${r.versicherer} · ` : ""}
                {r.tarif ?? MODELL_KURZ[r.modell] ?? r.modellName} · {fmt2.format(r.praemieMonat)}
              </option>
            ))}
          </select>
        </Feld>
      </div>
    </div>
  );
}

function KontaktFormular({
  eingaben,
  daten,
  modus,
  state,
  formAction,
  pending,
  onZurueck,
}: {
  eingaben: Eingaben;
  daten: ApiOk;
  modus: ErgebnisModus;
  state: PraemienLeadState;
  formAction: (fd: FormData) => void;
  pending: boolean;
  onZurueck?: () => void;
}) {
  const errs = state.fieldErrors ?? {};
  const v = state.values;
  const ids = useId();
  const ersparnis =
    daten.aktuell?.ersparnisJahr ?? daten.statistik?.sparpotenzialJahr ?? 0;
  const buttonText =
    modus === "offen"
      ? "Beratung anfragen"
      : modus === "teaser"
        ? "Vergleich jetzt freischalten"
        : "Vergleich anfordern";
  const hinweisText = `Mit Klick auf «${buttonText}» ${
    modus === "teaser" ? "siehst du sofort alle Kassennamen und wir melden uns" : "melden wir uns"
  } telefonisch oder per E-Mail, um deinen Vergleich mit dir zu besprechen. Mehr in der Datenschutzerklärung.`;
  return (
    <form
      action={formAction}
      noValidate
      className={`grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2 ${
        modus === "offen" ? "mt-8 border-t border-mist-200 pt-8" : "mt-6"
      }`}
    >
      <div className="sm:col-span-2">
        <p className="font-display text-2xl font-semibold text-navy-900">
          {modus === "offen"
            ? "Vergleich gemeinsam besprechen"
            : modus === "verborgen"
              ? `Dein Vergleich ist bereit: ${daten.anzahl} Angebote`
              : "Fast geschafft! Wohin dürfen wir deinen Vergleich senden?"}
        </p>
        <p className="mt-1 text-sm text-navy-900/60">
          {modus === "verborgen"
            ? "Wir melden uns persönlich mit deinen Ergebnissen und zeigen dir, wie viel du sparen kannst."
            : modus === "teaser"
              ? "Nach dem Absenden siehst du sofort alle Kassen mit Namen. Wir melden uns persönlich, um deinen Wechsel zu besprechen."
              : "Wir melden uns persönlich, besprechen deine Situation und übernehmen auf Wunsch den Wechsel."}
        </p>
        {modus === "teaser" && ersparnis >= 1 && (
          <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-navy-900 px-4 py-2 text-sm font-semibold text-white">
            <IconLock className="h-4 w-4" />
            {daten.aktuell
              ? `Deine Ersparnis: bis CHF ${fmt0.format(ersparnis)} pro Jahr`
              : `Bis CHF ${fmt0.format(ersparnis)} pro Jahr Unterschied`}
          </p>
        )}
      </div>

      {/* Vergleichsangaben für den Server (wird dort neu berechnet) */}
      {(
        [
          "plz",
          "bfs",
          "geburtsjahr",
          "franchise",
          "unfall",
          "modell",
          "kasse",
          "kassenmodell",
        ] as const
      ).map((k) => (
        <input key={k} type="hidden" name={k} value={eingaben[k]} />
      ))}
      <input type="hidden" name="kassentarif" value={eingaben.produkt.split("|")[2] ?? ""} />
      <input type="hidden" name="hinweisText" value={hinweisText} />
      <div
        aria-hidden
        className="absolute -left-[9999px] h-0 w-0 overflow-hidden"
      >
        <input
          type="text"
          name="company_website"
          tabIndex={-1}
          autoComplete="off"
        />
      </div>

      <fieldset className="sm:col-span-2">
        <legend className="text-sm font-semibold text-navy-900">Anrede</legend>
        <div className="mt-1.5 flex gap-2">
          {[
            ["weiblich", "Frau"],
            ["männlich", "Herr"],
          ].map(([val, label]) => (
            <label
              key={val}
              className="relative inline-flex h-11 cursor-pointer items-center rounded-full border border-mist-300 px-5 text-sm font-medium text-navy-900 transition has-[:checked]:border-navy-900 has-[:checked]:bg-navy-900 has-[:checked]:text-white has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-navy-600"
            >
              <input
                type="radio"
                name="gender"
                value={val}
                defaultChecked={v?.gender === val}
                className="sr-only"
              />
              {label}
            </label>
          ))}
        </div>
        <Fehler msg={errs.gender} />
      </fieldset>

      {(
        [
          ["firstName", "Vorname", "given-name", "text", undefined],
          ["lastName", "Nachname", "family-name", "text", undefined],
          ["phone", "Telefon", "tel", "tel", "079 123 45 67"],
          ["email", "E-Mail", "email", "email", "name@beispiel.ch"],
        ] as const
      ).map(([name, label, ac, type, ph]) => (
        <div key={name}>
          <label
            htmlFor={`${ids}-${name}`}
            className="block text-sm font-semibold text-navy-900"
          >
            {label}
          </label>
          <input
            id={`${ids}-${name}`}
            name={name}
            type={type}
            autoComplete={ac}
            placeholder={ph}
            defaultValue={v?.[name]}
            aria-invalid={errs[name] ? true : undefined}
            className={`${inputCls} ${errs[name] ? "border-red-500" : ""}`}
          />
          <Fehler msg={errs[name]} />
        </div>
      ))}

      <label className="relative flex cursor-pointer gap-4 rounded-2xl border-2 border-navy-900 bg-sky-50 p-5 sm:col-span-2">
        <input
          type="checkbox"
          name="wechselservice"
          defaultChecked={v?.wechselservice}
          className="mt-1 h-5 w-5 shrink-0 accent-navy-900"
        />
        <span>
          <span className="flex flex-wrap items-center gap-2 font-display text-lg font-semibold text-navy-900">
            Ja, ich möchte den Wechselservice
            <span className="rounded-full bg-navy-900 px-2.5 py-0.5 text-xs font-semibold text-white">
              Empfohlen
            </span>
            <span className="rounded-full border border-navy-900 px-2.5 py-0.5 text-xs font-semibold text-navy-900">
              kostenlos
            </span>
          </span>
          <span className="mt-1 block text-sm leading-relaxed text-navy-900/70">
            Jedes Jahr, sobald die neuen Prämien bekannt sind, prüfen wir für
            dich, welche Grundversicherung am günstigsten ist. Rechtzeitig vor
            der Kündigungsfrist am 30. November melden wir uns bei dir. So dämpfst du
            den Prämienanstieg Jahr für Jahr. Jederzeit kündbar.
          </span>
        </span>
      </label>

      {state.formError && (
        <p
          className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800 sm:col-span-2"
          role="alert"
        >
          {state.formError}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className={`${primaryBtn} sm:col-span-2`}
      >
        {pending ? "Wird gesendet …" : buttonText}
        {!pending && <IconArrowRight className="h-5 w-5" />}
      </button>
      <p className="text-center text-xs leading-relaxed text-navy-900/60 sm:col-span-2">
        {hinweisText.replace(" Mehr in der Datenschutzerklärung.", "")} Mehr in der{" "}
        <a href="/datenschutz" target="_blank" className="font-medium underline underline-offset-2">
          Datenschutzerklärung
        </a>
        .
      </p>
      <p className="flex items-start justify-center gap-2 text-center text-xs leading-relaxed text-navy-900/55 sm:col-span-2">
        <IconShield className="mt-0.5 h-4 w-4 shrink-0" />
        Kostenlos und unverbindlich. Deine Daten bleiben bei uns und werden ohne
        deine Zustimmung nicht weitergegeben.
      </p>
      {onZurueck && (
        <div className="sm:col-span-2">
          <ZurueckLink onClick={onZurueck} label="Zurück zum Ergebnis" />
        </div>
      )}
    </form>
  );
}

function Fehler({ msg }: { msg?: string }) {
  return msg ? (
    <p className="mt-1.5 text-sm text-red-700" role="alert">
      {msg}
    </p>
  ) : null;
}

const QUELLE_TEXT = (quelle: string) =>
  `Quelle: ${quelle}. Monatsprämien Grundversicherung, auf 10 Rappen gerundet. Hausarzt-, HMO- und Telmed-Modelle sind teilweise nur in bestimmten Gemeinden erhältlich.`;

const WEITER = [
  "Wir melden uns persönlich per Telefon oder E-Mail.",
  "Wir prüfen mit dir Modell, Franchise und Zusatzversicherungen.",
  "Wir erledigen Kündigung und Anmeldung, du musst nichts tun.",
];

/** PDF mit dem Prämienvergleich (Top 25) */
function praemienBericht(daten: ApiOk, vorname: string | undefined, heute: string | null): PdfBericht {
  const a = daten.anfrage;
  const alter =
    a.altersgruppe === "kinder" ? "Kind" : a.altersgruppe === "junge_erwachsene" ? "Junge Erwachsene" : "Erwachsene";
  const akt = daten.aktuell;
  const best = daten.resultate[0];
  const liste = daten.resultate.slice(0, 25);
  const modell = (r: Resultat) => `${MODELL_KURZ[r.modell] ?? r.modellName}${r.tarif ? ` · ${r.tarif}` : ""}`;
  const frist = heute ? naechsterTermin(heute, 11, 30) : null;
  const fristText = !frist
    ? null
    : frist.tage === 0
      ? "**Heute ist der letzte Tag:** Die Kündigung muss bis 30. November bei deiner Kasse eintreffen. Ruf uns am besten direkt an."
      : frist.tage <= 45
        ? `**Noch ${frist.tage} ${frist.tage === 1 ? "Tag" : "Tage"} bis zur Kündigungsfrist am 30. November.** Ruf uns am besten direkt an, damit die Kündigung rechtzeitig eintrifft.`
        : `**Nächster Wechsel per 1. Januar ${frist.jahr + 1}:** Die Kündigung muss bis 30. November ${frist.jahr} bei deiner Kasse eintreffen.`;
  return {
    dateiname: `finsion-praemienvergleich-${JAHR}.pdf`,
    art: `Prämienvergleich ${JAHR}`,
    titel: vorname ? `Dein Prämienvergleich, ${vorname}` : "Dein Prämienvergleich",
    chips: [
      `${a.gemeinde ?? a.ort} (${a.kanton})`,
      alter,
      `Franchise CHF ${fmt0.format(a.franchise)}`,
      `${a.unfall ? "mit" : "ohne"} Unfall`,
    ],
    bloecke: [
      akt
        ? {
            art: "highlight",
            label: akt.ersparnisJahr > 0 ? "Dein Sparpotenzial" : "Deine heutige Prämie",
            wert:
              akt.ersparnisJahr > 0
                ? `ca. CHF ${fmt0.format(akt.ersparnisJahr)} pro Jahr`
                : `CHF ${fmt2.format(akt.praemieMonat)} pro Monat`,
            text: `Heute bei **${kassenName(akt.versicherer)}**, ${akt.tarif ?? akt.modellName}: ca. CHF ${fmt2.format(akt.praemieMonat)} pro Monat. ${
              akt.ersparnisJahr > 0
                ? `Mit dem günstigsten Angebot sparst du ca. CHF ${fmt0.format(akt.ersparnisJahr)} pro Jahr.`
                : "Du bist bereits bei einem der günstigsten Angebote."
            }`,
          }
        : {
            art: "highlight",
            label: "Günstigstes Angebot",
            wert: best ? `CHF ${fmt2.format(best.praemieMonat)} pro Monat` : "Keine Angebote gefunden",
            text: best ? `**${best.versicherer}**, ${modell(best)}.` : undefined,
            zeilen:
              daten.statistik && daten.statistik.sparpotenzialJahr > 0
                ? [{ label: "Unterschied günstigste zu teuerster Kasse", wert: `CHF ${fmt0.format(daten.statistik.sparpotenzialJahr)} pro Jahr` }]
                : undefined,
          },
      ...(fristText ? [{ art: "hinweis" as const, ton: "gelb" as const, text: fristText }] : []),
      {
        art: "ueberschrift",
        text: liste.length < daten.resultate.length ? `Deine ${liste.length} günstigsten Angebote` : "Deine günstigsten Angebote",
      },
      {
        art: "tabelle",
        spalten: [
          { titel: "#", anteil: 0.55, leise: true },
          { titel: "Kasse und Modell", anteil: 5, fett: true },
          { titel: "CHF pro Monat", anteil: 2.1, rechts: true },
        ],
        zeilen: liste.map((r) => {
          const istHeute = !!akt && r.versicherer === akt.versicherer && r.praemieMonat === akt.praemieMonat;
          const spart = akt ? (akt.praemieMonat - r.praemieMonat) * 12 : 0;
          return {
            zellen: [String(r.rang), r.versicherer, fmt2.format(r.praemieMonat)],
            unter: [
              "",
              modell(r),
              spart >= 1
                ? `spart ${fmt0.format(spart)} / Jahr`
                : r.mehrkostenJahr > 0
                  ? `+ ${fmt0.format(r.mehrkostenJahr)} / Jahr`
                  : "günstigstes",
            ],
            markiert: istHeute,
            etikett: istHeute ? { text: "heute", spalte: 1 } : undefined,
          };
        }),
      },
      { art: "text", klein: true, text: QUELLE_TEXT(daten.quelle) },
      { art: "ueberschrift", text: "So geht es weiter" },
      { art: "schritte", items: WEITER },
    ],
    rechtliches: [
      "Unverbindlicher Vergleich ohne Gewähr. Die Leistungen der Grundversicherung sind bei allen Krankenkassen gesetzlich gleich. Massgebend sind die Prämien und Bedingungen der jeweiligen Krankenkasse.",
    ],
    kontaktText: "Wir melden uns persönlich und erledigen auf Wunsch den ganzen Wechsel. Du erreichst uns auch direkt:",
  };
}

function Danke({
  vorname,
  wechselservice,
  daten,
  onNeu,
}: {
  vorname?: string;
  wechselservice?: boolean;
  daten: ApiOk | null;
  onNeu: () => void;
}) {
  const heute = useTodayKey();
  return (
    <div role="status">
      <Fortschritt schritt={3} />
      <div className="flex items-start gap-4">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-navy-900 text-white">
          <IconCheck className="h-6 w-6" />
        </span>
        <div className="min-w-0">
          <p className="font-display text-2xl font-semibold text-navy-900">
            {daten
              ? `Geschafft${vorname ? `, ${vorname}` : ""}! Deine Kassen sind freigeschaltet.`
              : `Danke${vorname ? `, ${vorname}` : ""}!`}
          </p>
          <p className="mt-1 text-navy-900/70">
            Wir melden uns persönlich bei dir, besprechen deinen Vergleich und
            erledigen auf Wunsch den ganzen Wechsel.
          </p>
          {wechselservice && (
            <p className="mt-3 flex items-start gap-2 rounded-2xl bg-sky-100 px-3 py-2 text-sm font-semibold text-navy-900">
              <IconCheck className="mt-0.5 h-4 w-4 shrink-0" />
              Wechselservice aktiviert: Wir melden uns jedes Jahr mit dem neuen
              Vergleich.
            </p>
          )}
        </div>
      </div>

      {daten && (
        <>
          <PdfDownload bericht={() => praemienBericht(daten, vorname, heute)} label="Vergleich als PDF" className="mt-5" />
          <p className="mt-8 font-display text-xl font-semibold text-navy-900">
            Deine günstigsten Angebote
          </p>
          <Ergebnisliste daten={daten} />
        </>
      )}

      <div className="mt-8 rounded-3xl bg-mist-50 p-5">
        <p className="font-display text-lg font-semibold text-navy-900">
          So geht es weiter
        </p>
        <ol className="mt-3 grid gap-2 text-sm text-navy-900/75">
          {WEITER.map((t, i) => (
            <li key={t} className="flex items-start gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-navy-900 text-xs font-semibold text-white">
                {i + 1}
              </span>
              {t}
            </li>
          ))}
        </ol>
        <FristHinweis kontext="danke" />
        <a
          href={PHONE_HREF}
          className="mt-4 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-navy-900 px-6 font-semibold text-white sm:w-auto"
        >
          <IconPhone className="h-4 w-4" />
          Direkt anrufen: {COMPANY.phone}
        </a>
      </div>
      <ZurueckLink onClick={onNeu} label="Neuen Vergleich starten" />
    </div>
  );
}
