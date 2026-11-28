/**
 * Säule-3a-Vergleich: Annahmen und Rechenlogik, übernommen aus der
 * Landingpage «Säule 3a Vergleich» (saeule-3a-vergleich.vercel.app).
 * Wird im Browser (Rechner) und auf dem Server (Lead fürs CRM) verwendet.
 */

/** Höchstbeträge Säule 3a (BSV). Neue Jahre einfach ergänzen. */
export const LIMITS: Record<number, { max: number; noPK: number }> = {
  2026: { max: 7258, noPK: 36288 },
  2027: { max: 7373, noPK: 36864 },
};

/** Aktuelles Kalenderjahr in der Schweiz (Server laufen in UTC). */
export const schweizerJahr = (d = new Date()) =>
  Number(
    new Intl.DateTimeFormat("de-CH", { timeZone: "Europe/Zurich", year: "numeric" }).format(d),
  );

/** Gültige Höchstbeträge für ein Kalenderjahr (letztes bekanntes Jahr ≤ jahr). */
export function limitsFuer(jahr: number) {
  const bekannte = Object.keys(LIMITS).map(Number);
  const limitJahr = Math.max(...bekannte.filter((j) => j <= jahr), Math.min(...bekannte));
  return { jahr: limitJahr, ...LIMITS[limitJahr] };
}

export const KONFIG = {
  rentenalter: 65,
  /** Annahme Zins 3a-Sparkonto */
  kontoZins: 0.005,
  /**
   * Rendite Bank-3a nach Kosten je Risikoprofil = Marktrendite minus bankKosten.
   * Marktrendite vor Kosten wie im mittleren Szenario der Swiss-Life-Offerte
   * (Aktien 6.0 %, Defensivanlagen 1.1 % p.a.), gewichtet mit dem höchsten
   * Aktienanteil des Profils und auf 0.5 % gerundet: Sicherheit 2.5 %,
   * Ausgewogen 3.5 %, Wachstum 5.0 %, Dynamisch 6.0 %.
   */
  strategieRendite: {
    sicherheit: 0.015,
    ausgewogen: 0.025,
    wachstum: 0.04,
    dynamisch: 0.05,
  },
  /** Grenzsteuersatz-Spanne für die Steuerersparnis */
  steuersatz: [0.15, 0.35] as const,
  /** Mindestprämie 3a-Versicherung pro Monat */
  versicherungMinMonat: 150,
  /** Anteil Versicherung am Monatsbetrag (gerundet auf CHF 50) */
  versicherungsAnteil: {
    sicherheit: 0.5,
    ausgewogen: 0.45,
    wachstum: 0.4,
    dynamisch: 0.35,
  },
  /**
   * Kosten Bank-3a p.a. (Fonds der Banken im Schnitt rund 1 %). Die Marktrendite
   * vor Kosten ist damit strategieRendite + bankKosten (Dynamisch: 6.0 %).
   */
  bankKosten: 0.01,
  /**
   * Kosten 3a-Versicherung p.a. als Renditeminderung inkl. Fondskosten, je nach
   * Laufzeit (die Abschlusskosten verteilen sich auf mehr oder weniger Jahre).
   * Grundlage: Swiss-Life-Offerte fondsgebundene 3a, Strategie Equity, Laufzeit
   * rund 45 Jahre: 0.83 % Vertrag + 0.20 % Fonds = 1.03 %. Kurze Laufzeiten
   * höchstens rund 2 %. Dazwischen linear.
   */
  versicherungKosten: { lang: 0.01, abJahren: 30, kurz: 0.02, bisJahren: 10 },
  /**
   * Szenarien tief und hoch wie in der Swiss-Life-Offerte: Bruttorendite p.a.
   * vor Kosten für Defensivanlagen und Aktien. Das mittlere Szenario
   * (Defensiv 1.1 %, Aktien 6.0 %) steckt gerundet in strategieRendite.
   */
  szenarien: {
    tief: { defensiv: 0.004, aktien: -0.001 },
    hoch: { defensiv: 0.013, aktien: 0.078 },
  },
  /** Höchster Aktienanteil je Risikoprofil (wie in der Auswahl im Rechner) */
  aktienanteil: { sicherheit: 0.25, ausgewogen: 0.5, wachstum: 0.75, dynamisch: 1 },
};

