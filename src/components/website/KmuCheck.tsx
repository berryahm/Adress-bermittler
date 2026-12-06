"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { submitKmuLead } from "@/app/(website)/kmu-actions";
import { pruefeEmailAdresse } from "@/app/(website)/email-actions";
import { COMPANY } from "@/lib/constants";
import {
  brancheTitel,
  BRANCHEN,
  kmuCheck,
  LABELS,
  LEISTUNGEN,
  POLICE_OPTIONEN,
  type Branche,
  type Groesse,
  type Phase,
  type PoliceId,
  type Rechtsform,
  type Status,
  type Thema,
  type Treffpunkt,
} from "@/lib/kmu";
import { KANTONE, schweizerJahr } from "@/lib/saeule3a";
import type { PdfBericht, Ton } from "@/lib/pdf/bericht";
import { PHONE_HREF } from "@/lib/site";
import { meldeConversion } from "@/lib/tracking";
import { wirktWieBot } from "@/lib/validation";
import { abdeckung } from "@/lib/steuern";
import {
  Analyse,
  analyseAbspielen,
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
  Mehrfach,
  NameSchritt,
  normTelefon,
  Optionen,
  pruefeKontakt,
  rand,
  TelefonSchritt,
  Titel,
  trackingAusUrl,
} from "./funnel";
import {
  IconArrowRight,
  IconCheck,
  IconHandshake,
  IconKey,
  IconLock,
  IconPin,
  IconRestart,
  IconShield,
  IconSpark,
  IconUsers,
  IconVideo,
} from "./Icons";
import { Fett } from "./Fett";
import { PdfDownload } from "./PdfDownload";

/* ------------------------------------------------------------------ */
/* Schritte                                                            */
/* ------------------------------------------------------------------ */
type Schritt = "phase" | "firma" | "branche" | "themen" | "policen" | "plz" | "treffpunkt" | "name" | "telefon" | "email";
const MIT_POLICEN: Schritt[] = ["phase", "firma", "branche", "themen", "policen", "plz", "treffpunkt", "name", "telefon", "email"];
const OHNE_POLICEN = MIT_POLICEN.filter((s) => s !== "policen");

type Werte = {
  phase?: Phase;
  rechtsform?: Rechtsform;
  groesse?: Groesse;
  branche?: Branche;
  themen: Thema[];
  policen: PoliceId[];
  plz: string;
  treffpunkt?: Treffpunkt;
  firma: string;
};

type OrtInfo = { plz: string; status: "ok" | "unbekannt"; ort?: string; kanton?: string };

const HINWEIS_TEXT =
  "Mit Klick auf «Check auswerten» erstellen wir deinen KMU-Check und melden uns für die kostenlose Erstanalyse telefonisch oder per E-Mail bei dir. Mehr in der Datenschutzerklärung.";

const BRANCHEN_OPTIONEN: { v: Branche; titel: string }[] = [
  ...(Object.keys(BRANCHEN) as Exclude<Branche, "andere">[]).map((v) => ({ v: v as Branche, titel: BRANCHEN[v].titel })),
  { v: "andere", titel: "Andere Branche" },
];

