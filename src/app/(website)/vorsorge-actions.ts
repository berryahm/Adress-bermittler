"use server";

import { createEcoreLead, EcoreError } from "@/lib/ecore";
import { hauptOrt, ladeOrte } from "@/lib/praemien";
import {
  berechne3a,
  KONFIG,
  LABELS,
  limitsFuer,
  monatsMax,
  schweizerJahr,
  type Bestand,
  type Erfahrung,
  type Risiko,
} from "@/lib/saeule3a";
import { ortName, steuerSpanneOrt } from "@/lib/steuer3a";
import { steuer3aFuerPlz } from "@/lib/steuer3a-daten";
import { unplausiblesFeld } from "@/lib/email-domain";
import { dauerText, isValidEmail, isValidPhoneCH, wirktWieBot } from "@/lib/validation";

export type VorsorgeLead = {
  anrede: string;
  vorname: string;
  nachname: string;
  /** ISO JJJJ-MM-TT */
  geburtsdatum: string;
  bestand: string;
  erfahrung: string;
  risiko: string;
  sparbetrag: number;
  plz: string;
  telefon: string;
  email: string;
  /** Wann die Person am liebsten angerufen wird (freiwillig) */
  erreichbar?: string;
  hinweisText: string;
  tracking?: Record<string, string>;
  /** Honeypot */
  website?: string;
  /** Sekunden vom Seitenaufruf bis zum Absenden */
  sekunden?: number;
};

const TRACKING_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "gclid", "fbclid"];
const chf = (n: number) => `CHF ${new Intl.NumberFormat("de-CH").format(n)}`;
/** Nur bekannte Werte in die Notiz übernehmen */
const ERREICHBAR: Record<string, string> = {
  vormittag: "vormittags",
  nachmittag: "nachmittags",
  abend: "abends",
};
const pct = (r: number) => `${(r * 100).toFixed(1)} %`;

function alterAm(geburt: Date, heute: Date) {
  let a = heute.getFullYear() - geburt.getFullYear();
  const md = heute.getMonth() - geburt.getMonth();
  if (md < 0 || (md === 0 && heute.getDate() < geburt.getDate())) a--;
  return a;
}

/**
 * Lead aus dem 3a-Vergleich (/vorsorge). Validiert serverseitig, rechnet die
 * Empfehlung nach und übergibt alles ans ecore CRM.
 */
