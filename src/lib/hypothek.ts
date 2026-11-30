/**
 * Hypotheken-Check: Eigenmittel, Tragbarkeit und Amortisation.
 *
 * Mindestanforderungen der Schweizerischen Bankiervereinigung (SBVg),
 * von der FINMA als Mindeststandard anerkannt, gültig ab 1.1.2025:
 *  - mindestens 10 % des Belehnungswerts aus Eigenmitteln, die nicht aus der
 *    2. Säule stammen (weder Vorbezug noch Verpfändung)
 *  - Amortisation linear innert höchstens 15 Jahren auf 2/3 des
 *    Belehnungswerts, Beginn spätestens 12 Monate nach Auszahlung
 *  - gilt für Neugeschäfte und Erhöhungen, nicht für die Verlängerung von
 *    Festhypotheken
 *
 * Übliche Bankpraxis (jede Bank entscheidet selbst):
 *  - Belehnung höchstens 80 % bei selbst bewohntem Wohneigentum
 *  - Tragbarkeit: kalkulatorischer Zins 5 %, Unterhalt und Nebenkosten 1 % des Werts,
 *    Amortisation; zusammen höchstens ein Drittel des Bruttoeinkommens
 *  - Amortisation spätestens bis zur Pensionierung
 *
 * Unverbindliche Richtwerte, keine Offerte.
 */
import { schweizerJahr } from "@/lib/saeule3a";

export const HYPO = {
  /** Kalkulatorischer Zins für die Tragbarkeit */
  kalkZins: 0.05,
  /** Unterhalt und Nebenkosten pro Jahr, Anteil am Liegenschaftswert */
  unterhalt: 0.01,
  /** Übliche Tragbarkeitsgrenze */
  tragbarMax: 1 / 3,
  /** Bis hier «knapp», darüber «zu hoch» */
  tragbarKnapp: 0.38,
  /** Höchstbelehnung bei selbst bewohntem Wohneigentum (Bankpraxis) */
  belehnungMax: 0.8,
  /** Mindestanteil Eigenmittel ohne Pensionskasse (SBVg) */
  hartMin: 0.1,
  /** Ferienwohnung und Renditeobjekt: übliche Mindest-Eigenmittel */
  zweitEigenmittelMin: 0.25,
  /** Amortisation auf zwei Drittel des Belehnungswerts (SBVg) */
  amortZiel: 2 / 3,
  /** innert höchstens 15 Jahren (SBVg) */
  amortJahreMax: 15,
  pensionsAlter: 65,
  /** Grobe Annahme: AHV und Pensionskasse ersetzen rund 60 % des Lohns */
  renteAnteil: 0.6,
  /** Ab diesem Alter prüfen Banken die Tragbarkeit nach der Pensionierung */
  pensionsCheckAb: 50,
  /** Vergleich am besten 12 bis 18 Monate vor Ablauf starten */
  vergleichMonateVorAblauf: 18,
  /** Mindestbetrag für einen Vorbezug aus der Pensionskasse */
  pkVorbezugMin: 20_000,
  /**
   * Richtzins für Festhypotheken («ab»). Bei Zinsänderungen hier anpassen,
   * zusammen mit dem Stand.
   */
  richtzins: { fest: 0.013, stand: "November 2026" },
} as const;

export type Vorhaben = "kauf" | "verlaengern" | "erhoehen";
export type Objekt = "wohnung" | "haus" | "neubau";
export type Nutzung = "selbst" | "ferien" | "vermieten";
export type Stand = "gefunden" | "suche" | "rechnen";
export type Zweck = "renovation" | "energie" | "anbau" | "anderes";
export type Treffpunkt = "zuhause" | "buero" | "digital";
export type Ampel = "gruen" | "gelb" | "rot";

