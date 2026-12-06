"use server";

import { createEcoreLead, EcoreError } from "@/lib/ecore";
import {
  brancheTitel,
  kmuCheck,
  LABELS,
  LEISTUNGEN,
  POLICE_OPTIONEN,
  type Branche,
  type Groesse,
  type Phase,
  type PoliceId,
  type Rechtsform,
  type Thema,
  type Treffpunkt,
} from "@/lib/kmu";
import { hauptOrt, ladeOrte } from "@/lib/praemien";
import { schweizerJahr } from "@/lib/saeule3a";
import { abdeckung } from "@/lib/steuern";
import { unplausiblesFeld } from "@/lib/email-domain";
import { dauerText, isValidEmail, isValidPhoneCH, wirktWieBot } from "@/lib/validation";

export type KmuLead = {
  phase: string;
  rechtsform: string;
  groesse: string;
  branche: string;
  themen: string[];
  policen: string[];
  plz: string;
  treffpunkt: string;
  firma: string;
  anrede: string;
  vorname: string;
  nachname: string;
  telefon: string;
  email: string;
  hinweisText: string;
  tracking?: Record<string, string>;
  /** Honeypot */
  website?: string;
  /** Sekunden vom Seitenaufruf bis zum Absenden */
  sekunden?: number;
};

const TRACKING_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "gclid", "fbclid"];
const BRANCHEN_IDS = ["bau", "detailhandel", "gastro", "it", "beratung", "gesundheit", "bildung", "produktion", "andere"];

/**
 * Lead aus dem KMU-Check (/kmu). Validiert serverseitig, rechnet die Ampel
 * nach und übergibt alles als Firmenkunde ans ecore CRM.
 */
export async function submitKmuLead(daten: KmuLead): Promise<{ ok: boolean; fehler?: string }> {
  // Bot: so tun, als wäre alles gut, aber nichts ans CRM senden
  if (wirktWieBot(daten.website, daten.sekunden)) return { ok: true };

  const s = (v: unknown, max = 120) => (typeof v === "string" ? v.trim().slice(0, max) : "");
  const phase = s(daten.phase) as Phase;
  const rechtsform = s(daten.rechtsform) as Rechtsform;
  const groesse = s(daten.groesse) as Groesse;
  const branche = s(daten.branche) as Branche;
  const treffpunkt = s(daten.treffpunkt) as Treffpunkt;
  const firma = s(daten.firma, 120);
  const anrede = s(daten.anrede);
  const vorname = s(daten.vorname, 80);
  const nachname = s(daten.nachname, 80);
  const telefon = s(daten.telefon, 30);
  const email = s(daten.email);
  const plz = s(daten.plz, 4);
  const themenIds = new Set<string>(LEISTUNGEN.map((l) => l.id));
  const policeIds = new Set<string>(POLICE_OPTIONEN.map((o) => o.id));
  const themen = (Array.isArray(daten.themen) ? daten.themen : []).filter(
    (x): x is Thema => typeof x === "string" && themenIds.has(x),
  );
  const policen =
    phase === "gruendung"
      ? []
      : (Array.isArray(daten.policen) ? daten.policen : []).filter(
          (x): x is PoliceId => typeof x === "string" && policeIds.has(x),
        );

  const gueltig =
    phase in LABELS.phase &&
    rechtsform in LABELS.rechtsform &&
    groesse in LABELS.groesse &&
    BRANCHEN_IDS.includes(branche) &&
    treffpunkt in LABELS.treffpunkt &&
    (phase === "gruendung" || firma.length >= 2) &&
    (anrede === "weiblich" || anrede === "männlich") &&
    vorname.length >= 2 &&
    nachname.length >= 2 &&
    /^\d{4}$/.test(plz) &&
    isValidPhoneCH(telefon) &&
    isValidEmail(email);
  if (!gueltig) return { ok: false, fehler: "Unvollständige Angaben" };
  // Platzhalter, Fantasieangaben und E-Mail-Domains, die es nicht gibt
  if (await unplausiblesFeld({ vorname, nachname, telefon, email }))
    return { ok: false, fehler: "Unplausible Angaben" };

  const ort = hauptOrt((await ladeOrte(plz)) ?? []);
  if (!ort) return { ok: false, fehler: "Unbekannte PLZ" };
  if (abdeckung(ort.kanton) === "nein") return { ok: false, fehler: "Ausserhalb der Deutschschweiz" };

  const r = kmuCheck({ phase, rechtsform, groesse, branche, policen }, schweizerJahr());
  const liste = (status: string[]) =>
    r.punkte
      .filter((x) => status.includes(x.status))
      .map((x) => x.titel + (x.stufe === "pflicht" ? " (Pflicht)" : ""))
      .join(", ");
  const tracking = Object.entries(daten.tracking ?? {})
    .filter(([k, v]) => TRACKING_KEYS.includes(k) && typeof v === "string")
    .map(([k, v]) => `${k}=${v.slice(0, 120)}`);
  const offen = liste(["luecke", "einplanen"]);
  const pruefen = liste(["pruefen"]);

  const note = [
    "Quelle: Webseite finsion.ch, KMU-Check (/kmu)",
    `Firma: ${firma || "noch ohne Namen"}, ${LABELS.phase[phase]}, ${LABELS.rechtsform[rechtsform]}, Angestellte: ${LABELS.groesse[groesse]}`,
    `Branche: ${brancheTitel(branche)}`,
    `Interesse: ${themen.length ? themen.map((t) => LEISTUNGEN.find((l) => l.id === t)!.titel).join(", ") : "Gesamtanalyse"}`,
    themen.includes("gruendung") ? "Hinweis: Firmengründung ist kostenpflichtig, Preis individuell" : null,
    phase === "gruendung"
      ? null
      : `Heutige Versicherungen: ${policen.length ? policen.map((p) => POLICE_OPTIONEN.find((o) => o.id === p)!.titel).join(", ") : "keine angegeben"}`,
    offen ? `${phase === "gruendung" ? "EINPLANEN" : "LÜCKEN"}: ${offen}` : "Lücken: keine",
    pruefen ? `Prüfen: ${pruefen}` : null,
    r.branche ? `Branchenthemen: ${r.branche.punkte.join(", ")}` : null,
    `Firmensitz: ${plz} ${ort.ort} (${ort.kanton})${abdeckung(ort.kanton) === "anfrage" ? ", Betreuung abklären" : ""}`,
    `Wunsch-Treffpunkt: ${LABELS.treffpunkt[treffpunkt]}`,
    tracking.length ? `Kampagne: ${tracking.join(", ")}` : null,
    dauerText(daten.sekunden) ? `Zeit auf der Seite bis zur Anfrage: ${dauerText(daten.sekunden)}` : null,
    `Hinweis beim Absenden: ${s(daten.hinweisText, 400)}`,
  ]
    .filter(Boolean)
    .join("\n");

  try {
    await createEcoreLead({
      customerType: "Firma",
      companyName: firma || undefined,
      gender: anrede as "männlich" | "weiblich",
      firstName: vorname,
      lastName: nachname,
      email,
      phone1: telefon,
      addressZip: plz,
      addressCity: ort.ort,
      source: process.env.ECORE_WEBSITE_SOURCE || undefined,
      sourceLabel: "Webseite – KMU-Check",
      advisorNo: process.env.ECORE_ADVISOR_NO || undefined,
      note,
    });
  } catch (err) {
    console.error("[finsion-kmu] CRM-Übermittlung fehlgeschlagen:", err);
    return { ok: false, fehler: err instanceof EcoreError ? "CRM-Validierung" : "Technischer Fehler" };
  }
  return { ok: true };
}
