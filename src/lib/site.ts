import { COMPANY } from "@/lib/constants";

/**
 * Konfiguration der Finsion-Webseite (Homepage + spätere Sparten-Landingpages).
 *
 * Die neue Homepage liegt während der Abstimmung unter /vorschau, damit die
 * bestehende Adressübermittler-Landingpage unter / (QR-Codes, ?ref-Tracking)
 * unverändert weiterläuft. Für den Go-live nur HOME_PATH auf "/" setzen und
 * die Seite verschieben.
 */
export const HOME_PATH = "/vorschau";

export const SITE_URL = COMPANY.website;

export const PHONE_HREF = `tel:${COMPANY.phone.replace(/\s/g, "")}`;
export const MAIL_HREF = `mailto:${COMPANY.email}`;
export const MAPS_HREF = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
  `${COMPANY.name}, ${COMPANY.street}, ${COMPANY.zip} ${COMPANY.city}`,
)}`;

/**
 * Informationen gemäss Art. 45 VAG (Informationspflicht der
 * Versicherungsvermittlerin) als PDF ohne Kunden- und Unterschriftsfelder.
 * Wird nur verlinkt und öffnet sich erst beim Klick in einem neuen Tab.
 */
export const VAG_PDF = "/dokumente/finsion-informationen-art-45-vag.pdf";

export type ServiceId =
  | "krankenkasse"
  | "versicherungen"
  | "vorsorge"
  | "hypothek"
  | "steuern"
  | "kmu";

export type Service = {
  id: ServiceId;
  /** Ziel-URL der Sparten-Landingpage (folgt im nächsten Schritt). */
  href: string;
  title: string;
  /** Kurzer Nutzen-Satz für Karten und Navigation. */
  claim: string;
  text: string;
  /** Unterthemen – gleichzeitig wichtige Suchbegriffe. */
  topics: string[];
};

export const SERVICES: Service[] = [
  {
    id: "krankenkasse",
    href: "/krankenkasse",
    title: "Krankenkasse",
    claim: "Gleiche Leistung, tiefere Prämie.",
    text: "Wir vergleichen Grund- und Zusatzversicherungen, optimieren Franchise und Modell und übernehmen den Wechsel für dich.",
    topics: ["Krankenkassenvergleich", "Franchise", "Zusatzversicherung"],
  },
  {
    id: "versicherungen",
    href: "/versicherungen",
    title: "Versicherungen",
    claim: "Verstehen, was du hast. Absichern, was du brauchst.",
    text: "Hausrat, Privathaftpflicht, Auto, Rechtsschutz und Reise: Wir prüfen deine Policen auf Lücken und doppelte Deckungen.",
    topics: ["Hausrat & Haftpflicht", "Auto", "Rechtsschutz"],
  },
  {
    id: "vorsorge",
    href: "/vorsorge",
    title: "Vorsorge & Vermögen",
    claim: "Heute planen, später entspannt leben.",
    text: "Säule 3a, Pensionskasse, Risikoschutz und Geldanlage: Wir zeigen dir deine Vorsorgelücke und wie du Steuern sparst.",
    topics: ["Säule 3a", "Pensionierung", "Lebensversicherung"],
  },
  {
    id: "hypothek",
    href: "/hypothek",
    title: "Hypothek",
    claim: "Vom Vergleich bis zum Abschluss.",
    text: "Ob Kauf, Verlängerung oder Erhöhung: Wir vergleichen Angebote von über 15 Banken und verhandeln für dich.",
    topics: ["Hypothekenvergleich", "Tragbarkeit", "Verlängerung"],
  },
  {
    id: "steuern",
    href: "/steuererklaerung",
    title: "Steuererklärung",
    claim: "Professionell, pünktlich, alle Abzüge genutzt.",
    text: "Wir füllen deine Steuererklärung aus, prüfen jeden möglichen Abzug und reichen sie fristgerecht ein. Auf Wunsch kommen wir zu dir nach Hause.",
    topics: ["Steuererklärung ausfüllen", "Abzüge", "Fristen"],
  },
  {
    id: "kmu",
    href: "/kmu",
    title: "KMU",
    claim: "Gründen. Absichern. Vorsorgen.",
    text: "BVG, Unfall- und Krankentaggeld, Betriebs- und Sachversicherungen: Wir betreuen dein Unternehmen und deine Mitarbeitenden.",
    topics: ["BVG / Pensionskasse", "Krankentaggeld", "Betriebshaftpflicht"],
  },
];

/** Themen-Auswahl im Kontaktformular. */
export const CALLBACK_TOPICS: { id: string; label: string }[] = [
  ...SERVICES.map((s) => ({ id: s.id, label: s.title })),
  { id: "check", label: "Ergebnis Finanz-Check besprechen" },
  { id: "andere", label: "Etwas anderes / weiss noch nicht" },
];

export const TOOLS = [
  { href: `${HOME_PATH}#finanz-check`, title: "Finanz-Check (60 Sek.)" },
  { href: `${HOME_PATH}#saeule-3a-rechner`, title: "Säule-3a-Rechner" },
  { href: "/vorsorge#rechner", title: "Säule-3a-Vergleich" },
  { href: "/hypothek#rechner", title: "Hypothekenrechner" },
] as const;

/**
 * Prämienrechner auf /krankenkasse:
 *  "teaser"    Sparpotenzial + Top 10 mit verdeckten Namen, voller Vergleich nach Kontaktangaben
 *  "verborgen" keine Ergebnisse, wir melden uns mit dem Vergleich
 *  "offen"     voller Vergleich sofort sichtbar, Kontakt + Wechselservice darunter
 */
export const PRAEMIENRECHNER_MODUS: "teaser" | "verborgen" | "offen" = "teaser";

/** Maximaler Säule-3a-Beitrag 2026 (Angestellte mit Pensionskasse). */
export const PILLAR_3A_MAX_EMPLOYED = 7258;
/** Maximaler Säule-3a-Beitrag 2026 (Selbständige ohne PK, max. 20 % des Einkommens). */
export const PILLAR_3A_MAX_SELF_EMPLOYED = 36288;