export const LABELS = {
  vorhaben: {
    kauf: "Kaufen oder bauen",
    verlaengern: "Verlängern oder Bank wechseln",
    erhoehen: "Hypothek erhöhen",
  } satisfies Record<Vorhaben, string>,
  objekt: {
    wohnung: "Wohnung",
    haus: "Haus",
    neubau: "Neubau",
  } satisfies Record<Objekt, string>,
  nutzung: {
    selbst: "Selbst bewohnen",
    ferien: "Ferienwohnung",
    vermieten: "Vermieten",
  } satisfies Record<Nutzung, string>,
  stand: {
    gefunden: "Objekt gefunden",
    suche: "Noch auf der Suche",
    rechnen: "Erst mal rechnen",
  } satisfies Record<Stand, string>,
  zweck: {
    renovation: "Renovation",
    energie: "Energetische Sanierung",
    anbau: "Anbau oder Ausbau",
    anderes: "Anderes",
  } satisfies Record<Zweck, string>,
  treffpunkt: {
    zuhause: "Bei dir zu Hause",
    buero: "Bei uns in Dübendorf",
    digital: "Digital per Video",
  } satisfies Record<Treffpunkt, string>,
  ampel: {
    gruen: "Tragbar",
    gelb: "Knapp",
    rot: "Zu hoch",
  } satisfies Record<Ampel, string>,
};

export const MONATE = [
  "Januar", "Februar", "März", "April", "Mai", "Juni",
  "Juli", "August", "September", "Oktober", "November", "Dezember",
];

/** Monat (1 bis 12) und Jahr in der Schweiz */
export function heuteCH(d = new Date()) {
  const teile = new Intl.DateTimeFormat("de-CH", {
    timeZone: "Europe/Zurich",
    year: "numeric",
    month: "numeric",
  }).formatToParts(d);
  const wert = (typ: string) => Number(teile.find((t) => t.type === typ)?.value);
  return { jahr: wert("year"), monat: wert("month") };
}

export const alterAus = (jahrgang: number, jahr = schweizerJahr()) => jahr - jahrgang;

/** Jahre für die Amortisation: höchstens 15, spätestens bis zur Pensionierung */
export const amortJahre = (alter: number) =>
  Math.max(1, Math.min(HYPO.amortJahreMax, HYPO.pensionsAlter - alter));

export const ampelFuer = (quote: number): Ampel =>
  quote <= HYPO.tragbarMax + 1e-9 ? "gruen" : quote <= HYPO.tragbarKnapp ? "gelb" : "rot";

const schlimmer = (...a: Ampel[]): Ampel =>
  a.includes("rot") ? "rot" : a.includes("gelb") ? "gelb" : "gruen";

type Basis = {
  hypothek: number;
  /** Wert der Liegenschaft (Belehnungswert) */
  wert: number;
  /** Bruttoeinkommen pro Jahr aller Kreditnehmer */
  einkommen: number;
  /** Leasing, Kredite, Alimente pro Monat */
  verpflichtungenMonat: number;
  alter: number;
};

/** Tragbarkeit nach Bankpraxis (kalkulatorisch, pro Jahr) */
export function tragbarkeit(b: Basis) {
  const zins = b.hypothek * HYPO.kalkZins;
  const zweiteHypothek = Math.max(0, b.hypothek - b.wert * HYPO.amortZiel);
  const jahre = amortJahre(b.alter);
  const amortisation = zweiteHypothek / jahre;
  const unterhalt = b.wert * HYPO.unterhalt;
  const verpflichtungen = b.verpflichtungenMonat * 12;
  const total = zins + amortisation + unterhalt + verpflichtungen;
  const quote = b.einkommen > 0 ? total / b.einkommen : Infinity;
  return {
    zins,
    amortisation,
    amortJahre: jahre,
    zweiteHypothek,
    unterhalt,
    verpflichtungen,
    total,
    quote,
    ampel: ampelFuer(quote),
    noetigesEinkommen: total / HYPO.tragbarMax,
  };
}
export type Tragbarkeit = ReturnType<typeof tragbarkeit>;

/**
 * Tragbarkeit nach der Pensionierung: Hypothek höchstens zwei Drittel,
 * Einkommen grob 60 % des heutigen (ohne Leasing und Kredite).
 * Nur relevant ab 50 und vor 65.
 */
