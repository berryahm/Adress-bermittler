"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { submitVorsorgeLead } from "@/app/(website)/vorsorge-actions";
import { pruefeEmailAdresse } from "@/app/(website)/email-actions";
import { COMPANY } from "@/lib/constants";
import {
  berechne3a,
  jahreBisPension,
  jahresbetrag,
  KANTONE,
  KONFIG,
  LABELS,
  limitsFuer,
  monatsMax,
  steuerSpanne,
  type Bestand,
  type Erfahrung,
  type Risiko,
} from "@/lib/saeule3a";
import { inOrt, steuerHinweis, steuerSpanneOrt, type Steuer3aOrt } from "@/lib/steuer3a";
import type { PdfBericht } from "@/lib/pdf/bericht";
import { PHONE_HREF } from "@/lib/site";
import { meldeConversion, meldeRechnerStart } from "@/lib/tracking";
import { emailPlausibel, namePlausibel, telefonPlausibel, wirktWieBot } from "@/lib/validation";
import {
  IconArrowRight,
  IconCheck,
  IconClock,
  IconLock,
  IconPhone,
  IconPin,
  IconRestart,
  IconShield,
  IconSpark,
} from "./Icons";
import { Fett } from "./Fett";
import { PdfDownload } from "./PdfDownload";

/* ------------------------------------------------------------------ */
/* Helfer                                                              */
/* ------------------------------------------------------------------ */
const fmt = (n: number) =>
  new Intl.NumberFormat("de-CH", { maximumFractionDigits: 0 })
    .format(n)
    .replace(/’/g, "'");
const chf = (n: number) => `CHF ${fmt(n)}`;
const pct = (r: number) => `${(r * 100).toFixed(1)} %`;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

