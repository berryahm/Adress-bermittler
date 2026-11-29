/**
 * Steuer-Check für die Steuererklärung: Preise, Kantone, Fristen, Abzüge.
 *
 * Bundesbeträge gemäss ESTV-Rundschreiben vom 11. September 2025 «Ausgleich
 * der Folgen der kalten Progression … für das Steuerjahr 2026». Die Kantone
 * haben eigene Beträge; im Check zeigen wir die Bundeswerte als Richtgrösse.
 * Jährlich prüfen und ABZUG_JAHR sowie die Beträge nachführen.
 */
import { limitsFuer } from "@/lib/saeule3a";

/** Steuerjahr, für das die Bundesbeträge unten gelten */
export const ABZUG_JAHR = 2026;

/** Preise der Steuererklärung in CHF */
export const PREISE = {
  ausbildung: 49,
  einzelperson: 99,
  familie: 149,
  /** Zuschlag pro Liegenschaft */
  liegenschaft: 50,
} as const;

export type Situation = "angestellt" | "ausbildung" | "pensioniert" | "selbstaendig";
export type Haushalt = "allein" | "verheiratet" | "konkubinat";
export type Einkommen = "bis50" | "bis80" | "bis120" | "bis180" | "ueber180";
export type Treffpunkt = "zuhause" | "buero" | "digital";
export type AbzugId =
  | "arbeitsweg"
  | "verpflegung"
  | "weiterbildung"
  | "saeule3a"
  | "pkEinkauf"
  | "kinderbetreuung"
  | "krankheit"
  | "spenden"
  | "liegenschaft"
  | "wertschriften"
  | "unterhalt"
  | "schuldzinsen";

export const LABELS = {
  situation: {
    angestellt: "Angestellt",
    ausbildung: "In Ausbildung",
    pensioniert: "Pensioniert",
    selbstaendig: "Selbständig",
  } satisfies Record<Situation, string>,
  haushalt: {
    allein: "Alleinstehend",
    verheiratet: "Verheiratet",
    konkubinat: "Konkubinat",
  } satisfies Record<Haushalt, string>,
  einkommen: {
    bis50: "bis CHF 50'000",
    bis80: "CHF 50'000 bis 80'000",
    bis120: "CHF 80'000 bis 120'000",
    bis180: "CHF 120'000 bis 180'000",
    ueber180: "über CHF 180'000",
  } satisfies Record<Einkommen, string>,
  treffpunkt: {
    zuhause: "Bei dir zu Hause",
    buero: "Bei uns in Dübendorf",
    digital: "Digital per Video",
  } satisfies Record<Treffpunkt, string>,
};

/* ------------------------------------------------------------------ */
/* Kantone und Fristen                                                 */
/* ------------------------------------------------------------------ */

/**
 * Deutschschweizer Kantone mit der üblichen Abgabefrist für Angestellte
 * (Steuererklärung 2025, Wortlaut der Kantone, Stand Oktober 2026).
 * null: Das Datum steht auf dem Formular (meist Ende März).
 */
export const KANTON_FRIST: Record<string, string | null> = {
  ZH: "31.\u00a0März",
  BE: "15.\u00a0März",
  LU: null,
  UR: "31.\u00a0März",
  SZ: "31.\u00a0März",
  OW: "30.\u00a0April",
  NW: "31.\u00a0März",
  GL: null,
  ZG: "30.\u00a0April",
  SO: "31.\u00a0März",
  BS: "31.\u00a0März",
  BL: "31.\u00a0März",
  SH: "31.\u00a0März",
  AR: null,
  AI: "30.\u00a0April",
  SG: null,
  GR: "31.\u00a0März",
  AG: "31.\u00a0März",
  TG: null,
};

/** Zweisprachige Kantone: Betreuung nach Absprache */
export const KANTONE_AUF_ANFRAGE = ["FR", "VS"];

export type Abdeckung = "ja" | "anfrage" | "nein";
export function abdeckung(kanton: string): Abdeckung {
  if (kanton in KANTON_FRIST) return "ja";
  return KANTONE_AUF_ANFRAGE.includes(kanton) ? "anfrage" : "nein";
}

/** Monat und Jahr in der Schweiz (Server laufen in UTC) */
function schweizerDatum(d: Date) {
  const teile = new Intl.DateTimeFormat("de-CH", {
    timeZone: "Europe/Zurich",
    year: "numeric",
    month: "numeric",
  }).formatToParts(d);
  const wert = (typ: string) => Number(teile.find((t) => t.type === typ)?.value);
  return { jahr: wert("year"), monat: wert("month") };
}