export function tragbarkeitPension(b: Basis) {
  if (b.alter < HYPO.pensionsCheckAb || b.alter >= HYPO.pensionsAlter) return null;
  const hypothek = Math.min(b.hypothek, b.wert * HYPO.amortZiel);
  const rente = b.einkommen * HYPO.renteAnteil;
  const total = hypothek * HYPO.kalkZins + b.wert * HYPO.unterhalt;
  const quote = rente > 0 ? total / rente : Infinity;
  return { hypothek, rente, total, quote, ampel: ampelFuer(quote) };
}

/** Effektive Wohnkosten pro Monat mit dem Richtzins («ab») */
export function monatlich(hypothek: number, wert: number, amortisationJahr: number) {
  const zins = (hypothek * HYPO.richtzins.fest) / 12;
  const amortisation = amortisationJahr / 12;
  const unterhalt = (wert * HYPO.unterhalt) / 12;
  return { zins, amortisation, unterhalt, total: zins + amortisation + unterhalt };
}

/** Grösster Wert x in [0, max], für den ok(x) gilt (ok monoton fallend) */
function groessterWert(max: number, ok: (x: number) => boolean) {
  if (!ok(0)) return 0;
  if (ok(max)) return max;
  let lo = 0;
  let hi = max;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (ok(mid)) lo = mid;
    else hi = mid;
  }
  return lo;
}

const ab = (n: number, schritt = 5000) => Math.floor(n / schritt) * schritt;

/* ------------------------------------------------------------------ */
/* Kauf                                                                */
/* ------------------------------------------------------------------ */
export type KaufEingabe = {
  /** Kaufpreis oder Anlagekosten (Land und Bau) */
  preis: number;
  /** Eigenes Geld ohne Pensionskasse (Erspartes, Wertschriften, 3a, Schenkung) */
  hart: number;
  /** Vorbezug aus der Pensionskasse */
  pk: number;
  einkommen: number;
  verpflichtungenMonat: number;
  alter: number;
  nutzung: Nutzung;
};

export function kaufCheck(e: KaufEingabe) {
  const selbst = e.nutzung === "selbst";
  // Pensionskasse und 3a nur für selbst bewohntes Wohneigentum
  const pk = selbst ? e.pk : 0;
  const eigenmittel = e.hart + pk;
  const hypothek = Math.max(0, e.preis - eigenmittel);
  const minQuote = selbst ? 1 - HYPO.belehnungMax : HYPO.zweitEigenmittelMin;
  const eigenmittelQuote = e.preis > 0 ? eigenmittel / e.preis : 0;
  const hartQuote = e.preis > 0 ? e.hart / e.preis : 0;
  const eigenmittelOk = eigenmittelQuote >= minQuote - 1e-9;
  const hartOk = hartQuote >= HYPO.hartMin - 1e-9;
  const fehlend = Math.max(0, minQuote * e.preis - eigenmittel, HYPO.hartMin * e.preis - e.hart);
  const basis = (preis: number): Basis => ({
    hypothek: Math.max(0, preis - eigenmittel),
    wert: preis,
    einkommen: e.einkommen,
    verpflichtungenMonat: e.verpflichtungenMonat,
    alter: e.alter,
  });

  const t = selbst ? tragbarkeit(basis(e.preis)) : null;
  const pension = selbst ? tragbarkeitPension(basis(e.preis)) : null;

  // Höchster Kaufpreis: Eigenmittel und Tragbarkeit
  const limitEigenmittel = selbst
    ? Math.min(eigenmittel / minQuote, e.hart / HYPO.hartMin)
    : eigenmittel / minQuote;
  const limitTragbarkeit = selbst
    ? groessterWert(50_000_000, (p) => tragbarkeit(basis(p)).quote <= HYPO.tragbarMax + 1e-9)
    : null;
  const maxPreis = ab(Math.min(limitEigenmittel, limitTragbarkeit ?? Infinity));
  const begrenztDurch: "eigenmittel" | "tragbarkeit" =
    limitTragbarkeit !== null && limitTragbarkeit < limitEigenmittel ? "tragbarkeit" : "eigenmittel";

  const eigenmittelAmpel: Ampel = eigenmittelOk && hartOk ? "gruen" : "rot";
  return {
    selbst,
    eigenmittel,
    pk,
    hypothek,
    belehnung: e.preis > 0 ? hypothek / e.preis : 0,
    eigenmittelQuote,
    hartQuote,
    minQuote,
    eigenmittelOk,
    hartOk,
    fehlend,
    tragbarkeit: t,
    pension,
    maxPreis,
    begrenztDurch,
    monatlich: monatlich(hypothek, e.preis, t?.amortisation ?? 0),
    eigenmittelAmpel,
    ampel: schlimmer(eigenmittelAmpel, t?.ampel ?? "gruen", pension?.ampel ?? "gruen"),
  };
}

