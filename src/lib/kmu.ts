/**
 * KMU-Check und Inhalte der KMU-Seite: alle Leistungen und Branchen der
 * bisherigen KMU-Seite (finsion.ch/firmenversicherungen.html), dazu
 * Pflichten für Arbeitgeber und eine Ampel pro Versicherung.
 * Allgemeine Regeln, keine Tarife; die Beratung im Einzelfall erfolgt bei
 * der Erstanalyse.
 */
import { limitsFuer } from "@/lib/saeule3a";

export type Phase = "gruendung" | "startup" | "etabliert";
export type Rechtsform = "einzelfirma" | "gmbh" | "ag" | "andere";
export type Groesse = "keine" | "klein" | "mittel" | "gross";
export type Branche = "bau" | "detailhandel" | "gastro" | "it" | "beratung" | "gesundheit" | "bildung" | "produktion" | "andere";
export type Thema = "betrieb" | "bvg" | "absicherung" | "analyse" | "startup" | "gruendung";
export type PoliceId =
  | "haftpflicht"
  | "sach"
  | "unterbruch"
  | "it"
  | "cyber"
  | "transport"
  | "rechtsschutz"
  | "bvg"
  | "uvg"
  | "uvgz"
  | "ktg"
  | "keyperson"
  | "unsicher";
export type Treffpunkt = "betrieb" | "buero" | "digital";
export type Status = "luecke" | "einplanen" | "pruefen" | "ok" | "optional";
export type Stufe = "pflicht" | "empfohlen" | "optional";

/**
 * BVG-Grenzbeträge pro Jahr (Bundesrat, an die AHV-Renten gekoppelt):
 * Eintrittsschwelle und Koordinationsabzug.
 */
export const BVG_GRENZEN: Record<number, { eintritt: number; koordination: number }> = {
  2026: { eintritt: 22_680, koordination: 26_460 },
  2027: { eintritt: 23_040, koordination: 26_880 },
};
export function bvgFuer(jahr: number) {
  const bekannte = Object.keys(BVG_GRENZEN).map(Number);
  const j = Math.max(...bekannte.filter((x) => x <= jahr), Math.min(...bekannte));
  return { jahr: j, ...BVG_GRENZEN[j] };
}

export const LABELS = {
  phase: {
    gruendung: "Gründung geplant",
    startup: "Start-up",
    etabliert: "Etabliertes KMU",
  } satisfies Record<Phase, string>,
  rechtsform: {
    einzelfirma: "Einzelfirma",
    gmbh: "GmbH",
    ag: "AG",
    andere: "Andere oder offen",
  } satisfies Record<Rechtsform, string>,
  groesse: {
    keine: "Keine",
    klein: "1 bis 9",
    mittel: "10 bis 49",
    gross: "50 und mehr",
  } satisfies Record<Groesse, string>,
  treffpunkt: {
    betrieb: "Bei dir im Betrieb",
    buero: "Bei uns in Dübendorf",
    digital: "Digital per Video",
  } satisfies Record<Treffpunkt, string>,
  status: {
    luecke: "Lücke",
    einplanen: "Einplanen",
    pruefen: "Prüfen",
    ok: "Vorhanden",
    optional: "Optional",
  } satisfies Record<Status, string>,
};

