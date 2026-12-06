"use client";

import { useEffect, useRef, useState } from "react";
import { submitSteuerLead } from "@/app/(website)/steuer-actions";
import { pruefeEmailAdresse } from "@/app/(website)/email-actions";
import { COMPANY } from "@/lib/constants";
import { KANTONE } from "@/lib/saeule3a";
import type { PdfBericht } from "@/lib/pdf/bericht";
import { PHONE_HREF } from "@/lib/site";
import { meldeConversion } from "@/lib/tracking";
import { emailPlausibel, namePlausibel, telefonPlausibel, wirktWieBot } from "@/lib/validation";
import {
  ABZUG_JAHR,
  abdeckung,
  abzugOptionenFuer,
  LABELS,
  preisFuer,
  steuerCheck,
  type AbzugId,
  type Einkommen,
  type Haushalt,
  type Situation,
  type Treffpunkt,
} from "@/lib/steuern";
import {
  IconArrowRight,
  IconCalendar,
  IconCheck,
  IconDocCheck,
  IconHandshake,
  IconLock,
  IconPhone,
  IconPin,
  IconRestart,
  IconSpark,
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
/** «anna» oder «ANNA» → «Anna»; gemischte Schreibweise bleibt */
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

const ALLE_SCHRITTE = [
  "situation",
  "haushalt",
  "plz",
  "einkommen",
  "abzuege",
  "liegenschaften",
  "treffpunkt",
  "name",
  "telefon",
  "email",
] as const;
type Schritt = (typeof ALLE_SCHRITTE)[number];

type Werte = {
  situation?: Situation;
  haushalt?: Haushalt;
  kinder: number;
  plz: string;
  einkommen?: Einkommen;
  abzuege: AbzugId[];
  liegenschaften: number;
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
  "Mit Klick auf «Check auswerten» erstellen wir deinen persönlichen Steuer-Check und melden uns für einen Termin telefonisch oder per E-Mail bei dir. Mehr in der Datenschutzerklärung.";

/* ------------------------------------------------------------------ */
/* Komponente                                                          */
/* ------------------------------------------------------------------ */
export function SteuerCheck({ steuerjahr, kalenderjahr }: { steuerjahr: number; kalenderjahr: number }) {
  const [werte, setWerte] = useState<Werte>({
    kinder: 0, plz: "", abzuege: [], liegenschaften: 1,
    anrede: "", vorname: "", nachname: "", telefon: "", email: "", website: "",
  });
  const [id, setId] = useState<Schritt>("situation");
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

  const schritte = ALLE_SCHRITTE.filter((s) => s !== "liegenschaften" || werte.abzuege.includes("liegenschaft"));
  const index = Math.max(0, schritte.indexOf(id));
  const ort = ortInfo && ortInfo.plz === werte.plz ? ortInfo : null;
  const kantonName = ort?.kanton ? (KANTONE[ort.kanton] ?? ort.kanton) : "";

  const setze = <K extends keyof Werte>(k: K, v: Werte[K]) => {
    setWerte((w) => ({ ...w, [k]: v }));
    if (fehler?.feld === k) setFehler(null);
  };

  /* Sichtbarkeit und Fokus nach jedem Schrittwechsel (erst nach Interaktion) */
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

  /* PLZ → Ort und Kanton */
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

  /* ---------------- Validierung ---------------- */
  function pruefe(s: Schritt, w: Werte): { text: string; feld?: string } | null {
    switch (s) {
      case "situation":
        return w.situation ? null : { text: "Bitte wähle eine Option." };
      case "haushalt":
        return w.haushalt ? null : { text: "Bitte wähle aus, wie du lebst.", feld: "haushalt" };
      case "plz": {
        if (!gueltigePlz(w.plz)) return { text: "Bitte gib eine gültige Schweizer Postleitzahl ein (4 Ziffern).", feld: "plz" };
        if (!ort) return { text: "Einen Moment, wir prüfen deine Postleitzahl.", feld: "plz" };
        if (ort.status === "unbekannt") return { text: "Diese Postleitzahl kennen wir nicht. Bitte gib die PLZ deines Wohnorts ein.", feld: "plz" };
        if (abdeckung(ort.kanton!) === "nein")
          return { text: `Im Kanton ${kantonName} bieten wir die Steuererklärung leider nicht an. Wir betreuen Kundinnen und Kunden in der Deutschschweiz.`, feld: "plz" };
        return null;
      }
      case "einkommen":
        return w.einkommen ? null : { text: "Bitte wähle einen Bereich." };
      case "abzuege":
      case "liegenschaften":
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
    const liste = ALLE_SCHRITTE.filter((s) => s !== "liegenschaften" || w.abzuege.includes("liegenschaft"));
    const i = liste.indexOf(id);
    if (i < liste.length - 1) setId(liste[i + 1]);
    else abschliessen(w);
  }

  function zurueck() {
    setInteraktion(true);
    setFehler(null);
    if (index > 0) setId(schritte[index - 1]);
  }

  function waehle<K extends "situation" | "einkommen" | "treffpunkt" | "liegenschaften">(feld: K, wert: Werte[K]) {
    const neu = { ...werte, [feld]: wert } as Werte;
    // Abzüge, die nicht mehr passen (z. B. nach Wechsel der Situation), entfernen
    if (feld === "situation" && neu.situation) {
      const erlaubt = new Set(abzugOptionenFuer(neu.situation, neu.kinder).map((o) => o.id));
      neu.abzuege = neu.abzuege.filter((a) => erlaubt.has(a));
    }
    setWerte(neu);
    setFehler(null);
    if (autoTimer.current) clearTimeout(autoTimer.current);
    autoTimer.current = setTimeout(() => weiter(neu), 280);
  }

  function toggleAbzug(a: AbzugId) {
    setWerte((w) => ({
      ...w,
      abzuege: w.abzuege.includes(a) ? w.abzuege.filter((x) => x !== a) : [...w.abzuege, a],
    }));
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
    const senden = submitSteuerLead({
      situation: w.situation!,
      haushalt: w.haushalt!,
      kinder: w.kinder,
      plz: w.plz,
      einkommen: w.einkommen!,
      abzuege: w.abzuege,
      liegenschaften: w.abzuege.includes("liegenschaft") ? w.liegenschaften : 0,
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
    if (ok && !wirktWieBot(w.website, sekunden)) meldeConversion("steuern", { email: w.email, telefon: `+41${tel}` });
    setPhase("ergebnis");
    sendetRef.current = false;
  }

  function neuStarten() {
    setId("situation");
    setPhase("form");
    setGesendet(null);
  }

  /* ---------------- Darstellung ---------------- */
  const letzter = index === schritte.length - 1;
  const rest = schritte.length - index - 1;
  const zeitHinweis =
    rest >= 6 ? "ca. 2 Min." : rest >= 2 ? "noch ca. 1 Min." : rest === 1 ? "Fast geschafft" : "Letzter Schritt";
  const preis =
    werte.situation && werte.haushalt
      ? preisFuer({
          situation: werte.situation,
          haushalt: werte.haushalt,
          kinder: werte.kinder,
          liegenschaften: werte.abzuege.includes("liegenschaft") ? werte.liegenschaften : 0,
        })
      : null;
  const zeigePreis = preis && index >= schritte.indexOf("plz");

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
              Schritt {index + 1} von {schritte.length}
            </span>
            <span>{zeitHinweis}</span>
          </div>
          <div
            className="mt-2 h-2 overflow-hidden rounded-full bg-mist-100"
            role="progressbar"
            aria-valuenow={Math.round(((index + 1) / schritte.length) * 100)}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Fortschritt Steuer-Check"
          >
            <div
              className="h-full rounded-full bg-navy-900 transition-[width] duration-500"
              style={{ width: `${((index + 1) / schritte.length) * 100}%` }}
            />
          </div>
          {zeigePreis && (
            <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-sky-100 px-3 py-1 text-xs font-semibold text-navy-900">
              <IconCheck className="h-3.5 w-3.5" />
              {preis.betrag === null
                ? "Selbständige: Offerte nach Aufwand"
                : `Dein Fixpreis: ${chf(preis.betrag)}${werte.haushalt === "konkubinat" ? " pro Person" : ""}`}
            </p>
          )}

          <div key={id} data-step className="mt-6 animate-[fadeIn_.3s_ease-out]">
            <Schrittinhalt
              id={id}
              werte={werte}
              setze={setze}
              waehle={waehle}
              toggleAbzug={toggleAbzug}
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
                onClick={zurueck}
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
              {letzter ? "Check auswerten" : id === "abzuege" && werte.abzuege.length === 0 ? "Nichts davon, weiter" : "Weiter"}
              <IconArrowRight className="h-5 w-5" />
            </button>
          </div>
          {letzter && (
            <p className="mt-3 text-xs leading-relaxed text-navy-900/60">
              Mit Klick auf «Check auswerten» erstellen wir deinen persönlichen Steuer-Check und
              melden uns für einen Termin telefonisch oder per E-Mail bei dir. Mehr in der{" "}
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
            `Situation «${werte.situation ? LABELS.situation[werte.situation] : ""}» auswerten`,
            `Abzüge für den Kanton ${kantonName} prüfen`,
            "Fixpreis berechnen",
            "Abgabefrist ermitteln",
            "Persönliche Checkliste erstellen",
          ]}
        />
      )}

      {phase === "ergebnis" && werte.situation && werte.haushalt && werte.einkommen && ort?.kanton && (
        <Ergebnis
          werte={werte}
          ort={ort as Required<OrtInfo>}
          kantonName={kantonName}
          steuerjahr={steuerjahr}
          kalenderjahr={kalenderjahr}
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
      <h3 data-step-titel tabIndex={-1} className="font-display text-2xl font-semibold leading-tight text-navy-900 outline-none">
        {titel}
      </h3>
      <p className="mt-1.5 text-sm leading-relaxed text-navy-900/60">{sub}</p>
    </>
  );
}

function Optionen<T extends string | number>({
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
            key={String(o.v)}
            type="button"
            aria-pressed={aktiv}
            onClick={() => onWahl(o.v)}
            className={`flex items-center gap-4 rounded-2xl border px-4 py-3.5 text-left transition ${
              aktiv ? "border-navy-900 bg-sky-50 ring-1 ring-navy-900" : "border-mist-300 bg-white hover:border-navy-900/50"
            }`}
          >
            {o.icon && (
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-navy-900">
                {o.icon}
              </span>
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
  toggleAbzug,
  fehlerFeld,
  ort,
  kantonName,
  emailVorschlag,
  setEmailVorschlag,
}: {
  id: Schritt;
  werte: Werte;
  setze: <K extends keyof Werte>(k: K, v: Werte[K]) => void;
  waehle: <K extends "situation" | "einkommen" | "treffpunkt" | "liegenschaften">(feld: K, wert: Werte[K]) => void;
  toggleAbzug: (a: AbzugId) => void;
  fehlerFeld?: string;
  ort: OrtInfo | null;
  kantonName: string;
  emailVorschlag: string | null;
  setEmailVorschlag: (s: string | null) => void;
}) {
  const paar = werte.haushalt === "verheiratet";
  switch (id) {
    case "situation":
      return (
        <>
          <Titel titel="Was beschreibt dich am besten?" sub="Dein persönlicher Steuer-Check, kostenlos und in rund 2 Minuten." />
          <Optionen<Situation>
            name="Situation"
            wert={werte.situation}
            onWahl={(v) => waehle("situation", v)}
            optionen={[
              { v: "angestellt", titel: "Angestellt", text: "Mit Lohnausweis" },
              { v: "ausbildung", titel: "In Ausbildung", text: "Lehre, Studium oder Weiterbildung" },
              { v: "pensioniert", titel: "Pensioniert", text: "Mit AHV- oder Pensionskassenrente" },
              { v: "selbstaendig", titel: "Selbständig", text: "Einzelfirma oder freischaffend" },
            ]}
          />
        </>
      );

    case "haushalt":
      return (
        <>
          <Titel titel="Wie lebst du?" sub="Ehepaare füllen eine gemeinsame Steuererklärung aus." />
          <Optionen<Haushalt>
            name="Haushalt"
            wert={werte.haushalt}
            onWahl={(v) => setze("haushalt", v)}
            optionen={[
              { v: "allein", titel: "Alleinstehend", text: "Ledig, geschieden oder verwitwet" },
              { v: "verheiratet", titel: "Verheiratet", text: "Auch eingetragene Partnerschaft" },
              { v: "konkubinat", titel: "Im Konkubinat", text: "Unverheiratet zusammen, je eine Steuererklärung" },
            ]}
          />
          <p className="mt-5 text-sm font-semibold text-navy-900">Kinder</p>
          <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Anzahl Kinder">
            {[0, 1, 2, 3, 4].map((k) => (
              <button
                key={k}
                type="button"
                aria-pressed={werte.kinder === k}
                onClick={() => setze("kinder", k)}
                className={`h-11 min-w-[3.25rem] rounded-xl border px-4 text-sm font-semibold transition ${
                  werte.kinder === k ? "border-navy-900 bg-navy-900 text-white" : "border-mist-300 text-navy-900 hover:border-navy-900/50"
                }`}
              >
                {k === 0 ? "Keine" : k === 4 ? "4 oder mehr" : k}
              </button>
            ))}
          </div>
        </>
      );

    case "plz":
      return (
        <>
          <Titel titel="Wo wohnst du?" sub="Jeder Kanton hat eigene Abzüge und Fristen." />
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
          {ort?.status === "ok" && ort.kanton && abdeckung(ort.kanton) !== "nein" && (
            <Hinweis icon={<IconPin className="h-4 w-4" />}>
              <strong>
                {ort.ort}, Kanton {kantonName}
              </strong>
              {abdeckung(ort.kanton) === "anfrage"
                ? ": Für Freiburg und das Wallis klären wir die Betreuung kurz mit dir ab."
                : ": Hier sind wir für dich da."}
            </Hinweis>
          )}
        </>
      );

    case "einkommen":
      return (
        <>
          <Titel
            titel={paar ? "Wie hoch ist euer Bruttoeinkommen?" : "Wie hoch ist dein Bruttoeinkommen?"}
            sub={paar ? "Zusammen pro Jahr, ein ungefährer Bereich genügt." : "Pro Jahr, ein ungefährer Bereich genügt."}
          />
          <Optionen<Einkommen>
            name="Bruttoeinkommen"
            wert={werte.einkommen}
            onWahl={(v) => waehle("einkommen", v)}
            optionen={(Object.keys(LABELS.einkommen) as Einkommen[]).map((v) => ({ v, titel: LABELS.einkommen[v] }))}
          />
        </>
      );

    case "abzuege": {
      const optionen = abzugOptionenFuer(werte.situation ?? "angestellt", werte.kinder);
      return (
        <>
          <Titel titel="Was trifft auf dich zu?" sub="Mehrfachauswahl möglich. Daraus ergeben sich deine Abzüge." />
          <div className="mt-5 grid grid-cols-[minmax(0,1fr)] gap-2 sm:grid-cols-2" role="group" aria-label="Was trifft zu">
            {optionen.map((o) => {
              const aktiv = werte.abzuege.includes(o.id);
              return (
                <button
                  key={o.id}
                  type="button"
                  aria-pressed={aktiv}
                  onClick={() => toggleAbzug(o.id)}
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
        </>
      );
    }

    case "liegenschaften":
      return (
        <>
          <Titel titel="Wie viele Liegenschaften hast du?" sub="Selbst bewohnt oder vermietet, in der Schweiz." />
          <Optionen<number>
            name="Anzahl Liegenschaften"
            wert={werte.liegenschaften}
            onWahl={(v) => waehle("liegenschaften", v)}
            optionen={[
              { v: 1, titel: "Eine Liegenschaft" },
              { v: 2, titel: "Zwei Liegenschaften" },
              { v: 3, titel: "Drei Liegenschaften" },
              { v: 4, titel: "Vier oder mehr" },
            ]}
          />
        </>
      );

    case "treffpunkt":
      return (
        <>
          <Titel titel="Wo sollen wir uns treffen?" sub="Du übergibst uns die Unterlagen persönlich, auf Papier oder digital." />
          <Optionen<Treffpunkt>
            name="Treffpunkt"
            wert={werte.treffpunkt}
            onWahl={(v) => waehle("treffpunkt", v)}
            optionen={[
              { v: "zuhause", titel: "Bei dir zu Hause", text: "Wir kommen zu dir, im Preis inbegriffen", icon: <IconPin className="h-5 w-5" /> },
              { v: "buero", titel: "Bei uns in Dübendorf", text: `${COMPANY.street}, ${COMPANY.zip} ${COMPANY.city}`, icon: <IconHandshake className="h-5 w-5" /> },
              { v: "digital", titel: "Digital per Video", text: "Unterlagen digital übergeben", icon: <IconVideo className="h-5 w-5" /> },
            ]}
          />
        </>
      );

    case "name":
      return (
        <>
          <Titel titel="Für wen ist der Steuer-Check?" sub="Damit wir dich beim Termin richtig ansprechen." />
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
          <Titel titel="Wie lautet deine E-Mail-Adresse?" sub="Danach siehst du sofort deinen persönlichen Steuer-Check." />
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
      <h3 className="mt-6 font-display text-2xl font-semibold text-navy-900">Dein Steuer-Check wird erstellt …</h3>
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
function Ergebnis({
  werte,
  ort,
  kantonName,
  steuerjahr,
  kalenderjahr,
  gesendet,
  onNeu,
}: {
  werte: Werte;
  ort: Required<OrtInfo>;
  kantonName: string;
  steuerjahr: number;
  kalenderjahr: number;
  gesendet: boolean | null;
  onNeu: () => void;
}) {
  const profil = {
    situation: werte.situation!,
    haushalt: werte.haushalt!,
    kinder: werte.kinder,
    einkommen: werte.einkommen!,
    abzuege: werte.abzuege,
    liegenschaften: werte.abzuege.includes("liegenschaft") ? werte.liegenschaften : 0,
  };
  const r = steuerCheck(profil, ort.kanton, steuerjahr);
  const [erledigt, setErledigt] = useState<string[]>([]);
  const mit3a = werte.abzuege.includes("saeule3a");
  const zeige3aTipp = !mit3a && profil.situation !== "pensioniert";
  const tipp3aText =
    kalenderjahr === steuerjahr
      ? `Mit einer Einzahlung in die Säule 3a bis 31. Dezember ${steuerjahr}`
      : `Mit Einzahlungen in die Säule 3a ab dem Steuerjahr ${kalenderjahr}`;
  const treffpunkt = werte.treffpunkt ? LABELS.treffpunkt[werte.treffpunkt] : "";
  const treffpunktKlein = treffpunkt.charAt(0).toLowerCase() + treffpunkt.slice(1);
  const chips = [
    LABELS.situation[profil.situation],
    LABELS.haushalt[profil.haushalt] +
      (profil.kinder ? `, ${profil.kinder === 4 ? "4+" : profil.kinder} ${profil.kinder === 1 ? "Kind" : "Kinder"}` : ""),
    `${ort.ort} (${ort.kanton})`,
    LABELS.einkommen[profil.einkommen],
  ];
  const leistungen = [
    werte.treffpunkt === "zuhause" ? "Hausbesuch bei dir zu Hause, im Preis inbegriffen" : `Termin: ${treffpunkt}`,
    "Alle Abzüge geprüft",
    "Fristverlängerung, wenn nötig",
    "Einreichung beim Steueramt",
  ];
  const zuschlagText =
    r.preis.zuschlag > 0
      ? ` · inkl. ${chf(r.preis.zuschlag)} für ${
          profil.liegenschaften === 1
            ? "eine Liegenschaft"
            : `${profil.liegenschaften === 4 ? "4 oder mehr" : profil.liegenschaften} Liegenschaften`
        }`
      : "";
  const fristText = `${r.abdeckung === "anfrage" ? `meist Ende März ${steuerjahr + 1}` : r.frist}. Massgebend ist die Frist auf deinem Formular. Brauchst du mehr Zeit, beantragen wir die Verlängerung.`;
  const wirkung = `Bei deinem Einkommen senkt jeder Abzug von ${chf(1000)} deine Steuern um ca. **${chf(r.proTausend[0])} bis ${fmt(r.proTausend[1])}**.`;
  const spanne3a = `**${chf(r.beispiel3a.spanne[0])} bis ${fmt(r.beispiel3a.spanne[1])}**`;
  const wirkung3a = mit3a
    ? `Beispiel: Die volle Säule 3a von ${chf(r.beispiel3a.betrag)} senkt deine Steuern um ca. ${spanne3a} pro Jahr.`
    : zeige3aTipp
      ? `Tipp: ${tipp3aText} von ${chf(r.beispiel3a.betrag)} senkst du deine Steuern um ca. ${spanne3a} pro Jahr.`
      : null;
  const schritte = [
    `**Wir melden uns** für einen Termin, ${treffpunktKlein}.`,
    "**Du übergibst die Unterlagen** persönlich, auf Papier oder digital.",
    "**Wir erstellen deine Steuererklärung**, du prüfst und unterschreibst, wir reichen sie ein.",
  ];
  const fussnote = `Schätzung ohne Gewähr. Abzüge: Beträge der direkten Bundessteuer ${ABZUG_JAHR} gemäss ESTV, kantonale Beträge weichen ab. Steuerwirkung grob geschätzt mit einem Grenzsteuersatz von ${Math.round(r.proTausend[0] / 10)} bis ${Math.round(r.proTausend[1] / 10)} % für dein Einkommen, je nach Kanton und Gemeinde tiefer oder höher. Keine Steuerberatung im Einzelfall.`;

  const bericht = (): PdfBericht => ({
    dateiname: `finsion-steuer-checkliste-${steuerjahr}.pdf`,
    art: `Steuer-Check ${steuerjahr}`,
    titel: `Dein Steuer-Check, ${werte.vorname}`,
    chips,
    bloecke: [
      {
        art: "highlight",
        label: `Deine Steuererklärung ${steuerjahr}`,
        wert:
          r.preis.betrag === null
            ? "Offerte nach Aufwand"
            : `${chf(r.preis.betrag)}${profil.haushalt === "konkubinat" ? " pro Person" : ""}`,
        wertSub:
          r.preis.betrag === null
            ? "Für Selbständige richtet sich der Preis nach Buchhaltung und Umfang."
            : `Fixpreis ${r.preis.kategorie}${zuschlagText}`,
        punkte: leistungen,
        fuss:
          profil.haushalt === "konkubinat"
            ? "Im Konkubinat füllt jede Person eine eigene Steuererklärung aus. Gerne machen wir beide."
            : undefined,
      },
      { art: "hinweis", text: `**Abgabefrist im Kanton ${kantonName}:** ${fristText}` },
      { art: "ueberschrift", text: "Deine Checkliste für den Termin" },
      {
        art: "text",
        text: "Hake ab, was du schon bereitgelegt hast. Bring die Unterlagen zum Termin mit oder schick sie uns digital.",
      },
      { art: "checkliste", items: r.unterlagen.map((u) => ({ text: u, erledigt: erledigt.includes(u) })) },
      { art: "ueberschrift", text: "Deine möglichen Abzüge" },
      { art: "status", items: r.abzuege.map((a) => ({ titel: a.titel, text: a.text })) },
      {
        art: "text",
        klein: true,
        text: `Beträge der direkten Bundessteuer ${ABZUG_JAHR}. Der Kanton ${kantonName} hat eigene Beträge, wir rechnen beide für dich.`,
      },
      { art: "hinweis", text: `**So viel bringen Abzüge:** ${wirkung}${wirkung3a ? ` ${wirkung3a}` : ""}` },
      { art: "ueberschrift", text: "So geht es weiter" },
      { art: "schritte", items: schritte },
    ],
    rechtliches: [fussnote],
    kontaktText: `Wir melden uns für deinen Termin, ${treffpunktKlein}. Du erreichst uns auch direkt:`,
  });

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
          <h3 className="font-display text-2xl font-semibold text-navy-900">Dein Steuer-Check, {werte.vorname}</h3>
        </div>
      </div>

      <ul className="mt-4 flex flex-wrap gap-2 text-xs font-medium text-navy-900/75">
        {chips.map((c) => (
          <li key={c} className="rounded-full bg-mist-100 px-3 py-1">
            {c}
          </li>
        ))}
      </ul>
      <PdfDownload bericht={bericht} label="Checkliste und Auswertung als PDF" className="mt-4" />

      <div className="mt-5 rounded-3xl bg-navy-900 p-5 text-white">
        <p className="text-sm text-white/70">Deine Steuererklärung {steuerjahr}</p>
        {r.preis.betrag === null ? (
          <>
            <p className="mt-1 font-display text-3xl font-semibold">Offerte nach Aufwand</p>
            <p className="mt-1 text-xs text-white/60">Für Selbständige richtet sich der Preis nach Buchhaltung und Umfang.</p>
          </>
        ) : (
          <>
            <p className="mt-1 font-display text-4xl font-semibold tabular-nums">
              {chf(r.preis.betrag)}
              {profil.haushalt === "konkubinat" && <span className="ml-2 text-base font-normal text-white/70">pro Person</span>}
            </p>
            <p className="mt-1 text-xs text-white/60">
              Fixpreis {r.preis.kategorie}
              {zuschlagText}
            </p>
          </>
        )}
        <ul className="mt-4 grid gap-1.5 border-t border-white/15 pt-4 text-sm text-white/80">
          {leistungen.map((t) => (
            <li key={t} className="flex items-center gap-2">
              <IconCheck className="h-4 w-4 shrink-0 text-sky-300" />
              {t}
            </li>
          ))}
        </ul>
        {profil.haushalt === "konkubinat" && (
          <p className="mt-3 text-xs text-white/60">
            Im Konkubinat füllt jede Person eine eigene Steuererklärung aus. Gerne machen wir beide.
          </p>
        )}
      </div>

      <div className="mt-3 flex items-start gap-3 rounded-2xl border border-mist-200 px-4 py-3.5">
        <IconCalendar className="mt-0.5 h-5 w-5 shrink-0 text-navy-900" />
        <p className="text-sm leading-relaxed text-navy-900/75">
          <strong className="text-navy-900">Abgabefrist im Kanton {kantonName}:</strong> {fristText}
        </p>
      </div>

      <h4 className="mt-7 font-display text-lg font-semibold text-navy-900">Deine möglichen Abzüge</h4>
      <ul className="mt-3 grid gap-2.5">
        {r.abzuege.map((a) => (
          <li key={a.id} className="flex items-start gap-3 rounded-2xl border border-mist-200 px-4 py-3">
            <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sky-100 text-navy-900">
              <IconCheck className="h-3.5 w-3.5" />
            </span>
            <span className="min-w-0">
              <span className="block font-semibold text-navy-900">{a.titel}</span>
              <span className="block text-sm leading-relaxed text-navy-900/70">{a.text}</span>
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-navy-900/50">
        Beträge der direkten Bundessteuer {ABZUG_JAHR}. Der Kanton {kantonName} hat eigene Beträge, wir rechnen beide
        für dich.
      </p>

      <div className="mt-6 rounded-3xl bg-sky-50 p-5">
        <p className="flex items-center gap-2 font-semibold text-navy-900">
          <IconSpark className="h-5 w-5" />
          So viel bringen Abzüge
        </p>
        <p className="mt-2 text-sm leading-relaxed text-navy-900/80">
          Bei deinem Einkommen senkt jeder Abzug von {chf(1000)} deine Steuern um ca.{" "}
          <strong className="whitespace-nowrap text-navy-900">
            {chf(r.proTausend[0])} bis {fmt(r.proTausend[1])}
          </strong>
          .
        </p>
        {mit3a ? (
          <p className="mt-2 text-sm leading-relaxed text-navy-900/80">
            Beispiel: Die volle Säule 3a von {chf(r.beispiel3a.betrag)} senkt deine Steuern um ca.{" "}
            <strong className="whitespace-nowrap text-navy-900">
              {chf(r.beispiel3a.spanne[0])} bis {fmt(r.beispiel3a.spanne[1])}
            </strong>{" "}
            pro Jahr.
          </p>
        ) : (
          zeige3aTipp && (
            <p className="mt-2 text-sm leading-relaxed text-navy-900/80">
              Tipp: {tipp3aText} von {chf(r.beispiel3a.betrag)} senkst du deine Steuern um ca.{" "}
              <strong className="whitespace-nowrap text-navy-900">
                {chf(r.beispiel3a.spanne[0])} bis {fmt(r.beispiel3a.spanne[1])}
              </strong>{" "}
              pro Jahr.{" "}
              <a href="/vorsorge#rechner" className="font-semibold text-navy-900 underline underline-offset-2">
                Säule 3a vergleichen
              </a>
            </p>
          )
        )}
      </div>

      <div className="mt-7 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h4 className="flex items-center gap-2 font-display text-lg font-semibold text-navy-900">
          <IconDocCheck className="h-5 w-5" />
          Deine Checkliste für den Termin
        </h4>
        <PdfDownload bericht={bericht} label="Checkliste als PDF" variante="link" />
      </div>
      <ul className="mt-3 grid gap-1.5">
        {r.unterlagen.map((u) => {
          const ok = erledigt.includes(u);
          return (
            <li key={u}>
              <button
                type="button"
                aria-pressed={ok}
                onClick={() => setErledigt((e) => (ok ? e.filter((x) => x !== u) : [...e, u]))}
                className="flex w-full items-start gap-3 rounded-xl px-2 py-1.5 text-left text-sm text-navy-900/80 transition hover:bg-mist-50"
              >
                <span
                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 ${
                    ok ? "border-navy-900 bg-navy-900 text-white" : "border-mist-400"
                  }`}
                >
                  {ok && <IconCheck className="h-3.5 w-3.5" />}
                </span>
                <span className={ok ? "text-navy-900/45 line-through" : ""}>{u}</span>
              </button>
            </li>
          );
        })}
      </ul>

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
        Angaben anpassen und neu prüfen
      </button>
    </div>
  );
}