/**
 * Steuerjahr der laufenden Saison: bis Juni die Steuererklärung des
 * Vorjahres, ab Juli die des laufenden Jahres (Abgabe im Folgejahr).
 */
export function aktuellesSteuerjahr(d = new Date()) {
  const { jahr, monat } = schweizerDatum(d);
  return monat <= 6 ? jahr - 1 : jahr;
}

/** Übliche Abgabefrist als Text, z. B. «31. März 2027» */
export function fristText(kanton: string, steuerjahr: number) {
  const datum = KANTON_FRIST[kanton];
  return datum ? `${datum} ${steuerjahr + 1}` : `meist Ende\u00a0März ${steuerjahr + 1}`;
}

/* ------------------------------------------------------------------ */
/* Preis                                                               */
/* ------------------------------------------------------------------ */

export type Profil = {
  situation: Situation;
  haushalt: Haushalt;
  kinder: number;
  einkommen: Einkommen;
  abzuege: AbzugId[];
  liegenschaften: number;
};

export function preisFuer(p: Pick<Profil, "situation" | "haushalt" | "kinder" | "liegenschaften">) {
  if (p.situation === "selbstaendig")
    return { betrag: null, kategorie: "Selbständige", zuschlag: 0 };
  const familie = p.haushalt === "verheiratet" || p.kinder > 0;
  const basis = familie
    ? PREISE.familie
    : p.situation === "ausbildung"
      ? PREISE.ausbildung
      : PREISE.einzelperson;
  const kategorie = familie
    ? p.haushalt === "verheiratet"
      ? p.kinder > 0
        ? "Familie"
        : "Ehepaar"
      : "Mit Kindern"
    : p.situation === "ausbildung"
      ? "In Ausbildung"
      : "Einzelperson";
  const zuschlag = p.liegenschaften * PREISE.liegenschaft;
  return { betrag: basis + zuschlag, basis, kategorie, zuschlag };
}

/* ------------------------------------------------------------------ */
/* Abzüge                                                              */
/* ------------------------------------------------------------------ */

const chf = (n: number) => `CHF ${new Intl.NumberFormat("de-CH").format(n).replace(/’/g, "'")}`;

export type Abzug = {
  id: string;
  titel: string;
  text: string;
  unterlagen: string[];
};

/** Auswählbare Abzüge im Check (Reihenfolge = Anzeige) */
export const ABZUG_OPTIONEN: {
  id: AbzugId;
  titel: string;
  nur?: Situation[];
  nurMitKindern?: boolean;
}[] = [
  { id: "arbeitsweg", titel: "Arbeitsweg mit ÖV, Velo oder Auto", nur: ["angestellt", "ausbildung"] },
  { id: "verpflegung", titel: "Auswärts essen (ohne Kantine)", nur: ["angestellt", "ausbildung"] },
  { id: "weiterbildung", titel: "Weiterbildung oder Studium bezahlt", nur: ["angestellt", "ausbildung", "selbstaendig"] },
  { id: "saeule3a", titel: "In die Säule 3a einbezahlt" },
  { id: "pkEinkauf", titel: "In die Pensionskasse eingekauft", nur: ["angestellt", "selbstaendig"] },
  { id: "kinderbetreuung", titel: "Kita, Hort oder Tageseltern", nurMitKindern: true },
  { id: "krankheit", titel: "Hohe Krankheits- oder Zahnarztkosten" },
  { id: "spenden", titel: "Spenden an gemeinnützige Organisationen" },
  { id: "liegenschaft", titel: "Wohneigentum oder Liegenschaft" },
  { id: "wertschriften", titel: "Wertschriften oder Depot" },
  { id: "unterhalt", titel: "Alimente bezahlt" },
  { id: "schuldzinsen", titel: "Hypothek oder Kredit" },
];

export function abzugOptionenFuer(situation: Situation, kinder: number) {
  return ABZUG_OPTIONEN.filter(
    (o) => (!o.nur || o.nur.includes(situation)) && (!o.nurMitKindern || kinder > 0),
  );
}