export async function submitVorsorgeLead(
  daten: VorsorgeLead,
): Promise<{ ok: boolean; fehler?: string }> {
  // Bot: so tun, als wäre alles gut, aber nichts ans CRM senden
  if (wirktWieBot(daten.website, daten.sekunden)) return { ok: true };

  const s = (v: unknown, max = 120) => (typeof v === "string" ? v.trim().slice(0, max) : "");
  const anrede = s(daten.anrede);
  const vorname = s(daten.vorname, 80);
  const nachname = s(daten.nachname, 80);
  const email = s(daten.email);
  const telefon = s(daten.telefon, 30);
  const plz = s(daten.plz, 4);
  const bestand = s(daten.bestand) as Bestand;
  const erfahrung = s(daten.erfahrung) as Erfahrung;
  const risiko = s(daten.risiko) as Risiko;
  const sparbetrag = Number(daten.sparbetrag);

  const geburt = /^\d{4}-\d{2}-\d{2}$/.test(s(daten.geburtsdatum))
    ? new Date(`${s(daten.geburtsdatum)}T12:00:00`)
    : null;
  const heute = new Date();
  const alter = geburt && !Number.isNaN(geburt.getTime()) ? alterAm(geburt, heute) : -1;
  const limit = limitsFuer(schweizerJahr(heute));
  // Um den Jahreswechsel kann die Seite noch den Betrag des Vorjahres oder
  // schon den des neuen Jahres zeigen: beide Höchstbeträge zulassen.
  const maxMonat = Math.max(
    monatsMax(limit.max),
    monatsMax(limitsFuer(schweizerJahr(heute) + 1).max),
  );

  const gueltig =
    (anrede === "weiblich" || anrede === "männlich") &&
    vorname.length >= 2 &&
    nachname.length >= 2 &&
    alter >= 18 &&
    alter < 70 &&
    bestand in LABELS.bestand &&
    erfahrung in LABELS.erfahrung &&
    risiko in LABELS.risiko &&
    Number.isFinite(sparbetrag) &&
    sparbetrag >= 50 &&
    sparbetrag <= maxMonat &&
    /^\d{4}$/.test(plz) &&
    isValidPhoneCH(telefon) &&
    isValidEmail(email);
  if (!gueltig) return { ok: false, fehler: "Unvollständige Angaben" };
  // Platzhalter, Fantasieangaben und E-Mail-Domains, die es nicht gibt
  if (await unplausiblesFeld({ vorname, nachname, telefon, email }))
    return { ok: false, fehler: "Unplausible Angaben" };

  const orte = (await ladeOrte(plz)) ?? [];
  const ort = hauptOrt(orte);
  const r = berechne3a({ alter, sparbetrag, risiko, max: limit.max });
  // Gleiche Steuerersparnis wie im Rechner: ESTV-Werte am Wohnort, sonst 15 bis 35 %
  const steuer = await steuer3aFuerPlz(plz).catch(() => null);
  const steuern = steuer ? steuerSpanneOrt(steuer, r.jahr) : r.steuern;
  const steuernText = `Steuerersparnis ca. ${chf(steuern[0])} bis ${chf(steuern[1])} pro Jahr${
    steuer ? ` (${ortName(steuer)}, ESTV ${steuer.jahr}, ledig, Bruttolohn ${chf(steuer.loehne[0])} bis ${chf(steuer.loehne[1])})` : " (Grenzsteuersatz 15 bis 35 %)"
  }`;
  const tracking = Object.entries(daten.tracking ?? {})
    .filter(([k, v]) => TRACKING_KEYS.includes(k) && typeof v === "string")
    .map(([k, v]) => `${k}=${v.slice(0, 120)}`);

  const note = [
    "Quelle: Webseite finsion.ch, Säule-3a-Vergleich (/vorsorge)",
    `Alter ${alter}, ${r.jahre} Jahre bis 65`,
    `Bestehende 3a: ${LABELS.bestand[bestand]} · Erfahrung: ${LABELS.erfahrung[erfahrung]} · Risikoprofil: ${LABELS.risiko[risiko]}`,
    `Sparbetrag: ${chf(sparbetrag)} pro Monat (${chf(r.jahr)} pro Jahr)`,
    `Empfehlung: ${chf(r.split.versicherung)} 3a-Versicherung + ${chf(r.split.bank)} Bank-3a pro Monat` +
      (r.mindestpraemieErreicht ? "" : ` (unter Mindestprämie CHF ${KONFIG.versicherungMinMonat})`),
    `Modell: Kapital mit 65 ca. ${chf(r.kapital)} vs. nur Sparkonto ${chf(r.kapitalKonto)}; ${steuernText}`,
    `Szenarien Kapital mit 65: tief ${chf(r.kapitalTief)}, mittel ${chf(r.kapital)}, hoch ${chf(r.kapitalHoch)}`,
    `Annahmen p.a. nach Kosten (mittel): Bank-3a ${pct(r.renditeBank)}, 3a-Versicherung ${pct(r.renditeVersicherung)}, Sparkonto ${pct(KONFIG.kontoZins)}`,
    `Wohnort: ${plz}${ort ? ` ${ort.ort} (${ort.kanton})` : ""}`,
    Object.hasOwn(ERREICHBAR, s(daten.erreichbar, 20))
      ? `Erreichbar: am besten ${ERREICHBAR[s(daten.erreichbar, 20)]}`
      : null,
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
      dob: s(daten.geburtsdatum),
      email,
      phone1: telefon,
      addressZip: plz,
      addressCity: ort?.ort,
      source: process.env.ECORE_WEBSITE_SOURCE || undefined,
      sourceLabel: "Webseite – 3a-Vergleich",
      advisorNo: process.env.ECORE_ADVISOR_NO || undefined,
      note,
    });
  } catch (err) {
    console.error("[finsion-3a] CRM-Übermittlung fehlgeschlagen:", err);
    return {
      ok: false,
      fehler: err instanceof EcoreError ? "CRM-Validierung" : "Technischer Fehler",
    };
  }
  return { ok: true };
}
