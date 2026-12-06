"use client";

import { useEffect, useRef, useState } from "react";
import { submitVersicherungsLead } from "@/app/(website)/versicherung-actions";
import { pruefeEmailAdresse } from "@/app/(website)/email-actions";
import { COMPANY } from "@/lib/constants";
import { KANTONE } from "@/lib/saeule3a";
import type { PdfBericht, Ton } from "@/lib/pdf/bericht";
import { PHONE_HREF } from "@/lib/site";
import { meldeConversion } from "@/lib/tracking";
import { emailPlausibel, namePlausibel, telefonPlausibel, wirktWieBot } from "@/lib/validation";
import {
  BESONDERES_OPTIONEN,
  hausratRichtwert,
  LABELS,
  POLICE_OPTIONEN,
  versicherungsCheck,
  type BesonderesId,
  type Einrichtung,
  type PoliceId,
  type Status,
  type Treffpunkt,
  type Wohnform,
} from "@/lib/versicherungen";
import {
  IconArrowRight,
  IconCheck,
  IconHandshake,
  IconLock,
  IconPhone,
  IconPin,
  IconRestart,
  IconShield,
  IconVideo,
} from "./Icons";
import { Fett } from "./Fett";
import { PdfDownload } from "./PdfDownload";

/* ------------------------------------------------------------------ */
/* Helfer                                                              */
/* ------------------------------------------------------------------ */
const fmt = (n: number) =>
  new Intl.NumberFormat("de-CH", { maximumFractionDigits: 0 }).format(n).replace(/’/g, "'");
const chf = (n: number) => `CHF ${fmt(n)}`;

