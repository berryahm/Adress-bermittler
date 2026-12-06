"use server";

import { createEcoreLead, EcoreError } from "@/lib/ecore";
import { hauptOrt, ladeOrte } from "@/lib/praemien";
import {
  ABZUG_OPTIONEN,
  aktuellesSteuerjahr,
  LABELS,
  steuerCheck,
  type AbzugId,
  type Einkommen,
  type Haushalt,
  type Situation,
  type Treffpunkt,
} from "@/lib/steuern";
import { unplausiblesFeld } from "@/lib/email-domain";
import { dauerText, isValidEmail, isValidPhoneCH, wirktWieBot } from "@/lib/validation";

export type SteuerLead = {
  situation: string;
  haushalt: string;
  kinder: number;
  plz: string;
  einkommen: string;
  abzuege: string[];
  liegenschaften: number;
  treffpunkt: string;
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
const chf = (n: number) => `CHF ${new Intl.NumberFormat("de-CH").format(n)}`;

/**
 * Lead aus dem Steuer-Check (/steuererklaerung). Validiert serverseitig,
 * rechnet Preis und Abzüge nach und übergibt alles ans ecore CRM.
 */
export async function submitSteuerLead(daten: SteuerLead): Promise<{ ok: boolean; fehler?: string }> {
  // Bot: so tun, als wäre alles gut, aber nichts ans CRM senden
  if (wirktWieBot(daten.website, daten.sekunden)) return { ok: true };

  const s = (v: unknown, max = 120) => (typeof v === "string" ? v.trim().slice(0, max) : "");
  const situation = s(daten.situation) as Situation;
  const haushalt = s(daten.haushalt) as Haushalt;
  const einkommen = s(daten.einkommen) as Einkommen;
  const treffpunkt = s(daten.treffpunkt) as Treffpunkt;
  const anrede = s(daten.anrede);
  const vorname = s(daten.vorname, 80);
  const nachname = s(daten.nachname, 80);
  const telefon = s(daten.telefon, 30);
  const email = s(daten.email);
  const plz = s(daten.plz, 4);
  const kinder = Math.trunc(Number(daten.kinder));
  const liegenschaften = Math.trunc(Number(daten.liegenschaften));
  const bekannt = new Set<string>(ABZUG_OPTIONEN.map((o) => o.id));
  const abzuege = (Array.isArray(daten.abzuege) ? daten.abzuege : [])
    .filter((a): a is AbzugId => typeof a === "string" && bekannt.has(a))
    .slice(0, 20);

  const gueltig =
    situation in LABELS.situation &&
    haushalt in LABELS.haushalt &&
    einkommen in LABELS.einkommen &&
    treffpunkt in LABELS.treffpunkt &&
    (anrede === "weiblich" || anrede === "männlich") &&
    vorname.length >= 2 &&
    nachname.length >= 2 &&
    Number.isInteger(kinder) &&
    kinder >= 0 &&
    kinder <= 9 &&
    Number.isInteger(liegenschaften) &&
    liegenschaften >= 0 &&
    liegenschaften <= 9 &&
    /^\d{4}$/.test(plz) &&
    isValidPhoneCH(telefon) &&
    isValidEmail(email);
  if (!gueltig) return { ok: false, fehler: "Unvollständige Angaben" };
  // Platzhalter, Fantasieangaben und E-Mail-Domains, die es nicht gibt
  if (await unplausiblesFeld({ vorname, nachname, telefon, email }))
    return { ok: false, fehler: "Unplausible Angaben" };

  const ort = hauptOrt((await ladeOrte(plz)) ?? []);
  if (!ort) return { ok: false, fehler: "Unbekannte PLZ" };

  const steuerjahr = aktuellesSteuerjahr();
  const profil = {
    situation,
    haushalt,
    kinder,
    einkommen,
    abzuege,
    liegenschaften: abzuege.includes("liegenschaft") ? Math.max(1, liegenschaften) : 0,
  };
  const r = steuerCheck(profil, ort.kanton, steuerjahr);
  const tracking = Object.entries(daten.tracking ?? {})
    .filter(([k, v]) => TRACKING_KEYS.includes(k) && typeof v === "string")
    .map(([k, v]) => `${k}=${v.slice(0, 120)}`);
  const titel = (id: AbzugId) => ABZUG_OPTIONEN.find((o) => o.id === id)?.titel ?? id;

  const note = [
    `Quelle: Webseite finsion.ch, Steuer-Check (/steuererklaerung), Steuererklärung ${steuerjahr}`,
    `Situation: ${LABELS.situation[situation]} · Haushalt: ${LABELS.haushalt[haushalt]}` +
      (kinder ? `, ${kinder} ${kinder === 1 ? "Kind" : "Kinder"}` : ""),
    `Wohnort: ${plz} ${ort.ort} (${ort.kanton})` +
      (r.abdeckung === "anfrage" ? ", zweisprachiger Kanton: Betreuung klären" : ""),
    `Bruttoeinkommen: ${LABELS.einkommen[einkommen]}`,
    `Angegeben: ${abzuege.length ? abzuege.map(titel).join(", ") : "keine besonderen Abzüge"}`,
    profil.liegenschaften ? `Liegenschaften: ${profil.liegenschaften}` : null,
    r.preis.betrag === null
      ? "Preis: Selbständig, Offerte nach Aufwand"
      : `Preis: ${chf(r.preis.betrag)} (${r.preis.kategorie}${r.preis.zuschlag ? `, inkl. ${chf(r.preis.zuschlag)} Liegenschaften` : ""})` +
        (haushalt === "konkubinat" ? ", pro Person" : ""),
    `Wunsch-Treffpunkt: ${LABELS.treffpunkt[treffpunkt]}`,
    `Übliche Abgabefrist: ${r.frist}`,
    tracking.length ? `Kampagne: ${tracking.join(", ")}` : null,
    dauerText(daten.sekunden) ? `Zeit auf der Seite bis zur Anfrage: ${dauerText(daten.sekunden)}` : null,
    `Hinweis beim Absenden: ${s(daten.hinweisText, 400)}`,
  ]
    .filter(Boolean)
    .join("\n");

  try {
    await createEcoreLead({
      customerType: "Privat",
      gender: anrede as "männlich" | "weiblich",
      firstName: vorname,
      lastName: nachname,
      email,
      phone1: telefon,
      addressZip: plz,
      addressCity: ort.ort,
      source: process.env.ECORE_WEBSITE_SOURCE || undefined,
      sourceLabel: "Webseite – Steuer-Check",
      advisorNo: process.env.ECORE_ADVISOR_NO || undefined,
      note,
    });
  } catch (err) {
    console.error("[finsion-steuern] CRM-Übermittlung fehlgeschlagen:", err);
    return {
      ok: false,
      fehler: err instanceof EcoreError ? "CRM-Validierung" : "Technischer Fehler",
    };
  }
  return { ok: true };
}
