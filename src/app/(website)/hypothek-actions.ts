"use server";

import { createEcoreLead, EcoreError } from "@/lib/ecore";
import {
  alterAus,
  erhoehenCheck,
  HYPO,
  kaufCheck,
  LABELS,
  MONATE,
  verlaengernCheck,
  type Ampel,
  type Nutzung,
  type Tragbarkeit,
} from "@/lib/hypothek";
import { hauptOrt, ladeOrte } from "@/lib/praemien";
import { schweizerJahr } from "@/lib/saeule3a";
import { abdeckung } from "@/lib/steuern";
import { unplausiblesFeld } from "@/lib/email-domain";
import { dauerText, isValidEmail, isValidPhoneCH, wirktWieBot } from "@/lib/validation";

export type HypothekLead = {
  vorhaben: string;
  objekt?: string;
  nutzung?: string;
  stand?: string;
  preis?: number;
  hart?: number;
  pk?: number;
  hypothek?: number;
  /** Zins in Prozent, z. B. 1.9 */
  zins?: number;
  ablaufMonat?: number;
  ablaufJahr?: number;
  wert?: number;
  art?: string;
  erhoehung?: number;
  zweck?: string;
  einkommen: number;
  jahrgang: number;
  verpflichtungen: number;
  plz: string;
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
const chf = (n: number) => `CHF ${new Intl.NumberFormat("de-CH", { maximumFractionDigits: 0 }).format(n).replace(/’/g, "'")}`;
const pz = (a: number, stellen = 0) => `${(a * 100).toFixed(stellen)} %`;
const AMPEL_TEXT: Record<Ampel, string> = { gruen: "tragbar", gelb: "knapp", rot: "zu hoch" };

/** Ganzzahl in einem Bereich, sonst null */
const betrag = (v: unknown, min: number, max: number) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) && n >= min && n <= max ? n : null;
};

const tragbarkeitZeile = (t: Tragbarkeit, einkommen: number) =>
  `Tragbarkeit: ${pz(t.quote)} von ${chf(einkommen)} (${AMPEL_TEXT[t.ampel]}). Zins 5 % ${chf(t.zins)}, ${t.amortisation > 0 ? `Amortisation ${chf(t.amortisation)} (${t.amortJahre} Jahre)` : "keine Amortisation nötig"}, Unterhalt und Nebenkosten ${chf(t.unterhalt)}${t.verpflichtungen ? `, Verpflichtungen ${chf(t.verpflichtungen)}` : ""}`;

/**
 * Lead aus dem Hypotheken-Check (/hypothek). Validiert serverseitig, rechnet
 * nach und übergibt alles ans ecore CRM.
 */