export type Bestand = "keine" | "konto" | "wertschriften" | "versicherung";
export type Erfahrung = "keine" | "etwas" | "viel";
export type Risiko = keyof typeof KONFIG.strategieRendite;

export const LABELS = {
  bestand: {
    keine: "Noch keine 3a",
    konto: "3a-Sparkonto",
    wertschriften: "3a mit Wertschriften",
    versicherung: "3a-Versicherung",
  } satisfies Record<Bestand, string>,
  erfahrung: {
    keine: "Einsteiger/in",
    etwas: "Etwas Erfahrung",
    viel: "Erfahren",
  } satisfies Record<Erfahrung, string>,
  risiko: {
    sicherheit: "Sicherheit",
    ausgewogen: "Ausgewogen",
    wachstum: "Wachstum",
    dynamisch: "Dynamisch",
  } satisfies Record<Risiko, string>,
};

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const auf1000 = (n: number) => Math.round(n / 1000) * 1000;

/** Höchster Monatsbetrag (gerundet auf CHF 5) aus dem Jahresmaximum */
export const monatsMax = (max: number) => Math.ceil(max / 12 / 5) * 5;
export const jahresbetrag = (monat: number, max: number) => Math.min(monat * 12, max);
export const jahreBisPension = (alter: number) =>
  Math.max(1, KONFIG.rentenalter - alter);

/** Steuerersparnis-Spanne pro Jahr (gerundet auf CHF 50) */
export const steuerSpanne = (jahr: number): [number, number] =>
  KONFIG.steuersatz.map((t) => Math.max(50, Math.round((jahr * t) / 50) * 50)) as [
    number,
    number,
  ];

/** Kapitalverlauf bei jährlicher Einzahlung (Ende Jahr), Index = Jahre ab heute */
export function kapitalVerlauf(rate: number, jahre: number, einzahlung: number) {
  const s = [0];
  for (let t = 1; t <= jahre; t++) s.push(s[t - 1] * (1 + rate) + einzahlung);
  return s;
}

export type Szenario = "tief" | "mittel" | "hoch";
export const SZENARIEN: readonly Szenario[] = ["tief", "mittel", "hoch"];

const rund4 = (x: number) => Math.round(x * 10_000) / 10_000;

/**
 * Marktrendite vor Kosten je Profil und Szenario. Mittel: strategieRendite
 * plus bankKosten. Tief und hoch: Szenario-Renditen der Offerte, gewichtet mit
 * dem höchsten Aktienanteil des Profils, auf 0.1 % gerundet.
 */
export function marktRendite(risiko: Risiko, szenario: Szenario = "mittel") {
  if (szenario === "mittel") return rund4(KONFIG.strategieRendite[risiko] + KONFIG.bankKosten);
  const s = KONFIG.szenarien[szenario];
  const a = KONFIG.aktienanteil[risiko];
  return Math.round((a * s.aktien + (1 - a) * s.defensiv) * 1000) / 1000;
}

/** Rendite Bank-3a nach Kosten */
export const bankRendite = (risiko: Risiko, szenario: Szenario = "mittel") =>
  rund4(marktRendite(risiko, szenario) - KONFIG.bankKosten);

/**
 * Rendite 3a-Versicherung nach Kosten: gleiche Anlage (Marktrendite) wie der
 * Bank-Teil des Profils, aber Versicherungskosten statt Bankkosten.
 */
export function versicherungRendite(
  risiko: Risiko,
  jahre: number,
  szenario: Szenario = "mittel",
) {
  const k = KONFIG.versicherungKosten;
  const anteilLang = clamp((jahre - k.bisJahren) / (k.abJahren - k.bisJahren), 0, 1);
  const kosten = k.kurz + (k.lang - k.kurz) * anteilLang;
  return rund4(marktRendite(risiko, szenario) - kosten);
}

