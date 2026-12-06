"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { submitHypothekLead } from "@/app/(website)/hypothek-actions";
import { pruefeEmailAdresse } from "@/app/(website)/email-actions";
import { COMPANY } from "@/lib/constants";
import {
  alterAus,
  erhoehenCheck,
  heuteCH,
  HYPO,
  kaufCheck,
  LABELS,
  MONATE,
  verlaengernCheck,
  type Ampel,
  type Nutzung,
  type Objekt,
  type Stand,
  type Tragbarkeit,
  type Treffpunkt,
  type Vorhaben,
  type Zweck,
} from "@/lib/hypothek";
import { KANTONE, schweizerJahr } from "@/lib/saeule3a";
import type { PdfBericht, PdfBlock } from "@/lib/pdf/bericht";
import { PHONE_HREF } from "@/lib/site";
import { meldeConversion } from "@/lib/tracking";
import { wirktWieBot } from "@/lib/validation";
import { abdeckung } from "@/lib/steuern";
import {
  Analyse,
  analyseAbspielen,
  BetragFeld,
  chf,
  Chips,
  EmailSchritt,
  type Fehler,
  gross,
  gueltigePlz,
  Hinweis,
  inputCls,
  type Kontakt,
  kontaktBereinigt,
  LEERER_KONTAKT,
  NameSchritt,
  normTelefon,
  Optionen,
  prozent,
  ProzentFeld,
  pruefeKontakt,
  rand,
  TelefonSchritt,
  Titel,
  trackingAusUrl,
  zahl,
  zinsAnteil,
} from "./funnel";
import {
  IconArrowRight,
  IconCalendar,
  IconCheck,
  IconHandshake,
  IconKey,
  IconLock,
  IconPin,
  IconRestart,
  IconShield,
  IconSpark,
  IconVideo,
} from "./Icons";
import { Fett } from "./Fett";
import { PdfDownload } from "./PdfDownload";

/* ------------------------------------------------------------------ */
/* Schritte                                                            */
/* ------------------------------------------------------------------ */
type Schritt =
  | "vorhaben"
  | "objekt"
  | "kauf"
  | "hypothek"
  | "liegenschaft"
  | "erhoehung"
  | "einkommen"
  | "plz"
  | "treffpunkt"
  | "name"
  | "telefon"
  | "email";

const KONTAKT: Schritt[] = ["einkommen", "plz", "treffpunkt", "name", "telefon", "email"];
const WEGE: Record<Vorhaben, Schritt[]> = {
  kauf: ["vorhaben", "objekt", "kauf", ...KONTAKT],
  verlaengern: ["vorhaben", "hypothek", "liegenschaft", ...KONTAKT],
  erhoehen: ["vorhaben", "liegenschaft", "erhoehung", ...KONTAKT],
};

type Art = "wohnung" | "haus";
type Werte = {
  vorhaben?: Vorhaben;
  objekt?: Objekt;
  nutzung: Nutzung;
  stand?: Stand;
  preis: string;
  hart: string;
  pk: string;
  hypothek: string;
  zins: string;
  ablaufMonat: string;
  ablaufJahr: string;
  art?: Art;
  wert: string;
  erhoehung: string;
  zweck?: Zweck;
  einkommen: string;
  jahrgang: string;
  verpflichtungen: string;
  plz: string;
  treffpunkt?: Treffpunkt;
};

type OrtInfo = { plz: string; status: "ok" | "unbekannt"; ort?: string; kanton?: string };

const HINWEIS_TEXT =
  "Mit Klick auf «Check auswerten» erstellen wir deinen persönlichen Hypotheken-Check und melden uns für die kostenlose Beratung telefonisch oder per E-Mail bei dir. Mehr in der Datenschutzerklärung.";

const ANALYSE: Record<Vorhaben, string[]> = {
  kauf: ["Eigenmittel prüfen", "Tragbarkeit nach Bankregeln rechnen", "Amortisation planen", "Wohnkosten mit Richtzins rechnen", "Persönlichen Check erstellen"],
  verlaengern: ["Belehnung prüfen", "Tragbarkeit nach Bankregeln rechnen", "Zins mit Richtzins vergleichen", "Zeitpunkt für die Verlängerung bestimmen", "Persönlichen Check erstellen"],
  erhoehen: ["Belehnung prüfen", "Tragbarkeit nach Bankregeln rechnen", "Spielraum für die Erhöhung rechnen", "Amortisation planen", "Persönlichen Check erstellen"],
};

const richtzinsText = `ab ${prozent(HYPO.richtzins.fest, 1)}`;

