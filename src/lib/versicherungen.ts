/**
 * Versicherungs-Check für Privatpersonen: Ampel pro Versicherung (Lücke,
 * vielleicht doppelt, prüfen, gut abgedeckt, optional) und Richtwert für die
 * Hausratsumme. Allgemeine Regeln, keine Tarife; die Beratung im Einzelfall
 * erfolgt beim Policen-Check.
 */

export type Wohnform = "miete" | "stockwerk" | "haus";
export type Einrichtung = "einfach" | "normal" | "gehoben";
export type Treffpunkt = "zuhause" | "buero" | "digital";
export type BesonderesId =
  | "auto"
  | "autoNeu"
  | "motorrad"
  | "ebikeSchnell"
  | "velo"
  | "hund"
  | "katze"
  | "reisen"
  | "wertsachen";
export type PoliceId =
  | "hausrat"
  | "haftpflicht"
  | "motorfahrzeug"
  | "kasko"
  | "rechtsschutzPrivat"
  | "rechtsschutzVerkehr"
  | "reise"
  | "kreditkarte"
  | "gebaeude"
  | "tier"
  | "unsicher";

export type Status = "luecke" | "doppelt" | "pruefen" | "ok" | "optional";
export type Stufe = "pflicht" | "empfohlen" | "optional";

export const LABELS = {
  wohnform: {
    miete: "Miete",
    stockwerk: "Eigentumswohnung",
    haus: "Eigenes Haus",
  } satisfies Record<Wohnform, string>,
  einrichtung: {
    einfach: "Einfach",
    normal: "Normal",
    gehoben: "Gehoben",
  } satisfies Record<Einrichtung, string>,
  treffpunkt: {
    zuhause: "Bei dir zu Hause",
    buero: "Bei uns in Dübendorf",
    digital: "Digital per Video",
  } satisfies Record<Treffpunkt, string>,
  status: {
    luecke: "Lücke",
    doppelt: "Vielleicht doppelt",
    pruefen: "Prüfen",
    ok: "Gut abgedeckt",
    optional: "Optional",
  } satisfies Record<Status, string>,
  stufe: {
    pflicht: "Pflicht",
    empfohlen: "Empfohlen",
    optional: "Freiwillig",
  } satisfies Record<Stufe, string>,
};

export const BESONDERES_OPTIONEN: { id: BesonderesId; titel: string }[] = [
  { id: "auto", titel: "Auto" },
  { id: "autoNeu", titel: "Auto ist neu oder geleast" },
  { id: "motorrad", titel: "Motorrad oder Roller" },
  { id: "ebikeSchnell", titel: "Schnelles E-Bike (bis 45 km/h)" },
  { id: "velo", titel: "Velo oder langsames E-Bike" },
  { id: "hund", titel: "Hund" },
  { id: "katze", titel: "Katze oder anderes Haustier" },
  { id: "reisen", titel: "Mehrmals pro Jahr auf Reisen" },
  { id: "wertsachen", titel: "Wertsachen wie Schmuck, Uhren, Kunst" },
];

export const POLICE_OPTIONEN: { id: PoliceId; titel: string }[] = [
  { id: "hausrat", titel: "Hausrat" },
  { id: "haftpflicht", titel: "Privathaftpflicht" },
  { id: "motorfahrzeug", titel: "Motorfahrzeug-Haftpflicht" },
  { id: "kasko", titel: "Teil- oder Vollkasko" },
  { id: "rechtsschutzPrivat", titel: "Privatrechtsschutz" },
  { id: "rechtsschutzVerkehr", titel: "Verkehrsrechtsschutz" },
  { id: "reise", titel: "Reise- oder Annullationsversicherung" },
  { id: "kreditkarte", titel: "Kreditkarte mit Reiseschutz" },
  { id: "gebaeude", titel: "Gebäudeversicherung" },
  { id: "tier", titel: "Tierversicherung (Tierarztkosten)" },
  { id: "unsicher", titel: "Weiss nicht genau" },
];

/* ------------------------------------------------------------------ */
/* Kantone                                                             */
/* ------------------------------------------------------------------ */

/**
 * Gebäudeversicherung: In 19 Kantonen obligatorisch bei der kantonalen
 * Gebäudeversicherung. Ohne kantonale Anstalt («GUSTAVO»): in Uri, Schwyz und
 * Obwalden obligatorisch bei einer Privatversicherung, in Genf, Tessin,
 * Appenzell Innerrhoden (ausser Bezirk Oberegg) und Wallis freiwillig.
 * Quellen: Comparis, Beobachter, AXA (GUSTAVO-Kantone).
 */