function abzugDetails(id: AbzugId, steuerjahr: number): Abzug {
  const { max: max3a, noPK } = limitsFuer(steuerjahr);
  const d: Record<AbzugId, Omit<Abzug, "id">> = {
    arbeitsweg: {
      titel: "Arbeitsweg",
      text: `ÖV-Abo voll, Auto CHF 0.75 pro km, Velo CHF 700. Zusammen bis ${chf(3300)} beim Bund, in vielen Kantonen mehr.`,
      unterlagen: ["Rechnung für das ÖV-Abo oder Arbeitsweg in Kilometern"],
    },
    verpflegung: {
      titel: "Auswärtige Verpflegung",
      text: `CHF 15 pro Arbeitstag, bis ${chf(3200)} im Jahr. Mit Kantine oder Verbilligung durch den Arbeitgeber die Hälfte.`,
      unterlagen: [],
    },
    weiterbildung: {
      titel: "Weiterbildung und Studium",
      text: `Berufsorientierte Aus- und Weiterbildung nach der Lehre oder Matura: bis ${chf(13000)} im Jahr.`,
      unterlagen: ["Rechnungen für Kurse, Studiengebühren und Material"],
    },
    saeule3a: {
      titel: "Säule 3a",
      text: `Einzahlungen bis ${chf(max3a)} mit Pensionskasse voll abziehbar. Ohne Pensionskasse bis 20 % des Erwerbseinkommens, höchstens ${chf(noPK)}.`,
      unterlagen: ["3a-Bescheinigung der Bank oder Versicherung"],
    },
    pkEinkauf: {
      titel: "Einkauf in die Pensionskasse",
      text: "Freiwillige Einkäufe sind voll abziehbar. Drei Jahre lang dürfen danach keine Kapitalbezüge erfolgen.",
      unterlagen: ["Einkaufsbestätigung der Pensionskasse"],
    },
    kinderbetreuung: {
      titel: "Kinderbetreuung",
      text: `Kita, Hort und Tageseltern: bis ${chf(25800)} pro Kind unter 14 Jahren beim Bund.`,
      unterlagen: ["Rechnungen der Kita, des Horts oder der Tageseltern"],
    },
    krankheit: {
      titel: "Krankheits- und Zahnarztkosten",
      text: "Selbst bezahlte Kosten wie Franchise, Selbstbehalt, Zahnarzt oder Brille, soweit sie 5 % des Nettoeinkommens übersteigen.",
      unterlagen: ["Leistungsabrechnungen der Krankenkasse", "Rechnungen für Zahnarzt, Brille und Therapien"],
    },
    spenden: {
      titel: "Spenden",
      text: "Spenden an gemeinnützige Organisationen ab CHF 100, bis 20 % des Nettoeinkommens.",
      unterlagen: ["Spendenbestätigungen"],
    },
    liegenschaft: {
      titel: "Liegenschaft",
      text: "Unterhalt effektiv oder pauschal (10 % bzw. 20 % des Eigenmietwerts) und Hypothekarzinsen. Der Eigenmietwert fällt erst ab 2029 weg.",
      unterlagen: [
        "Hypothekarzinsausweis",
        "Rechnungen für Unterhalt und Renovationen",
        "Letzte Veranlagung mit Eigenmietwert",
      ],
    },
    wertschriften: {
      titel: "Wertschriften",
      text: "Die Verrechnungssteuer von 35 % auf Dividenden und Zinsen holen wir zurück, Depotgebühren werden abgezogen.",
      unterlagen: ["Steuerauszug der Bank für alle Konten und Depots"],
    },
    unterhalt: {
      titel: "Alimente",
      text: "Unterhaltsbeiträge an den früheren Partner und für minderjährige Kinder sind voll abziehbar.",
      unterlagen: ["Zahlungsbelege der Alimente", "Scheidungsurteil oder Unterhaltsvereinbarung"],
    },
    schuldzinsen: {
      titel: "Schuldzinsen",
      text: `Zinsen für Hypotheken und Kredite: abziehbar bis zur Höhe des Vermögensertrags plus ${chf(50000)}.`,
      unterlagen: ["Zinsausweise für Hypotheken und Kredite"],
    },
  };
  return { id, ...d[id] };
}