export async function submitHypothekLead(daten: HypothekLead): Promise<{ ok: boolean; fehler?: string }> {
  // Bot: so tun, als wäre alles gut, aber nichts ans CRM senden
  if (wirktWieBot(daten.website, daten.sekunden)) return { ok: true };

  const s = (v: unknown, max = 120) => (typeof v === "string" ? v.trim().slice(0, max) : "");
  const vorhaben = s(daten.vorhaben);
  const treffpunkt = s(daten.treffpunkt);
  const anrede = s(daten.anrede);
  const vorname = s(daten.vorname, 80);
  const nachname = s(daten.nachname, 80);
  const telefon = s(daten.telefon, 30);
  const email = s(daten.email);
  const plz = s(daten.plz, 4);
  const jahr = schweizerJahr();
  const einkommen = betrag(daten.einkommen, 20_000, 5_000_000);
  const jahrgang = betrag(daten.jahrgang, 1930, jahr - 18);
  const verpflichtungen = betrag(daten.verpflichtungen ?? 0, 0, 50_000);

  const basisGueltig =
    vorhaben in LABELS.vorhaben &&
    treffpunkt in LABELS.treffpunkt &&
    (anrede === "weiblich" || anrede === "männlich") &&
    vorname.length >= 2 &&
    nachname.length >= 2 &&
    /^\d{4}$/.test(plz) &&
    einkommen !== null &&
    jahrgang !== null &&
    verpflichtungen !== null &&
    isValidPhoneCH(telefon) &&
    isValidEmail(email);
  if (!basisGueltig) return { ok: false, fehler: "Unvollständige Angaben" };
  // Platzhalter, Fantasieangaben und E-Mail-Domains, die es nicht gibt
  if (await unplausiblesFeld({ vorname, nachname, telefon, email }))
    return { ok: false, fehler: "Unplausible Angaben" };

  const ort = hauptOrt((await ladeOrte(plz)) ?? []);
  if (!ort) return { ok: false, fehler: "Unbekannte PLZ" };
  if (abdeckung(ort.kanton) === "nein") return { ok: false, fehler: "Ausserhalb der Deutschschweiz" };

  const alter = alterAus(jahrgang, jahr);
  const basis = { einkommen, verpflichtungenMonat: verpflichtungen, alter };
  const zeilen: (string | null)[] = [];

  if (vorhaben === "kauf") {
    const objekt = s(daten.objekt);
    const nutzung = s(daten.nutzung) as Nutzung;
    const stand = s(daten.stand);
    const preis = betrag(daten.preis, 100_000, 30_000_000);
    const hart = betrag(daten.hart ?? 0, 0, 30_000_000);
    const pk = betrag(daten.pk ?? 0, 0, 30_000_000);
    if (!(objekt in LABELS.objekt) || !(nutzung in LABELS.nutzung) || !(stand in LABELS.stand) || preis === null || hart === null || pk === null)
      return { ok: false, fehler: "Unvollständige Angaben" };
    const r = kaufCheck({ preis, hart, pk, nutzung, ...basis });
    zeilen.push(
      `Vorhaben: Kaufen, ${LABELS.objekt[objekt as keyof typeof LABELS.objekt]}, ${LABELS.nutzung[nutzung]}, ${LABELS.stand[stand as keyof typeof LABELS.stand]}`,
      `${objekt === "neubau" ? "Land und Baukosten" : "Kaufpreis"}: ${chf(preis)}`,
      `Eigenmittel: ${chf(r.eigenmittel)} (${pz(r.eigenmittelQuote)}), davon ohne Pensionskasse ${chf(hart)} (${pz(r.hartQuote)})${r.pk ? `, Pensionskasse ${chf(r.pk)}` : ""}`,
      `Hypothek: ${chf(r.hypothek)}, Belehnung ${pz(r.belehnung)}`,
      r.eigenmittelOk && r.hartOk ? "Eigenmittel: ausreichend" : `EIGENMITTEL FEHLEN: rund ${chf(r.fehlend)}`,
      r.tragbarkeit ? tragbarkeitZeile(r.tragbarkeit, einkommen) : "Tragbarkeit: bei Ferienwohnung oder Renditeobjekt individuell prüfen",
      r.pension ? `Nach Pensionierung (Annahme Rente ${chf(r.pension.rente)}): ${pz(r.pension.quote)} (${AMPEL_TEXT[r.pension.ampel]})` : null,
      `Kaufpreis bis rund: ${chf(r.maxPreis)} (begrenzt durch ${r.begrenztDurch === "tragbarkeit" ? "Tragbarkeit" : "Eigenmittel"})`,
    );
  } else if (vorhaben === "verlaengern") {
    const hypothek = betrag(daten.hypothek, 50_000, 20_000_000);
    const wert = betrag(daten.wert, 100_000, 30_000_000);
    const zins = Number(daten.zins);
    const ablaufMonat = betrag(daten.ablaufMonat, 1, 12);
    const ablaufJahr = betrag(daten.ablaufJahr, jahr - 2, jahr + 15);
    const art = s(daten.art);
    if (hypothek === null || wert === null || !(zins >= 0 && zins <= 10) || ablaufMonat === null || ablaufJahr === null || !(art in LABELS.objekt) || hypothek > wert)
      return { ok: false, fehler: "Unvollständige Angaben" };
    const r = verlaengernCheck({ hypothek, wert, zins: zins / 100, ablaufMonat, ablaufJahr, ...basis });
    zeilen.push(
      `Vorhaben: Verlängern oder Bank wechseln, ${LABELS.objekt[art as keyof typeof LABELS.objekt]}`,
      `Hypothek: ${chf(hypothek)} zu ${zins.toFixed(2)} %, läuft aus im ${MONATE[ablaufMonat - 1]} ${ablaufJahr}`,
      `Wert der Liegenschaft (Schätzung): ${chf(wert)}, Belehnung ${pz(r.belehnung)}`,
      r.sparenJahr > 0
        ? `Sparpotenzial mit Richtzins ab ${pz(HYPO.richtzins.fest, 1)}: bis ${chf(r.sparenJahr)} pro Jahr`
        : `Zins bereits unter Richtzins ${pz(HYPO.richtzins.fest, 1)}`,
      `Zeitpunkt: ${r.zeitpunkt === "abgelaufen" ? "bereits abgelaufen" : r.zeitpunkt === "jetzt" ? "jetzt vergleichen" : `Vergleich ab ${MONATE[r.vergleichAb.monat - 1]} ${r.vergleichAb.jahr}, Forward möglich`}`,
      tragbarkeitZeile(r.tragbarkeit, einkommen),
      r.pension ? `Nach Pensionierung (Annahme Rente ${chf(r.pension.rente)}): ${pz(r.pension.quote)} (${AMPEL_TEXT[r.pension.ampel]})` : null,
    );
  } else {
    const hypothek = betrag(daten.hypothek ?? 0, 0, 20_000_000);
    const wert = betrag(daten.wert, 100_000, 30_000_000);
    const erhoehung = betrag(daten.erhoehung, 10_000, 5_000_000);
    const art = s(daten.art);
    const zweck = s(daten.zweck);
    if (hypothek === null || wert === null || erhoehung === null || !(art in LABELS.objekt) || hypothek >= wert)
      return { ok: false, fehler: "Unvollständige Angaben" };
    const r = erhoehenCheck({ hypothek, wert, erhoehung, ...basis });
    zeilen.push(
      `Vorhaben: Hypothek erhöhen, ${LABELS.objekt[art as keyof typeof LABELS.objekt]}${zweck in LABELS.zweck ? `, Zweck: ${LABELS.zweck[zweck as keyof typeof LABELS.zweck]}` : ""}`,
      `Wert der Liegenschaft (Schätzung): ${chf(wert)}`,
      `Hypothek heute: ${chf(hypothek)}, Erhöhung um ${chf(erhoehung)}, neu ${chf(r.neu)} (Belehnung ${pz(r.belehnung)}${r.belehnungOk ? "" : ", ÜBER 80 %"})`,
      `Erhöhung möglich bis rund: ${chf(r.maxErhoehung)} (begrenzt durch ${r.begrenztDurch === "tragbarkeit" ? "Tragbarkeit" : "Belehnung"})`,
      tragbarkeitZeile(r.tragbarkeit, einkommen),
      r.pension ? `Nach Pensionierung (Annahme Rente ${chf(r.pension.rente)}): ${pz(r.pension.quote)} (${AMPEL_TEXT[r.pension.ampel]})` : null,
    );
  }

  const tracking = Object.entries(daten.tracking ?? {})
    .filter(([k, v]) => TRACKING_KEYS.includes(k) && typeof v === "string")
    .map(([k, v]) => `${k}=${v.slice(0, 120)}`);

  const note = [
    "Quelle: Webseite finsion.ch, Hypotheken-Check (/hypothek)",
    ...zeilen,
    `Einkommen brutto: ${chf(einkommen)}, Jahrgang ${jahrgang} (Alter ${alter})${verpflichtungen ? `, Leasing/Kredite/Alimente ${chf(verpflichtungen)} pro Monat` : ""}`,
    `Wohnort: ${plz} ${ort.ort} (${ort.kanton})${abdeckung(ort.kanton) === "anfrage" ? ", Betreuung abklären" : ""}`,
    `Wunsch-Treffpunkt: ${LABELS.treffpunkt[treffpunkt as keyof typeof LABELS.treffpunkt]}`,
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
      sourceLabel: "Webseite – Hypotheken-Check",
      advisorNo: process.env.ECORE_ADVISOR_NO || undefined,
      note,
    });
  } catch (err) {
    console.error("[finsion-hypothek] CRM-Übermittlung fehlgeschlagen:", err);
    return { ok: false, fehler: err instanceof EcoreError ? "CRM-Validierung" : "Technischer Fehler" };
  }
  return { ok: true };
}