const GEBAEUDE_PRIVAT_PFLICHT = ["UR", "SZ", "OW"];
const GEBAEUDE_FREIWILLIG = ["GE", "TI", "AI", "VS"];
/** Feuer- und Elementarschäden am Hausrat obligatorisch */
const HAUSRAT_FEUER_PFLICHT = ["NW", "VD", "FR", "JU"];

function gebaeudeRegel(kanton: string): { stufe: Stufe; text: string } {
  if (GEBAEUDE_FREIWILLIG.includes(kanton))
    return {
      stufe: "empfohlen",
      text: `In deinem Kanton freiwillig${kanton === "AI" ? " (im Bezirk Oberegg obligatorisch)" : ""}, aber dringend empfohlen. Für eine Hypothek verlangt die Bank sie in der Regel.`,
    };
  if (GEBAEUDE_PRIVAT_PFLICHT.includes(kanton))
    return {
      stufe: "pflicht",
      text: "In deinem Kanton obligatorisch, abgeschlossen bei einer Versicherung deiner Wahl.",
    };
  return {
    stufe: "pflicht",
    text: "In deinem Kanton obligatorisch bei der kantonalen Gebäudeversicherung.",
  };
}

/* ------------------------------------------------------------------ */
/* Hausrat                                                             */
/* ------------------------------------------------------------------ */

const auf5000 = (n: number) => Math.round(n / 5000) * 5000;

/**
 * Grobe Faustformel für die Hausratsumme (Neuwert, kein Tarif): 1 Zimmer und
 * 1 Person mit normaler Einrichtung rund CHF 44'000 (Beispiel aus dem
 * «Kassensturz»), je weiteres Zimmer rund CHF 20'000, je weitere Person rund
 * CHF 10'000. Einfach × 0.75, gehoben × 1.5. Spanne ± 15 %.
 */
export function hausratRichtwert(zimmer: number, personen: number, einrichtung: Einrichtung) {
  const faktor = { einfach: 0.75, normal: 1, gehoben: 1.5 }[einrichtung];
  const wert = (44_000 + (zimmer - 1) * 20_000 + (personen - 1) * 10_000) * faktor;
  return { tief: auf5000(wert * 0.85), mitte: auf5000(wert), hoch: auf5000(wert * 1.15) };
}

/* ------------------------------------------------------------------ */
/* Check                                                               */
/* ------------------------------------------------------------------ */

export type Profil = {
  wohnform: Wohnform;
  zimmer: number;
  personen: number;
  einrichtung: Einrichtung;
  besonderes: BesonderesId[];
  policen: PoliceId[];
  /** Heutige Hausratsumme laut Police (optional) */
  hausratSumme: number | null;
};

export type Punkt = {
  id: string;
  titel: string;
  status: Status;
  stufe: Stufe;
  text: string;
};

const fmt = (n: number) => new Intl.NumberFormat("de-CH").format(n).replace(/’/g, "'");
const chf = (n: number) => `CHF ${fmt(n)}`;
const REIHENFOLGE: Status[] = ["luecke", "doppelt", "pruefen", "ok", "optional"];

