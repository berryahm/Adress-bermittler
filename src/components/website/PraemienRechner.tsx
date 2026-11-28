"use client";

import { useActionState, useId, useRef, useState } from "react";
import {
  submitPraemienLead,
  type PraemienLeadState,
} from "@/app/(website)/praemien-actions";
import { IconArrowRight, IconCheck, IconRestart, IconShield } from "./Icons";

/**
 * Darstellung der Ergebnisse:
 *  - "teaser":    Sparpotenzial + Top 3 mit verdeckten Namen → Kontakt → voller Vergleich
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
  bfs: string;
};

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
    franchise: "300",
    unfall: "ja",
    modell: "alle",
    kasse: "",
    kassenmodell: "standard",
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

  const kind = istKind(eingaben.geburtsjahr);
  const franchisen = kind ? FRANCHISEN_KIND : FRANCHISEN_ERW;

  const setze = <K extends keyof Eingaben>(k: K, v: Eingaben[K]) =>
    setEingaben((e) => {
      const neu = { ...e, [k]: v };
      if (k === "geburtsjahr") {
        const liste = istKind(String(v)) ? FRANCHISEN_KIND : FRANCHISEN_ERW;
        if (!liste.includes(Number(neu.franchise)))
          neu.franchise = String(liste[0]);
      }
      if (k === "plz") neu.bfs = "";
      return neu;
    });

  const nachOben = () =>
    requestAnimationFrame(() =>
      topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }),
    );

  async function vergleichen(bfs?: string) {
    setFehler(null);
    const j = Number(eingaben.geburtsjahr);
    if (!/^\d{4}$/.test(eingaben.plz))
      return setFehler("Bitte gib eine 4-stellige PLZ ein.");
    if (!(j >= 1900 && j <= JAHR))
      return setFehler("Bitte gib ein gültiges Geburtsjahr ein, z. B. 1988.");
    setLaden(true);
    const params = new URLSearchParams({
      plz: eingaben.plz,
      geburtsjahr: eingaben.geburtsjahr,
      franchise: eingaben.franchise,
      unfall: eingaben.unfall,
      modell: eingaben.modell,
      kassenmodell: eingaben.kassenmodell,
    });
    if (eingaben.kasse) params.set("kasse", eingaben.kasse);
    const b = bfs ?? eingaben.bfs;
    if (b) params.set("bfs", b);
    try {
      const res = await fetch(`/api/praemien?${params}`);
      const json = await res.json();
      if (json.status === "gemeinde_waehlen") {
        setOptionen(json.optionen);
        setSchritt("gemeinde");
      } else if (json.status === "ok") {
        setDaten(json);
        setEingaben((e) => ({ ...e, bfs: b ?? "" }));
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
          daten={modus === "verborgen" ? null : daten}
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
                ? "Kinder: CHF 0 bis 600"
                : "Je höher, desto tiefer die Prämie"
            }
          >
            <select
              id={`${ids}-fr`}
              value={eingaben.franchise}
              onChange={(e) => setze("franchise", e.target.value)}
              className={inputCls}
            >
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
                  {versicherer.map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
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
        daten && (
          <div aria-live="polite">
            <Zusammenfassung daten={daten} onNeu={neuStarten} />

            {schritt === "ergebnis" && modus === "teaser" && (
              <>
                <Teaser daten={daten} />
                <button
                  type="button"
                  onClick={() => {
                    setSchritt("kontakt");
                    nachOben();
                  }}
                  className={`${primaryBtn} mt-6 w-full`}
                >
                  Vollständigen Vergleich erhalten
                  <IconArrowRight className="h-5 w-5" />
                </button>
                <p className="mt-2 text-center text-xs text-navy-900/55">
                  Kostenlos und unverbindlich. Wir zeigen dir alle Kassen mit
                  Namen.
                </p>
              </>
            )}

            {modus === "offen" && <Ergebnisliste daten={daten} />}

            {(schritt === "kontakt" || modus === "offen") && (
              <KontaktFormular
                eingaben={eingaben}
                daten={daten}
                modus={modus}
                state={state}
                formAction={formAction}
                pending={pending}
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

function Teaser({ daten }: { daten: ApiOk }) {
  const s = daten.statistik;
  const akt = daten.aktuell;
  if (!s)
    return (
      <p className="mt-6 text-navy-900/70">
        Für diese Angaben haben wir keine Prämien gefunden.
      </p>
    );
  const ersparnis = akt ? akt.ersparnisJahr : s.sparpotenzialJahr;
  return (
    <div className="mt-6">
      <div className="rounded-3xl bg-navy-900 p-6 text-white">
        <p className="text-sm text-white/65">
          {akt
            ? `Deine mögliche Ersparnis pro Jahr gegenüber ${akt.versicherer}`
            : "Sparpotenzial pro Jahr in deiner Region"}
        </p>
        {ersparnis > 0 ? (
          <p className="mt-1 whitespace-nowrap font-display text-4xl font-semibold tabular-nums sm:text-5xl">
            <span className="text-2xl font-medium text-white/70">
              {akt ? "ca." : "bis"} CHF
            </span>{" "}
            {fmt0.format(ersparnis)}
          </p>
        ) : (
          <p className="mt-1 font-display text-2xl font-semibold">
            Du bist bereits sehr günstig versichert. Wir prüfen gerne Modell und
            Franchise.
          </p>
        )}
        <p className="mt-3 text-sm text-white/70">
          {daten.anzahl} Angebote verglichen · ab CHF{" "}
          {fmt2.format(s.guenstigsteMonat)} pro Monat
          {akt && ` · heute ca. CHF ${fmt2.format(akt.praemieMonat)}`}
        </p>
      </div>

      <p className="mt-6 text-sm font-semibold text-navy-900">
        Deine drei günstigsten Angebote
      </p>
      <ol className="mt-3 grid grid-cols-[minmax(0,1fr)] gap-2">
        {daten.resultate.slice(0, 3).map((r) => (
          <li
            key={r.rang}
            className="flex items-center gap-3 rounded-2xl border border-mist-200 bg-white px-4 py-3"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sky-100 font-display font-semibold text-navy-900">
              {r.rang}
            </span>
            <span className="min-w-0 flex-1">
              <span
                aria-hidden
                className="block select-none truncate font-semibold text-navy-900 blur-[5px]"
              >
                Krankenkasse {"■".repeat(6 + (r.rang % 3))}
              </span>
              <span className="sr-only">Name nach Anfrage sichtbar</span>
              <span className="block truncate text-xs text-navy-900/55">
                {MODELL_KURZ[r.modell] ?? r.modellName}
              </span>
            </span>
            <span className="shrink-0 text-right">
              <span className="block font-display text-lg font-semibold tabular-nums text-navy-900">
                {fmt2.format(r.praemieMonat)}
              </span>
              <span className="block text-xs text-navy-900/50">
                CHF / Monat
              </span>
            </span>
          </li>
        ))}
      </ol>
      <Quelle daten={daten} />
    </div>
  );
}

function Ergebnisliste({ daten }: { daten: ApiOk }) {
  const [alle, setAlle] = useState(false);
  const liste = alle ? daten.resultate : daten.resultate.slice(0, 10);
  const akt = daten.aktuell;
  return (
    <div className="mt-6">
      {akt && (
        <div className="mb-4 rounded-2xl bg-sky-50 px-4 py-3 text-sm text-navy-900/80">
          Heute bei{" "}
          <strong className="font-semibold text-navy-900">
            {akt.versicherer}
          </strong>
          , {akt.modellName}: ca. CHF {fmt2.format(akt.praemieMonat)} pro Monat
          {akt.ersparnisJahr > 0 && (
            <>
              {" "}
              · Ersparnis mit dem günstigsten Angebot:{" "}
              <strong className="font-semibold text-navy-900">
                ca. CHF {fmt0.format(akt.ersparnisJahr)} pro Jahr
              </strong>
            </>
          )}
        </div>
      )}
      <p className="mb-2 flex justify-between px-4 text-xs font-semibold uppercase tracking-[0.12em] text-navy-900/45">
        <span>Kasse und Modell</span>
        <span className="text-right">CHF pro Monat</span>
      </p>
      <ol className="divide-y divide-mist-200 overflow-hidden rounded-2xl border border-mist-200">
        {liste.map((r) => (
          <li
            key={`${r.rang}-${r.versicherer}-${r.tarif}`}
            className="flex items-start gap-3 bg-white px-4 py-3"
          >
            <span className="w-6 shrink-0 pt-0.5 text-sm font-semibold text-navy-900/40 tabular-nums">
              {r.rang}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold leading-snug text-navy-900">
                {r.versicherer}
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
                {r.mehrkostenJahr > 0
                  ? `+ ${fmt0.format(r.mehrkostenJahr)} / Jahr`
                  : "günstigstes"}
              </span>
            </span>
          </li>
        ))}
      </ol>
      {daten.resultate.length > 10 && (
        <button
          type="button"
          onClick={() => setAlle((a) => !a)}
          className="mt-3 text-sm font-semibold text-navy-900 underline underline-offset-2"
        >
          {alle
            ? "Weniger anzeigen"
            : `Alle ${daten.resultate.length} Angebote anzeigen`}
        </button>
      )}
      <Quelle daten={daten} />
    </div>
  );
}

function Quelle({ daten }: { daten: ApiOk }) {
  return (
    <p className="mt-3 text-[11px] leading-relaxed text-navy-900/45">
      Quelle: {daten.quelle}. Monatsprämien Grundversicherung, auf 10 Rappen
      gerundet. Hausarzt-, HMO- und Telmed-Modelle sind teilweise nur in
      bestimmten Gemeinden erhältlich.
    </p>
  );
}

function KontaktFormular({
  eingaben,
  daten,
  modus,
  state,
  formAction,
  pending,
}: {
  eingaben: Eingaben;
  daten: ApiOk;
  modus: ErgebnisModus;
  state: PraemienLeadState;
  formAction: (fd: FormData) => void;
  pending: boolean;
}) {
  const errs = state.fieldErrors ?? {};
  const v = state.values;
  const ids = useId();
  return (
    <form
      action={formAction}
      noValidate
      className="mt-8 grid gap-4 border-t border-mist-200 pt-8 sm:grid-cols-2"
    >
      <div className="sm:col-span-2">
        <p className="font-display text-2xl font-semibold text-navy-900">
          {modus === "offen"
            ? "Vergleich gemeinsam besprechen"
            : modus === "verborgen"
              ? `Dein Vergleich ist bereit: ${daten.anzahl} Angebote`
              : "Wohin dürfen wir deinen Vergleich senden?"}
        </p>
        <p className="mt-1 text-sm text-navy-900/60">
          {modus === "verborgen"
            ? "Wir melden uns persönlich mit deinen Ergebnissen und zeigen dir, wie viel du sparen kannst."
            : "Wir melden uns persönlich, besprechen deine Situation und übernehmen auf Wunsch den Wechsel."}
        </p>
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
              kostenlos
            </span>
          </span>
          <span className="mt-1 block text-sm leading-relaxed text-navy-900/70">
            Jedes Jahr, sobald die neuen Prämien bekannt sind, prüfen wir für
            dich, welche Grundversicherung am günstigsten ist, und melden uns
            rechtzeitig vor der Kündigungsfrist am 30. November. So dämpfst du
            den Prämienanstieg Jahr für Jahr. Jederzeit kündbar.
          </span>
        </span>
      </label>

      <label className="flex items-start gap-3 text-sm leading-relaxed text-navy-900/80 sm:col-span-2">
        <input
          type="checkbox"
          name="consent"
          defaultChecked={v?.consent}
          className="mt-1 h-4 w-4 shrink-0 accent-navy-900"
        />
        <span>
          Ich möchte von der Finsion GmbH telefonisch oder per E-Mail
          kontaktiert werden und akzeptiere die{" "}
          <a
            href="/datenschutz"
            className="font-medium text-navy-900 underline underline-offset-2"
          >
            Datenschutzerklärung
          </a>
          .
        </span>
      </label>
      <div className="sm:col-span-2">
        <Fehler msg={errs.consent} />
      </div>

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
        {pending
          ? "Wird gesendet …"
          : modus === "offen"
            ? "Beratung anfragen"
            : "Vergleich anfordern"}
        {!pending && <IconArrowRight className="h-5 w-5" />}
      </button>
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
  return (
    <div role="status">
      <div className="flex items-start gap-4">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-navy-900 text-white">
          <IconCheck className="h-6 w-6" />
        </span>
        <div>
          <p className="font-display text-2xl font-semibold text-navy-900">
            Danke{vorname ? `, ${vorname}` : ""}!
          </p>
          <p className="mt-1 text-navy-900/70">
            Wir melden uns persönlich bei dir, um deinen Vergleich zu besprechen
            und dir zu zeigen, wie du am meisten sparst.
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
          <p className="mt-8 font-display text-xl font-semibold text-navy-900">
            Dein vollständiger Vergleich
          </p>
          <Ergebnisliste daten={daten} />
        </>
      )}
      <ZurueckLink onClick={onNeu} label="Neuen Vergleich starten" />
    </div>
  );
}