/* ------------------------------------------------------------------ */
/* Verlängern oder Bank wechseln                                       */
/* ------------------------------------------------------------------ */
export type VerlaengernEingabe = Basis & {
  /** Heutiger Zins als Anteil, z. B. 0.021 */
  zins: number;
  ablaufMonat: number;
  ablaufJahr: number;
};

export function verlaengernCheck(e: VerlaengernEingabe, heute = heuteCH()) {
  const t = tragbarkeit(e);
  const pension = tragbarkeitPension(e);
  const differenz = e.zins - HYPO.richtzins.fest;
  const monateBisAblauf = (e.ablaufJahr - heute.jahr) * 12 + (e.ablaufMonat - heute.monat);
  const zeitpunkt: "abgelaufen" | "jetzt" | "spaeter" =
    monateBisAblauf < 0 ? "abgelaufen" : monateBisAblauf <= HYPO.vergleichMonateVorAblauf ? "jetzt" : "spaeter";
  const startIndex = e.ablaufJahr * 12 + (e.ablaufMonat - 1) - HYPO.vergleichMonateVorAblauf;
  return {
    belehnung: e.wert > 0 ? e.hypothek / e.wert : 0,
    tragbarkeit: t,
    pension,
    differenz,
    sparenJahr: differenz > 0 ? e.hypothek * differenz : 0,
    monateBisAblauf,
    zeitpunkt,
    vergleichAb: { monat: (startIndex % 12) + 1, jahr: Math.floor(startIndex / 12) },
    ampel: schlimmer(t.ampel, pension?.ampel ?? "gruen"),
  };
}

/* ------------------------------------------------------------------ */
/* Erhöhen                                                             */
/* ------------------------------------------------------------------ */
export type ErhoehenEingabe = Basis & { erhoehung: number };

export function erhoehenCheck(e: ErhoehenEingabe) {
  const neu = e.hypothek + e.erhoehung;
  const basis = (x: number): Basis => ({ ...e, hypothek: e.hypothek + x });
  const t = tragbarkeit(basis(e.erhoehung));
  const pension = tragbarkeitPension(basis(e.erhoehung));
  const belehnung = e.wert > 0 ? neu / e.wert : 0;
  const belehnungOk = belehnung <= HYPO.belehnungMax + 1e-9;
  const maxBelehnung = Math.max(0, e.wert * HYPO.belehnungMax - e.hypothek);
  const maxTragbar = groessterWert(maxBelehnung, (x) => tragbarkeit(basis(x)).quote <= HYPO.tragbarMax + 1e-9);
  return {
    neu,
    belehnung,
    belehnungOk,
    maxErhoehung: ab(Math.min(maxBelehnung, maxTragbar), 1000),
    begrenztDurch: (maxTragbar < maxBelehnung ? "tragbarkeit" : "belehnung") as "tragbarkeit" | "belehnung",
    tragbarkeit: t,
    pension,
    ampel: schlimmer(belehnungOk ? "gruen" : "rot", t.ampel, pension?.ampel ?? "gruen"),
  };
}