export function versicherungsCheck(p: Profil, kanton: string) {
  const hat = (x: PoliceId) => p.policen.includes(x);
  const ist = (x: BesonderesId) => p.besonderes.includes(x);
  const fahrzeug = ist("auto") || ist("motorrad");
  const punkte: Punkt[] = [];

  // Privathaftpflicht
  {
    const zusatz = [
      ist("hund") ? "Für Hunde ist eine Haftpflicht in vielen Kantonen Pflicht, meist ist sie hier eingeschlossen." : "",
      ist("velo") ? "Sie gilt auch fürs Velo und das langsame E-Bike." : "",
    ]
      .filter(Boolean)
      .join(" ");
    punkte.push(
      hat("haftpflicht")
        ? {
            id: "haftpflicht",
            titel: "Privathaftpflicht",
            status: "ok",
            stufe: "empfohlen",
            text: `Deckt Schäden, die du anderen zufügst. Wir prüfen, ob die Deckungssumme reicht (empfohlen mindestens CHF 5 Mio.). ${zusatz}`.trim(),
          }
        : {
            id: "haftpflicht",
            titel: "Privathaftpflicht",
            status: "luecke",
            stufe: "empfohlen",
            text: `Eine der wichtigsten Versicherungen: Schäden an Dritten können sehr teuer werden.${
              p.wohnform === "miete" ? " Viele Vermieter verlangen sie." : ""
            } ${zusatz}`.trim(),
          },
    );
  }

  // Hausrat
  {
    const pflicht = HAUSRAT_FEUER_PFLICHT.includes(kanton);
    const r = hausratRichtwert(p.zimmer, p.personen, p.einrichtung);
    const unter = hat("hausrat") && p.hausratSumme !== null && p.hausratSumme < r.tief;
    punkte.push({
      id: "hausrat",
      titel: "Hausrat",
      status: hat("hausrat") ? (unter ? "pruefen" : "ok") : "luecke",
      stufe: pflicht ? "pflicht" : "empfohlen",
      text: hat("hausrat")
        ? unter
          ? `Deine Summe von ${chf(p.hausratSumme!)} liegt unter unserem Richtwert. Im Schadenfall kürzt die Versicherung dann anteilig.`
          : "Schützt deine Einrichtung bei Feuer, Wasser, Einbruch und Elementarschäden. Wir prüfen die Versicherungssumme."
        : `Schützt deine Einrichtung bei Feuer, Wasser, Einbruch und Elementarschäden.${
            pflicht ? " In deinem Kanton sind Feuer- und Elementarschäden am Hausrat obligatorisch versichert." : ""
          }`,
    });
  }

  // Motorfahrzeug
  if (fahrzeug)
    punkte.push({
      id: "motorfahrzeug",
      titel: "Motorfahrzeug-Haftpflicht",
      status: hat("motorfahrzeug") ? "ok" : "pruefen",
      stufe: "pflicht",
      text: hat("motorfahrzeug")
        ? "Gesetzlich vorgeschrieben. Wir vergleichen Prämie und Bonus mit anderen Anbietern."
        : "Für jedes Auto und Motorrad gesetzlich vorgeschrieben. Bring die Police zum Termin mit, wir vergleichen Prämie und Deckung.",
    });
  else if (hat("motorfahrzeug"))
    punkte.push({
      id: "motorfahrzeug",
      titel: "Motorfahrzeug-Haftpflicht",
      status: "pruefen",
      stufe: "optional",
      text: "Du hast kein Fahrzeug angegeben. Läuft die Police noch für ein altes Fahrzeug?",
    });

  // Kasko
  if (ist("auto"))
    punkte.push(
      hat("kasko")
        ? {
            id: "kasko",
            titel: "Teil- oder Vollkasko",
            status: "ok",
            stufe: ist("autoNeu") ? "empfohlen" : "optional",
            text: ist("autoNeu")
              ? "Für ein neues oder geleastes Auto sinnvoll, bei Leasing meist verlangt."
              : "Bei älteren Autos lohnt sich oft der Wechsel von Voll- auf Teilkasko. Wir rechnen es dir aus.",
          }
        : ist("autoNeu")
          ? {
              id: "kasko",
              titel: "Vollkasko",
              status: "luecke",
              stufe: "empfohlen",
              text: "Für ein neues oder geleastes Auto empfohlen, bei Leasing meist Pflicht. Sie deckt auch selbst verursachte Schäden am eigenen Auto.",
            }
          : {
              id: "kasko",
              titel: "Teilkasko",
              status: "optional",
              stufe: "optional",
              text: "Deckt Diebstahl, Glasbruch, Elementar- und Marderschäden. Bei vielen Autos lohnt sie sich.",
            },
    );
  else if (hat("kasko"))
    punkte.push({
      id: "kasko",
      titel: "Teil- oder Vollkasko",
      status: "doppelt",
      stufe: "optional",
      text: "Ohne Auto brauchst du keine Kasko. Bitte prüfen, ob sie noch läuft.",
    });

  // Schnelles E-Bike
  if (ist("ebikeSchnell"))
    punkte.push({
      id: "ebike",
      titel: "Schnelles E-Bike",
      status: "pruefen",
      stufe: "pflicht",
      text: "Braucht ein gelbes Kontrollschild mit Vignette, das ist die Haftpflicht. Die Privathaftpflicht reicht dafür nicht.",
    });

  // Gebäude
  if (p.wohnform === "miete") {
    if (hat("gebaeude"))
      punkte.push({
        id: "gebaeude",
        titel: "Gebäudeversicherung",
        status: "doppelt",
        stufe: "optional",
        text: "Als Mieterin oder Mieter brauchst du keine Gebäudeversicherung, das ist Sache des Eigentümers. Bitte prüfen.",
      });
  } else {
    const regel = gebaeudeRegel(kanton);
    const stockwerk = p.wohnform === "stockwerk";
    punkte.push({
      id: "gebaeude",
      titel: "Gebäudeversicherung",
      status: hat("gebaeude") ? "ok" : stockwerk ? "pruefen" : "luecke",
      stufe: regel.stufe,
      text: stockwerk
        ? `${regel.text} Bei Stockwerkeigentum läuft sie meist über die Gemeinschaft.`
        : `${regel.text} Für das Einfamilienhaus ist die Gebäudehaftpflicht oft in der Privathaftpflicht eingeschlossen.`,
    });
  }

  // Reise
  {
    const reise = hat("reise");
    const karte = hat("kreditkarte");
    if (reise && karte)
      punkte.push({
        id: "reise",
        titel: "Reiseversicherung",
        status: "doppelt",
        stufe: "optional",
        text: "Reiseversicherung und Kreditkarte mit Reiseschutz überschneiden sich oft. Wir prüfen, welche Deckung du wirklich brauchst.",
      });
    else if (ist("reisen") && !reise && !karte)
      punkte.push({
        id: "reise",
        titel: "Reiseversicherung",
        status: "luecke",
        stufe: "empfohlen",
        text: "Wer oft reist, sollte Annullationskosten und Hilfe im Ausland abgesichert haben.",
      });
    else if (karte && !reise)
      punkte.push({
        id: "reise",
        titel: "Reiseschutz der Kreditkarte",
        status: "pruefen",
        stufe: "optional",
        text: "Gilt oft nur, wenn die Reise mit der Karte bezahlt wurde. Wir prüfen die Bedingungen.",
      });
    else
      punkte.push({
        id: "reise",
        titel: "Reiseversicherung",
        status: reise ? "ok" : "optional",
        stufe: "optional",
        text: "Deckt Annullationskosten und Hilfe im Ausland.",
      });
  }

  // Rechtsschutz
  {
    const privat = hat("rechtsschutzPrivat");
    const verkehr = hat("rechtsschutzVerkehr");
    const mitVerkehr = fahrzeug || ist("ebikeSchnell");
    punkte.push({
      id: "rechtsschutz",
      titel: privat && verkehr ? "Privat- und Verkehrsrechtsschutz" : privat ? "Privatrechtsschutz" : verkehr ? "Verkehrsrechtsschutz" : "Rechtsschutz",
      status: privat || verkehr ? "ok" : "optional",
      stufe: "optional",
      text:
        privat && verkehr
          ? "Als Kombination oft günstiger als einzeln. Wir vergleichen."
          : privat
            ? `Hilft bei Streit mit Vermieter, Arbeitgeber oder Händler.${mitVerkehr ? " Verkehrsrechtsschutz kannst du günstig ergänzen." : ""}`
            : verkehr
              ? "Hilft nach einem Unfall im Verkehr. Privatrechtsschutz für Streit mit Vermieter oder Arbeitgeber kannst du ergänzen."
              : `Hilft bei Streit mit Vermieter, Arbeitgeber oder Händler${mitVerkehr ? " und nach einem Unfall im Verkehr" : ""}.`,
    });
  }

  // Tiere
  if (ist("hund") || ist("katze"))
    punkte.push({
      id: "tier",
      titel: "Tierversicherung",
      status: hat("tier") ? "ok" : "optional",
      stufe: "optional",
      text: "Übernimmt Tierarztkosten, die zum Beispiel bei einer Operation schnell hoch werden.",
    });
  else if (hat("tier"))
    punkte.push({
      id: "tier",
      titel: "Tierversicherung",
      status: "pruefen",
      stufe: "optional",
      text: "Du hast kein Tier angegeben. Läuft die Police noch?",
    });

  // Wertsachen
  if (ist("wertsachen"))
    punkte.push({
      id: "wertsachen",
      titel: "Wertsachen",
      status: "pruefen",
      stufe: "empfohlen",
      text: "Schmuck, Uhren, Kunst oder Instrumente sind im Hausrat oft nur begrenzt gedeckt. Eine Zusatzdeckung schützt sie auch unterwegs.",
    });

  punkte.sort((a, b) => REIHENFOLGE.indexOf(a.status) - REIHENFOLGE.indexOf(b.status));
  const zaehle = (s: Status) => punkte.filter((x) => x.status === s).length;
  const richtwert = hausratRichtwert(p.zimmer, p.personen, p.einrichtung);
  return {
    punkte,
    luecken: zaehle("luecke"),
    doppelt: zaehle("doppelt"),
    pruefen: zaehle("pruefen"),
    ok: zaehle("ok"),
    richtwert,
    /** Beispiel Unterversicherung: Auszahlung bei CHF 10'000 Schaden */
    kuerzung:
      p.hausratSumme !== null && p.hausratSumme < richtwert.tief
        ? Math.round((10_000 * p.hausratSumme) / richtwert.mitte / 100) * 100
        : null,
    unsicher: p.policen.includes("unsicher"),
  };
}
