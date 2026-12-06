"use server";

import { createEcoreLead, EcoreError } from "@/lib/ecore";
import { hauptOrt, ladeOrte } from "@/lib/praemien";
import {
  BESONDERES_OPTIONEN,
  LABELS,
  POLICE_OPTIONEN,
  versicherungsCheck,
  type BesonderesId,
  type Einrichtung,
  type PoliceId,
  type Treffpunkt,
  type Wohnform,
} from "@/lib/versicherungen";
import { unplausiblesFeld } from "@/lib/email-domain";
import { dauerText, isValidEmail, isValidPhoneCH, wirktWieBot } from "@/lib/validation";

export type VersicherungsLead = {
  wohnform: string;
  zimmer: number;
  personen: number;
  einrichtung: string;
  plz: string;
  besonderes: string[];
  policen: string[];
  hausratSumme: number | null;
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
 * Lead aus dem Versicherungs-Check (/versicherungen). Validiert serverseitig,
 * rechnet die Ampel nach und übergibt alles ans ecore CRM.
 */
export async function submitVersicherungsLead(
  daten: VersicherungsLead,
): Promise<{ ok: boolean; fehler?: string }> {
  // Bot: so tun, als wäre alles gut, aber nichts ans CRM senden
  if (wirktWieBot(daten.website, daten.sekunden)) return { ok: true };

  const s = (v: unknown, max = 120) => (typeof v === "string" ? v.trim().slice(0, max) : "");
  const wohnform = s(daten.wohnform) as Wohnform;
  const einrichtung = s(daten.einrichtung) as Einrichtung;
  const treffpunkt = s(daten.treffpunkt) as Treffpunkt;
  const anrede = s(daten.anrede);
  const vorname = s(daten.vorname, 80);
  const nachname = s(daten.nachname, 80);
  const telefon = s(daten.telefon, 30);
  const email = s(daten.email);
  const plz = s(daten.plz, 4);
  const zimmer = Math.trunc(Number(daten.zimmer));
  const personen = Math.trunc(Number(daten.personen));
  const summeRoh = daten.hausratSumme === null ? null : Math.round(Number(daten.hausratSumme));
  const hausratSumme = summeRoh !== null && Number.isFinite(summeRoh) && summeRoh > 0 && summeRoh < 10_000_000 ? summeRoh : null;
  const besondereIds = new Set<string>(BESONDERES_OPTIONEN.map((o) => o.id));
  const policeIds = new Set<string>(POLICE_OPTIONEN.map((o) => o.id));
  const besonderes = (Array.isArray(daten.besonderes) ? daten.besonderes : []).filter(
    (x): x is BesonderesId => typeof x === "string" && besondereIds.has(x),
  );
  const policen = (Array.isArray(daten.policen) ? daten.policen : []).filter(
    (x): x is PoliceId => typeof x === "string" && policeIds.has(x),
  );

  const gueltig =
    wohnform in LABELS.wohnform &&
    einrichtung in LABELS.einrichtung &&
    treffpunkt in LABELS.treffpunkt &&
    (anrede === "weiblich" || anrede === "männlich") &&
    vorname.length >= 2 &&
    nachname.length >= 2 &&
    Number.isInteger(zimmer) &&
    zimmer >= 1 &&
    zimmer <= 6 &&
    Number.isInteger(personen) &&
    personen >= 1 &&
    personen <= 5 &&
    /^\d{4}$/.test(plz) &&
    isValidPhoneCH(telefon) &&
    isValidEmail(email);
  if (!gueltig) return { ok: false, fehler: "Unvollständige Angaben" };
  // Platzhalter, Fantasieangaben und E-Mail-Domains, die es nicht gibt
  if (await unplausiblesFeld({ vorname, nachname, telefon, email }))
    return { ok: false, fehler: "Unplausible Angaben" };

  const ort = hauptOrt((await ladeOrte(plz)) ?? []);
  if (!ort) return { ok: false, fehler: "Unbekannte PLZ" };

  const r = versicherungsCheck(
    { wohnform, zimmer, personen, einrichtung, besonderes, policen, hausratSumme },
    ort.kanton,
  );
  const tracking = Object.entries(daten.tracking ?? {})
    .filter(([k, v]) => TRACKING_KEYS.includes(k) && typeof v === "string")
    .map(([k, v]) => `${k}=${v.slice(0, 120)}`);
  const titel = <T extends string>(liste: { id: T; titel: string }[], ids: T[]) =>
    ids.map((id) => liste.find((o) => o.id === id)?.titel ?? id).join(", ");
  const ampel = (status: string) =>
    r.punkte
      .filter((x) => x.status === status)
      .map((x) => x.titel)
      .join(", ");

  const note = [
    "Quelle: Webseite finsion.ch, Versicherungs-Check (/versicherungen)",
    `Wohnen: ${LABELS.wohnform[wohnform]}, ${zimmer === 6 ? "6 oder mehr" : zimmer} Zimmer, ${personen === 5 ? "5 oder mehr" : personen} Personen, Einrichtung ${LABELS.einrichtung[einrichtung].toLowerCase()}`,
    `Wohnort: ${plz} ${ort.ort} (${ort.kanton})`,
    `Besonderes: ${besonderes.length ? titel(BESONDERES_OPTIONEN, besonderes) : "nichts angegeben"}`,
    `Heutige Policen: ${policen.length ? titel(POLICE_OPTIONEN, policen) : "keine angegeben"}`,
    `Hausrat: Richtwert ${chf(r.richtwert.tief)} bis ${chf(r.richtwert.hoch)}` +
      (hausratSumme !== null
        ? `, heute versichert ${chf(hausratSumme)}${
            r.kuerzung !== null ? " (möglicherweise unterversichert)" : hausratSumme > r.richtwert.hoch ? " (über dem Richtwert)" : ""
          }`
        : ""),
    r.luecken ? `LÜCKEN: ${ampel("luecke")}` : "Lücken: keine",
    r.doppelt ? `Vielleicht doppelt: ${ampel("doppelt")}` : null,
    r.pruefen ? `Prüfen: ${ampel("pruefen")}` : null,
    `Wunsch-Treffpunkt: ${LABELS.treffpunkt[treffpunkt]}`,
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
      sourceLabel: "Webseite – Versicherungs-Check",
      advisorNo: process.env.ECORE_ADVISOR_NO || undefined,
      note,
    });
  } catch (err) {
    console.error("[finsion-versicherungen] CRM-Übermittlung fehlgeschlagen:", err);
    return {
      ok: false,
      fehler: err instanceof EcoreError ? "CRM-Validierung" : "Technischer Fehler",
    };
  }
  return { ok: true };
}