/** Abzüge, die je nach Profil automatisch dazugehören */
function automatischeAbzuege(p: Profil): Abzug[] {
  const liste: Abzug[] = [];
  if (p.situation === "angestellt")
    liste.push({
      id: "berufskosten",
      titel: "Übrige Berufskosten",
      text: `Pauschal 3 % des Nettolohns, mindestens ${chf(2000)}, höchstens ${chf(4000)}. Ohne Belege.`,
      unterlagen: [],
    });
  const verheiratet = p.haushalt === "verheiratet";
  liste.push({
    id: "versicherungen",
    titel: "Versicherungsprämien",
    text: `Krankenkasse und weitere Prämien bis ${chf(verheiratet ? 3700 : 1800)}${
      p.kinder > 0 ? ` plus ${chf(700)} pro Kind` : ""
    } beim Bund.`,
    unterlagen: ["Prämienübersicht der Krankenkasse"],
  });
  if (verheiratet)
    liste.push({
      id: "ehepaar",
      titel: "Ehepaar",
      text: `Verheiratetenabzug ${chf(2800)}. Arbeiten beide, kommt der Zweiverdienerabzug von ${chf(8600)} bis ${chf(14100)} dazu.`,
      unterlagen: [],
    });
  if (p.kinder > 0)
    liste.push({
      id: "kinder",
      titel: p.kinder === 1 ? "Kind" : "Kinder",
      text: `Kinderabzug ${chf(6800)} pro Kind, dazu ${chf(263)} pro Kind direkt von der Bundessteuer.`,
      unterlagen: ["Ausbildungsbestätigung für Kinder ab 18 in Ausbildung"],
    });
  return liste;
}

/** Grundunterlagen je nach Situation */
function grundUnterlagen(p: Profil) {
  const liste = ["Steuererklärung oder Zugangscode des Steueramts", "Letzte Steuerveranlagung"];
  if (p.situation === "angestellt" || p.situation === "ausbildung")
    liste.push(p.haushalt === "verheiratet" ? "Lohnausweise von euch beiden" : "Lohnausweis");
  if (p.situation === "pensioniert") liste.push("Rentenbescheinigungen von AHV und Pensionskasse");
  if (p.situation === "selbstaendig") liste.push("Jahresabschluss oder Buchhaltung", "AHV-Beitragsverfügung");
  liste.push("Kontoauszüge mit Saldo per 31.\u00a0Dezember");
  return liste;
}

/* ------------------------------------------------------------------ */
/* Steuerwirkung (grobe Schätzung)                                     */
/* ------------------------------------------------------------------ */

/**
 * Grobe Spanne des Grenzsteuersatzes (Bund, Kanton und Gemeinde zusammen)
 * nach Bruttoeinkommen. Deutschschweiz, je nach Kanton und Gemeinde tiefer
 * (z. B. Zug) oder höher (z. B. Bern). Nur zur Einordnung.
 */
const GRENZSTEUER: Record<"allein" | "paar", Record<Einkommen, [number, number]>> = {
  allein: {
    bis50: [0.1, 0.17],
    bis80: [0.17, 0.25],
    bis120: [0.22, 0.3],
    bis180: [0.27, 0.35],
    ueber180: [0.32, 0.4],
  },
  paar: {
    bis50: [0.05, 0.12],
    bis80: [0.1, 0.18],
    bis120: [0.15, 0.24],
    bis180: [0.2, 0.3],
    ueber180: [0.27, 0.37],
  },
};

const auf = (n: number, schritt: number) => Math.round(n / schritt) * schritt;

/* ------------------------------------------------------------------ */
/* Auswertung                                                          */
/* ------------------------------------------------------------------ */

export function steuerCheck(p: Profil, kanton: string, steuerjahr: number) {
  const satz = GRENZSTEUER[p.haushalt === "verheiratet" ? "paar" : "allein"][p.einkommen];
  const erlaubt = new Set(abzugOptionenFuer(p.situation, p.kinder).map((o) => o.id));
  const gewaehlt = p.abzuege.filter((a) => erlaubt.has(a)).map((a) => abzugDetails(a, steuerjahr));
  const abzuege = [...automatischeAbzuege(p), ...gewaehlt];
  const unterlagen = [
    ...new Set([...grundUnterlagen(p), ...abzuege.flatMap((a) => a.unterlagen)]),
  ];
  const max3a = limitsFuer(steuerjahr).max;
  return {
    preis: preisFuer(p),
    abzuege,
    unterlagen,
    /** Steuerwirkung pro CHF 1'000 Abzug */
    proTausend: [auf(1000 * satz[0], 10), auf(1000 * satz[1], 10)] as [number, number],
    /** Beispiel volle Säule 3a */
    beispiel3a: {
      betrag: max3a,
      spanne: [auf(max3a * satz[0], 50), auf(max3a * satz[1], 50)] as [number, number],
    },
    frist: fristText(kanton, steuerjahr),
    abdeckung: abdeckung(kanton),
  };
}