/* ------------------------------------------------------------------ */
/* Leistungen und Branchen (alle Punkte der bisherigen KMU-Seite)      */
/* ------------------------------------------------------------------ */
export const LEISTUNGEN: { id: Thema; titel: string; text: string; punkte: string[]; kostenpflichtig?: boolean }[] = [
  {
    id: "betrieb",
    titel: "Betriebsversicherungen",
    text: "Wir schützen dein Unternehmen vor den wichtigsten Risiken und analysieren deinen Bedarf.",
    punkte: [
      "Betriebshaftpflicht, Grund- und erweiterte Deckung",
      "Geschäftsgebäude und Inhalt",
      "Betriebsunterbrechung",
      "Elektronik und IT",
      "Cyber-Versicherung bei Datenschutzfällen und Hackerangriffen",
      "Transportversicherung",
      "Rechtsschutz für Unternehmen",
    ],
  },
  {
    id: "bvg",
    titel: "BVG und Personalvorsorge",
    text: "Wir vergleichen über 50 Pensionskassen und optimieren die Kosten für dich und deine Mitarbeitenden.",
    punkte: [
      "BVG-Offertenvergleich mit über 50 Pensionskassen",
      "Kostenoptimierung bei gleichen Leistungen",
      "Überobligatorische Lösungen",
      "Kaderlösungen und 1e-Pläne",
      "Unfallversicherung UVG",
      "UVG-Zusatzversicherung",
      "Krankentaggeld KTG",
    ],
  },
  {
    id: "absicherung",
    titel: "Geschäftsabsicherung",
    text: "Damit dein Unternehmen weiterläuft, wenn der Inhaber oder eine Schlüsselperson ausfällt.",
    punkte: [
      "Key-Person-Versicherung",
      "Risikolebensversicherung für Inhaber",
      "Erwerbsausfallversicherung",
      "Gesellschafter-Versicherungen",
    ],
  },
  {
    id: "analyse",
    titel: "Risikoanalyse und Beratung",
    text: "Wir analysieren deine Risiken systematisch und entwickeln mit dir eine klare Strategie.",
    punkte: [
      "Umfassende Risikoanalyse",
      "Deckungslücken erkennen",
      "Versicherungen optimieren, Überversicherung vermeiden",
      "Jährliche Reviews und Anpassungen",
      "Compliance und gesetzliche Anforderungen",
    ],
  },
  {
    id: "startup",
    titel: "Start-up-Pakete",
    text: "Der richtige Schutz ab dem ersten Tag, der mit deinem Unternehmen mitwächst.",
    punkte: [
      "Pflichtversicherungen ab Gründung",
      "Flexible Anpassung beim Wachstum",
      "BVG-Lösung ab dem ersten Mitarbeitenden",
      "Günstiger Basisschutz",
      "Online-Administration",
      "Spezialkonditionen für Start-ups",
    ],
  },
  {
    id: "gruendung",
    titel: "Firmengründung",
    text: "Wir begleiten dich von der Idee bis zur eingetragenen Firma.",
    punkte: [
      "Beratung zur Rechtsform: GmbH, AG oder Einzelfirma",
      "Unterstützung beim Businessplan",
      "Finanzplanung und Kapitalbedarf",
      "Kontakte zu Notaren und Behörden",
      "Bankgespräche und Finanzierung",
      "Steuerliche Erstberatung",
    ],
    kostenpflichtig: true,
  },
];

export const BRANCHEN: Record<Exclude<Branche, "andere">, { titel: string; punkte: string[] }> = {
  bau: { titel: "Bau und Handwerk", punkte: ["Bauherrenhaftpflicht", "Montageversicherung", "Werkzeug- und Maschinenversicherung"] },
  detailhandel: { titel: "Detailhandel", punkte: ["Warenversicherung", "Kassenversicherung", "Betriebsunterbrechung"] },
  gastro: { titel: "Gastronomie", punkte: ["Gastronomie-Haftpflicht", "Betriebsunterbrechung bei versichertem Ereignis", "Lebensmittelversicherung"] },
  it: { titel: "IT und Technologie", punkte: ["Cyber-Versicherung", "IT-Haftpflicht", "Datenverlust und Systemausfall"] },
  beratung: { titel: "Beratung und Dienstleistungen", punkte: ["Berufshaftpflicht", "Vermögensschaden-Haftpflicht", "Rechtsschutzversicherung"] },
  gesundheit: { titel: "Gesundheitswesen", punkte: ["Medizinische Berufshaftpflicht", "Erweiterte Haftungsabsicherung", "Datenschutz und Compliance"] },
  bildung: { titel: "Bildung und Training", punkte: ["Schul-Haftpflicht", "Unfallversicherung für Teilnehmende", "Vermögensschaden-Haftpflicht"] },
  produktion: { titel: "Produktion und Industrie", punkte: ["Produktionsmaschinen-Versicherung", "Betriebsunterbrechung", "Umwelthaftpflicht"] },
};
export const brancheTitel = (b: Branche) => (b === "andere" ? "Andere Branche" : BRANCHEN[b].titel);

export const POLICE_OPTIONEN: { id: PoliceId; titel: string }[] = [
  { id: "haftpflicht", titel: "Betriebs- oder Berufshaftpflicht" },
  { id: "sach", titel: "Geschäftsinhalt oder Gebäude" },
  { id: "unterbruch", titel: "Betriebsunterbrechung" },
  { id: "it", titel: "Elektronik und IT" },
  { id: "cyber", titel: "Cyber-Versicherung" },
  { id: "transport", titel: "Transportversicherung" },
  { id: "rechtsschutz", titel: "Rechtsschutz" },
  { id: "bvg", titel: "Pensionskasse (BVG)" },
  { id: "uvg", titel: "Unfallversicherung (UVG)" },
  { id: "uvgz", titel: "UVG-Zusatzversicherung" },
  { id: "ktg", titel: "Krankentaggeld (KTG)" },
  { id: "keyperson", titel: "Key-Person oder Inhaber-Absicherung" },
  { id: "unsicher", titel: "Weiss nicht genau" },
];