const NAME_RE = /^\p{L}[\p{L}\p{M}' .-]*$/u;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;
const EMAIL_TYPOS: Record<string, string> = {
  "gmial.com": "gmail.com", "gmai.com": "gmail.com", "gamil.com": "gmail.com",
  "gmail.co": "gmail.com", "gmail.ch": "gmail.com", "bluewin.com": "bluewin.ch",
  "bluwin.ch": "bluewin.ch", "bluewin.c": "bluewin.ch", "hotmial.com": "hotmail.com",
  "hotmail.co": "hotmail.com", "outlok.com": "outlook.com", "icloud.co": "icloud.com",
  "gmx.c": "gmx.ch",
};
const gross = (s: string) =>
  s === s.toLowerCase() || s === s.toUpperCase()
    ? s.toLowerCase().replace(/(^|[\s'-])(\p{L})/gu, (_m, a, b) => a + b.toUpperCase())
    : s;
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

const SCHRITTE = ["wohnform", "haushalt", "plz", "besonderes", "policen", "treffpunkt", "name", "telefon", "email"] as const;
type Schritt = (typeof SCHRITTE)[number];

type Werte = {
  wohnform?: Wohnform;
  zimmer: number | null;
  personen: number | null;
  einrichtung: Einrichtung;
  plz: string;
  besonderes: BesonderesId[];
  policen: PoliceId[];
  hausratSumme: string;
  treffpunkt?: Treffpunkt;
  anrede: "" | "weiblich" | "männlich";
  vorname: string;
  nachname: string;
  telefon: string;
  email: string;
  website: string;
};

type OrtInfo = { plz: string; status: "ok" | "unbekannt"; ort?: string; kanton?: string };

const HINWEIS_TEXT =
  "Mit Klick auf «Check auswerten» erstellen wir deinen persönlichen Versicherungs-Check und melden uns für den kostenlosen Policen-Check telefonisch oder per E-Mail bei dir. Mehr in der Datenschutzerklärung.";

const summeAlsZahl = (s: string) => {
  const n = Number(s.replace(/\D/g, ""));
  return n > 0 ? n : null;
};

/* ------------------------------------------------------------------ */
/* Komponente                                                          */
/* ------------------------------------------------------------------ */
export function VersicherungsCheck() {
  const [werte, setWerte] = useState<Werte>({
    zimmer: null, personen: null, einrichtung: "normal", plz: "", besonderes: [], policen: [],
    hausratSumme: "", anrede: "", vorname: "", nachname: "", telefon: "", email: "", website: "",
  });
  const [id, setId] = useState<Schritt>("wohnform");
  const [fehler, setFehler] = useState<{ text: string; feld?: string } | null>(null);
  const [phase, setPhase] = useState<"form" | "analyse" | "ergebnis">("form");
  const [analyseStand, setAnalyseStand] = useState(-1);
  const [gesendet, setGesendet] = useState<boolean | null>(null);
  const [ortInfo, setOrtInfo] = useState<OrtInfo | null>(null);
  const [emailVorschlag, setEmailVorschlag] = useState<string | null>(null);
  const [interaktion, setInteraktion] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const autoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Bot-Erkennung: Zeit vom Seitenaufruf bis zum Absenden
  const startRef = useRef(0);
  const sendetRef = useRef(false);
  useEffect(() => {
    startRef.current = Date.now();
  }, []);

  const index = SCHRITTE.indexOf(id);
  const ort = ortInfo && ortInfo.plz === werte.plz ? ortInfo : null;
  const kantonName = ort?.kanton ? (KANTONE[ort.kanton] ?? ort.kanton) : "";

  const setze = <K extends keyof Werte>(k: K, v: Werte[K]) => {
    setWerte((w) => ({ ...w, [k]: v }));
    if (fehler?.feld === k) setFehler(null);
  };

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
      const ziel =
        box.querySelector<HTMLElement>("[data-step] input:not([type=hidden]):not([tabindex='-1'])") ??
        box.querySelector<HTMLElement>("[data-step-titel]");
      ziel?.focus({ preventScroll: true });
    }
  }, [id, phase, interaktion]);

  useEffect(() => {
    const plz = werte.plz;
    if (!gueltigePlz(plz)) return;
    const ctrl = new AbortController();
    fetch(`/api/ort?plz=${plz}`, { signal: ctrl.signal })
      .then((r) => r.json())
      .then((d) => {
        const o = d.orte?.[0];
        setOrtInfo(o ? { plz, status: "ok", ort: o.ort, kanton: o.kanton } : { plz, status: "unbekannt" });
      })
      .catch(() => {});
    return () => ctrl.abort();
  }, [werte.plz]);

  function pruefe(s: Schritt, w: Werte): { text: string; feld?: string } | null {
    switch (s) {
      case "wohnform":
        return w.wohnform ? null : { text: "Bitte wähle eine Option." };
      case "haushalt":
        if (!w.zimmer) return { text: "Bitte wähle die Anzahl Zimmer.", feld: "zimmer" };
        if (!w.personen) return { text: "Bitte wähle, wie viele Personen bei dir wohnen.", feld: "personen" };
        return null;
      case "plz":
        if (!/^\d{4}$/.test(w.plz)) return { text: "Bitte gib eine gültige Schweizer Postleitzahl ein (4 Ziffern).", feld: "plz" };
        if (!gueltigePlz(w.plz)) return { text: "Diese Postleitzahl kennen wir nicht. Bitte gib die PLZ deines Wohnorts ein.", feld: "plz" };
        if (!ort) return { text: "Einen Moment, wir prüfen deine Postleitzahl.", feld: "plz" };
        if (ort.status === "unbekannt") return { text: "Diese Postleitzahl kennen wir nicht. Bitte gib die PLZ deines Wohnorts ein.", feld: "plz" };
        return null;
      case "besonderes":
      case "policen":
        return null;
      case "treffpunkt":
        return w.treffpunkt ? null : { text: "Bitte wähle aus, wo wir uns treffen." };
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
    if (id === "name")
      setWerte((x) => ({
        ...x,
        vorname: gross(x.vorname.trim().replace(/\s+/g, " ")),
        nachname: gross(x.nachname.trim().replace(/\s+/g, " ")),
      }));
    if (id === "telefon") {
      const d = normTelefon(w.telefon);
      if (d) setWerte((x) => ({ ...x, telefon: fmtTelefon(d) }));
    }
    if (index < SCHRITTE.length - 1) setId(SCHRITTE[index + 1]);
    else abschliessen(w);
  }

  function waehle<K extends "wohnform" | "treffpunkt">(feld: K, wert: Werte[K]) {
    const neu = { ...werte, [feld]: wert } as Werte;
    setWerte(neu);
    setFehler(null);
    if (autoTimer.current) clearTimeout(autoTimer.current);
    autoTimer.current = setTimeout(() => weiter(neu), 280);
  }

  function toggle<K extends "besonderes" | "policen">(feld: K, x: Werte[K][number]) {
    setWerte((w) => {
      const liste = w[feld] as string[];
      const neu = liste.includes(x) ? liste.filter((y) => y !== x) : [...liste, x];
      return { ...w, [feld]: neu };
    });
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
    const ms = reduziert ? 250 : 550;
    const animation = (async () => {
      for (let i = 0; i < 5; i++) {
        setAnalyseStand(i);
        await new Promise((r) => setTimeout(r, ms));
      }
      setAnalyseStand(5);
      await new Promise((r) => setTimeout(r, reduziert ? 100 : 350));
    })();
    const senden = submitVersicherungsLead({
      wohnform: w.wohnform!,
      zimmer: w.zimmer!,
      personen: w.personen!,
      einrichtung: w.einrichtung,
      plz: w.plz,
      besonderes: w.besonderes,
      policen: w.policen,
      hausratSumme: w.policen.includes("hausrat") ? summeAlsZahl(w.hausratSumme) : null,
      treffpunkt: w.treffpunkt!,
      anrede: w.anrede,
      vorname: gross(w.vorname.trim()),
      nachname: gross(w.nachname.trim()),
      telefon: `+41${tel}`,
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
    if (ok && !wirktWieBot(w.website, sekunden)) meldeConversion("versicherungen", { email: w.email, telefon: `+41${tel}` });
    setPhase("ergebnis");
    sendetRef.current = false;
  }

  function neuStarten() {
    setId("wohnform");
    setPhase("form");
    setGesendet(null);
  }

  const letzter = index === SCHRITTE.length - 1;
  const rest = SCHRITTE.length - index - 1;
  const zeitHinweis =
    rest >= 6 ? "ca. 2 Min." : rest >= 2 ? "noch ca. 1 Min." : rest === 1 ? "Fast geschafft" : "Letzter Schritt";
  const richtwert =
    werte.zimmer && werte.personen ? hausratRichtwert(werte.zimmer, werte.personen, werte.einrichtung) : null;
  const leererSchritt =
    (id === "besonderes" && werte.besonderes.length === 0) || (id === "policen" && werte.policen.length === 0);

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
              Schritt {index + 1} von {SCHRITTE.length}
            </span>
            <span>{zeitHinweis}</span>
          </div>
          <div
            className="mt-2 h-2 overflow-hidden rounded-full bg-mist-100"
            role="progressbar"
            aria-valuenow={Math.round(((index + 1) / SCHRITTE.length) * 100)}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Fortschritt Versicherungs-Check"
          >
            <div
              className="h-full rounded-full bg-navy-900 transition-[width] duration-500"
              style={{ width: `${((index + 1) / SCHRITTE.length) * 100}%` }}
            />
          </div>
          {richtwert && index >= SCHRITTE.indexOf("plz") && (
            <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-sky-100 px-3 py-1 text-xs font-semibold text-navy-900">
              <IconCheck className="h-3.5 w-3.5" />
              Richtwert Hausrat: {chf(richtwert.tief)} bis {fmt(richtwert.hoch)}
            </p>
          )}

          <div key={id} data-step className="mt-6 animate-[fadeIn_.3s_ease-out]">
            <Schrittinhalt
              id={id}
              werte={werte}
              setze={setze}
              waehle={waehle}
              toggle={toggle}
              fehlerFeld={fehler?.feld}
              ort={ort}
              kantonName={kantonName}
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
            {index > 0 && (
              <button
                type="button"
                onClick={() => {
                  setInteraktion(true);
                  setFehler(null);
                  setId(SCHRITTE[index - 1]);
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
              {letzter ? "Check auswerten" : leererSchritt ? (id === "policen" ? "Keine davon, weiter" : "Nichts davon, weiter") : "Weiter"}
              <IconArrowRight className="h-5 w-5" />
            </button>
          </div>
          {letzter && (
            <p className="mt-3 text-xs leading-relaxed text-navy-900/60">
              Mit Klick auf «Check auswerten» erstellen wir deinen persönlichen Versicherungs-Check
              und melden uns für den kostenlosen Policen-Check telefonisch oder per E-Mail bei dir.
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
            "Wohnsituation auswerten",
            `Pflichtversicherungen im Kanton ${kantonName} prüfen`,
            "Hausratsumme schätzen",
            "Lücken und Doppelungen suchen",
            "Persönlichen Check erstellen",
          ]}
        />
      )}

      {phase === "ergebnis" && werte.wohnform && werte.zimmer && werte.personen && ort?.kanton && (
        <Ergebnis werte={werte} ort={ort as Required<OrtInfo>} gesendet={gesendet} onNeu={neuStarten} />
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
      <h3 data-step-titel tabIndex={-1} className="font-display text-2xl font-semibold leading-tight text-navy-900 outline-none">
        {titel}
      </h3>
      <p className="mt-1.5 text-sm leading-relaxed text-navy-900/60">{sub}</p>
    </>
  );
}

function Optionen<T extends string>({
  name,
  wert,
  optionen,
  onWahl,
}: {
  name: string;
  wert?: T;
  optionen: { v: T; titel: string; text?: string; icon?: React.ReactNode }[];
  onWahl: (v: T) => void;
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
            {o.icon && (
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-navy-900">{o.icon}</span>
            )}
            <span className="min-w-0 flex-1">
              <span className="block font-semibold text-navy-900">{o.titel}</span>
              {o.text && <span className="block text-sm text-navy-900/60">{o.text}</span>}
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

function Chips<T extends string | number>({
  label,
  hinweis,
  wert,
  optionen,
  onWahl,
  fehler,
}: {
  label: string;
  hinweis?: string;
  wert: T | null;
  optionen: { v: T; titel: string }[];
  onWahl: (v: T) => void;
  fehler?: boolean;
}) {
  return (
    <div className="mt-5">
      <p className="text-sm font-semibold text-navy-900">{label}</p>
      {hinweis && <p className="text-xs text-navy-900/55">{hinweis}</p>}
      <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label={label}>
        {optionen.map((o) => (
          <button
            key={String(o.v)}
            type="button"
            aria-pressed={wert === o.v}
            onClick={() => onWahl(o.v)}
            className={`h-11 min-w-[3.25rem] rounded-xl border px-4 text-sm font-semibold transition ${
              wert === o.v
                ? "border-navy-900 bg-navy-900 text-white"
                : `${fehler ? "border-red-500" : "border-mist-300"} text-navy-900 hover:border-navy-900/50`
            }`}
          >
            {o.titel}
          </button>
        ))}
      </div>
    </div>
  );
}

function Mehrfach<T extends string>({
  name,
  optionen,
  gewaehlt,
  onToggle,
}: {
  name: string;
  optionen: { id: T; titel: string }[];
  gewaehlt: T[];
  onToggle: (id: T) => void;
}) {
  return (
    <div className="mt-5 grid grid-cols-[minmax(0,1fr)] gap-2 sm:grid-cols-2" role="group" aria-label={name}>
      {optionen.map((o) => {
        const aktiv = gewaehlt.includes(o.id);
        return (
          <button
            key={o.id}
            type="button"
            aria-pressed={aktiv}
            onClick={() => onToggle(o.id)}
            className={`flex items-center gap-3 rounded-xl border px-3.5 py-3 text-left text-sm font-medium transition ${
              aktiv ? "border-navy-900 bg-sky-50 text-navy-900 ring-1 ring-navy-900" : "border-mist-300 text-navy-900/80 hover:border-navy-900/50"
            }`}
          >
            <span
              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 ${
                aktiv ? "border-navy-900 bg-navy-900 text-white" : "border-mist-400"
              }`}
            >
              {aktiv && <IconCheck className="h-3.5 w-3.5" />}
            </span>
            <span className="min-w-0">{o.titel}</span>
          </button>
        );
      })}
    </div>
  );
}

function Hinweis({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <p className="mt-3 flex items-start gap-2.5 rounded-2xl bg-sky-50 px-4 py-3 text-sm leading-relaxed text-navy-900/80">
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
  toggle,
  fehlerFeld,
  ort,
  kantonName,
  emailVorschlag,
  setEmailVorschlag,
}: {
  id: Schritt;
  werte: Werte;
  setze: <K extends keyof Werte>(k: K, v: Werte[K]) => void;
  waehle: <K extends "wohnform" | "treffpunkt">(feld: K, wert: Werte[K]) => void;
  toggle: <K extends "besonderes" | "policen">(feld: K, x: Werte[K][number]) => void;
  fehlerFeld?: string;
  ort: OrtInfo | null;
  kantonName: string;
  emailVorschlag: string | null;
  setEmailVorschlag: (s: string | null) => void;
}) {
  switch (id) {
    case "wohnform":
      return (
        <>
          <Titel titel="Wie wohnst du?" sub="Dein persönlicher Versicherungs-Check, kostenlos und in rund 2 Minuten." />
          <Optionen<Wohnform>
            name="Wohnform"
            wert={werte.wohnform}
            onWahl={(v) => waehle("wohnform", v)}
            optionen={[
              { v: "miete", titel: "Zur Miete", text: "Wohnung oder Haus gemietet" },
              { v: "stockwerk", titel: "Eigentumswohnung", text: "Stockwerkeigentum" },
              { v: "haus", titel: "Eigenes Haus", text: "Einfamilienhaus oder Mehrfamilienhaus" },
            ]}
          />
        </>
      );

    case "haushalt":
      return (
        <>
          <Titel titel="Wie gross ist dein Haushalt?" sub="Daraus schätzen wir, wie hoch deine Hausratsumme sein sollte." />
          <Chips<number>
            label="Zimmer"
            hinweis="Halbe Zimmer aufrunden, z. B. 3½ Zimmer = 4"
            wert={werte.zimmer}
            fehler={fehlerFeld === "zimmer"}
            onWahl={(v) => setze("zimmer", v)}
            optionen={[1, 2, 3, 4, 5, 6].map((v) => ({ v, titel: v === 6 ? "6+" : String(v) }))}
          />
          <Chips<number>
            label="Personen im Haushalt"
            wert={werte.personen}
            fehler={fehlerFeld === "personen"}
            onWahl={(v) => setze("personen", v)}
            optionen={[1, 2, 3, 4, 5].map((v) => ({ v, titel: v === 5 ? "5+" : String(v) }))}
          />
          <Chips<Einrichtung>
            label="Einrichtung"
            wert={werte.einrichtung}
            onWahl={(v) => setze("einrichtung", v)}
            optionen={(["einfach", "normal", "gehoben"] as const).map((v) => ({ v, titel: LABELS.einrichtung[v] }))}
          />
        </>
      );

    case "plz":
      return (
        <>
          <Titel titel="Wo wohnst du?" sub="Je nach Kanton sind andere Versicherungen Pflicht." />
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
          {ort?.status === "ok" && (
            <Hinweis icon={<IconPin className="h-4 w-4" />}>
              <strong>
                {ort.ort}, Kanton {kantonName}
              </strong>
            </Hinweis>
          )}
        </>
      );

    case "besonderes":
      return (
        <>
          <Titel titel="Was gehört zu deinem Alltag?" sub="Mehrfachauswahl möglich." />
          <Mehrfach<BesonderesId>
            name="Was gehört zu deinem Alltag"
            optionen={BESONDERES_OPTIONEN.filter((o) => o.id !== "autoNeu" || werte.besonderes.includes("auto"))}
            gewaehlt={werte.besonderes}
            onToggle={(x) => toggle("besonderes", x)}
          />
        </>
      );

    case "policen":
      return (
        <>
          <Titel titel="Welche Versicherungen hast du heute?" sub="Mehrfachauswahl möglich. Ungefähr genügt, beim Termin schauen wir alles genau an." />
          <Mehrfach<PoliceId>
            name="Heutige Versicherungen"
            optionen={POLICE_OPTIONEN}
            gewaehlt={werte.policen}
            onToggle={(x) => toggle("policen", x)}
          />
          {werte.policen.includes("hausrat") && (
            <label className="mt-5 block text-sm font-semibold text-navy-900">
              Versicherungssumme Hausrat (freiwillig)
              <span className="mt-1.5 flex h-12 items-center overflow-hidden rounded-xl border border-mist-300 bg-white focus-within:border-navy-900 focus-within:ring-4 focus-within:ring-sky-100">
                <span className="flex h-full items-center border-r border-mist-200 bg-mist-50 px-3 text-base font-medium text-navy-900/70">
                  CHF
                </span>
                <input
                  value={werte.hausratSumme}
                  onChange={(e) => {
                    const z = e.target.value.replace(/\D/g, "").slice(0, 7);
                    setze("hausratSumme", z ? fmt(Number(z)) : "");
                  }}
                  inputMode="numeric"
                  placeholder="z. B. 80'000"
                  className="h-full min-w-0 flex-1 bg-transparent px-3.5 text-base text-navy-900 outline-none placeholder:text-navy-900/35"
                />
              </span>
              <span className="mt-1 block text-xs font-normal text-navy-900/55">Steht auf deiner Police. Wir prüfen, ob du unterversichert bist.</span>
            </label>
          )}
        </>
      );

    case "treffpunkt":
      return (
        <>
          <Titel titel="Wo sollen wir deine Policen anschauen?" sub="Der Policen-Check ist für dich kostenlos." />
          <Optionen<Treffpunkt>
            name="Treffpunkt"
            wert={werte.treffpunkt}
            onWahl={(v) => waehle("treffpunkt", v)}
            optionen={[
              { v: "zuhause", titel: "Bei dir zu Hause", text: "Wir kommen zu dir, kostenlos", icon: <IconPin className="h-5 w-5" /> },
              { v: "buero", titel: "Bei uns in Dübendorf", text: `${COMPANY.street}, ${COMPANY.zip} ${COMPANY.city}`, icon: <IconHandshake className="h-5 w-5" /> },
              { v: "digital", titel: "Digital per Video", text: "Policen am Bildschirm anschauen", icon: <IconVideo className="h-5 w-5" /> },
            ]}
          />
        </>
      );

    case "name":
      return (
        <>
          <Titel titel="Für wen ist der Versicherungs-Check?" sub="Damit wir dich beim Termin richtig ansprechen." />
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

    case "telefon":
      return (
        <>
          <Titel titel="Unter welcher Nummer erreichen wir dich?" sub="Für die Terminvereinbarung. Kein Spam." />
          <label className="mt-5 block text-sm font-semibold text-navy-900">
            Telefonnummer
            <span
              className={`mt-1.5 flex h-12 items-center overflow-hidden rounded-xl border bg-white transition focus-within:border-navy-900 focus-within:ring-4 focus-within:ring-sky-100 ${rand(fehlerFeld === "telefon")}`}
            >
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
          <Titel titel="Wie lautet deine E-Mail-Adresse?" sub="Danach siehst du sofort deinen persönlichen Versicherungs-Check." />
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
      <h3 className="mt-6 font-display text-2xl font-semibold text-navy-900">Dein Versicherungs-Check wird erstellt …</h3>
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
const STATUS_STIL: Record<Status, string> = {
  luecke: "bg-red-50 text-red-800 ring-red-200",
  doppelt: "bg-sun-400/20 text-navy-900 ring-sun-400/40",
  pruefen: "bg-sky-100 text-navy-900 ring-sky-200",
  ok: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  optional: "bg-mist-100 text-navy-900/60 ring-mist-200",
};

const STATUS_TON: Record<Status, Ton> = {
  luecke: "rot",
  doppelt: "gelb",
  pruefen: "blau",
  ok: "gruen",
  optional: "grau",
};

function Ergebnis({
  werte,
  ort,
  gesendet,
  onNeu,
}: {
  werte: Werte;
  ort: Required<OrtInfo>;
  gesendet: boolean | null;
  onNeu: () => void;
}) {
  const summe = werte.policen.includes("hausrat") ? summeAlsZahl(werte.hausratSumme) : null;
  const r = versicherungsCheck(
    {
      wohnform: werte.wohnform!,
      zimmer: werte.zimmer!,
      personen: werte.personen!,
      einrichtung: werte.einrichtung,
      besonderes: werte.besonderes,
      policen: werte.policen,
      hausratSumme: summe,
    },
    ort.kanton,
  );
  const treffpunkt = werte.treffpunkt ? LABELS.treffpunkt[werte.treffpunkt] : "";
  const treffpunktKlein = treffpunkt.charAt(0).toLowerCase() + treffpunkt.slice(1);
  const chips = [
    LABELS.wohnform[werte.wohnform!],
    `${werte.zimmer === 6 ? "6+" : werte.zimmer} Zimmer`,
    `${werte.personen === 5 ? "5+" : werte.personen} ${werte.personen === 1 ? "Person" : "Personen"}`,
    `${ort.ort} (${ort.kanton})`,
  ];
  const summeText =
    summe === null
      ? null
      : r.kuerzung !== null
        ? `Du bist mit ${chf(summe)} möglicherweise unterversichert. Bei einem Schaden von ${chf(10000)} würde die Versicherung dann nur rund ${chf(r.kuerzung)} zahlen.`
        : summe > r.richtwert.hoch
          ? `Deine Summe von ${chf(summe)} liegt über dem Richtwert. Das passt, wenn deine Einrichtung so viel wert ist. Sonst zahlst du vielleicht zu viel Prämie.`
          : `Deine Summe von ${chf(summe)} liegt im Bereich des Richtwerts.`;
  const schritte = [
    `**Wir melden uns** für einen Termin, ${treffpunktKlein}.`,
    "**Du zeigst uns deine Policen**, auf Papier oder digital.",
    "**Wir vergleichen** und holen Offerten ein. Du entscheidest.",
  ];

  const bericht = (): PdfBericht => {
    const statusItem = (pkt: (typeof r.punkte)[number]) => ({
      titel: pkt.titel,
      text: pkt.text,
      status: LABELS.status[pkt.status],
      ton: STATUS_TON[pkt.status],
      pflicht: pkt.stufe === "pflicht",
    });
    const bedarf = r.punkte.filter((p) => p.status === "luecke" || p.status === "doppelt" || p.status === "pruefen");
    const rest = r.punkte.filter((p) => p.status === "ok" || p.status === "optional");
    return {
      dateiname: "finsion-versicherungs-check.pdf",
      art: "Versicherungs-Check",
      titel: `Dein Versicherungs-Check, ${werte.vorname}`,
      chips,
      bloecke: [
        {
          art: "highlight",
          label: "Dein Ergebnis",
          kpis: [
            { wert: String(r.luecken), label: r.luecken === 1 ? "Lücke" : "Lücken" },
            { wert: String(r.doppelt + r.pruefen), label: "prüfen" },
            { wert: String(r.ok), label: "abgedeckt" },
          ],
          fuss: `**Kostenloser Policen-Check:** Wir schauen alle Policen mit dir an, schliessen Lücken und holen passende Angebote ein. Termin: ${treffpunktKlein}.`,
        },
        { art: "ueberschrift", text: "Dein Optimierungsbedarf" },
        bedarf.length
          ? { art: "status", items: bedarf.map(statusItem) }
          : {
              art: "hinweis",
              text: "Nach deinen Angaben sind die wichtigsten Risiken abgedeckt. Beim Policen-Check prüfen wir trotzdem Summen, Selbstbehalte und Prämien.",
            },
        ...(r.unsicher
          ? [{ art: "hinweis" as const, text: "Du weisst nicht genau, was du hast? Kein Problem: Beim Policen-Check schauen wir alles zusammen an." }]
          : []),
        {
          art: "karte",
          titel: "Richtwert für deine Hausratsumme",
          wert: `${chf(r.richtwert.tief)} bis ${fmt(r.richtwert.hoch)}`,
          text: summeText ? [r.kuerzung !== null ? `**${summeText}**` : summeText] : undefined,
          fuss: "Grober Richtwert nach Zimmern, Personen und Einrichtung. Die genaue Summe bestimmen wir mit dir.",
        },
        ...(rest.length
          ? [
              { art: "ueberschrift" as const, text: "Bereits abgedeckt und optional" },
              { art: "status" as const, items: rest.map(statusItem) },
            ]
          : []),
        { art: "ueberschrift", text: "So geht es weiter" },
        { art: "schritte", items: schritte },
      ],
      rechtliches: [
        "Allgemeine Einschätzung ohne Gewähr, keine Beratung im Einzelfall. Der Policen-Check ist für dich kostenlos. Schliesst du über uns eine Versicherung ab, werden wir von der Versicherungsgesellschaft entschädigt (Courtage).",
      ],
      kontaktText: `Wir melden uns für deinen kostenlosen Policen-Check, ${treffpunktKlein}. Du erreichst uns auch direkt:`,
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
          , dann vereinbaren wir deinen Termin direkt.
        </p>
      )}

      <div className="flex items-center gap-4">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-navy-900 text-white">
          <IconCheck className="h-6 w-6" />
        </span>
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-navy-900/50">Check erstellt</p>
          <h3 className="font-display text-2xl font-semibold text-navy-900">Dein Versicherungs-Check, {werte.vorname}</h3>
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

      <div className="mt-5 rounded-3xl bg-navy-900 p-5 text-white">
        <p className="text-sm text-white/70">Dein Ergebnis</p>
        <dl className="mt-3 grid grid-cols-3 gap-2">
          {[
            { zahl: r.luecken, text: r.luecken === 1 ? "Lücke" : "Lücken" },
            { zahl: r.doppelt + r.pruefen, text: "prüfen" },
            { zahl: r.ok, text: "abgedeckt" },
          ].map((k) => (
            <div key={k.text} className="flex flex-col-reverse rounded-2xl bg-white/[0.07] px-3 py-3">
              <dt className="text-xs text-white/70">{k.text}</dt>
              <dd className="font-display text-3xl font-semibold tabular-nums">{k.zahl}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 border-t border-white/15 pt-4 text-sm leading-relaxed text-white/80">
          <strong className="text-white">Kostenloser Policen-Check:</strong> Wir schauen alle
          Policen mit dir an, schliessen Lücken und holen passende Angebote ein. Termin:{" "}
          {treffpunkt.charAt(0).toLowerCase() + treffpunkt.slice(1)}.
        </p>
      </div>

      <div className="mt-3 rounded-2xl border border-mist-200 px-4 py-3.5">
        <p className="font-semibold text-navy-900">Richtwert für deine Hausratsumme</p>
        <p className="mt-1 font-display text-2xl font-semibold tabular-nums text-navy-900">
          <span className="whitespace-nowrap">{chf(r.richtwert.tief)}</span>{" "}
          <span className="whitespace-nowrap">bis {fmt(r.richtwert.hoch)}</span>
        </p>
        {summeText &&
          (r.kuerzung !== null ? (
            <p className="mt-2 rounded-xl bg-red-50 px-3 py-2 text-sm leading-relaxed text-red-800">{summeText}</p>
          ) : (
            <p className="mt-2 text-sm text-navy-900/70">{summeText}</p>
          ))}
        <p className="mt-2 text-xs text-navy-900/55">
          Grober Richtwert nach Zimmern, Personen und Einrichtung. Die genaue Summe bestimmen wir
          mit dir.
        </p>
      </div>

      <h4 className="mt-7 font-display text-lg font-semibold text-navy-900">Deine Versicherungen im Überblick</h4>
      <ul className="mt-3 grid gap-2.5">
        {r.punkte.map((pkt) => (
          <li key={pkt.id} className="rounded-2xl border border-mist-200 px-4 py-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-navy-900">{pkt.titel}</span>
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${STATUS_STIL[pkt.status]}`}>
                {LABELS.status[pkt.status]}
              </span>
              {pkt.stufe === "pflicht" && (
                <span className="rounded-full bg-navy-900 px-2.5 py-0.5 text-xs font-semibold text-white">Pflicht</span>
              )}
            </div>
            <p className="mt-1 text-sm leading-relaxed text-navy-900/70">{pkt.text}</p>
          </li>
        ))}
      </ul>
      {r.unsicher && (
        <p className="mt-3 rounded-2xl bg-sky-50 px-4 py-3 text-sm text-navy-900/80">
          Du weisst nicht genau, was du hast? Kein Problem: Beim Policen-Check schauen wir alles
          zusammen an.
        </p>
      )}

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

      <p className="mt-6 flex items-start gap-2 text-[11px] leading-relaxed text-navy-900/45">
        <IconShield className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        <span>
          Allgemeine Einschätzung ohne Gewähr, keine Beratung im Einzelfall. Der Policen-Check ist
          für dich kostenlos. Schliesst du über uns eine Versicherung ab, werden wir von der
          Versicherungsgesellschaft entschädigt (Courtage). {COMPANY.name}, ungebundene
          Versicherungsvermittlerin, FINMA-Register {COMPANY.finmaNr}.
        </span>
      </p>
      <button
        type="button"
        onClick={onNeu}
        className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-navy-900/60 hover:text-navy-900"
      >
        <IconRestart className="h-4 w-4" />
        Angaben anpassen und neu prüfen
      </button>
    </div>
  );
}