const NAME_RE = /^\p{L}[\p{L}\p{M}' .-]*$/u;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;
const EMAIL_TYPOS: Record<string, string> = {
  "gmial.com": "gmail.com", "gmai.com": "gmail.com", "gamil.com": "gmail.com",
  "gmail.co": "gmail.com", "gmail.ch": "gmail.com", "bluewin.com": "bluewin.ch",
  "bluwin.ch": "bluewin.ch", "bluewin.c": "bluewin.ch", "hotmial.com": "hotmail.com",
  "hotmail.co": "hotmail.com", "outlok.com": "outlook.com", "icloud.co": "icloud.com",
  "gmx.c": "gmx.ch",
};

/** «anna» oder «ANNA» → «Anna»; gemischte Schreibweise bleibt */
const gross = (s: string) =>
  s === s.toLowerCase() || s === s.toUpperCase()
    ? s.toLowerCase().replace(/(^|[\s'-])(\p{L})/gu, (_m, a, b) => a + b.toUpperCase())
    : s;

function parseGeburt(s: string) {
  const m = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(s);
  if (!m) return null;
  const d = +m[1], mo = +m[2], y = +m[3];
  const dt = new Date(y, mo - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === mo - 1 && dt.getDate() === d ? dt : null;
}
function alterVon(dt: Date) {
  const t = new Date();
  let a = t.getFullYear() - dt.getFullYear();
  const md = t.getMonth() - dt.getMonth();
  if (md < 0 || (md === 0 && t.getDate() < dt.getDate())) a--;
  return a;
}
const isoDatum = (dt: Date) =>
  `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;

function normTelefon(raw: string) {
  let d = raw.replace(/[^\d+]/g, "");
  if (d.startsWith("+41")) d = d.slice(3);
  else if (d.startsWith("0041")) d = d.slice(4);
  else if (d.startsWith("41") && d.length === 11) d = d.slice(2);
  d = d.replace(/\D/g, "");
  if (d.startsWith("0")) d = d.slice(1);
  return /^[1-9]\d{8}$/.test(d) ? d : null;
}
const fmtTelefon = (d: string) => `${d.slice(0, 2)} ${d.slice(2, 5)} ${d.slice(5, 7)} ${d.slice(7)}`;

const gueltigePlz = (p: string) => /^\d{4}$/.test(p) && +p >= 1000 && +p <= 9699;
function regionAusPlz(p: string) {
  const n = +p;
  if (n >= 6500 && n < 7000) return "Tessin";
  return (
    {
      1: "Westschweiz", 2: "Jura & Drei-Seen-Land", 3: "Bern & Oberwallis",
      4: "Nordwestschweiz", 5: "Aargau", 6: "Zentralschweiz", 7: "Graubünden",
      8: "Zürich & Ostschweiz", 9: "Ostschweiz",
    } as Record<string, string>
  )[p[0]];
}

/**
 * Leichte Fragen zuerst, die Kontaktdaten am Schluss. Vor dem Namen zeigt der
 * Rechner ein erstes Ergebnis, damit klar ist, wofür die Angaben nötig sind.
 */
const SCHRITTE = [
  "bestand", "erfahrung", "risiko", "budget", "geburt",
  "plz", "name", "telefon", "email",
] as const;

/** Wann die Person am liebsten angerufen wird (freiwillig) */
const ERREICHBAR = [
  ["vormittag", "Vormittags"],
  ["nachmittag", "Nachmittags"],
  ["abend", "Abends"],
] as const;
type Erreichbar = "" | (typeof ERREICHBAR)[number][0];
type Schritt = (typeof SCHRITTE)[number];

type Werte = {
  anrede: "" | "weiblich" | "männlich";
  vorname: string;
  nachname: string;
  geburtsdatum: string;
  bestand?: Bestand;
  erfahrung?: Erfahrung;
  risiko?: Risiko;
  sparbetrag: number;
  plz: string;
  telefon: string;
  erreichbar: Erreichbar;
  email: string;
  website: string;
};

const HINWEIS_TEXT =
  "Mit Klick auf «Vergleich anzeigen» erstellen wir deinen persönlichen 3a-Vergleich und besprechen ihn telefonisch oder per E-Mail mit dir. Mehr in der Datenschutzerklärung.";

/* ------------------------------------------------------------------ */
/* Komponente                                                          */
/* ------------------------------------------------------------------ */
export function Saeule3aVergleich({ jahr }: { jahr: number }) {
  const limit = useMemo(() => limitsFuer(jahr), [jahr]);
  const maxMonat = monatsMax(limit.max);

  const [werte, setWerte] = useState<Werte>({
    anrede: "", vorname: "", nachname: "", geburtsdatum: "",
    sparbetrag: 300, plz: "", telefon: "", erreichbar: "", email: "", website: "",
  });
  const [schritt, setSchritt] = useState(0);
  const [fehler, setFehler] = useState<{ text: string; feld?: string } | null>(null);
  const [phase, setPhase] = useState<"form" | "analyse" | "ergebnis">("form");
  const [analyseStand, setAnalyseStand] = useState(-1);
  const [gesendet, setGesendet] = useState<boolean | null>(null);
  const [ortInfo, setOrtInfo] = useState<{ plz: string; ort: string; kanton: string } | null>(null);
  const [steuerInfo, setSteuerInfo] = useState<Steuer3aOrt | null>(null);
  const [emailVorschlag, setEmailVorschlag] = useState<string | null>(null);
  const [interaktion, setInteraktion] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const autoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Bot-Erkennung: Zeit vom Seitenaufruf bis zum Absenden
  const startRef = useRef(0);
  const sendetRef = useRef(false);
  // «Rechner gestartet» nur einmal pro Seitenaufruf melden
  const gestartetRef = useRef(false);
  useEffect(() => {
    startRef.current = Date.now();
  }, []);

  const id = SCHRITTE[schritt];
  const alter = useMemo(() => {
    const dt = parseGeburt(werte.geburtsdatum);
    return dt ? alterVon(dt) : -1;
  }, [werte.geburtsdatum]);

  const setze = <K extends keyof Werte>(k: K, v: Werte[K]) => {
    setWerte((w) => ({ ...w, [k]: v }));
    if (fehler?.feld === k) setFehler(null);
  };

  /* Sichtbarkeit + Fokus nach jedem Schrittwechsel (erst nach Interaktion) */
  useEffect(() => {
    if (!interaktion || !boxRef.current) return;
    const box = boxRef.current;
    const top = box.getBoundingClientRect().top;
    const header = 84;
    const mobil = window.innerWidth <= 960;
    if (top < header || (mobil ? top > header + 8 : top > window.innerHeight * 0.45)) {
      window.scrollTo({ top: window.scrollY + top - header, behavior: "smooth" });
    }
    if (phase === "form") {
      // [data-fokus] zuerst: Beim Zwischenergebnis soll keine Tastatur aufgehen
      const ziel =
        box.querySelector<HTMLElement>("[data-step] [data-fokus]") ??
        box.querySelector<HTMLElement>("[data-step] input:not([type=hidden]):not([tabindex='-1'])") ??
        box.querySelector<HTMLElement>("[data-step-titel]");
      ziel?.focus({ preventScroll: true });
    }
  }, [schritt, phase, interaktion]);

  /* PLZ → Ort/Kanton (BAG-Prämienregionen) */
  useEffect(() => {
    const plz = werte.plz;
    if (!gueltigePlz(plz)) return;
    const ctrl = new AbortController();
    fetch(`/api/ort?plz=${plz}`, { signal: ctrl.signal })
      .then((r) => r.json())
      .then((d) => {
        const o = d.orte?.[0];
        if (o) setOrtInfo({ plz, ort: o.ort, kanton: o.kanton });
      })
      .catch(() => {});
    // Steuerersparnis am Wohnort (ESTV-Daten pro Gemeinde)
    fetch(`/api/steuer3a?plz=${plz}`, { signal: ctrl.signal })
      .then((r) => r.json())
      .then((d) => {
        if (d.status === "ok" && d.steuer?.plz === plz) setSteuerInfo(d.steuer);
      })
      .catch(() => {});
    return () => ctrl.abort();
  }, [werte.plz]);
  /** Nur gültig, solange die PLZ zur Abfrage passt */
  const ort = ortInfo && ortInfo.plz === werte.plz ? ortInfo : null;
  const steuer = steuerInfo && steuerInfo.plz === werte.plz ? steuerInfo : null;

  const ortLabel = ort
    ? `${ort.ort} (${ort.kanton})`
    : regionAusPlz(werte.plz) ?? werte.plz;

  /* ---------------- Validierung ---------------- */
  function pruefe(s: Schritt, w: Werte): { text: string; feld?: string } | null {
    switch (s) {
      case "name": {
        if (!w.anrede) return { text: "Bitte wähle eine Anrede.", feld: "anrede" };
        const v = w.vorname.trim().replace(/\s+/g, " ");
        const n = w.nachname.trim().replace(/\s+/g, " ");
        if (v.length < 2 || !NAME_RE.test(v)) return { text: "Bitte gib deinen Vornamen ein.", feld: "vorname" };
        if (n.length < 2 || !NAME_RE.test(n)) return { text: "Bitte gib deinen Nachnamen ein.", feld: "nachname" };
        if (!namePlausibel(v)) return { text: "Bitte gib deinen echten Vornamen ein.", feld: "vorname" };
        if (!namePlausibel(n)) return { text: "Bitte gib deinen echten Nachnamen ein.", feld: "nachname" };
        return null;
      }
      case "geburt": {
        const dt = parseGeburt(w.geburtsdatum.trim());
        if (!dt) return { text: "Bitte gib ein gültiges Datum im Format TT.MM.JJJJ ein.", feld: "geburtsdatum" };
        const a = alterVon(dt);
        if (a < 18) return { text: "Der 3a-Vergleich ist ab 18 Jahren möglich.", feld: "geburtsdatum" };
        if (a >= 70) return { text: "Ab 70 Jahren sind keine Einzahlungen in die Säule 3a mehr möglich.", feld: "geburtsdatum" };
        return null;
      }
      case "bestand":
      case "erfahrung":
      case "risiko":
        return w[s] ? null : { text: "Bitte wähle eine Option." };
      case "budget":
        return null;
      case "plz":
        return gueltigePlz(w.plz)
          ? null
          : { text: "Bitte gib eine gültige Schweizer Postleitzahl ein (4 Ziffern).", feld: "plz" };
      case "telefon":
        if (!normTelefon(w.telefon))
          return { text: "Bitte gib eine gültige Schweizer Telefonnummer ein, z. B. 079 123 45 67.", feld: "telefon" };
        return telefonPlausibel(w.telefon) ? null : { text: "Bitte gib deine echte Telefonnummer ein.", feld: "telefon" };
      case "email":
        if (!EMAIL_RE.test(w.email.trim())) return { text: "Bitte gib eine gültige E-Mail-Adresse ein.", feld: "email" };
        return emailPlausibel(w.email) ? null : { text: "Bitte gib deine echte E-Mail-Adresse ein.", feld: "email" };
    }
  }

  function weiter(w: Werte = werte) {
    setInteraktion(true);
    const f = pruefe(id, w);
    if (f) {
      setFehler(f);
      return;
    }
    setFehler(null);
    // Eingaben aufbereiten (Gross-/Kleinschreibung, Telefonformat)
    if (id === "name")
      setWerte((x) => ({ ...x, vorname: gross(x.vorname.trim().replace(/\s+/g, " ")), nachname: gross(x.nachname.trim().replace(/\s+/g, " ")) }));
    if (id === "telefon") {
      const d = normTelefon(w.telefon);
      if (d) setWerte((x) => ({ ...x, telefon: fmtTelefon(d) }));
    }
    if (schritt < SCHRITTE.length - 1) setSchritt(schritt + 1);
    else abschliessen(w);
  }

  function waehle(feld: "bestand" | "erfahrung" | "risiko", wert: string) {
    if (!gestartetRef.current) {
      gestartetRef.current = true;
      meldeRechnerStart("vorsorge");
    }
    const neu = { ...werte, [feld]: wert } as Werte;
    setWerte(neu);
    setFehler(null);
    if (autoTimer.current) clearTimeout(autoTimer.current);
    autoTimer.current = setTimeout(() => weiter(neu), 280);
  }

  async function abschliessen(w: Werte) {
    if (sendetRef.current) return;
    sendetRef.current = true;
    // Gibt es die E-Mail-Domain? Sonst zurück zum Schritt mit Hinweis
    const emailHinweis = await pruefeEmailAdresse(w.email.trim()).catch(() => null);
    if (emailHinweis) {
      sendetRef.current = false;
      setFehler({ text: emailHinweis, feld: "email" });
      return;
    }
    const sekunden = Math.round((Date.now() - startRef.current) / 1000);
    const dt = parseGeburt(w.geburtsdatum)!;
    const tel = normTelefon(w.telefon)!;
    const q = new URLSearchParams(window.location.search);
    const tracking: Record<string, string> = {};
    ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "gclid", "fbclid"].forEach((k) => {
      const v = q.get(k);
      if (v) tracking[k] = v;
    });
    setPhase("analyse");
    setAnalyseStand(0);
    const reduziert = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ms = reduziert ? 250 : 600;
    const animation = (async () => {
      for (let i = 0; i < 6; i++) {
        setAnalyseStand(i);
        await new Promise((r) => setTimeout(r, ms));
      }
      setAnalyseStand(6);
      await new Promise((r) => setTimeout(r, reduziert ? 100 : 350));
    })();
    const senden = submitVorsorgeLead({
      anrede: w.anrede,
      vorname: gross(w.vorname.trim()),
      nachname: gross(w.nachname.trim()),
      geburtsdatum: isoDatum(dt),
      bestand: w.bestand!,
      erfahrung: w.erfahrung!,
      risiko: w.risiko!,
      sparbetrag: w.sparbetrag,
      plz: w.plz,
      telefon: `+41${tel}`,
      erreichbar: w.erreichbar,
      email: w.email.trim(),
      hinweisText: HINWEIS_TEXT,
      tracking,
      website: w.website,
      sekunden,
    })
      .then((r) => r.ok)
      .catch(() => false);
    const [ok] = await Promise.all([senden, animation]);
    setGesendet(ok);
    if (ok && !wirktWieBot(w.website, sekunden)) meldeConversion("vorsorge", { email: w.email, telefon: `+41${tel}` });
    setPhase("ergebnis");
    sendetRef.current = false;
  }

  function neuStarten() {
    setWerte((w) => ({ ...w, bestand: undefined, erfahrung: undefined, risiko: undefined }));
    setSchritt(SCHRITTE.indexOf("bestand"));
    setPhase("form");
    setGesendet(null);
  }

  /* ---------------- Darstellung ---------------- */
  const letzter = schritt === SCHRITTE.length - 1;
  const rest = SCHRITTE.length - schritt - 1;
  const zeitHinweis =
    rest >= 5 ? "ca. 2 Min." : rest >= 2 ? "noch ca. 1 Min." : rest === 1 ? "Fast geschafft" : "Letzter Schritt";
  const profil =
    werte.risiko && werte.erfahrung && schritt > SCHRITTE.indexOf("risiko")
      ? `${LABELS.risiko[werte.risiko]} · ${LABELS.erfahrung[werte.erfahrung]}`
      : null;

  return (
    <div ref={boxRef} className="scroll-mt-24">
      {phase === "form" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            weiter();
          }}
          noValidate
        >
          <div className="flex items-center justify-between text-sm font-medium text-navy-900/60">
            <span>
              Schritt {schritt + 1} von {SCHRITTE.length}
            </span>
            <span>{zeitHinweis}</span>
          </div>
          <div
            className="mt-2 h-2 overflow-hidden rounded-full bg-mist-100"
            role="progressbar"
            aria-valuenow={Math.round(((schritt + 1) / SCHRITTE.length) * 100)}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Fortschritt 3a-Vergleich"
          >
            <div
              className="h-full rounded-full bg-navy-900 transition-[width] duration-500"
              style={{ width: `${((schritt + 1) / SCHRITTE.length) * 100}%` }}
            />
          </div>
          {profil && (
            <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-sky-100 px-3 py-1 text-xs font-semibold text-navy-900">
              <IconCheck className="h-3.5 w-3.5" />
              Dein Profil: {profil}
            </p>
          )}

          <div key={id} data-step className="mt-6 animate-[fadeIn_.3s_ease-out]">
            <Schrittinhalt
              id={id}
              werte={werte}
              setze={setze}
              waehle={waehle}
              fehlerFeld={fehler?.feld}
              alter={alter}
              limitMax={limit.max}
              maxMonat={maxMonat}
              ortLabel={ort ? `${ort.ort}, Kanton ${KANTONE[ort.kanton] ?? ort.kanton}` : null}
              steuer={steuer}
              emailVorschlag={emailVorschlag}
              setEmailVorschlag={setEmailVorschlag}
            />
            {fehler && (
              <p className="mt-3 text-sm font-medium text-red-700" role="alert">
                {fehler.text}
              </p>
            )}
          </div>

          <div className="mt-6 flex items-center gap-3">
            {schritt > 0 && (
              <button
                type="button"
                onClick={() => {
                  setInteraktion(true);
                  setFehler(null);
                  setSchritt(schritt - 1);
                }}
                aria-label="Zurück"
                className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-mist-300 text-navy-900 transition hover:border-navy-900"
              >
                <IconArrowRight className="h-5 w-5 rotate-180" />
              </button>
            )}
            <button
              type="submit"
              className="inline-flex h-14 flex-1 items-center justify-center gap-2 rounded-full bg-navy-900 px-6 text-base font-semibold text-white shadow-xl shadow-navy-900/20 transition hover:bg-navy-800"
            >
              {letzter ? "Vergleich anzeigen" : "Weiter"}
              <IconArrowRight className="h-5 w-5" />
            </button>
          </div>
          {letzter && (
            <p className="mt-3 text-xs leading-relaxed text-navy-900/60">
              Mit Klick auf «Vergleich anzeigen» erstellen wir deinen persönlichen
              3a-Vergleich und besprechen ihn telefonisch oder per E-Mail mit dir.
              Mehr in der{" "}
              <a href="/datenschutz" target="_blank" className="underline underline-offset-2">
                Datenschutzerklärung
              </a>
              .
            </p>
          )}
          <p className="mt-3 flex items-center justify-center gap-2 text-xs text-navy-900/55">
            <IconLock className="h-3.5 w-3.5" />
            SSL-verschlüsselt · Kostenlos und unverbindlich
          </p>
        </form>
      )}

      {phase === "analyse" && (
        <Analyse
          stand={analyseStand}
          items={[
            `Anlagehorizont von ${jahreBisPension(alter)} ${jahreBisPension(alter) === 1 ? "Jahr" : "Jahren"} berücksichtigen`,
            `Anlegerprofil «${werte.risiko ? LABELS.risiko[werte.risiko] : ""}» auswerten`,
            "3a-Konten, Wertschriften und Versicherungen abgleichen",
            "Aufteilung Bank und Versicherung berechnen",
            `Steuerersparnis für ${ortLabel} schätzen`,
            "Persönlichen Vergleich erstellen",
          ]}
        />
      )}

      {phase === "ergebnis" && werte.risiko && (
        <Ergebnis
          werte={werte}
          alter={alter}
          limitMax={limit.max}
          jahr={jahr}
          ortLabel={ortLabel}
          steuer={steuer}
          gesendet={gesendet}
          onNeu={neuStarten}
        />
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Schritte                                                            */
/* ------------------------------------------------------------------ */
const inputCls =
  "mt-1.5 block h-12 w-full rounded-xl border bg-white px-3.5 text-base text-navy-900 outline-none transition placeholder:text-navy-900/35 focus:border-navy-900 focus:ring-4 focus:ring-sky-100";
const rand = (fehler: boolean) => (fehler ? "border-red-500" : "border-mist-300");

function Titel({ titel, sub }: { titel: string; sub: string }) {
  return (
    <>
      <h3
        data-step-titel
        tabIndex={-1}
        className="font-display text-2xl font-semibold leading-tight text-navy-900 outline-none"
      >
        {titel}
      </h3>
      <p className="mt-1.5 text-sm leading-relaxed text-navy-900/60">{sub}</p>
    </>
  );
}

function Optionen({
  name,
  wert,
  optionen,
  onWahl,
}: {
  name: string;
  wert?: string;
  optionen: { v: string; titel: string; text: string; meter?: [number, string] }[];
  onWahl: (v: string) => void;
}) {
  return (
    <div className="mt-5 grid grid-cols-[minmax(0,1fr)] gap-2.5" role="group" aria-label={name}>
      {optionen.map((o) => {
        const aktiv = wert === o.v;
        return (
          <button
            key={o.v}
            type="button"
            aria-pressed={aktiv}
            onClick={() => onWahl(o.v)}
            className={`flex items-center gap-4 rounded-2xl border px-4 py-3.5 text-left transition ${
              aktiv ? "border-navy-900 bg-sky-50 ring-1 ring-navy-900" : "border-mist-300 bg-white hover:border-navy-900/50"
            }`}
          >
            <span className="min-w-0 flex-1">
              <span className="block font-semibold text-navy-900">{o.titel}</span>
              <span className="block text-sm text-navy-900/60">{o.text}</span>
              {o.meter && (
                <span className="mt-2 flex items-center gap-2 text-xs font-medium text-navy-900/55">
                  <span className="h-1.5 w-20 overflow-hidden rounded-full bg-mist-200">
                    <span className="block h-full rounded-full bg-navy-900" style={{ width: `${o.meter[0]}%` }} />
                  </span>
                  {o.meter[1]}
                </span>
              )}
            </span>
            <span
              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${
                aktiv ? "border-navy-900 bg-navy-900" : "border-mist-400"
              }`}
            >
              {aktiv && <span className="h-2 w-2 rounded-full bg-white" />}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/**
 * Zwischenergebnis vor den Kontaktdaten: Wer schon sieht, was drinliegt, gibt
 * eher seine echten Angaben an. Gleiche Rechnung wie im Ergebnis.
 */
function ErstesErgebnis({ r, steuer }: { r: ReturnType<typeof berechne3a>; steuer: Steuer3aOrt | null }) {
  const mehr = r.mehr > 0;
  const spanne = steuer ? steuerSpanneOrt(steuer, r.jahr) : null;
  return (
    <div data-fokus tabIndex={-1} className="mb-6 rounded-3xl bg-navy-900 p-5 text-white outline-none">
      <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-white/60">
        <IconSpark className="h-4 w-4 text-sun-400" />
        Dein erstes Ergebnis
      </p>
      <p className="mt-2 font-display text-4xl font-semibold tabular-nums">
        {mehr ? `+ ${chf(r.mehr)}` : chf(r.kapital)}
      </p>
      <p className="mt-1 text-sm leading-relaxed text-white/80">
        {mehr
          ? `mehr Vorsorgekapital bis ${KONFIG.rentenalter} als mit einem reinen 3a-Sparkonto`
          : `mögliches Vorsorgekapital mit ${KONFIG.rentenalter}`}
      </p>
      {steuer && spanne && (
        <div className="mt-4 border-t border-white/15 pt-4">
          <p className="text-balance font-display text-2xl font-semibold tabular-nums">
            {spanne[0] === spanne[1] ? `ca. ${chf(spanne[0])}` : `ca. ${chf(spanne[0])} bis ${fmt(spanne[1])}`}
          </p>
          <p className="mt-1 text-sm leading-relaxed text-white/80">
            weniger Steuern pro Jahr {inOrt(steuer)}, je nach Lohn
          </p>
        </div>
      )}
      <p className="mt-3 border-t border-white/15 pt-3 text-xs leading-relaxed text-white/60">
        Modellrechnung im mittleren Szenario, keine Garantie.
        {steuer &&
          ` Steuern gemäss ESTV-Steuerrechner ${steuer.jahr}: ledig, ohne Kirchensteuer, Bruttolohn CHF ${fmt(steuer.loehne[0])} bis ${fmt(steuer.loehne[1])}.`}{" "}
        Wie du das erreichst und welche Anbieter zu dir passen, zeigt dein persönlicher Vergleich.
      </p>
    </div>
  );
}

function Hinweis({ icon, children, warn }: { icon: React.ReactNode; children: React.ReactNode; warn?: boolean }) {
  return (
    <p
      className={`mt-3 flex items-start gap-2.5 rounded-2xl px-4 py-3 text-sm leading-relaxed ${
        warn ? "bg-sun-400/15 text-navy-900" : "bg-sky-50 text-navy-900/80"
      }`}
    >
      <span className="mt-0.5 shrink-0 text-navy-900">{icon}</span>
      <span>{children}</span>
    </p>
  );
}

function Schrittinhalt({
  id,
  werte,
  setze,
  waehle,
  fehlerFeld,
  alter,
  limitMax,
  maxMonat,
  ortLabel,
  steuer,
  emailVorschlag,
  setEmailVorschlag,
}: {
  id: Schritt;
  werte: Werte;
  setze: <K extends keyof Werte>(k: K, v: Werte[K]) => void;
  waehle: (feld: "bestand" | "erfahrung" | "risiko", wert: string) => void;
  fehlerFeld?: string;
  alter: number;
  limitMax: number;
  maxMonat: number;
  ortLabel: string | null;
  steuer: Steuer3aOrt | null;
  emailVorschlag: string | null;
  setEmailVorschlag: (s: string | null) => void;
}) {
  switch (id) {
    case "name": {
      const r =
        werte.risiko && alter >= 18 && alter < KONFIG.rentenalter
          ? berechne3a({ alter, sparbetrag: werte.sparbetrag, risiko: werte.risiko, max: limitMax })
          : null;
      return (
        <>
          {r && <ErstesErgebnis r={r} steuer={steuer} />}
          <Titel
            titel="Für wen ist dein Vergleich?"
            sub="Noch drei kurze Angaben, dann siehst du deinen ganzen Vergleich mit Aufteilung, Szenarien und PDF."
          />
          <div className="mt-5 flex gap-2" role="radiogroup" aria-label="Anrede">
            {(
              [
                ["weiblich", "Frau"],
                ["männlich", "Herr"],
              ] as const
            ).map(([v, l]) => (
              <button
                key={v}
                type="button"
                role="radio"
                aria-checked={werte.anrede === v}
                onClick={() => setze("anrede", v)}
                className={`h-11 rounded-full border px-5 text-sm font-semibold transition ${
                  werte.anrede === v
                    ? "border-navy-900 bg-navy-900 text-white"
                    : `${fehlerFeld === "anrede" ? "border-red-500" : "border-mist-300"} text-navy-900 hover:border-navy-900`
                }`}
              >
                {l}
              </button>
            ))}
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="block text-sm font-semibold text-navy-900">
              Vorname
              <input
                value={werte.vorname}
                onChange={(e) => setze("vorname", e.target.value)}
                autoComplete="given-name"
                autoCapitalize="words"
                enterKeyHint="next"
                placeholder="z. B. Anna"
                className={`${inputCls} ${rand(fehlerFeld === "vorname")}`}
              />
            </label>
            <label className="block text-sm font-semibold text-navy-900">
              Nachname
              <input
                value={werte.nachname}
                onChange={(e) => setze("nachname", e.target.value)}
                autoComplete="family-name"
                autoCapitalize="words"
                enterKeyHint="next"
                placeholder="z. B. Muster"
                className={`${inputCls} ${rand(fehlerFeld === "nachname")}`}
              />
            </label>
          </div>
        </>
      );
    }

    case "geburt": {
      const jahre = alter >= 18 && alter < 70 ? jahreBisPension(alter) : null;
      return (
        <>
          <Titel titel="Wann bist du geboren?" sub="Dein Alter bestimmt den Anlagehorizont bis zur Pensionierung." />
          <label className="mt-5 block text-sm font-semibold text-navy-900">
            Geburtsdatum
            <input
              value={werte.geburtsdatum}
              onChange={(e) => {
                const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(e.target.value); // Autofill
                const z = iso ? iso[3] + iso[2] + iso[1] : e.target.value.replace(/\D/g, "").slice(0, 8);
                let out = z.slice(0, 2);
                if (z.length > 2) out += "." + z.slice(2, 4);
                if (z.length > 4) out += "." + z.slice(4);
                setze("geburtsdatum", out);
              }}
              inputMode="numeric"
              autoComplete="bday"
              enterKeyHint="next"
              placeholder="TT.MM.JJJJ"
              maxLength={10}
              className={`${inputCls} h-14 text-lg ${rand(fehlerFeld === "geburtsdatum")}`}
            />
          </label>
          {jahre !== null && (
            <Hinweis icon={<IconClock className="h-4 w-4" />}>
              {alter >= KONFIG.rentenalter ? (
                <>
                  Du hast das Referenzalter erreicht. Bist du weiterhin erwerbstätig, kannst du
                  noch bis 70 in die Säule 3a einzahlen.
                </>
              ) : (
                <>
                  Noch <strong>{jahre} {jahre === 1 ? "Jahr" : "Jahre"}</strong> bis zur
                  Pensionierung:{" "}
                  {jahre >= 15
                    ? "ideal für einen langfristigen Vermögensaufbau."
                    : jahre >= 8
                      ? "genug Zeit, um Renditechancen zu nutzen."
                      : "jetzt zählt jedes Jahr mit Steuervorteil."}
                </>
              )}
            </Hinweis>
          )}
        </>
      );
    }

    case "bestand":
      return (
        <>
          <Titel titel="Hast du bereits eine Säule 3a?" sub="Kostenlos und in rund 2 Minuten zu deinem persönlichen Vergleich." />
          <Optionen
            name="Bestehende Säule 3a"
            wert={werte.bestand}
            onWahl={(v) => waehle("bestand", v)}
            optionen={[
              { v: "keine", titel: "Nein, noch nicht", text: "Ich möchte neu starten" },
              { v: "konto", titel: "Ja, ein 3a-Sparkonto", text: "Bei einer Bank, mit Zins" },
              { v: "wertschriften", titel: "Ja, mit Wertschriften", text: "Fonds oder ETFs bei einer Bank oder App" },
              { v: "versicherung", titel: "Ja, eine 3a-Versicherung", text: "Police bei einer Versicherung" },
            ]}
          />
        </>
      );

    case "erfahrung":
      return (
        <>
          <Titel titel="Wie viel Erfahrung hast du mit Geldanlagen?" sub="Damit wir dein Anlegerprofil richtig einschätzen." />
          <Optionen
            name="Anlageerfahrung"
            wert={werte.erfahrung}
            onWahl={(v) => waehle("erfahrung", v)}
            optionen={[
              { v: "keine", titel: "Einsteiger/in", text: "Ich habe noch nie selbst angelegt" },
              { v: "etwas", titel: "Etwas Erfahrung", text: "z. B. mit Fonds, ETFs oder Aktien" },
              { v: "viel", titel: "Erfahren", text: "Ich investiere regelmässig" },
            ]}
          />
        </>
      );

    case "risiko":
      return (
        <>
          <Titel
            titel="Wie risikobereit bist du?"
            sub="Angenommen, dein 3a-Guthaben fällt in einem schwachen Börsenjahr vorübergehend um 15 %. Welche Strategie passt zu dir?"
          />
          <Optionen
            name="Risikobereitschaft"
            wert={werte.risiko}
            onWahl={(v) => waehle("risiko", v)}
            optionen={[
              { v: "sicherheit", titel: "Sicherheit zuerst", text: "Kaum Schwankungen, dafür tiefere Rendite", meter: [22, "Aktien bis 25 %"] },
              { v: "ausgewogen", titel: "Ausgewogen", text: "Etwas Schwankung für mehr Ertrag", meter: [45, "Aktien 25 bis 50 %"] },
              { v: "wachstum", titel: "Wachstum", text: "Langfristig denken, Rückschläge aussitzen", meter: [70, "Aktien 50 bis 75 %"] },
              { v: "dynamisch", titel: "Dynamisch", text: "Maximale Renditechancen, hohe Schwankungen sind ok", meter: [95, "Aktien über 75 %"] },
            ]}
          />
        </>
      );

    case "budget": {
      const v = werte.sparbetrag;
      const proJahr = jahresbetrag(v, limitMax);
      const [lo, hi] = steuerSpanne(proJahr);
      const unterMin = v < KONFIG.versicherungMinMonat;
      const fill = ((v - 50) / (maxMonat - 50)) * 100;
      return (
        <>
          <Titel titel="Wie viel möchtest du monatlich einzahlen?" sub="Ein ungefährer Betrag genügt." />
          <p className="mt-5 flex items-baseline gap-2">
            <strong className="font-display text-4xl font-semibold tabular-nums text-navy-900">{chf(v)}</strong>
            <span className="text-sm text-navy-900/55">pro Monat</span>
          </p>
          <input
            type="range"
            min={50}
            max={maxMonat}
            step={5}
            value={v}
            onChange={(e) => setze("sparbetrag", Number(e.target.value))}
            aria-label="Monatlicher Sparbetrag in CHF"
            aria-valuetext={`${chf(v)} pro Monat`}
            className="range-navy mt-4 w-full"
            style={{ "--fill": `${fill}%` } as React.CSSProperties}
          />
          <div className="mt-1.5 flex justify-between text-xs text-navy-900/50">
            <span>CHF 50</span>
            <span>Maximum {chf(maxMonat)}</span>
          </div>
          <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Schnellauswahl Sparbetrag">
            {[150, 300, 450, maxMonat].map((b, i) => (
              <button
                key={b}
                type="button"
                aria-pressed={v === b}
                onClick={() => setze("sparbetrag", b)}
                className={`h-10 rounded-xl border px-4 text-sm font-semibold transition ${
                  v === b ? "border-navy-900 bg-sky-50 text-navy-900" : "border-mist-300 text-navy-900/75 hover:border-navy-900/50"
                }`}
              >
                {i === 3 ? "Maximum" : chf(b)}
              </button>
            ))}
          </div>
          <Hinweis icon={<IconSpark className="h-4 w-4" />} warn={unterMin}>
            <strong>
              {chf(proJahr)} pro Jahr{proJahr >= limitMax ? " (Maximalbetrag)" : ""}
            </strong>{" "}
            · Steuerersparnis je nach Wohnort ca. {chf(lo)} bis {fmt(hi)} pro Jahr
            {unterMin && (
              <>
                <br />
                Tipp: Ab {chf(KONFIG.versicherungMinMonat)} pro Monat kannst du Sparen mit
                Absicherung kombinieren.
              </>
            )}
          </Hinweis>
        </>
      );
    }

    case "plz":
      return (
        <>
          <Titel titel="Wo wohnst du?" sub="Die Steuerersparnis hängt von deinem Wohnort ab." />
          <label className="mt-5 block text-sm font-semibold text-navy-900">
            Postleitzahl
            <input
              value={werte.plz}
              onChange={(e) => setze("plz", e.target.value.replace(/\D/g, "").slice(0, 4))}
              inputMode="numeric"
              autoComplete="postal-code"
              enterKeyHint="next"
              placeholder="z. B. 8600"
              maxLength={4}
              className={`${inputCls} h-14 text-lg ${rand(fehlerFeld === "plz")}`}
            />
          </label>
          {ortLabel && (
            <Hinweis icon={<IconPin className="h-4 w-4" />}>
              Wohnort erkannt: <strong>{ortLabel}</strong>
            </Hinweis>
          )}
        </>
      );

    case "telefon":
      return (
        <>
          <Titel
            titel="Unter welcher Nummer erreichen wir dich?"
            sub="Wir besprechen deinen Vergleich und deine persönlichen Angebote kostenlos mit dir. Kein Spam."
          />
          <label className="mt-5 block text-sm font-semibold text-navy-900">
            Telefonnummer
            <span className={`mt-1.5 flex h-12 items-center overflow-hidden rounded-xl border bg-white transition focus-within:border-navy-900 focus-within:ring-4 focus-within:ring-sky-100 ${rand(fehlerFeld === "telefon")}`}>
              <span className="flex h-full items-center gap-1.5 border-r border-mist-200 bg-mist-50 px-3 text-base font-medium text-navy-900/70">
                <IconPhone className="h-4 w-4" />
                +41
              </span>
              <input
                type="tel"
                value={werte.telefon}
                onChange={(e) => setze("telefon", e.target.value.replace(/[^\d+ ]/g, ""))}
                onBlur={() => {
                  const d = normTelefon(werte.telefon);
                  if (d) setze("telefon", fmtTelefon(d));
                }}
                inputMode="tel"
                autoComplete="tel-national"
                enterKeyHint="next"
                placeholder="79 123 45 67"
                className="h-full min-w-0 flex-1 bg-transparent px-3.5 text-base text-navy-900 outline-none placeholder:text-navy-900/35"
              />
            </span>
          </label>
          <fieldset className="mt-5">
            <legend className="text-sm font-semibold text-navy-900">
              Wann erreichen wir dich am besten?{" "}
              <span className="font-normal text-navy-900/55">(freiwillig)</span>
            </legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {ERREICHBAR.map(([v, l]) => (
                <button
                  key={v}
                  type="button"
                  aria-pressed={werte.erreichbar === v}
                  onClick={() => setze("erreichbar", werte.erreichbar === v ? "" : v)}
                  className={`h-10 rounded-full border px-3 text-[13px] font-semibold transition sm:px-4 sm:text-sm ${
                    werte.erreichbar === v
                      ? "border-navy-900 bg-navy-900 text-white"
                      : "border-mist-300 text-navy-900 hover:border-navy-900"
                  }`}
                >
                  {l}
                </button>
              ))}
            </div>
          </fieldset>
        </>
      );

    case "email": {
      const pruefeTippfehler = () => {
        const v = werte.email.trim();
        const at = v.lastIndexOf("@");
        const fix = at > 0 ? EMAIL_TYPOS[v.slice(at + 1).toLowerCase()] : undefined;
        setEmailVorschlag(fix ? v.slice(0, at + 1) + fix : null);
      };
      return (
        <>
          <Titel titel="Wie lautet deine E-Mail-Adresse?" sub="Danach siehst du sofort deinen persönlichen 3a-Vergleich." />
          <label className="mt-5 block text-sm font-semibold text-navy-900">
            E-Mail-Adresse
            <input
              type="email"
              value={werte.email}
              onChange={(e) => {
                setze("email", e.target.value);
                if (emailVorschlag) setEmailVorschlag(null);
              }}
              onBlur={pruefeTippfehler}
              inputMode="email"
              autoComplete="email"
              autoCapitalize="off"
              spellCheck={false}
              enterKeyHint="go"
              placeholder="name@beispiel.ch"
              className={`${inputCls} ${rand(fehlerFeld === "email")}`}
            />
          </label>
          {emailVorschlag && (
            <p className="mt-2 text-sm text-navy-900/70">
              Meintest du{" "}
              <button
                type="button"
                onClick={() => {
                  setze("email", emailVorschlag);
                  setEmailVorschlag(null);
                }}
                className="font-semibold text-navy-900 underline underline-offset-2"
              >
                {emailVorschlag}
              </button>
              ?
            </p>
          )}
          <input
            type="text"
            name="website"
            tabIndex={-1}
            autoComplete="off"
            aria-hidden
            value={werte.website}
            onChange={(e) => setze("website", e.target.value)}
            className="absolute -left-[9999px] h-0 w-0 opacity-0"
          />
        </>
      );
    }
  }
}

/* ------------------------------------------------------------------ */
/* Analyse                                                             */
/* ------------------------------------------------------------------ */
function Analyse({ stand, items }: { stand: number; items: string[] }) {
  return (
    <div className="py-4 text-center" aria-live="polite">
      <div className="mx-auto h-14 w-14 animate-spin rounded-full border-4 border-sky-100 border-t-navy-900" aria-hidden />
      <h3 className="mt-6 font-display text-2xl font-semibold text-navy-900">Dein Vergleich wird erstellt …</h3>
      <p className="mt-1 text-sm text-navy-900/60">Einen Moment bitte, wir werten deine Angaben aus.</p>
      <ul className="mx-auto mt-6 grid max-w-sm gap-2.5 text-left">
        {items.map((t, i) => {
          const fertig = i < stand;
          const aktiv = i === stand;
          return (
            <li key={t} className={`flex items-center gap-3 text-sm transition ${fertig || aktiv ? "text-navy-900" : "text-navy-900/35"}`}>
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                  fertig ? "bg-navy-900 text-white" : aktiv ? "border-2 border-navy-900" : "border-2 border-mist-300"
                }`}
              >
                {fertig && <IconCheck className="h-3.5 w-3.5" />}
              </span>
              {t}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Ergebnis                                                            */
/* ------------------------------------------------------------------ */
const TIPPS: Record<Bestand, (jahr: number) => string> = {
  keine: (jahr) =>
    `Tipp: Für das Steuerjahr ${jahr} kannst du noch bis am 31. Dezember einzahlen. Schon die erste Einzahlung senkt deine Steuerrechnung.`,
  konto: () =>
    "Tipp: Dein bestehendes 3a-Sparkonto kann den Bank-Teil deiner Strategie übernehmen. Ergänzt um eine 3a-Versicherung nutzt du beide Vorteile.",
  wertschriften: () =>
    "Tipp: Deine bestehende Wertschriftenlösung kann den Bank-Teil deiner Strategie übernehmen. Ergänzt um eine 3a-Versicherung bist du zusätzlich abgesichert.",
  versicherung: () =>
    "Hinweis: Deine bestehende 3a-Versicherung prüfen wir gerne mit. Ein vorzeitiger Rückkauf kann Kosten verursachen, deshalb lohnt sich eine sorgfältige Prüfung vor jeder Änderung.",
};

function Ergebnis({
  werte,
  alter,
  limitMax,
  jahr,
  ortLabel,
  steuer,
  gesendet,
  onNeu,
}: {
  werte: Werte;
  alter: number;
  limitMax: number;
  jahr: number;
  ortLabel: string;
  steuer: Steuer3aOrt | null;
  gesendet: boolean | null;
  onNeu: () => void;
}) {
  const risiko = werte.risiko!;
  const r = berechne3a({ alter, sparbetrag: werte.sparbetrag, risiko, max: limitMax });
  // Steuerersparnis am Wohnort (ESTV), sonst Schätzung mit 15 bis 35 %
  const steuern = steuer ? steuerSpanneOrt(steuer, r.jahr) : r.steuern;
  const steuernText =
    steuern[0] === steuern[1] ? `ca. ${chf(steuern[0])}` : `ca. ${chf(steuern[0])} bis ${fmt(steuern[1])}`;
  const steuernSub = steuer
    ? `${inOrt(steuer)}, je nach Lohn und Zivilstand`
    : "je nach Einkommen, Wohnort und Zivilstand";
  const risk = LABELS.risiko[risiko];
  const tel = normTelefon(werte.telefon);
  const renditen = [
    r.split.bank || !r.split.versicherung ? `Bank-3a «${risk}» ${pct(r.renditeBank)}` : "",
    r.split.versicherung ? `3a-Versicherung ${pct(r.renditeVersicherung)}` : "",
    `3a-Sparkonto ${pct(KONFIG.kontoZins)}`,
  ]
    .filter(Boolean)
    .join(", ");
  const chips = [
    `${chf(werte.sparbetrag)} / Monat`,
    `${alter} Jahre`,
    `${r.jahre} ${r.jahre === 1 ? "Jahr" : "Jahre"} Anlagehorizont`,
    `Profil: ${risk}`,
    ortLabel,
  ];
  const punkteVersicherung = [
    "Beiträge laufen bei Erwerbsunfähigkeit weiter (Prämienbefreiung, je nach Produkt)",
    "Kapital für deine Familie im Todesfall",
    "Fester Sparplan bis zur Pensionierung",
  ];
  const punkteBank = [
    "Flexibel einzahlen, auch mal aussetzen",
    risiko === "sicherheit" ? "Mit tiefem Aktienanteil oder als Sparkonto" : `Mit Wertschriften passend zu deinem Profil «${risk}»`,
    "Gestaffelter Bezug für weniger Steuern",
  ];
  const absicherung = r.split.versicherung
    ? `**Abgesichert:** Mit ${chf(r.split.versicherung)} pro Monat zahlst du bis ${KONFIG.rentenalter} insgesamt ${chf(r.versicherungJahr * r.jahre)} in deine 3a-Versicherung ein. Wirst du erwerbsunfähig, übernimmt die Versicherung je nach Produkt die weiteren Prämien.`
    : `**Tipp:** Ab ${chf(KONFIG.versicherungMinMonat)} pro Monat kannst du zusätzlich eine 3a-Versicherung abschliessen und so Sparen mit Absicherung bei Erwerbsunfähigkeit kombinieren.`;
  const angeboteText = `${
    r.split.versicherung
      ? "Konkrete Angebote für deine 3a-Versicherung und Empfehlungen für den Bank-Teil"
      : "Konkrete Empfehlungen für deine Säule 3a"
  } besprechen wir persönlich mit dir.`;
  const schritte = [
    `**Angebote werden vorbereitet**, passend zu deiner ${r.split.versicherung ? "Aufteilung" : "Situation"}.`,
    `**Kurzes Gespräch:** Wir melden uns unter +41\u00a0${(tel ? fmtTelefon(tel) : werte.telefon).replace(/ /g, "\u00a0")}.`,
    "**Du entscheidest**, kostenlos und ohne Verpflichtung.",
  ];
  const fussnote = [
    `Beispielrechnung: Einzahlung ${chf(werte.sparbetrag)} pro Monat (${chf(r.jahr)} pro Jahr) bis Alter ${KONFIG.rentenalter}.`,
    `Angenommene Rendite nach Kosten p.a. im mittleren Szenario: ${renditen}.`,
    `Szenarien vor Kosten wie in Versicherungsofferten: tief ${pct(r.szenarien.tief.markt)}, mittel ${pct(r.szenarien.mittel.markt)}, hoch ${pct(r.szenarien.hoch.markt)} p.a.`,
    r.split.versicherung > 0
      ? "Die 3a-Versicherung kostet je nach Laufzeit rund 1 bis 2 % pro Jahr. Wird sie vorzeitig aufgelöst, liegt der Rückkaufswert in den ersten Jahren unter den einbezahlten Prämien."
      : "",
    steuer ? steuerHinweis(steuer) : "Steuerersparnis geschätzt mit einem Grenzsteuersatz von 15 bis 35 %.",
    "Leistungen der 3a-Versicherung gemäss Produkt und Vertragsbedingungen. Keine Garantie für zukünftige Erträge, keine Anlageberatung.",
  ]
    .filter(Boolean)
    .join(" ");

  const bericht = (): PdfBericht => {
    const maxWert = Math.max(...r.szenarien.hoch.verlauf, ...r.verlaufKonto);
    return {
      dateiname: "finsion-3a-vergleich.pdf",
      art: "Säule-3a-Vergleich",
      titel: `Dein 3a-Vergleich, ${werte.vorname}`,
      chips,
      bloecke: [
        {
          art: "highlight",
          label: `Mögliches Kapital mit ${KONFIG.rentenalter}`,
          wert: chf(r.kapital),
          wertSub: `Mittleres Szenario · ${r.strategieName}`,
          zeilen: [
            { label: "Tiefes Szenario", wert: chf(r.kapitalTief) },
            { label: "Hohes Szenario", wert: chf(r.kapitalHoch) },
          ],
        },
        {
          art: "karte",
          titel: "Nur mit 3a-Sparkonto",
          wert: chf(r.kapitalKonto),
          text: [`Bei ${pct(KONFIG.kontoZins)} Zins pro Jahr.`],
        },
        ...(r.mehr > 0
          ? [{ art: "hinweis" as const, text: `Dein Potenzial im mittleren Szenario: **+ ${chf(r.mehr)}** mehr Vorsorgekapital.` }]
          : []),
        { art: "ueberschrift", text: "So kann dein Kapital wachsen" },
        {
          art: "verlauf",
          band: { unten: r.szenarien.tief.verlauf, oben: r.szenarien.hoch.verlauf, label: "Bandbreite tief bis hoch" },
          linien: [
            { werte: r.szenarien.mittel.verlauf, label: "Mittleres Szenario", ton: "navy" },
            { werte: r.verlaufKonto, label: "Nur 3a-Sparkonto", ton: "grau", gestrichelt: true },
          ],
          xStart: `Heute, ${alter} Jahre`,
          xEnde: `Mit ${KONFIG.rentenalter}`,
          yMax: chf(maxWert),
        },
        {
          art: "karte",
          titel: "Steuerersparnis pro Jahr",
          wert: steuernText,
          text: [`${steuernSub.charAt(0).toUpperCase()}${steuernSub.slice(1)}.`],
        },
        { art: "ueberschrift", text: r.split.versicherung ? "Deine empfohlene Aufteilung" : "Deine empfohlene Lösung" },
        ...(r.split.versicherung > 0 && r.split.bank > 0
          ? [
              {
                art: "aufteilung" as const,
                teile: [
                  { label: `3a-Versicherung ${chf(r.split.versicherung)} / Monat`, anteil: r.split.versicherung, ton: "navy" as const },
                  { label: `Bank-3a ${chf(r.split.bank)} / Monat`, anteil: r.split.bank, ton: "blau" as const },
                ],
              },
            ]
          : []),
        ...(r.split.versicherung > 0
          ? [{ art: "karte" as const, titel: "3a-Versicherung", wert: `${chf(r.split.versicherung)} / Monat`, punkte: punkteVersicherung }]
          : []),
        ...(r.split.bank > 0 || !r.split.versicherung
          ? [
              {
                art: "karte" as const,
                titel: "Bank-3a",
                wert: `${chf(r.split.versicherung ? r.split.bank : werte.sparbetrag)} / Monat`,
                punkte: punkteBank,
              },
            ]
          : []),
        { art: "hinweis", text: absicherung },
        { art: "hinweis", text: `**Deine persönlichen Angebote:** ${angeboteText}` },
        { art: "hinweis", text: TIPPS[werte.bestand ?? "keine"](jahr).replace(/^(Tipp|Hinweis):/, "**$1:**") },
        { art: "ueberschrift", text: "So geht es weiter" },
        { art: "schritte", items: schritte },
      ],
      rechtliches: [fussnote],
    };
  };

  return (
    <div className="animate-[fadeIn_.4s_ease-out]">
      {gesendet === false && (
        <p className="mb-5 rounded-2xl bg-sun-400/15 px-4 py-3 text-sm text-navy-900" role="alert">
          Deine Anfrage konnte gerade nicht übermittelt werden. Ruf uns an unter{" "}
          <a href={PHONE_HREF} className="font-semibold underline">
            {COMPANY.phone}
          </a>
          , dann besprechen wir deinen Vergleich direkt.
        </p>
      )}

      <div className="flex items-center gap-4">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-navy-900 text-white">
          <IconCheck className="h-6 w-6" />
        </span>
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-navy-900/50">Vergleich erstellt</p>
          <h3 className="font-display text-2xl font-semibold text-navy-900">Dein 3a-Vergleich, {werte.vorname}</h3>
        </div>
      </div>

      <ul className="mt-4 flex flex-wrap gap-2 text-xs font-medium text-navy-900/75">
        {chips.map((c) => (
          <li key={c} className="rounded-full bg-mist-100 px-3 py-1">
            {c}
          </li>
        ))}
      </ul>
      <PdfDownload bericht={bericht} className="mt-4" />

      <div className="mt-5 grid grid-cols-[minmax(0,1fr)] gap-3">
        <div className="rounded-3xl bg-navy-900 p-5 text-white">
          <p className="text-sm text-white/70">Mögliches Kapital mit {KONFIG.rentenalter}</p>
          <p className="mt-1 font-display text-4xl font-semibold tabular-nums">{chf(r.kapital)}</p>
          <p className="mt-1 text-xs text-white/60">Mittleres Szenario · {r.strategieName}</p>
          <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 border-t border-white/15 pt-3 text-xs text-white/70">
            <span>
              Tief <b className="tabular-nums text-white">{chf(r.kapitalTief)}</b>
            </span>
            <span>
              Hoch <b className="tabular-nums text-white">{chf(r.kapitalHoch)}</b>
            </span>
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-2xl border border-mist-200 px-5 py-3.5">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-navy-900">Nur mit 3a-Sparkonto</p>
            <p className="text-xs text-navy-900/50">bei {pct(KONFIG.kontoZins)} Zins p.a.</p>
          </div>
          <p className="whitespace-nowrap font-display text-2xl font-semibold tabular-nums text-navy-900">
            {chf(r.kapitalKonto)}
          </p>
        </div>
      </div>

      {r.mehr > 0 && (
        <p className="mt-3 flex items-center gap-2.5 rounded-2xl bg-sky-50 px-4 py-3 text-navy-900">
          <IconSpark className="h-5 w-5 shrink-0" />
          <span>
            Dein Potenzial im mittleren Szenario:{" "}
            <strong className="whitespace-nowrap">+ {chf(r.mehr)}</strong> mehr Vorsorgekapital
          </span>
        </p>
      )}

      {/* Gleich nach der wichtigsten Zahl: Die Angebote kommen im Gespräch (auf dem Handy schon auf dem zweiten Bildschirm) */}
      <div className="relative mt-4 overflow-hidden rounded-3xl border border-mist-200">
        {/* Verdeckte Angebotszeilen als Hintergrund, die Box wächst mit dem Text */}
        <div className="absolute inset-0 grid content-center gap-3 p-5 blur-[3px]" aria-hidden>
          {[[42, 18], [36, 22], [46, 16], [32, 20], [40, 18], [34, 24]].map(([a, b], i) => (
            <div key={i} className="flex items-center gap-3">
              <span className="h-3 rounded-full bg-mist-200" style={{ width: `${a}%` }} />
              <span className="h-3 rounded-full bg-mist-200" style={{ width: `${b}%` }} />
              <span className="ml-auto h-3 w-[14%] rounded-full bg-sky-200" />
            </div>
          ))}
        </div>
        <div className="relative flex flex-col items-center justify-center bg-white/75 px-6 py-7 text-center backdrop-blur-[1px]">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-navy-900 text-white">
            <IconLock className="h-5 w-5" />
          </span>
          <p className="mt-2 font-semibold text-navy-900">Deine persönlichen Angebote</p>
          <p className="mt-1 max-w-sm text-sm text-navy-900/65">{angeboteText}</p>
        </div>
      </div>

      <VerlaufChart r={r} alter={alter} />

      <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-2xl border border-mist-200 px-4 py-3">
        <div className="min-w-0">
          <p className="font-semibold text-navy-900">Steuerersparnis pro Jahr</p>
          <p className="text-xs text-navy-900/55">{steuernSub}</p>
        </div>
        <p className="whitespace-nowrap font-display text-xl font-semibold tabular-nums text-navy-900">
          {steuernText}
        </p>
      </div>

      <h4 className="mt-7 font-display text-lg font-semibold text-navy-900">
        {r.split.versicherung ? "Deine empfohlene Aufteilung" : "Deine empfohlene Lösung"}
      </h4>
      <div
        className="mt-3 flex h-3 overflow-hidden rounded-full bg-mist-100"
        role="img"
        aria-label={`Aufteilung pro Monat: ${chf(r.split.versicherung)} 3a-Versicherung, ${chf(r.split.bank)} Bank-3a`}
      >
        {r.split.versicherung > 0 && <span className="h-full bg-navy-900" style={{ width: `${r.versicherungProzent}%` }} />}
        {r.split.bank > 0 && <span className="h-full bg-sky-300" style={{ width: `${100 - r.versicherungProzent}%` }} />}
      </div>
      <div className={`mt-3 grid grid-cols-[minmax(0,1fr)] gap-3 ${r.split.versicherung && r.split.bank ? "sm:grid-cols-2" : ""}`}>
        {r.split.versicherung > 0 && (
          <Karte
            farbe="bg-navy-900"
            titel="3a-Versicherung"
            betrag={r.split.versicherung}
            punkte={punkteVersicherung}
          />
        )}
        {(r.split.bank > 0 || !r.split.versicherung) && (
          <Karte
            farbe="bg-sky-300"
            titel="Bank-3a"
            betrag={r.split.versicherung ? r.split.bank : werte.sparbetrag}
            punkte={punkteBank}
          />
        )}
      </div>
      <Hinweis icon={<IconShield className="h-4 w-4" />}>
        <Fett text={absicherung} className="" />
      </Hinweis>

      <Hinweis icon={<IconSpark className="h-4 w-4" />}>{TIPPS[werte.bestand ?? "keine"](jahr)}</Hinweis>

      <h4 className="mt-7 font-display text-lg font-semibold text-navy-900">So geht es weiter</h4>
      <ol className="mt-3 grid gap-2.5 text-sm text-navy-900/75">
        {schritte.map((t, i) => (
          <li key={i} className="flex items-start gap-3">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-navy-900 text-xs font-semibold text-white">
              {i + 1}
            </span>
            <span>
              <Fett text={t} />
            </span>
          </li>
        ))}
      </ol>

      <p className="mt-6 text-[11px] leading-relaxed text-navy-900/45">{fussnote}</p>
      <button
        type="button"
        onClick={onNeu}
        className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-navy-900/60 hover:text-navy-900"
      >
        <IconRestart className="h-4 w-4" />
        Profil anpassen und neu berechnen
      </button>
    </div>
  );
}

function Karte({
  farbe,
  titel,
  betrag,
  punkte,
}: {
  farbe: string;
  titel: string;
  betrag: number;
  punkte: string[];
}) {
  return (
    <div className="rounded-2xl border border-mist-200 p-4">
      <p className="flex items-center gap-2 text-sm font-semibold text-navy-900/70">
        <span className={`h-2.5 w-2.5 rounded-full ${farbe}`} />
        {titel}
      </p>
      <p className="mt-1 font-display text-2xl font-semibold tabular-nums text-navy-900">
        {chf(betrag)} <span className="text-sm font-normal text-navy-900/50">/ Monat</span>
      </p>
      <ul className="mt-3 grid gap-1.5 text-sm text-navy-900/70">
        {punkte.map((p) => (
          <li key={p} className="flex items-start gap-2">
            <IconCheck className="mt-0.5 h-4 w-4 shrink-0 text-navy-900" />
            {p}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Rundung für Zwischenwerte in der Grafik */
const rundWert = (v: number) =>
  v < 10_000 ? Math.round(v / 100) * 100 : Math.round(v / 1000) * 1000;

/**
 * Kapitalverlauf mit Szenario-Band. Mit Finger oder Maus darüberstreichen
 * (oder Pfeiltasten) zeigt die Werte für jedes Jahr.
 */
function VerlaufChart({ r, alter }: { r: ReturnType<typeof berechne3a>; alter: number }) {
  const n = r.jahre;
  const [t, setT] = useState(n);
  const flaecheRef = useRef<HTMLDivElement>(null);
  const tief = r.szenarien.tief.verlauf;
  const mittel = r.szenarien.mittel.verlauf;
  const hoch = r.szenarien.hoch.verlauf;
  const konto = r.verlaufKonto;

  // Koordinaten: SVG skaliert frei, Punkte und Marker liegen als HTML darüber (in %)
  const W = 320, H = 150, OBEN = 30, UNTEN = 2;
  const max = Math.max(hoch[n], mittel[n], konto[n]) || 1;
  const xp = (i: number) => (n ? (i / n) * 100 : 100);
  const yp = (v: number) => ((H - UNTEN - (H - OBEN - UNTEN) * (Math.max(0, v) / max)) / H) * 100;
  const pt = (i: number, v: number) => `${((xp(i) / 100) * W).toFixed(1)},${((yp(v) / 100) * H).toFixed(1)}`;
  const linie = (arr: number[]) => arr.map((v, i) => `${i ? "L" : "M"}${pt(i, v)}`).join("");
  const band =
    linie(hoch) +
    tief
      .map((v, i) => `L${pt(i, v)}`)
      .reverse()
      .join("") +
    "Z";

  const waehle = (clientX: number) => {
    const box = flaecheRef.current?.getBoundingClientRect();
    if (!box?.width) return;
    setT(clamp(Math.round(((clientX - box.left) / box.width) * n), 1, n));
  };

  const titel =
    t >= n
      ? `Mit ${KONFIG.rentenalter}, in ${n} ${n === 1 ? "Jahr" : "Jahren"}`
      : `In ${t} ${t === 1 ? "Jahr" : "Jahren"}, mit ${alter + t}`;
  const marken = [10, 15, 20, 25, 30].filter((j) => j < n);
  const xMarke = xp(t);
  const bubbleShift = xMarke > 85 ? "-100%" : xMarke < 15 ? "0%" : "-50%";

  return (
    <figure className="mt-4 rounded-2xl border border-mist-200 p-4">
      <div className="min-h-[96px]">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-navy-900/50">{titel}</p>
        <p className="mt-1 flex flex-wrap items-baseline gap-x-2">
          <strong className="font-display text-3xl font-semibold tabular-nums text-navy-900">
            {chf(rundWert(mittel[t]))}
          </strong>
          <span className="text-sm text-navy-900/60">mittleres Szenario</span>
        </p>
        <ul className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-navy-900/65">
          <li>
            Spanne{" "}
            <b className="tabular-nums text-navy-900">
              {chf(rundWert(tief[t]))} bis {fmt(rundWert(hoch[t]))}
            </b>
          </li>
          <li>
            Nur Sparkonto <b className="tabular-nums text-navy-900">{chf(rundWert(konto[t]))}</b>
          </li>
          <li>
            Einbezahlt <b className="tabular-nums text-navy-900">{chf(r.eingezahlt[t])}</b>
          </li>
        </ul>
      </div>

      <div
        ref={flaecheRef}
        role="slider"
        tabIndex={0}
        aria-label="Zeitpunkt in der Grafik wählen"
        aria-valuemin={1}
        aria-valuemax={n}
        aria-valuenow={t}
        aria-valuetext={`${titel}: ${chf(rundWert(mittel[t]))} im mittleren Szenario`}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture?.(e.pointerId);
          waehle(e.clientX);
        }}
        onPointerMove={(e) => {
          if (e.pointerType === "mouse" || e.buttons) waehle(e.clientX);
        }}
        onKeyDown={(e) => {
          const neu =
            e.key === "ArrowLeft" || e.key === "ArrowDown"
              ? t - 1
              : e.key === "ArrowRight" || e.key === "ArrowUp"
                ? t + 1
                : e.key === "Home"
                  ? 1
                  : e.key === "End"
                    ? n
                    : null;
          if (neu === null) return;
          e.preventDefault();
          setT(clamp(neu, 1, n));
        }}
        className="relative mt-3 h-44 cursor-crosshair touch-pan-y select-none rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:ring-offset-4"
      >
        <svg
          viewBox={`0 0 ${W} ${H}`}
          preserveAspectRatio="none"
          className="absolute inset-0 h-full w-full"
          aria-hidden
        >
          <path d={band} fill="var(--color-sky-200)" fillOpacity=".55" />
          <line x1="0" y1={H - UNTEN} x2={W} y2={H - UNTEN} stroke="var(--color-mist-200)" vectorEffect="non-scaling-stroke" />
          <path d={linie(konto)} fill="none" stroke="var(--color-mist-400)" strokeWidth="2" strokeDasharray="5 4" vectorEffect="non-scaling-stroke" />
          <path d={linie(mittel)} fill="none" stroke="var(--color-navy-900)" strokeWidth="2.6" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        </svg>

        {/* Markierung des gewählten Jahres */}
        <span
          aria-hidden
          className="pointer-events-none absolute bottom-0 w-px bg-navy-900/35"
          style={{ left: `${xMarke}%`, top: `${(OBEN / H) * 100 - 4}%` }}
        />
        <span
          aria-hidden
          className="pointer-events-none absolute top-0 whitespace-nowrap rounded-md bg-navy-900 px-2 py-0.5 text-[11px] font-semibold text-white"
          style={{ left: `${xMarke}%`, transform: `translateX(${bubbleShift})` }}
        >
          Alter {alter + t}
        </span>
        {[
          { v: hoch[t], cls: "h-2 w-2 bg-sky-300" },
          { v: tief[t], cls: "h-2 w-2 bg-sky-300" },
          { v: konto[t], cls: "h-2.5 w-2.5 bg-mist-400" },
          { v: mittel[t], cls: "h-3.5 w-3.5 bg-navy-900" },
        ].map((d, i) => (
          <span
            key={i}
            aria-hidden
            className={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-white ${d.cls}`}
            style={{ left: `${xMarke}%`, top: `${yp(d.v)}%` }}
          />
        ))}
      </div>

      <div className="mt-1.5 flex justify-between text-xs text-navy-900/50">
        <span>Heute ({alter})</span>
        <span>Alter {KONFIG.rentenalter}</span>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label="Zeitpunkt wählen">
        {[...marken, n].map((j) => (
          <button
            key={j}
            type="button"
            aria-pressed={t === j}
            onClick={() => setT(j)}
            className={`h-8 rounded-full border px-3 text-[13px] font-semibold transition ${
              t === j
                ? "border-navy-900 bg-navy-900 text-white"
                : "border-mist-300 text-navy-900/75 hover:border-navy-900/50"
            }`}
          >
            {j === n ? `Mit ${KONFIG.rentenalter}` : `${j} Jahre`}
          </button>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 text-xs font-medium text-navy-900/65">
        <span className="flex items-center gap-1.5">
          <span className="h-0.5 w-4 rounded bg-navy-900" />
          Mittleres Szenario
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-4 rounded-sm bg-sky-200" />
          Spanne tief bis hoch
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-0.5 w-4 border-t-2 border-dashed border-mist-400" />
          Nur 3a-Sparkonto
        </span>
      </div>
      <figcaption className="mt-2 text-xs leading-relaxed text-navy-900/50">
        Fahr mit dem Finger oder der Maus über die Grafik.
        {r.split.versicherung > 0 &&
          " Werte bei Einzahlung bis 65. Wird die 3a-Versicherung vorzeitig aufgelöst, ist der Rückkaufswert in den ersten Jahren tiefer."}
      </figcaption>
    </figure>
  );
}