/* ------------------------------------------------------------------ */
/* Check                                                               */
/* ------------------------------------------------------------------ */
export type Profil = {
  phase: Phase;
  rechtsform: Rechtsform;
  groesse: Groesse;
  branche: Branche;
  policen: PoliceId[];
};

export type Punkt = { id: string; titel: string; status: Status; stufe: Stufe; text: string };

const REIHENFOLGE: Status[] = ["luecke", "einplanen", "pruefen", "ok", "optional"];
const STUFEN: Stufe[] = ["pflicht", "empfohlen", "optional"];
const fmt = (n: number) => new Intl.NumberFormat("de-CH").format(n).replace(/’/g, "'");
const chf = (n: number) => `CHF ${fmt(n)}`;

export function kmuCheck(p: Profil, jahr: number) {
  const gruendung = p.phase === "gruendung";
  const hat = (x: PoliceId) => p.policen.includes(x);
  // Auch der Geschäftsführer einer GmbH oder AG ist bei ihr angestellt
  const kapitalgesellschaft = p.rechtsform === "gmbh" || p.rechtsform === "ag";
  const angestellt = p.groesse !== "keine" || kapitalgesellschaft;
  const nurInhaber = p.groesse === "keine";
  const b = p.branche;
  const bvg = bvgFuer(jahr);
  const punkte: Punkt[] = [];

  // «Weiss nicht genau»: nicht angekreuzte Versicherungen sind offen, nicht sicher eine Lücke
  const unsicher = p.policen.includes("unsicher");
  const status = (vorhanden: boolean, stufe: Stufe): Status =>
    vorhanden ? "ok" : stufe === "optional" ? "optional" : gruendung ? "einplanen" : unsicher ? "pruefen" : "luecke";
  const add = (id: string, titel: string, stufe: Stufe, vorhanden: boolean, text: string, statusFix?: Status) =>
    punkte.push({ id, titel, stufe, status: statusFix ?? status(vorhanden, stufe), text });

  // Sozialversicherungen bei der Gründung
  if (gruendung)
    add(
      "ahv",
      "AHV, IV, EO, ALV und Familienzulagen",
      "pflicht",
      false,
      "Unternehmen und Mitarbeitende bei der AHV-Ausgleichskasse anmelden. Wir zeigen dir, was es dafür braucht.",
    );

  // Unfall
  if (angestellt)
    add(
      "uvg",
      "Unfallversicherung UVG",
      "pflicht",
      hat("uvg"),
      `Pflicht für alle Angestellten, ab 8 Stunden pro Woche auch für Freizeitunfälle.${
        kapitalgesellschaft && nurInhaber ? " Auch als Geschäftsführer deiner GmbH oder AG bist du dort angestellt." : ""
      }`,
    );
  else
    add(
      "uvg",
      "Unfallversicherung für dich",
      "empfohlen",
      hat("uvg"),
      "Als Inhaber einer Einzelfirma bist du nicht automatisch gegen Unfall versichert. Wir prüfen eine freiwillige UVG oder die Deckung über die Krankenkasse.",
      hat("uvg") ? "ok" : "pruefen",
    );

  // Pensionskasse
  if (angestellt)
    add(
      "bvg",
      "Pensionskasse BVG",
      "pflicht",
      hat("bvg"),
      hat("bvg")
        ? "Wir vergleichen Kosten und Leistungen mit über 50 Pensionskassen, bei gleichen Leistungen oft günstiger."
        : `Pflicht für Mitarbeitende ab einem Jahreslohn über ${chf(bvg.eintritt)} (${bvg.jahr}). Wir vergleichen über 50 Pensionskassen.`,
    );
  else
    add(
      "bvg",
      "Vorsorge für dich",
      "optional",
      hat("bvg"),
      `Als Selbständiger ohne Angestellte freiwillig. Alternative: die grosse Säule 3a mit bis zu 20 % des Erwerbseinkommens, höchstens ${chf(limitsFuer(jahr).noPK)} pro Jahr.`,
    );

  // Krankentaggeld
  if (angestellt) {
    const gav = b === "gastro" ? "pflicht" : "empfohlen";
    add(
      "ktg",
      "Krankentaggeld KTG",
      gav,
      hat("ktg"),
      b === "gastro"
        ? "Im Gastgewerbe schreibt der Gesamtarbeitsvertrag eine Krankentaggeldversicherung vor."
        : `Nicht gesetzlich vorgeschrieben, aber bei Krankheit musst du den Lohn weiterzahlen. Die KTG übernimmt meist 80 % des Lohns während bis zu 730 Tagen.${
            b === "bau" ? " Viele Gesamtarbeitsverträge im Bau schreiben sie vor." : ""
          }`,
    );
  } else
    add(
      "ktg",
      "Erwerbsausfall bei Krankheit",
      "empfohlen",
      hat("ktg"),
      "Sichert dein eigenes Einkommen, wenn du krank wirst und nicht arbeiten kannst.",
    );

  // UVG-Zusatz
  if (angestellt)
    add(
      "uvgz",
      "UVG-Zusatzversicherung",
      "optional",
      hat("uvgz"),
      "Ergänzt die UVG, zum Beispiel für höhere Löhne, private Spitalabteilung oder Kader.",
    );

  // Haftpflicht
  const beruf = b === "beratung" || b === "gesundheit" || b === "bildung";
  add(
    "haftpflicht",
    beruf ? "Berufshaftpflicht" : "Betriebshaftpflicht",
    b === "gesundheit" ? "pflicht" : "empfohlen",
    hat("haftpflicht"),
    b === "gesundheit"
      ? "Für Gesundheitsberufe in eigener fachlicher Verantwortung gesetzlich vorgeschrieben. Wir prüfen, ob die Deckung reicht."
      : `Deckt Schäden, die dein Unternehmen Dritten zufügt. Wir empfehlen eine Deckung von mindestens CHF 1 bis 5 Mio.${
          b === "beratung" ? " Bei Beratung zusätzlich die Vermögensschaden-Haftpflicht." : ""
        }`,
  );

  // Sachversicherung
  add(
    "sach",
    "Geschäftsinhalt und Gebäude",
    "empfohlen",
    hat("sach"),
    "Schützt Einrichtung, Waren und Geräte bei Feuer, Wasser, Einbruch und Elementarschäden.",
  );

  // Betriebsunterbrechung
  const unterbruchWichtig = ["detailhandel", "gastro", "produktion", "bau"].includes(b);
  if (unterbruchWichtig || hat("unterbruch"))
    add(
      "unterbruch",
      "Betriebsunterbrechung",
      unterbruchWichtig ? "empfohlen" : "optional",
      hat("unterbruch"),
      "Ersetzt Umsatzausfall und laufende Kosten, wenn dein Betrieb nach einem Schaden stillsteht.",
    );

  // Cyber
  const cyberWichtig = ["it", "beratung", "gesundheit", "detailhandel"].includes(b);
  add(
    "cyber",
    "Cyber-Versicherung",
    cyberWichtig ? "empfohlen" : "optional",
    hat("cyber"),
    `Hilft bei Hackerangriffen und Datenverlust, inklusive Kosten für Datenschutzfälle.${
      b === "gesundheit" ? " Bei Patientendaten besonders wichtig." : ""
    }`,
  );

  // Elektronik und IT
  if (b === "it" || hat("it"))
    add("it", "Elektronik und IT", b === "it" ? "empfohlen" : "optional", hat("it"), "Deckt Schäden an Geräten, Servern und Software, auch bei Bedienungsfehlern.");

  // Transport
  if (b === "detailhandel" || b === "produktion" || hat("transport"))
    add("transport", "Transportversicherung", "optional", hat("transport"), "Schützt Waren unterwegs, auf eigenen Fahrten oder beim Versand.");

  // Rechtsschutz
  add(
    "rechtsschutz",
    "Rechtsschutz für Unternehmen",
    b === "beratung" ? "empfohlen" : "optional",
    hat("rechtsschutz"),
    "Hilft bei Streit mit Kunden, Lieferanten, Mitarbeitenden oder Behörden.",
  );

  // Geschäftsabsicherung
  add(
    "keyperson",
    "Absicherung von Inhaber und Schlüsselpersonen",
    p.groesse === "klein" || p.groesse === "mittel" || kapitalgesellschaft ? "empfohlen" : "optional",
    hat("keyperson"),
    `Damit dein Unternehmen weiterläuft, wenn du oder eine Schlüsselperson ausfällt.${
      kapitalgesellschaft ? " Bei mehreren Gesellschaftern sichern Gesellschafter-Versicherungen die Nachfolge." : ""
    }`,
  );

  punkte.sort(
    (x, y) =>
      REIHENFOLGE.indexOf(x.status) - REIHENFOLGE.indexOf(y.status) || STUFEN.indexOf(x.stufe) - STUFEN.indexOf(y.stufe),
  );
  const zaehle = (...s: Status[]) => punkte.filter((x) => s.includes(x.status)).length;
  return {
    punkte,
    offen: zaehle("luecke", "einplanen"),
    pruefen: zaehle("pruefen"),
    ok: zaehle("ok"),
    pflicht: punkte.filter((x) => x.stufe === "pflicht").length,
    angestellt,
    bvg,
    branche: b === "andere" ? null : BRANCHEN[b],
    unsicher,
  };
}