/* ------------------------------------------------------------------ */
/* Komponente                                                          */
/* ------------------------------------------------------------------ */
export function HypothekCheck() {
  const [werte, setWerte] = useState<Werte>({
    nutzung: "selbst", preis: "", hart: "", pk: "", hypothek: "", zins: "", ablaufMonat: "", ablaufJahr: "",
    wert: "", erhoehung: "", einkommen: "", jahrgang: "", verpflichtungen: "", plz: "",
  });
  const [kontakt, setKontakt] = useState<Kontakt>(LEERER_KONTAKT);
  const [id, setId] = useState<Schritt>("vorhaben");
  const [fehler, setFehler] = useState<Fehler>(null);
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

  const schritte = WEGE[werte.vorhaben ?? "kauf"];
  const index = schritte.indexOf(id);
  const ort = ortInfo && ortInfo.plz === werte.plz ? ortInfo : null;
  const kantonName = ort?.kanton ? (KANTONE[ort.kanton] ?? ort.kanton) : "";

  const setze = <K extends keyof Werte>(k: K, v: Werte[K]) => {
    setWerte((w) => ({ ...w, [k]: v }));
    if (fehler?.feld === k) setFehler(null);
  };
  const setzeKontakt = <K extends keyof Kontakt>(k: K, v: Kontakt[K]) => {
    setKontakt((x) => ({ ...x, [k]: v }));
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

  function pruefe(s: Schritt, w: Werte): Fehler {
    switch (s) {
      case "vorhaben":
        return w.vorhaben ? null : { text: "Bitte wähle eine Option." };
      case "objekt":
        if (!w.objekt) return { text: "Bitte wähle die Art der Liegenschaft.", feld: "objekt" };
        if (!w.stand) return { text: "Bitte wähle, wie weit du bist.", feld: "stand" };
        return null;
      case "kauf": {
        const preis = zahl(w.preis);
        const hart = zahl(w.hart);
        const pk = w.nutzung === "selbst" ? zahl(w.pk) : 0;
        if (preis < 100_000 || preis > 30_000_000) return { text: "Bitte gib den Kaufpreis ein, z. B. 900'000.", feld: "preis" };
        if (w.hart === "") return { text: "Bitte gib an, wie viel eigenes Geld du einsetzen kannst (auch 0 ist möglich).", feld: "hart" };
        if (pk > 0 && pk < HYPO.pkVorbezugMin)
          return { text: `Ein Vorbezug aus der Pensionskasse ist erst ab ${chf(HYPO.pkVorbezugMin)} möglich.`, feld: "pk" };
        if (hart + pk > preis) return { text: "Deine Eigenmittel sind höher als der Kaufpreis. Bitte prüfe die Beträge.", feld: "hart" };
        return null;
      }
      case "hypothek": {
        const hypothek = zahl(w.hypothek);
        const zins = zinsAnteil(w.zins);
        if (hypothek < 50_000 || hypothek > 20_000_000) return { text: "Bitte gib den Betrag deiner Hypothek ein, z. B. 600'000.", feld: "hypothek" };
        if (!(zins >= 0 && zins <= 0.1)) return { text: "Bitte gib deinen heutigen Zins ein, z. B. 1.9.", feld: "zins" };
        if (!w.ablaufMonat || !w.ablaufJahr) return { text: "Bitte wähle, wann deine Hypothek ausläuft.", feld: "ablauf" };
        return null;
      }
      case "liegenschaft": {
        const wert = zahl(w.wert);
        if (!w.art) return { text: "Bitte wähle die Art der Liegenschaft.", feld: "art" };
        if (wert < 100_000 || wert > 30_000_000) return { text: "Bitte schätze den Wert deiner Liegenschaft, z. B. 1'100'000.", feld: "wert" };
        if (w.vorhaben === "verlaengern" && zahl(w.hypothek) > wert)
          return { text: "Die Hypothek ist höher als der Wert. Bitte prüfe die Angaben.", feld: "wert" };
        return null;
      }
      case "erhoehung": {
        const erhoehung = zahl(w.erhoehung);
        if (w.hypothek === "") return { text: "Bitte gib deine heutige Hypothek ein (auch 0 ist möglich).", feld: "hypothek" };
        if (zahl(w.hypothek) >= zahl(w.wert)) return { text: "Die Hypothek ist so hoch wie der Wert. Bitte prüfe die Angaben.", feld: "hypothek" };
        if (erhoehung < 10_000 || erhoehung > 5_000_000) return { text: "Bitte gib ein, um wie viel du erhöhen möchtest, z. B. 100'000.", feld: "erhoehung" };
        return null;
      }
      case "einkommen": {
        const einkommen = zahl(w.einkommen);
        const jahrgang = Number(w.jahrgang);
        const jahr = schweizerJahr();
        if (einkommen < 20_000 || einkommen > 5_000_000) return { text: "Bitte gib dein Bruttoeinkommen pro Jahr ein, z. B. 150'000.", feld: "einkommen" };
        if (!/^\d{4}$/.test(w.jahrgang) || jahrgang < 1930 || jahrgang > jahr - 18)
          return { text: "Bitte gib deinen Jahrgang ein, z. B. 1985.", feld: "jahrgang" };
        if (zahl(w.verpflichtungen) > 50_000) return { text: "Bitte prüfe den Betrag pro Monat.", feld: "verpflichtungen" };
        return null;
      }
      case "plz":
        if (!/^\d{4}$/.test(w.plz)) return { text: "Bitte gib eine gültige Schweizer Postleitzahl ein (4 Ziffern).", feld: "plz" };
        if (!gueltigePlz(w.plz)) return { text: "Diese Postleitzahl kennen wir nicht. Bitte gib die PLZ deines Wohnorts ein.", feld: "plz" };
        if (!ort) return { text: "Einen Moment, wir prüfen deine Postleitzahl.", feld: "plz" };
        if (ort.status === "unbekannt") return { text: "Diese Postleitzahl kennen wir nicht. Bitte gib die PLZ deines Wohnorts ein.", feld: "plz" };
        if (abdeckung(ort.kanton!) === "nein")
          return { text: `Im Kanton ${kantonName} beraten wir leider nicht. Wir sind in der Deutschschweiz für dich da.`, feld: "plz" };
        return null;
      case "treffpunkt":
        return w.treffpunkt ? null : { text: "Bitte wähle aus, wo wir uns treffen." };
      case "name":
      case "telefon":
      case "email":
        return pruefeKontakt(s, kontakt);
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
    if (id === "name" || id === "telefon") setKontakt((k) => kontaktBereinigt(id, k));
    const liste = WEGE[w.vorhaben ?? "kauf"];
    const i = liste.indexOf(id);
    if (i < liste.length - 1) setId(liste[i + 1]);
    else abschliessen(w);
  }

  function waehle<K extends "vorhaben" | "treffpunkt">(feld: K, wert: Werte[K]) {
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
    const emailHinweis = await pruefeEmailAdresse(kontakt.email.trim()).catch(() => null);
    if (emailHinweis) {
      sendetRef.current = false;
      setFehler({ text: emailHinweis, feld: "email" });
      return;
    }
    const sekunden = Math.round((Date.now() - startRef.current) / 1000);
    const tel = normTelefon(kontakt.telefon)!;
    const vorhaben = w.vorhaben!;
    setPhase("analyse");
    setAnalyseStand(0);
    const animation = analyseAbspielen(ANALYSE[vorhaben].length, setAnalyseStand);
    const senden = submitHypothekLead({
      vorhaben,
      objekt: w.objekt,
      nutzung: w.nutzung,
      stand: w.stand,
      preis: zahl(w.preis),
      hart: zahl(w.hart),
      pk: w.nutzung === "selbst" ? zahl(w.pk) : 0,
      hypothek: zahl(w.hypothek),
      zins: Number(w.zins.replace(",", ".")),
      ablaufMonat: Number(w.ablaufMonat),
      ablaufJahr: Number(w.ablaufJahr),
      wert: zahl(w.wert),
      art: w.art,
      erhoehung: zahl(w.erhoehung),
      zweck: w.zweck,
      einkommen: zahl(w.einkommen),
      jahrgang: Number(w.jahrgang),
      verpflichtungen: zahl(w.verpflichtungen),
      plz: w.plz,
      treffpunkt: w.treffpunkt!,
      anrede: kontakt.anrede,
      vorname: gross(kontakt.vorname.trim()),
      nachname: gross(kontakt.nachname.trim()),
      telefon: `+41${tel}`,
      email: kontakt.email.trim(),
      hinweisText: HINWEIS_TEXT,
      tracking: trackingAusUrl(),
      website: kontakt.website,
      sekunden,
    })
      .then((r) => r.ok)
      .catch(() => false);
    const [ok] = await Promise.all([senden, animation]);
    setGesendet(ok);
    if (ok && !wirktWieBot(kontakt.website, sekunden)) meldeConversion("hypothek", { email: kontakt.email, telefon: `+41${tel}` });
    setPhase("ergebnis");
    sendetRef.current = false;
  }

  function neuStarten() {
    setId("vorhaben");
    setPhase("form");
    setGesendet(null);
  }

  const letzter = index === schritte.length - 1;
  const rest = schritte.length - index - 1;
  const zeitHinweis =
    rest >= 6 ? "ca. 2 Min." : rest >= 2 ? "noch ca. 1 Min." : rest === 1 ? "Fast geschafft" : "Letzter Schritt";
  const chips = zwischenstand(werte, index, schritte);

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
            aria-label="Fortschritt Hypotheken-Check"
          >
            <div
              className="h-full rounded-full bg-navy-900 transition-[width] duration-500"
              style={{ width: `${((index + 1) / schritte.length) * 100}%` }}
            />
          </div>
          {chips.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {chips.map((c) => (
                <p key={c} className="inline-flex items-center gap-2 rounded-2xl bg-sky-100 px-3 py-1 text-xs font-semibold text-navy-900">
                  <IconCheck className="h-3.5 w-3.5 shrink-0" />
                  {c}
                </p>
              ))}
            </div>
          )}

          <div key={id} data-step className="mt-6 animate-[fadeIn_.3s_ease-out]">
            <Schrittinhalt
              id={id}
              werte={werte}
              setze={setze}
              waehle={waehle}
              kontakt={kontakt}
              setzeKontakt={setzeKontakt}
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
                  setId(schritte[index - 1]);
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
              {letzter ? "Check auswerten" : "Weiter"}
              <IconArrowRight className="h-5 w-5" />
            </button>
          </div>
          {letzter && (
            <p className="mt-3 text-xs leading-relaxed text-navy-900/60">
              Mit Klick auf «Check auswerten» erstellen wir deinen persönlichen Hypotheken-Check und
              melden uns für die kostenlose Beratung telefonisch oder per E-Mail bei dir. Mehr in der{" "}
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

      {phase === "analyse" && werte.vorhaben && (
        <Analyse titel="Dein Hypotheken-Check wird erstellt …" stand={analyseStand} items={ANALYSE[werte.vorhaben]} />
      )}

      {phase === "ergebnis" && werte.vorhaben && ort?.kanton && (
        <Ergebnis werte={werte} kontakt={kontakt} ort={ort as Required<OrtInfo>} gesendet={gesendet} onNeu={neuStarten} />
      )}
    </div>
  );
}

/** Zwischenstand-Chips über dem aktuellen Schritt */
function zwischenstand(w: Werte, index: number, schritte: Schritt[]) {
  const nach = (s: Schritt) => schritte.includes(s) && index > schritte.indexOf(s);
  const chips: string[] = [];
  if (w.vorhaben === "kauf" && nach("kauf")) {
    const preis = zahl(w.preis);
    const hypothek = Math.max(0, preis - zahl(w.hart) - (w.nutzung === "selbst" ? zahl(w.pk) : 0));
    if (preis > 0) chips.push(`Hypothek ${chf(hypothek)}, ${prozent(hypothek / preis)} belehnt`);
  }
  if (w.vorhaben === "verlaengern" && nach("liegenschaft") && zahl(w.wert) > 0)
    chips.push(`Hypothek ${chf(zahl(w.hypothek))}, ${prozent(zahl(w.hypothek) / zahl(w.wert))} belehnt`);
  if (w.vorhaben === "erhoehen" && nach("erhoehung") && zahl(w.wert) > 0) {
    const neu = zahl(w.hypothek) + zahl(w.erhoehung);
    chips.push(`Neu ${chf(neu)}, ${prozent(neu / zahl(w.wert))} belehnt`);
  }
  if (nach("einkommen")) chips.push("Tragbarkeit berechnet");
  return chips;
}

/* ------------------------------------------------------------------ */
/* Schrittinhalt                                                       */
/* ------------------------------------------------------------------ */
function Schrittinhalt({
  id,
  werte,
  setze,
  waehle,
  kontakt,
  setzeKontakt,
  fehlerFeld,
  ort,
  kantonName,
  emailVorschlag,
  setEmailVorschlag,
}: {
  id: Schritt;
  werte: Werte;
  setze: <K extends keyof Werte>(k: K, v: Werte[K]) => void;
  waehle: <K extends "vorhaben" | "treffpunkt">(feld: K, wert: Werte[K]) => void;
  kontakt: Kontakt;
  setzeKontakt: <K extends keyof Kontakt>(k: K, v: Kontakt[K]) => void;
  fehlerFeld?: string;
  ort: OrtInfo | null;
  kantonName: string;
  emailVorschlag: string | null;
  setEmailVorschlag: (s: string | null) => void;
}) {
  const selbst = werte.nutzung === "selbst";
  switch (id) {
    case "vorhaben":
      return (
        <>
          <Titel titel="Was hast du vor?" sub="Dein Hypotheken-Check nach den Regeln der Banken, kostenlos und in rund 2 Minuten." />
          <Optionen<Vorhaben>
            name="Vorhaben"
            wert={werte.vorhaben}
            onWahl={(v) => waehle("vorhaben", v)}
            optionen={[
              { v: "kauf", titel: "Kaufen oder bauen", text: "Wohnung, Haus oder Neubau", icon: <IconKey className="h-5 w-5" /> },
              { v: "verlaengern", titel: "Verlängern oder Bank wechseln", text: "Meine Hypothek läuft bald aus", icon: <IconCalendar className="h-5 w-5" /> },
              { v: "erhoehen", titel: "Hypothek erhöhen", text: "Zum Beispiel für eine Renovation", icon: <IconSpark className="h-5 w-5" /> },
            ]}
          />
        </>
      );

    case "objekt":
      return (
        <>
          <Titel titel="Was möchtest du kaufen?" sub="Je nach Nutzung rechnen Banken anders." />
          <Chips<Objekt>
            label="Liegenschaft"
            wert={werte.objekt}
            fehler={fehlerFeld === "objekt"}
            onWahl={(v) => setze("objekt", v)}
            optionen={[
              { v: "wohnung", titel: "Wohnung" },
              { v: "haus", titel: "Haus" },
              { v: "neubau", titel: "Neubau" },
            ]}
          />
          <Chips<Nutzung>
            label="Nutzung"
            wert={werte.nutzung}
            onWahl={(v) => setze("nutzung", v)}
            optionen={(["selbst", "ferien", "vermieten"] as const).map((v) => ({ v, titel: LABELS.nutzung[v] }))}
          />
          <Chips<Stand>
            label="Wie weit bist du?"
            wert={werte.stand}
            fehler={fehlerFeld === "stand"}
            onWahl={(v) => setze("stand", v)}
            optionen={(["gefunden", "suche", "rechnen"] as const).map((v) => ({ v, titel: LABELS.stand[v] }))}
          />
          {!selbst && (
            <Hinweis icon={<IconShield className="h-4 w-4" />}>
              Für Ferienwohnungen und Renditeobjekte verlangen Banken meist mindestens 25 %
              Eigenmittel. Geld aus Pensionskasse und Säule 3a darfst du dafür nicht einsetzen.
            </Hinweis>
          )}
        </>
      );

    case "kauf": {
      const preis = zahl(werte.preis);
      const em = zahl(werte.hart) + (selbst ? zahl(werte.pk) : 0);
      return (
        <>
          <Titel titel="Kaufpreis und Eigenmittel" sub="Ungefähre Beträge genügen." />
          <BetragFeld
            label={werte.objekt === "neubau" ? "Land und Baukosten" : werte.stand === "gefunden" ? "Kaufpreis" : "Kaufpreis, ungefähr"}
            wert={werte.preis}
            onChange={(v) => setze("preis", v)}
            placeholder="z. B. 900'000"
            fehler={fehlerFeld === "preis"}
          />
          <BetragFeld
            label="Eigenes Geld"
            wert={werte.hart}
            onChange={(v) => setze("hart", v)}
            placeholder="z. B. 120'000"
            hinweis={selbst ? "Erspartes, Wertschriften, Säule 3a, Schenkung oder Erbvorbezug" : "Erspartes, Wertschriften, Schenkung oder Erbvorbezug"}
            fehler={fehlerFeld === "hart"}
          />
          {selbst && (
            <BetragFeld
              label="Aus der Pensionskasse (freiwillig)"
              wert={werte.pk}
              onChange={(v) => setze("pk", v)}
              placeholder="z. B. 80'000"
              hinweis={`Vorbezug, mindestens ${chf(HYPO.pkVorbezugMin)}. Leer lassen, wenn du keinen planst.`}
              fehler={fehlerFeld === "pk"}
            />
          )}
          {preis >= 100_000 && werte.hart !== "" && em <= preis && (
            <Hinweis icon={<IconCheck className="h-4 w-4" />}>
              Eigenmittel: <strong>{prozent(em / preis)}</strong> des Kaufpreises. Banken verlangen
              meist mindestens {selbst ? "20 %, davon 10 % ohne Pensionskasse" : "25 %"}.
            </Hinweis>
          )}
        </>
      );
    }

    case "hypothek": {
      const { jahr } = heuteCH();
      const jahre = Array.from({ length: 12 }, (_, i) => jahr - 1 + i);
      return (
        <>
          <Titel titel="Deine Hypothek heute" sub="Bei mehreren Tranchen: Betrag total, Zins und Ablauf der nächsten Tranche." />
          <BetragFeld
            label="Hypothek total"
            wert={werte.hypothek}
            onChange={(v) => setze("hypothek", v)}
            placeholder="z. B. 600'000"
            fehler={fehlerFeld === "hypothek"}
          />
          <ProzentFeld
            label="Zins heute"
            wert={werte.zins}
            onChange={(v) => setze("zins", v)}
            placeholder="z. B. 1.9"
            hinweis="Steht im Vertrag oder auf der Zinsabrechnung."
            fehler={fehlerFeld === "zins"}
          />
          <fieldset className="mt-4">
            <legend className="text-sm font-semibold text-navy-900">Läuft aus im</legend>
            <div className="mt-1.5 grid grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] gap-2">
              <select
                aria-label="Monat"
                value={werte.ablaufMonat}
                onChange={(e) => setze("ablaufMonat", e.target.value)}
                className={`${inputCls} mt-0 ${rand(fehlerFeld === "ablauf" && !werte.ablaufMonat)}`}
              >
                <option value="">Monat</option>
                {MONATE.map((m, i) => (
                  <option key={m} value={i + 1}>
                    {m}
                  </option>
                ))}
              </select>
              <select
                aria-label="Jahr"
                value={werte.ablaufJahr}
                onChange={(e) => setze("ablaufJahr", e.target.value)}
                className={`${inputCls} mt-0 ${rand(fehlerFeld === "ablauf" && !werte.ablaufJahr)}`}
              >
                <option value="">Jahr</option>
                {jahre.map((j) => (
                  <option key={j} value={j}>
                    {j}
                  </option>
                ))}
              </select>
            </div>
          </fieldset>
        </>
      );
    }

    case "liegenschaft":
      return (
        <>
          <Titel titel="Deine Liegenschaft" sub="Eine Schätzung genügt, wir prüfen den Wert mit dir." />
          <Chips<Art>
            label="Liegenschaft"
            wert={werte.art}
            fehler={fehlerFeld === "art"}
            onWahl={(v) => setze("art", v)}
            optionen={[
              { v: "wohnung", titel: "Wohnung" },
              { v: "haus", titel: "Haus" },
            ]}
          />
          <BetragFeld
            label="Wert heute, geschätzt"
            wert={werte.wert}
            onChange={(v) => setze("wert", v)}
            placeholder="z. B. 1'100'000"
            hinweis="Zum Beispiel Kaufpreis plus Wertsteigerung seither."
            fehler={fehlerFeld === "wert"}
          />
        </>
      );

    case "erhoehung":
      return (
        <>
          <Titel titel="Wie viel brauchst du zusätzlich?" sub="Wir rechnen, wie viel die Bank erhöhen kann." />
          <BetragFeld
            label="Hypothek heute total"
            wert={werte.hypothek}
            onChange={(v) => setze("hypothek", v)}
            placeholder="z. B. 500'000"
            fehler={fehlerFeld === "hypothek"}
          />
          <BetragFeld
            label="Erhöhung um"
            wert={werte.erhoehung}
            onChange={(v) => setze("erhoehung", v)}
            placeholder="z. B. 100'000"
            fehler={fehlerFeld === "erhoehung"}
          />
          <Chips<Zweck>
            label="Wofür? (freiwillig)"
            wert={werte.zweck}
            onWahl={(v) => setze("zweck", werte.zweck === v ? undefined : v)}
            optionen={(["renovation", "energie", "anbau", "anderes"] as const).map((v) => ({ v, titel: LABELS.zweck[v] }))}
          />
        </>
      );

    case "einkommen":
      return (
        <>
          <Titel titel="Dein Einkommen" sub="Banken rechnen mit dem Bruttoeinkommen aller, die den Kredit unterschreiben." />
          <BetragFeld
            label="Bruttoeinkommen pro Jahr"
            wert={werte.einkommen}
            onChange={(v) => setze("einkommen", v)}
            placeholder="z. B. 150'000"
            hinweis="Mit 13. Monatslohn. Bei zwei Personen beide Einkommen zusammen."
            fehler={fehlerFeld === "einkommen"}
          />
          <div className="mt-4">
            <label htmlFor="hypo-jahrgang" className="block text-sm font-semibold text-navy-900">
              Jahrgang
            </label>
            <input
              id="hypo-jahrgang"
              value={werte.jahrgang}
              onChange={(e) => setze("jahrgang", e.target.value.replace(/\D/g, "").slice(0, 4))}
              inputMode="numeric"
              enterKeyHint="next"
              placeholder="z. B. 1985"
              maxLength={4}
              aria-describedby="hypo-jahrgang-hinweis"
              className={`${inputCls} ${rand(fehlerFeld === "jahrgang")}`}
            />
            <p id="hypo-jahrgang-hinweis" className="mt-1 text-xs text-navy-900/55">
              Bei zwei Personen der Jahrgang der älteren. Wichtig für die Amortisation bis zur Pensionierung.
            </p>
          </div>
          <BetragFeld
            label="Leasing, Kredite oder Alimente pro Monat (freiwillig)"
            wert={werte.verpflichtungen}
            onChange={(v) => setze("verpflichtungen", v)}
            placeholder="0"
            fehler={fehlerFeld === "verpflichtungen"}
          />
        </>
      );

    case "plz":
      return (
        <>
          <Titel titel="Wo wohnst du heute?" sub="Wir beraten dich in der ganzen Deutschschweiz." />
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

    case "treffpunkt":
      return (
        <>
          <Titel titel="Wo sollen wir uns treffen?" sub="Die Beratung ist für dich kostenlos." />
          <Optionen<Treffpunkt>
            name="Treffpunkt"
            wert={werte.treffpunkt}
            onWahl={(v) => waehle("treffpunkt", v)}
            optionen={[
              { v: "zuhause", titel: "Bei dir zu Hause", text: "Wir kommen zu dir, kostenlos", icon: <IconPin className="h-5 w-5" /> },
              { v: "buero", titel: "Bei uns in Dübendorf", text: `${COMPANY.street}, ${COMPANY.zip} ${COMPANY.city}`, icon: <IconHandshake className="h-5 w-5" /> },
              { v: "digital", titel: "Digital per Video", text: "Bequem von zu Hause aus", icon: <IconVideo className="h-5 w-5" /> },
            ]}
          />
        </>
      );

    case "name":
      return <NameSchritt titel="Für wen ist der Hypotheken-Check?" k={kontakt} setze={setzeKontakt} fehlerFeld={fehlerFeld} />;
    case "telefon":
      return <TelefonSchritt k={kontakt} setze={setzeKontakt} fehlerFeld={fehlerFeld} />;
    case "email":
      return (
        <EmailSchritt
          sub="Danach siehst du sofort deinen persönlichen Hypotheken-Check."
          k={kontakt}
          setze={setzeKontakt}
          fehlerFeld={fehlerFeld}
          vorschlag={emailVorschlag}
          setVorschlag={setEmailVorschlag}
        />
      );
  }
}

/* ------------------------------------------------------------------ */
/* Ergebnis                                                            */
/* ------------------------------------------------------------------ */
const AMPEL_STIL: Record<Ampel, { punkt: string; badge: string; balken: string }> = {
  gruen: { punkt: "bg-emerald-400", badge: "bg-emerald-50 text-emerald-800 ring-emerald-200", balken: "bg-emerald-500" },
  gelb: { punkt: "bg-sun-400", badge: "bg-sun-400/20 text-navy-900 ring-sun-400/40", balken: "bg-sun-400" },
  rot: { punkt: "bg-red-400", badge: "bg-red-50 text-red-800 ring-red-200", balken: "bg-red-500" },
};

function Zeile({ label, wert, fett }: { label: string; wert: string; fett?: boolean }) {
  return (
    <div className={`flex items-baseline justify-between gap-4 ${fett ? "border-t border-mist-200 pt-1.5 font-semibold text-navy-900" : "text-navy-900/75"}`}>
      <dt className="min-w-0">{label}</dt>
      <dd className="shrink-0 tabular-nums">{wert}</dd>
    </div>
  );
}

function Karte({ titel, children }: { titel: string; children: React.ReactNode }) {
  return (
    <div className="mt-3 rounded-2xl border border-mist-200 px-4 py-3.5">
      <p className="font-semibold text-navy-900">{titel}</p>
      {children}
    </div>
  );
}

/** Balken: Anteil der Wohnkosten am Einkommen, Markierung bei einem Drittel */
function Balken({ quote, ampel }: { quote: number; ampel: Ampel }) {
  const skala = 0.6;
  return (
    <div className="mt-3" aria-hidden>
      <div className="relative h-2.5 rounded-full bg-mist-100">
        <div className={`h-full rounded-full ${AMPEL_STIL[ampel].balken}`} style={{ width: `${Math.min(quote / skala, 1) * 100}%` }} />
        <div className="absolute -top-1 h-4.5 w-0.5 bg-navy-900" style={{ left: `${(HYPO.tragbarMax / skala) * 100}%` }} />
      </div>
      <div className="relative mt-1 h-4 text-[11px] text-navy-900/55">
        <span className="absolute -translate-x-1/2" style={{ left: `${(HYPO.tragbarMax / skala) * 100}%` }}>
          33 %
        </span>
      </div>
    </div>
  );
}

function TragbarkeitKarte({ t, einkommen }: { t: Tragbarkeit; einkommen: number }) {
  return (
    <Karte titel="So rechnet die Bank">
      <dl className="mt-2 grid gap-1.5 text-sm">
        <Zeile label="Zins kalkulatorisch 5 %" wert={chf(t.zins)} />
        {t.amortisation > 0 && (
          <Zeile label={`Amortisation, ${chf(t.zweiteHypothek)} in ${t.amortJahre} ${t.amortJahre === 1 ? "Jahr" : "Jahren"}`} wert={chf(t.amortisation)} />
        )}
        <Zeile label="Unterhalt und Nebenkosten 1 %" wert={chf(t.unterhalt)} />
        {t.verpflichtungen > 0 && <Zeile label="Leasing, Kredite, Alimente" wert={chf(t.verpflichtungen)} />}
        <Zeile label="Total pro Jahr" wert={chf(t.total)} fett />
      </dl>
      <Balken quote={t.quote} ampel={t.ampel} />
      <p className="mt-1 text-sm leading-relaxed text-navy-900/70">
        <Fett text={tragbarkeitText(t, einkommen)} />
      </p>
    </Karte>
  );
}

function PensionKarte({ p }: { p: Pension }) {
  return (
    <Karte titel="Nach der Pensionierung">
      <p className="mt-1 text-sm leading-relaxed text-navy-900/70">
        <Fett text={pensionText(p)} />
      </p>
      <span className={`mt-2 inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${AMPEL_STIL[p.ampel].badge}`}>
        {LABELS.ampel[p.ampel]}
      </span>
      {p.ampel !== "gruen" && (
        <p className="mt-2 text-sm leading-relaxed text-navy-900/70">
          Eine tiefere Hypothek bis zur Pensionierung hilft, zum Beispiel mit einer indirekten
          Amortisation über die{" "}
          <Link href="/vorsorge" className="font-semibold text-navy-900 underline underline-offset-2">
            Säule 3a
          </Link>
          . Wir rechnen das mit deinem Pensionskassenausweis genau.
        </p>
      )}
    </Karte>
  );
}

function Kpis({ items }: { items: { zahl: string; text: string; sub?: string }[] }) {
  return (
    <dl className={`mt-3 grid gap-2 ${items.length === 3 ? "grid-cols-3" : "grid-cols-2"}`}>
      {items.map((k) => (
        <div key={k.text} className="flex flex-col-reverse justify-end rounded-2xl bg-white/[0.07] px-3 py-3">
          <dt className="text-xs text-white/70">
            {k.text}
            {k.sub && <span className="block text-white/45">{k.sub}</span>}
          </dt>
          <dd className="whitespace-nowrap font-display text-[22px] font-semibold tabular-nums sm:text-3xl">{k.zahl}</dd>
        </div>
      ))}
    </dl>
  );
}

function Ergebnis({
  werte,
  kontakt,
  ort,
  gesendet,
  onNeu,
}: {
  werte: Werte;
  kontakt: Kontakt;
  ort: Required<OrtInfo>;
  gesendet: boolean | null;
  onNeu: () => void;
}) {
  const vorhaben = werte.vorhaben!;
  const treffpunkt = werte.treffpunkt ? LABELS.treffpunkt[werte.treffpunkt] : "";
  const basis = {
    einkommen: zahl(werte.einkommen),
    verpflichtungenMonat: zahl(werte.verpflichtungen),
    alter: alterAus(Number(werte.jahrgang)),
  };
  const chips = [
    LABELS.vorhaben[vorhaben],
    vorhaben === "kauf" ? `${LABELS.objekt[werte.objekt!]}, ${LABELS.nutzung[werte.nutzung].toLowerCase()}` : LABELS.objekt[werte.art!],
    `${ort.ort} (${ort.kanton})`,
  ];
  const unterlagen = {
    kauf: "Lohnausweis, Steuererklärung, Betreibungsauszug, Pensionskassenausweis und Verkaufsdokumentation",
    verlaengern: "Hypothekarvertrag, Lohnausweis, Steuererklärung und Pensionskassenausweis",
    erhoehen: "Hypothekarvertrag, Lohnausweis, Steuererklärung und eine Kostenschätzung für dein Projekt",
  }[vorhaben];
  const treffpunktKlein = treffpunkt.charAt(0).toLowerCase() + treffpunkt.slice(1);
  const schritte = [
    `**Wir melden uns** für einen Termin, ${treffpunktKlein}.`,
    `**Du bringst die Unterlagen mit:** ${unterlagen}.`,
    "**Wir holen Offerten** bei über 15 Banken ein und verhandeln für dich.",
    "**Du entscheidest.** Die Beratung ist für dich kostenlos.",
  ];
  const fussnote = `Unverbindliche Berechnung nach den Mindestanforderungen der Schweizerischen Bankiervereinigung und üblicher Bankpraxis: kalkulatorischer Zins 5 %, Unterhalt und Nebenkosten 1 % des Werts, Tragbarkeit bis zu einem Drittel des Bruttoeinkommens. Jede Bank entscheidet selbst. Richtzins ${richtzinsText} für Festhypotheken, Stand ${HYPO.richtzins.stand}, je nach Laufzeit und Bonität. Die Beratung ist für dich kostenlos. Kommt eine Hypothek über uns zustande, werden wir von der Bank entschädigt.`;
  const bericht = (): PdfBericht => ({
    dateiname: "finsion-hypotheken-check.pdf",
    art: "Hypotheken-Check",
    titel: `Dein Hypotheken-Check, ${kontakt.vorname}`,
    chips,
    bloecke: [
      ...pdfBloecke(vorhaben, werte, basis, treffpunktKlein),
      { art: "ueberschrift", text: "So geht es weiter" },
      { art: "schritte", items: schritte },
    ],
    rechtliches: [fussnote],
    kontaktText: `Wir melden uns für deine kostenlose Beratung, ${treffpunktKlein}. Du erreichst uns auch direkt:`,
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
          <h3 className="font-display text-2xl font-semibold text-navy-900">Dein Hypotheken-Check, {kontakt.vorname}</h3>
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

      {vorhaben === "kauf" && <ErgebnisKauf werte={werte} basis={basis} treffpunkt={treffpunkt} />}
      {vorhaben === "verlaengern" && <ErgebnisVerlaengern werte={werte} basis={basis} treffpunkt={treffpunkt} />}
      {vorhaben === "erhoehen" && <ErgebnisErhoehen werte={werte} basis={basis} treffpunkt={treffpunkt} />}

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
        <span>{fussnote}</span>
      </p>
      <button
        type="button"
        onClick={onNeu}
        className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-navy-900/60 hover:text-navy-900"
      >
        <IconRestart className="h-4 w-4" />
        Angaben anpassen und neu rechnen
      </button>
    </div>
  );
}

type Basis = { einkommen: number; verpflichtungenMonat: number; alter: number };

function Status({ punkt, titel, text, kpis, treffpunkt }: { punkt: Ampel; titel: string; text: string; kpis: { zahl: string; text: string; sub?: string }[]; treffpunkt: string }) {
  return (
    <div className="mt-5 rounded-3xl bg-navy-900 p-5 text-white">
      <p className="flex items-center gap-2.5 font-display text-xl font-semibold">
        <span className={`h-3 w-3 shrink-0 rounded-full ${AMPEL_STIL[punkt].punkt}`} aria-hidden />
        {titel}
      </p>
      <p className="mt-1 text-sm leading-relaxed text-white/75">{text}</p>
      <Kpis items={kpis} />
      <p className="mt-4 border-t border-white/15 pt-4 text-sm leading-relaxed text-white/80">
        <strong className="text-white">Kostenlose Beratung:</strong> Wir holen Offerten bei über 15
        Banken ein. Termin: {treffpunkt.charAt(0).toLowerCase() + treffpunkt.slice(1)}.
      </p>
    </div>
  );
}

type StatusKpi = { zahl: string; text: string; sub?: string };
type Pension = NonNullable<ReturnType<typeof kaufCheck>["pension"]>;

/* Rechnung und Texte je Vorhaben: gleiche Quelle für Seite und PDF */

function kaufModell(werte: Werte, basis: Basis) {
  const preis = zahl(werte.preis);
  const r = kaufCheck({ preis, hart: zahl(werte.hart), pk: zahl(werte.pk), nutzung: werte.nutzung, ...basis });
  const t = r.tragbarkeit;
  const eigenmittelFehlen = !r.eigenmittelOk || !r.hartOk;
  const titel = eigenmittelFehlen
    ? "Eigenmittel fehlen"
    : t
      ? t.ampel === "gruen" && r.ampel === "gruen"
        ? "Tragbar"
        : t.ampel === "gruen"
          ? "Tragbar, mit Blick auf die Pension"
          : LABELS.ampel[t.ampel]
      : "Eigenmittel reichen";
  const text = eigenmittelFehlen
    ? `Für ${chf(preis)} fehlen dir rund ${chf(r.fehlend)} Eigenmittel${!r.hartOk ? ", davon mindestens 10 % ohne Pensionskasse" : ""}.`
    : !t
      ? "Die Eigenmittel erfüllen die übliche Mindestquote. Die Tragbarkeit prüfen wir mit dir."
      : t.ampel === "gruen"
        ? r.ampel === "gruen"
          ? "Gute Nachricht: Nach den Regeln der Banken ist dein Eigenheim tragbar."
          : "Heute tragbar. Nach der Pensionierung wird es enger, siehe unten."
        : t.ampel === "gelb"
          ? "Knapp über der üblichen Grenze. Mit mehr Eigenmitteln oder einem tieferen Preis klappt es eher."
          : "So ist es nach den Regeln der Banken zu teuer. Wir zeigen dir, was es braucht.";
  const kpis: StatusKpi[] = t
    ? [
        { zahl: prozent(t.quote), text: "Tragbarkeit", sub: "bis 33 %" },
        { zahl: prozent(r.belehnung), text: "Belehnung", sub: "bis 80 %" },
        { zahl: prozent(r.eigenmittelQuote), text: "Eigenmittel", sub: "ab 20 %" },
      ]
    : [
        { zahl: prozent(r.eigenmittelQuote), text: "Eigenmittel", sub: "meist ab 25 %" },
        { zahl: prozent(r.belehnung), text: "Belehnung", sub: "meist bis 75 %" },
      ];
  const punkt: Ampel = eigenmittelFehlen ? "rot" : (t?.ampel ?? "gruen");
  const maxTitel = werte.objekt === "neubau" ? "So viel Neubau liegt drin" : "So viel Eigenheim liegt drin";
  const maxText = `${
    r.selbst
      ? `Begrenzt durch ${r.begrenztDurch === "tragbarkeit" ? "die Tragbarkeit" : "deine Eigenmittel"}.`
      : "Mit 25 % Eigenmitteln gerechnet."
  } ${
    r.maxPreis >= preis
      ? `Dein Wunschpreis von ${chf(preis)} liegt im Rahmen.`
      : `Für ${chf(preis)} braucht es mehr ${r.begrenztDurch === "tragbarkeit" && r.selbst ? "Einkommen oder Eigenmittel" : "Eigenmittel"}.`
  }`;
  const eigenmittelHaken = [
    {
      ok: r.eigenmittelOk,
      text: `${prozent(r.eigenmittelQuote)} Eigenmittel, verlangt ${r.selbst ? "mindestens 20 %" : "meist mindestens 25 %"}`,
    },
    { ok: r.hartOk, text: `${prozent(r.hartQuote)} ohne Pensionskasse, verlangt mindestens 10 %` },
  ];
  const eigenmittelTexte = [
    "Rechne zusätzlich mit Kaufnebenkosten von etwa 1 bis 5 % des Kaufpreises, je nach Kanton. Sie müssen aus eigenem Geld bezahlt werden.",
    ...(r.pk > 0
      ? [
          "Der Vorbezug aus der Pensionskasse wird besteuert und senkt deine Rente. Nach einem Einkauf ist er 3 Jahre gesperrt. Oft lohnt sich stattdessen eine Verpfändung, das prüfen wir mit dir.",
        ]
      : []),
    ...(!r.selbst
      ? [
          "Die Tragbarkeit rechnen Banken hier anders: bei einer Ferienwohnung zusammen mit deiner heutigen Wohnung, bei einem Renditeobjekt mit den Mieteinnahmen. Das prüfen wir mit dir.",
        ]
      : []),
  ];
  return { preis, r, t, titel, text, kpis, punkt, maxTitel, maxText, eigenmittelHaken, eigenmittelTexte };
}

function verlaengernModell(werte: Werte, basis: Basis) {
  const hypothek = zahl(werte.hypothek);
  const zins = zinsAnteil(werte.zins);
  const r = verlaengernCheck({
    hypothek,
    wert: zahl(werte.wert),
    zins,
    ablaufMonat: Number(werte.ablaufMonat),
    ablaufJahr: Number(werte.ablaufJahr),
    ...basis,
  });
  const ablauf = `${MONATE[Number(werte.ablaufMonat) - 1]} ${werte.ablaufJahr}`;
  const titel = r.sparenJahr > 0 ? `Bis ${chf(r.sparenJahr)} pro Jahr sparen` : "Rechtzeitig vergleichen";
  const text =
    r.ampel === "gruen"
      ? "Deine Hypothek ist nach den Regeln der Banken tragbar."
      : r.tragbarkeit.ampel === "gruen"
        ? "Heute tragbar. Nach der Pensionierung wird es enger, siehe unten."
        : "Die Tragbarkeit ist knapp. Banken prüfen sie bei der Verlängerung erneut, wir bereiten dich vor.";
  const kpis: StatusKpi[] = [
    { zahl: prozent(r.tragbarkeit.quote), text: "Tragbarkeit", sub: "bis 33 %" },
    { zahl: prozent(r.belehnung), text: "Belehnung", sub: "ideal bis 67 %" },
    { zahl: r.monateBisAblauf < 0 ? "0" : String(r.monateBisAblauf), text: "Monate", sub: "bis Ablauf" },
  ];
  const zeitpunktText =
    r.zeitpunkt === "abgelaufen"
      ? `Deine Hypothek ist im ${ablauf} ausgelaufen. Prüfe rasch, zu welchem Zins sie jetzt weiterläuft. Wir holen dir sofort Offerten ein.`
      : r.zeitpunkt === "jetzt"
        ? `Deine Hypothek läuft im ${ablauf} aus. Jetzt ist der richtige Zeitpunkt, Offerten einzuholen und dir den Zins zu sichern.`
        : `Deine Hypothek läuft im ${ablauf} aus. Ab ${MONATE[r.vergleichAb.monat - 1]} ${r.vergleichAb.jahr} lohnt sich der Vergleich. Mit einer Forward-Hypothek kannst du dir einen Zins auch schon früher sichern.`;
  return { hypothek, zins, r, titel, text, punkt: r.tragbarkeit.ampel, kpis, zeitpunktText };
}

function erhoehenModell(werte: Werte, basis: Basis) {
  const erhoehung = zahl(werte.erhoehung);
  const r = erhoehenCheck({ hypothek: zahl(werte.hypothek), wert: zahl(werte.wert), erhoehung, ...basis });
  const imRahmen = erhoehung <= r.maxErhoehung;
  const titel = !r.belehnungOk ? "Belehnung zu hoch" : imRahmen ? "Erhöhung möglich" : LABELS.ampel[r.tragbarkeit.ampel];
  const text = imRahmen
    ? r.ampel === "gruen"
      ? `Eine Erhöhung um ${chf(erhoehung)} ist nach den Regeln der Banken tragbar.`
      : "Heute tragbar. Nach der Pensionierung wird es enger, siehe unten."
    : `Möglich sind nach den Regeln der Banken rund ${chf(r.maxErhoehung)}.`;
  const kpis: StatusKpi[] = [
    { zahl: prozent(r.tragbarkeit.quote), text: "Tragbarkeit", sub: "bis 33 %" },
    { zahl: prozent(r.belehnung), text: "Belehnung neu", sub: "bis 80 %" },
  ];
  const maxText = `Begrenzt durch ${r.begrenztDurch === "tragbarkeit" ? "die Tragbarkeit" : "die Belehnung von höchstens 80 %"}.${
    werte.zweck === "energie"
      ? " Für energetische Sanierungen bieten manche Banken günstigere Konditionen. Die Kosten kannst du zudem oft von den Steuern abziehen."
      : " Wertvermehrende Investitionen können den Wert deiner Liegenschaft erhöhen, das prüfen wir mit der Bank."
  }`;
  return { r, titel, text, punkt: (r.belehnungOk ? r.tragbarkeit.ampel : "rot") as Ampel, kpis, maxText };
}

/* PDF-Bausteine */

function pdfStatus(m: { punkt: Ampel; titel: string; text: string; kpis: StatusKpi[] }, treffpunktKlein: string): PdfBlock {
  return {
    art: "highlight",
    ampel: m.punkt,
    titel: m.titel,
    text: m.text,
    kpis: m.kpis.map((k) => ({ wert: k.zahl, label: k.text, sub: k.sub })),
    fuss: `**Kostenlose Beratung:** Wir holen Offerten bei über 15 Banken ein. Termin: ${treffpunktKlein}.`,
  };
}

function tragbarkeitText(t: Tragbarkeit, einkommen: number) {
  return `Das sind **${prozent(t.quote)}** deines Bruttoeinkommens von ${chf(einkommen)}. Banken akzeptieren meist bis 33 %.${
    t.ampel !== "gruen" ? ` Dafür bräuchtest du ein Einkommen von rund ${chf(t.noetigesEinkommen)}.` : ""
  }`;
}

function pdfTragbarkeit(t: Tragbarkeit, einkommen: number): PdfBlock {
  return {
    art: "karte",
    titel: "So rechnet die Bank",
    zeilen: [
      { label: "Zins kalkulatorisch 5 %", wert: chf(t.zins) },
      ...(t.amortisation > 0
        ? [
            {
              label: `Amortisation, ${chf(t.zweiteHypothek)} in ${t.amortJahre} ${t.amortJahre === 1 ? "Jahr" : "Jahren"}`,
              wert: chf(t.amortisation),
            },
          ]
        : []),
      { label: "Unterhalt und Nebenkosten 1 %", wert: chf(t.unterhalt) },
      ...(t.verpflichtungen > 0 ? [{ label: "Leasing, Kredite, Alimente", wert: chf(t.verpflichtungen) }] : []),
      { label: "Total pro Jahr", wert: chf(t.total), fett: true },
    ],
    balken: { anteil: t.quote, skala: 0.6, marke: HYPO.tragbarMax, markeText: "33 %", ton: t.ampel },
    schluss: [tragbarkeitText(t, einkommen)],
  };
}

const pensionText = (p: Pension) =>
  `Ab 50 prüfen Banken auch, ob die Kosten mit der Rente tragbar sind. Mit einer Rente von rund ${chf(p.rente)} (Annahme: 60 % deines heutigen Einkommens) und einer Hypothek von ${chf(p.hypothek)} sind es **${prozent(p.quote)}**.`;

function pdfPension(p: Pension): PdfBlock {
  return {
    art: "karte",
    titel: "Nach der Pensionierung",
    badge: { text: LABELS.ampel[p.ampel], ton: p.ampel },
    text: [
      pensionText(p),
      ...(p.ampel !== "gruen"
        ? [
            "Eine tiefere Hypothek bis zur Pensionierung hilft, zum Beispiel mit einer indirekten Amortisation über die Säule 3a. Wir rechnen das mit deinem Pensionskassenausweis genau.",
          ]
        : []),
    ],
  };
}

function pdfBloecke(vorhaben: Vorhaben, werte: Werte, basis: Basis, treffpunktKlein: string): PdfBlock[] {
  if (vorhaben === "kauf") {
    const m = kaufModell(werte, basis);
    const { r, t } = m;
    return [
      pdfStatus(m, treffpunktKlein),
      { art: "karte", titel: m.maxTitel, wert: `bis rund ${chf(r.maxPreis)}`, text: [m.maxText] },
      ...(r.selbst && t
        ? [
            {
              art: "karte" as const,
              titel: "Deine Wohnkosten pro Monat",
              wert: `ab ${chf(r.monatlich.total)}`,
              zeilen: [
                { label: `Zins ${richtzinsText}`, wert: chf(r.monatlich.zins) },
                ...(r.monatlich.amortisation > 0 ? [{ label: "Amortisation", wert: chf(r.monatlich.amortisation) }] : []),
                { label: "Unterhalt und Nebenkosten", wert: chf(r.monatlich.unterhalt) },
              ],
              fuss: `Mit Richtzins ${richtzinsText} für Festhypotheken, Stand ${HYPO.richtzins.stand}.`,
            },
          ]
        : []),
      ...(t ? [pdfTragbarkeit(t, basis.einkommen)] : []),
      ...(r.pension ? [pdfPension(r.pension)] : []),
      { art: "karte", titel: "Deine Eigenmittel", haken: m.eigenmittelHaken, schluss: m.eigenmittelTexte },
    ];
  }
  if (vorhaben === "verlaengern") {
    const m = verlaengernModell(werte, basis);
    const { r } = m;
    return [
      pdfStatus(m, treffpunktKlein),
      { art: "karte", titel: "Der richtige Zeitpunkt", text: [m.zeitpunktText] },
      r.sparenJahr > 0
        ? {
            art: "karte",
            titel: "Dein Sparpotenzial",
            zeilen: [
              { label: `Heute ${prozent(m.zins, 2)}`, wert: `${chf(m.hypothek * m.zins)} pro Jahr` },
              { label: `Mit Richtzins ${richtzinsText}`, wert: `${chf(m.hypothek * HYPO.richtzins.fest)} pro Jahr` },
              { label: "Weniger Zins", wert: `bis ${chf(r.sparenJahr)} pro Jahr`, fett: true },
            ],
            schluss: [`Über 5 Jahre sind das bis zu ${chf(r.sparenJahr * 5)}.`],
            fuss: `Richtzins ${richtzinsText} für Festhypotheken, Stand ${HYPO.richtzins.stand}. Der effektive Zins hängt von Laufzeit, Belehnung und Bonität ab.`,
          }
        : {
            art: "karte",
            titel: "Dein Sparpotenzial",
            text: [
              `Dein Zins liegt bereits unter dem Richtzins von ${richtzinsText}. Wir prüfen, ob SARON oder eine Festhypothek bei der Verlängerung günstiger ist.`,
            ],
            fuss: `Richtzins ${richtzinsText} für Festhypotheken, Stand ${HYPO.richtzins.stand}. Der effektive Zins hängt von Laufzeit, Belehnung und Bonität ab.`,
          },
      pdfTragbarkeit(r.tragbarkeit, basis.einkommen),
      ...(r.pension ? [pdfPension(r.pension)] : []),
    ];
  }
  const m = erhoehenModell(werte, basis);
  return [
    pdfStatus(m, treffpunktKlein),
    { art: "karte", titel: "So viel kannst du erhöhen", wert: `bis rund ${chf(m.r.maxErhoehung)}`, text: [m.maxText] },
    pdfTragbarkeit(m.r.tragbarkeit, basis.einkommen),
    ...(m.r.pension ? [pdfPension(m.r.pension)] : []),
  ];
}

function ErgebnisKauf({ werte, basis, treffpunkt }: { werte: Werte; basis: Basis; treffpunkt: string }) {
  const { r, t, titel, text, kpis, punkt, maxTitel, maxText, eigenmittelHaken, eigenmittelTexte } = kaufModell(werte, basis);

  return (
    <>
      <Status punkt={punkt} titel={titel} text={text} kpis={kpis} treffpunkt={treffpunkt} />

      <Karte titel={maxTitel}>
        <p className="mt-1 font-display text-2xl font-semibold tabular-nums text-navy-900">bis rund {chf(r.maxPreis)}</p>
        <p className="mt-1 text-sm leading-relaxed text-navy-900/70">{maxText}</p>
      </Karte>

      {r.selbst && t && (
        <Karte titel="Deine Wohnkosten pro Monat">
          <p className="mt-1 font-display text-2xl font-semibold tabular-nums text-navy-900">ab {chf(r.monatlich.total)}</p>
          <dl className="mt-2 grid gap-1.5 text-sm">
            <Zeile label={`Zins ${richtzinsText}`} wert={chf(r.monatlich.zins)} />
            {r.monatlich.amortisation > 0 && <Zeile label="Amortisation" wert={chf(r.monatlich.amortisation)} />}
            <Zeile label="Unterhalt und Nebenkosten" wert={chf(r.monatlich.unterhalt)} />
          </dl>
          <p className="mt-2 text-xs text-navy-900/55">
            Mit Richtzins {richtzinsText} für Festhypotheken, Stand {HYPO.richtzins.stand}.
          </p>
        </Karte>
      )}

      {t && <TragbarkeitKarte t={t} einkommen={basis.einkommen} />}
      {r.pension && <PensionKarte p={r.pension} />}

      <Karte titel="Deine Eigenmittel">
        <ul className="mt-2 grid gap-1.5 text-sm text-navy-900/75">
          {eigenmittelHaken.map((h) => (
            <li key={h.text} className="flex items-start gap-2">
              <Haken ok={h.ok} />
              {h.text}
            </li>
          ))}
        </ul>
        {eigenmittelTexte.map((t) => (
          <p key={t} className="mt-2 text-sm leading-relaxed text-navy-900/70">
            {t}
          </p>
        ))}
      </Karte>
    </>
  );
}

function Haken({ ok }: { ok: boolean }) {
  return (
    <span
      className={`mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
        ok ? "bg-emerald-500 text-white" : "bg-red-500 text-white"
      }`}
      aria-label={ok ? "erfüllt" : "nicht erfüllt"}
    >
      {ok ? <IconCheck className="h-3 w-3" /> : "!"}
    </span>
  );
}

function ErgebnisVerlaengern({ werte, basis, treffpunkt }: { werte: Werte; basis: Basis; treffpunkt: string }) {
  const { hypothek, zins, r, titel, text, punkt, kpis, zeitpunktText } = verlaengernModell(werte, basis);
  return (
    <>
      <Status punkt={punkt} titel={titel} text={text} treffpunkt={treffpunkt} kpis={kpis} />

      <Karte titel="Der richtige Zeitpunkt">
        <p className="mt-1 text-sm leading-relaxed text-navy-900/70">{zeitpunktText}</p>
      </Karte>

      <Karte titel="Dein Sparpotenzial">
        {r.sparenJahr > 0 ? (
          <>
            <dl className="mt-2 grid gap-1.5 text-sm">
              <Zeile label={`Heute ${prozent(zins, 2)}`} wert={`${chf(hypothek * zins)} pro Jahr`} />
              <Zeile label={`Mit Richtzins ${richtzinsText}`} wert={`${chf(hypothek * HYPO.richtzins.fest)} pro Jahr`} />
              <Zeile label="Weniger Zins" wert={`bis ${chf(r.sparenJahr)} pro Jahr`} fett />
            </dl>
            <p className="mt-2 text-sm leading-relaxed text-navy-900/70">
              Über 5 Jahre sind das bis zu {chf(r.sparenJahr * 5)}.
            </p>
          </>
        ) : (
          <p className="mt-1 text-sm leading-relaxed text-navy-900/70">
            Dein Zins liegt bereits unter dem Richtzins von {richtzinsText}. Wir prüfen, ob SARON oder
            eine Festhypothek bei der Verlängerung günstiger ist.
          </p>
        )}
        <p className="mt-2 text-xs text-navy-900/55">
          Richtzins {richtzinsText} für Festhypotheken, Stand {HYPO.richtzins.stand}. Der effektive
          Zins hängt von Laufzeit, Belehnung und Bonität ab.
        </p>
      </Karte>

      <TragbarkeitKarte t={r.tragbarkeit} einkommen={basis.einkommen} />
      {r.pension && <PensionKarte p={r.pension} />}
    </>
  );
}

function ErgebnisErhoehen({ werte, basis, treffpunkt }: { werte: Werte; basis: Basis; treffpunkt: string }) {
  const { r, titel, text, punkt, kpis, maxText } = erhoehenModell(werte, basis);
  return (
    <>
      <Status punkt={punkt} titel={titel} text={text} treffpunkt={treffpunkt} kpis={kpis} />

      <Karte titel="So viel kannst du erhöhen">
        <p className="mt-1 font-display text-2xl font-semibold tabular-nums text-navy-900">bis rund {chf(r.maxErhoehung)}</p>
        <p className="mt-1 text-sm leading-relaxed text-navy-900/70">{maxText}</p>
      </Karte>

      <TragbarkeitKarte t={r.tragbarkeit} einkommen={basis.einkommen} />
      {r.pension && <PensionKarte p={r.pension} />}
    </>
  );
}