/* ------------------------------------------------------------------ */
/* Komponente                                                          */
/* ------------------------------------------------------------------ */
export function KmuCheck() {
  const [werte, setWerte] = useState<Werte>({ themen: [], policen: [], plz: "", firma: "" });
  const [kontakt, setKontakt] = useState<Kontakt>(LEERER_KONTAKT);
  const [id, setId] = useState<Schritt>("phase");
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

  const schritte = werte.phase === "gruendung" ? OHNE_POLICEN : MIT_POLICEN;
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
      case "phase":
        return w.phase ? null : { text: "Bitte wähle eine Option." };
      case "firma":
        if (!w.rechtsform) return { text: "Bitte wähle die Rechtsform.", feld: "rechtsform" };
        if (!w.groesse) return { text: "Bitte wähle die Anzahl Angestellte.", feld: "groesse" };
        return null;
      case "branche":
        return w.branche ? null : { text: "Bitte wähle eine Branche." };
      case "themen":
      case "policen":
      case "treffpunkt":
        return s === "treffpunkt" && !w.treffpunkt ? { text: "Bitte wähle aus, wo wir uns treffen." } : null;
      case "plz":
        if (!/^\d{4}$/.test(w.plz)) return { text: "Bitte gib eine gültige Schweizer Postleitzahl ein (4 Ziffern).", feld: "plz" };
        if (!gueltigePlz(w.plz)) return { text: "Diese Postleitzahl kennen wir nicht. Bitte gib die PLZ des Firmensitzes ein.", feld: "plz" };
        if (!ort) return { text: "Einen Moment, wir prüfen die Postleitzahl.", feld: "plz" };
        if (ort.status === "unbekannt") return { text: "Diese Postleitzahl kennen wir nicht. Bitte gib die PLZ des Firmensitzes ein.", feld: "plz" };
        if (abdeckung(ort.kanton!) === "nein")
          return { text: `Im Kanton ${kantonName} beraten wir leider nicht. Wir sind in der Deutschschweiz für dich da.`, feld: "plz" };
        return null;
      case "name":
        if (w.phase !== "gruendung" && w.firma.trim().length < 2) return { text: "Bitte gib den Namen deiner Firma ein.", feld: "firma" };
        return pruefeKontakt("name", kontakt);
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
    const liste = w.phase === "gruendung" ? OHNE_POLICEN : MIT_POLICEN;
    const i = liste.indexOf(id);
    if (i < liste.length - 1) setId(liste[i + 1]);
    else abschliessen(w);
  }

  function waehle<K extends "phase" | "branche" | "treffpunkt">(feld: K, wert: Werte[K]) {
    const neu = { ...werte, [feld]: wert } as Werte;
    setWerte(neu);
    setFehler(null);
    if (autoTimer.current) clearTimeout(autoTimer.current);
    autoTimer.current = setTimeout(() => weiter(neu), 280);
  }

  function toggle<K extends "themen" | "policen">(feld: K, x: Werte[K][number]) {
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
    const emailHinweis = await pruefeEmailAdresse(kontakt.email.trim()).catch(() => null);
    if (emailHinweis) {
      sendetRef.current = false;
      setFehler({ text: emailHinweis, feld: "email" });
      return;
    }
    const sekunden = Math.round((Date.now() - startRef.current) / 1000);
    const tel = normTelefon(kontakt.telefon)!;
    setPhase("analyse");
    setAnalyseStand(0);
    const animation = analyseAbspielen(5, setAnalyseStand);
    const senden = submitKmuLead({
      phase: w.phase!,
      rechtsform: w.rechtsform!,
      groesse: w.groesse!,
      branche: w.branche!,
      themen: w.themen,
      policen: w.phase === "gruendung" ? [] : w.policen,
      plz: w.plz,
      treffpunkt: w.treffpunkt!,
      firma: w.firma.trim(),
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
    if (ok && !wirktWieBot(kontakt.website, sekunden)) meldeConversion("kmu", { email: kontakt.email, telefon: `+41${tel}` });
    setPhase("ergebnis");
    sendetRef.current = false;
  }

  function neuStarten() {
    setId("phase");
    setPhase("form");
    setGesendet(null);
  }

  const letzter = index === schritte.length - 1;
  const rest = schritte.length - index - 1;
  const zeitHinweis =
    rest >= 6 ? "ca. 2 Min." : rest >= 2 ? "noch ca. 1 Min." : rest === 1 ? "Fast geschafft" : "Letzter Schritt";
  const leer = (id === "themen" && werte.themen.length === 0) || (id === "policen" && werte.policen.length === 0);
  const knopf = letzter ? "Check auswerten" : leer ? (id === "themen" ? "Alles prüfen, weiter" : "Keine davon, weiter") : "Weiter";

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
            aria-label="Fortschritt KMU-Check"
          >
            <div
              className="h-full rounded-full bg-navy-900 transition-[width] duration-500"
              style={{ width: `${((index + 1) / schritte.length) * 100}%` }}
            />
          </div>
          {werte.branche && werte.branche !== "andere" && index > schritte.indexOf("branche") && (
            <p className="mt-3 inline-flex items-center gap-2 rounded-2xl bg-sky-100 px-3 py-1 text-xs font-semibold text-navy-900">
              <IconCheck className="h-3.5 w-3.5 shrink-0" />
              Branchenrisiken {BRANCHEN[werte.branche].titel} berücksichtigt
            </p>
          )}

          <div key={id} data-step className="mt-6 animate-[fadeIn_.3s_ease-out]">
            <Schrittinhalt
              id={id}
              werte={werte}
              setze={setze}
              waehle={waehle}
              toggle={toggle}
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
              {knopf}
              <IconArrowRight className="h-5 w-5" />
            </button>
          </div>
          {letzter && (
            <p className="mt-3 text-xs leading-relaxed text-navy-900/60">
              Mit Klick auf «Check auswerten» erstellen wir deinen KMU-Check und melden uns für die
              kostenlose Erstanalyse telefonisch oder per E-Mail bei dir. Mehr in der{" "}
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

      {phase === "analyse" && werte.branche && (
        <Analyse
          titel="Dein KMU-Check wird erstellt …"
          stand={analyseStand}
          items={[
            "Pflichtversicherungen prüfen",
            `BVG-Grenzwerte ${schweizerJahr()} anwenden`,
            `Risiken der Branche ${brancheTitel(werte.branche)} prüfen`,
            "Lücken und Doppelungen suchen",
            "Persönlichen Check erstellen",
          ]}
        />
      )}

      {phase === "ergebnis" && werte.phase && ort?.kanton && (
        <Ergebnis werte={werte} kontakt={kontakt} ort={ort as Required<OrtInfo>} gesendet={gesendet} onNeu={neuStarten} />
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Schrittinhalt                                                       */
/* ------------------------------------------------------------------ */
function Schrittinhalt({
  id,
  werte,
  setze,
  waehle,
  toggle,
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
  waehle: <K extends "phase" | "branche" | "treffpunkt">(feld: K, wert: Werte[K]) => void;
  toggle: <K extends "themen" | "policen">(feld: K, x: Werte[K][number]) => void;
  kontakt: Kontakt;
  setzeKontakt: <K extends keyof Kontakt>(k: K, v: Kontakt[K]) => void;
  fehlerFeld?: string;
  ort: OrtInfo | null;
  kantonName: string;
  emailVorschlag: string | null;
  setEmailVorschlag: (s: string | null) => void;
}) {
  const gruendung = werte.phase === "gruendung";
  switch (id) {
    case "phase":
      return (
        <>
          <Titel titel="Wo steht dein Unternehmen?" sub="Dein KMU-Check, kostenlos und in rund 2 Minuten." />
          <Optionen<Phase>
            name="Phase"
            wert={werte.phase}
            onWahl={(v) => waehle("phase", v)}
            optionen={[
              { v: "gruendung", titel: "Gründung geplant", text: "Ich will eine Firma gründen", icon: <IconKey className="h-5 w-5" /> },
              { v: "startup", titel: "Start-up", text: "Gegründet in den letzten 3 Jahren", icon: <IconSpark className="h-5 w-5" /> },
              { v: "etabliert", titel: "Etabliertes KMU", text: "Seit mehr als 3 Jahren am Markt", icon: <IconUsers className="h-5 w-5" /> },
            ]}
          />
        </>
      );

    case "firma":
      return (
        <>
          <Titel
            titel={gruendung ? "Wie soll deine Firma aussehen?" : "Dein Unternehmen"}
            sub="Davon hängt ab, welche Versicherungen Pflicht sind."
          />
          <Chips<Rechtsform>
            label={gruendung ? "Geplante Rechtsform" : "Rechtsform"}
            wert={werte.rechtsform}
            fehler={fehlerFeld === "rechtsform"}
            onWahl={(v) => setze("rechtsform", v)}
            optionen={(["einzelfirma", "gmbh", "ag", "andere"] as const).map((v) => ({ v, titel: LABELS.rechtsform[v] }))}
          />
          <Chips<Groesse>
            label={gruendung ? "Geplante Angestellte, ohne dich" : "Angestellte, ohne dich"}
            wert={werte.groesse}
            fehler={fehlerFeld === "groesse"}
            onWahl={(v) => setze("groesse", v)}
            optionen={(["keine", "klein", "mittel", "gross"] as const).map((v) => ({ v, titel: LABELS.groesse[v] }))}
          />
          {(werte.rechtsform === "gmbh" || werte.rechtsform === "ag") && (
            <Hinweis icon={<IconUsers className="h-4 w-4" />}>
              Bei einer {LABELS.rechtsform[werte.rechtsform]} bist auch du als Geschäftsführer angestellt.
              Dann gelten für dich UVG und BVG.
            </Hinweis>
          )}
        </>
      );

    case "branche":
      return (
        <>
          <Titel titel="In welcher Branche bist du tätig?" sub="Jede Branche hat eigene Risiken." />
          <div className="mt-5 grid grid-cols-[minmax(0,1fr)] gap-2 sm:grid-cols-2" role="group" aria-label="Branche">
            {BRANCHEN_OPTIONEN.map((o) => {
              const aktiv = werte.branche === o.v;
              return (
                <button
                  key={o.v}
                  type="button"
                  aria-pressed={aktiv}
                  onClick={() => waehle("branche", o.v)}
                  className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-3 text-left text-sm font-semibold transition ${
                    aktiv ? "border-navy-900 bg-sky-50 text-navy-900 ring-1 ring-navy-900" : "border-mist-300 text-navy-900 hover:border-navy-900/50"
                  }`}
                >
                  <span className="min-w-0">{o.titel}</span>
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
        </>
      );

    case "themen":
      return (
        <>
          <Titel titel="Wobei können wir helfen?" sub="Mehrfachauswahl möglich. Ohne Auswahl prüfen wir alles." />
          <Mehrfach<Thema>
            name="Themen"
            optionen={LEISTUNGEN.map((l) => ({
              id: l.id,
              titel: l.titel,
              text: l.kostenpflichtig ? "Kostenpflichtig, Preis individuell" : undefined,
            }))}
            gewaehlt={werte.themen}
            onToggle={(x) => toggle("themen", x)}
          />
        </>
      );

    case "policen":
      return (
        <>
          <Titel titel="Welche Versicherungen hat dein Unternehmen heute?" sub="Mehrfachauswahl möglich. Ungefähr genügt." />
          <Mehrfach<PoliceId>
            name="Heutige Versicherungen"
            optionen={POLICE_OPTIONEN}
            gewaehlt={werte.policen}
            onToggle={(x) => toggle("policen", x)}
          />
        </>
      );

    case "plz":
      return (
        <>
          <Titel titel={gruendung ? "Wo soll der Firmensitz sein?" : "Wo ist der Firmensitz?"} sub="Wir beraten KMU in der ganzen Deutschschweiz." />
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
          <Titel titel="Wo sollen wir uns treffen?" sub="Die Erstanalyse ist für dich kostenlos." />
          <Optionen<Treffpunkt>
            name="Treffpunkt"
            wert={werte.treffpunkt}
            onWahl={(v) => waehle("treffpunkt", v)}
            optionen={[
              { v: "betrieb", titel: "Bei dir im Betrieb", text: "Wir kommen zu dir, kostenlos", icon: <IconPin className="h-5 w-5" /> },
              { v: "buero", titel: "Bei uns in Dübendorf", text: `${COMPANY.street}, ${COMPANY.zip} ${COMPANY.city}`, icon: <IconHandshake className="h-5 w-5" /> },
              { v: "digital", titel: "Digital per Video", text: "Unterlagen am Bildschirm anschauen", icon: <IconVideo className="h-5 w-5" /> },
            ]}
          />
        </>
      );

    case "name":
      return (
        <NameSchritt
          titel="Für wen ist der KMU-Check?"
          sub="Damit wir dich und dein Unternehmen richtig ansprechen."
          k={kontakt}
          setze={setzeKontakt}
          fehlerFeld={fehlerFeld}
        >
          <label className="mt-5 block text-sm font-semibold text-navy-900">
            {gruendung ? "Firmenname, falls schon bekannt (freiwillig)" : "Firma"}
            <input
              value={werte.firma}
              onChange={(e) => setze("firma", e.target.value)}
              autoComplete="organization"
              enterKeyHint="next"
              placeholder="z. B. Muster GmbH"
              className={`${inputCls} ${rand(fehlerFeld === "firma")}`}
            />
          </label>
        </NameSchritt>
      );
    case "telefon":
      return <TelefonSchritt k={kontakt} setze={setzeKontakt} fehlerFeld={fehlerFeld} />;
    case "email":
      return (
        <EmailSchritt
          sub="Danach siehst du sofort deinen KMU-Check."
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
const STATUS_TON: Record<Status, Ton> = {
  luecke: "rot",
  einplanen: "gelb",
  pruefen: "blau",
  ok: "gruen",
  optional: "grau",
};

const STATUS_STIL: Record<Status, string> = {
  luecke: "bg-red-50 text-red-800 ring-red-200",
  einplanen: "bg-sun-400/20 text-navy-900 ring-sun-400/40",
  pruefen: "bg-sky-100 text-navy-900 ring-sky-200",
  ok: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  optional: "bg-mist-100 text-navy-900/60 ring-mist-200",
};

function Karte({ titel, children }: { titel: string; children: React.ReactNode }) {
  return (
    <div className="mt-3 rounded-2xl border border-mist-200 px-4 py-3.5">
      <p className="font-semibold text-navy-900">{titel}</p>
      {children}
    </div>
  );
}

function Liste({ punkte }: { punkte: string[] }) {
  return (
    <ul className="mt-2 grid gap-1.5 text-sm text-navy-900/75">
      {punkte.map((p) => (
        <li key={p} className="flex items-start gap-2">
          <IconCheck className="mt-0.5 h-4 w-4 shrink-0 text-navy-900" />
          {p}
        </li>
      ))}
    </ul>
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
  const jahr = schweizerJahr();
  const gruendung = werte.phase === "gruendung";
  const r = kmuCheck(
    {
      phase: werte.phase!,
      rechtsform: werte.rechtsform!,
      groesse: werte.groesse!,
      branche: werte.branche!,
      policen: gruendung ? [] : werte.policen,
    },
    jahr,
  );
  const treffpunkt = werte.treffpunkt ? LABELS.treffpunkt[werte.treffpunkt] : "";
  const zeigeGruendung = gruendung || werte.themen.includes("gruendung");
  const zeigeStartup = werte.phase === "startup" || werte.themen.includes("startup");
  const chips = [
    werte.firma.trim() || null,
    LABELS.phase[werte.phase!],
    LABELS.rechtsform[werte.rechtsform!],
    `Angestellte: ${LABELS.groesse[werte.groesse!]}`,
    brancheTitel(werte.branche!),
    `${ort.ort} (${ort.kanton})`,
  ].filter((c): c is string => !!c);

  const treffpunktKlein = treffpunkt.charAt(0).toLowerCase() + treffpunkt.slice(1);
  const kpis = [
    { zahl: r.offen, text: gruendung ? "einplanen" : r.offen === 1 ? "Lücke" : "Lücken" },
    gruendung ? { zahl: r.pflicht, text: "Pflicht" } : { zahl: r.pruefen, text: "prüfen" },
    { zahl: gruendung ? (r.branche ? r.branche.punkte.length : 0) : r.ok, text: gruendung ? "Branchentipps" : "vorhanden" },
  ];
  const erstanalyse = `**Kostenlose Erstanalyse:** Wir prüfen Versicherungen und Vorsorge deines Unternehmens und erstellen ein Konzept mit klaren Empfehlungen. Termin: ${treffpunktKlein}.`;
  const bvgText = `Pflicht für Mitarbeitende ab einem Jahreslohn über ${chf(r.bvg.eintritt)} (${r.bvg.jahr}). Als Faustregel kostet die Pensionskasse 12 bis 18 % der versicherten Löhne. Der Arbeitgeber zahlt mindestens die Hälfte. Wir vergleichen über 50 Pensionskassen, bei gleichen Leistungen oft günstiger.`;
  const gruendungHinweis =
    "Die Begleitung bei der Gründung ist kostenpflichtig. Den Preis besprechen wir mit dir, bevor wir starten.";
  const schritte = [
    `**Kostenlose Erstanalyse**, ${treffpunktKlein}. Wir melden uns für einen Termin.`,
    "**Individuelles Konzept** mit klaren Empfehlungen und transparenten Kosten.",
    "**Umsetzung und Betreuung**, mit jährlichem Review und Anpassungen.",
  ];
  const fussnote = `Allgemeine Einschätzung ohne Gewähr, keine Beratung im Einzelfall. Analyse und Beratung zu Versicherungen und Vorsorge sind für dich kostenlos. Kommt über uns ein Vertrag zustande, werden wir vom Versicherer oder von der Pensionskasse entschädigt (Courtage). Die Begleitung bei der Firmengründung verrechnen wir individuell.`;

  const bericht = (): PdfBericht => {
    const item = (pkt: (typeof r.punkte)[number]) => ({
      titel: pkt.titel,
      text: pkt.text,
      status: LABELS.status[pkt.status],
      ton: STATUS_TON[pkt.status],
      pflicht: pkt.stufe === "pflicht",
    });
    const bedarf = r.punkte.filter((p) => p.status === "luecke" || p.status === "einplanen" || p.status === "pruefen");
    const rest = r.punkte.filter((p) => p.status === "ok" || p.status === "optional");
    return {
      dateiname: "finsion-kmu-check.pdf",
      art: "KMU-Check",
      titel: `Dein KMU-Check, ${kontakt.vorname}`,
      chips,
      bloecke: [
        {
          art: "highlight",
          label: "Dein Ergebnis",
          kpis: kpis.map((k) => ({ wert: String(k.zahl), label: k.text })),
          fuss: erstanalyse,
        },
        ...(r.angestellt ? [{ art: "karte" as const, titel: "Pensionskasse für deine Angestellten", text: [bvgText] }] : []),
        ...(gruendung
          ? [
              { art: "ueberschrift" as const, text: "Das brauchst du ab dem Start" },
              { art: "status" as const, items: r.punkte.map(item) },
            ]
          : [
              { art: "ueberschrift" as const, text: "Dein Optimierungsbedarf" },
              bedarf.length
                ? { art: "status" as const, items: bedarf.map(item) }
                : {
                    art: "hinweis" as const,
                    text: "Nach deinen Angaben sind die wichtigsten Risiken abgedeckt. Bei der Erstanalyse prüfen wir trotzdem Summen, Leistungen und Prämien.",
                  },
              ...(rest.length
                ? [
                    { art: "ueberschrift" as const, text: "Bereits vorhanden und optional" },
                    { art: "status" as const, items: rest.map(item) },
                  ]
                : []),
            ]),
        ...(r.unsicher
          ? [
              {
                art: "hinweis" as const,
                text: "Du weisst nicht genau, was dein Unternehmen hat? Kein Problem: Bei der Erstanalyse schauen wir alle Policen zusammen an.",
              },
            ]
          : []),
        ...(r.branche ? [{ art: "karte" as const, titel: `Für ${r.branche.titel} prüfen wir zusätzlich`, punkte: r.branche.punkte }] : []),
        ...(zeigeStartup
          ? [{ art: "karte" as const, titel: "Dein Start-up-Paket", punkte: LEISTUNGEN.find((l) => l.id === "startup")!.punkte }]
          : []),
        ...(zeigeGruendung
          ? [
              {
                art: "karte" as const,
                titel: "So begleiten wir dich bei der Gründung",
                punkte: LEISTUNGEN.find((l) => l.id === "gruendung")!.punkte,
                schluss: [gruendungHinweis],
              },
            ]
          : []),
        { art: "ueberschrift", text: "So geht es weiter" },
        { art: "schritte", items: schritte },
      ],
      rechtliches: [fussnote],
      kontaktText: `Wir melden uns für deine kostenlose Erstanalyse, ${treffpunktKlein}. Du erreichst uns auch direkt:`,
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
          <h3 className="font-display text-2xl font-semibold text-navy-900">Dein KMU-Check, {kontakt.vorname}</h3>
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
          {kpis.map((k) => (
            <div key={k.text} className="flex flex-col-reverse justify-end rounded-2xl bg-white/[0.07] px-3 py-3">
              <dt className="text-xs text-white/70">{k.text}</dt>
              <dd className="font-display text-3xl font-semibold tabular-nums">{k.zahl}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 border-t border-white/15 pt-4 text-sm leading-relaxed text-white/80">
          <Fett text={erstanalyse} className="text-white" />
        </p>
      </div>

      {r.angestellt && (
        <Karte titel="Pensionskasse für deine Angestellten">
          <p className="mt-1 text-sm leading-relaxed text-navy-900/70">{bvgText}</p>
        </Karte>
      )}

      <h4 className="mt-7 font-display text-lg font-semibold text-navy-900">
        {gruendung ? "Das brauchst du ab dem Start" : "Deine Versicherungen im Überblick"}
      </h4>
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
          Du weisst nicht genau, was dein Unternehmen hat? Kein Problem: Bei der Erstanalyse schauen
          wir alle Policen zusammen an.
        </p>
      )}

      {r.branche && (
        <Karte titel={`Für ${r.branche.titel} prüfen wir zusätzlich`}>
          <Liste punkte={r.branche.punkte} />
        </Karte>
      )}

      {zeigeStartup && (
        <Karte titel="Dein Start-up-Paket">
          <Liste punkte={LEISTUNGEN.find((l) => l.id === "startup")!.punkte} />
        </Karte>
      )}

      {zeigeGruendung && (
        <Karte titel="So begleiten wir dich bei der Gründung">
          <Liste punkte={LEISTUNGEN.find((l) => l.id === "gruendung")!.punkte} />
          <p className="mt-2 text-sm leading-relaxed text-navy-900/70">{gruendungHinweis}</p>
        </Karte>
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
          Allgemeine Einschätzung ohne Gewähr, keine Beratung im Einzelfall. Analyse und Beratung zu
          Versicherungen und Vorsorge sind für dich kostenlos. Kommt über uns ein Vertrag zustande,
          werden wir vom Versicherer oder von der Pensionskasse entschädigt (Courtage). Die
          Begleitung bei der Firmengründung verrechnen wir individuell. {COMPANY.name}, ungebundene
          Versicherungsvermittlerin, FINMA-Register {COMPANY.finmaNr}. Mehr zur Säule 3a für
          Selbständige im{" "}
          <Link href="/vorsorge" className="underline underline-offset-2">
            Säule-3a-Vergleich
          </Link>
          .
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