/** Monatsbetrag auf 3a-Versicherung (ab Mindestprämie) und Bank-3a aufteilen */
export function aufteilung(budget: number, risiko: Risiko) {
  const min = KONFIG.versicherungMinMonat;
  if (budget < min) return { versicherung: 0, bank: budget };
  let versicherung = clamp(
    Math.round((budget * KONFIG.versicherungsAnteil[risiko]) / 50) * 50,
    min,
    budget,
  );
  let bank = budget - versicherung;
  if (bank > 0 && bank < 20) {
    versicherung = budget;
    bank = 0;
  }
  return { versicherung, bank };
}

/** Komplettes Ergebnis für Anzeige und CRM-Notiz */
export function berechne3a({
  alter,
  sparbetrag,
  risiko,
  max,
}: {
  alter: number;
  sparbetrag: number;
  risiko: Risiko;
  max: number;
}) {
  const jahre = jahreBisPension(alter);
  const jahr = jahresbetrag(sparbetrag, max);
  const split = aufteilung(sparbetrag, risiko);
  const versicherungJahr = split.versicherung * 12;
  const bankJahr = Math.max(0, jahr - versicherungJahr);

  /** Verlauf Bank + Versicherung in einem Szenario */
  const szenario = (sz: Szenario) => {
    const renditeBank = bankRendite(risiko, sz);
    const renditeVersicherung = versicherungRendite(risiko, jahre, sz);
    const bank = kapitalVerlauf(renditeBank, jahre, bankJahr);
    const vers = kapitalVerlauf(renditeVersicherung, jahre, versicherungJahr);
    return {
      markt: marktRendite(risiko, sz),
      renditeBank,
      renditeVersicherung,
      verlauf: bank.map((v, t) => v + vers[t]),
    };
  };
  const szenarien = { tief: szenario("tief"), mittel: szenario("mittel"), hoch: szenario("hoch") };
  const { renditeBank, renditeVersicherung } = szenarien.mittel;
  const strategie = szenarien.mittel.verlauf;
  const konto = kapitalVerlauf(KONFIG.kontoZins, jahre, jahr);

  const kapital = auf1000(strategie[jahre]);
  const kapitalKonto = auf1000(konto[jahre]);
  const strategieName = split.versicherung
    ? split.bank
      ? "Bank + Versicherung"
      : "3a-Versicherung"
    : `Bank-3a «${LABELS.risiko[risiko]}»`;

  return {
    jahre,
    jahr,
    split,
    versicherungJahr,
    renditeBank,
    renditeVersicherung,
    verlaufStrategie: strategie,
    verlaufKonto: konto,
    /** Einbezahlte Beiträge, Index = Jahre ab heute */
    eingezahlt: konto.map((_, t) => t * jahr),
    szenarien,
    kapital,
    kapitalTief: auf1000(szenarien.tief.verlauf[jahre]),
    kapitalHoch: auf1000(szenarien.hoch.verlauf[jahre]),
    kapitalKonto,
    mehr: kapital - kapitalKonto,
    steuern: steuerSpanne(jahr),
    versicherungProzent: sparbetrag
      ? Math.round((split.versicherung / sparbetrag) * 100)
      : 0,
    strategieName,
    mindestpraemieErreicht: split.versicherung >= KONFIG.versicherungMinMonat,
  };
}

export const KANTONE: Record<string, string> = {
  AG: "Aargau", AI: "Appenzell Innerrhoden", AR: "Appenzell Ausserrhoden",
  BE: "Bern", BL: "Basel-Landschaft", BS: "Basel-Stadt", FR: "Freiburg",
  GE: "Genf", GL: "Glarus", GR: "Graubünden", JU: "Jura", LU: "Luzern",
  NE: "Neuenburg", NW: "Nidwalden", OW: "Obwalden", SG: "St. Gallen",
  SH: "Schaffhausen", SO: "Solothurn", SZ: "Schwyz", TG: "Thurgau",
  TI: "Tessin", UR: "Uri", VD: "Waadt", VS: "Wallis", ZG: "Zug", ZH: "Zürich",
};
