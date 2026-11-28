/**
 * Häufige Fragen der Homepage. Gleiche Quelle für den sichtbaren Text und
 * das FAQPage-JSON-LD (Google verlangt identische Inhalte).
 * Bewusst auf häufige Suchanfragen ausgerichtet (Krankenkasse wechseln,
 * Säule 3a Maximalbetrag, obligatorische Versicherungen …).
 */
export type Faq = { q: string; a: string };

export const HOME_FAQ: Faq[] = [
  {
    q: "Was kostet die Beratung bei Finsion?",
    a: "Das Erstgespräch ist kostenlos und unverbindlich. Vermitteln wir dir eine Versicherungs- oder Vorsorgelösung, werden wir in der Regel vom Anbieter entschädigt (Courtage). Darüber informieren wir dich transparent. Für Dienstleistungen wie die Steuererklärung erhältst du vorab eine klare Offerte.",
  },
  {
    q: "Was bedeutet «unabhängig» bei Finsion?",
    a: "Wir sind ungebundene Berater: Wir gehören zu keiner Bank und keiner Versicherung und vergleichen Angebote verschiedener Anbieter. Unser Ziel ist die Lösung, die zu deiner Situation passt, und nicht der Verkauf eines bestimmten Produkts.",
  },
  {
    q: "Bis wann kann ich meine Krankenkasse wechseln?",
    a: "Die Grundversicherung kannst du jedes Jahr per 1. Januar wechseln. Deine Kündigung muss bis spätestens 30. November bei der Krankenkasse eingetroffen sein. Mit Standardfranchise (CHF 300) und ohne alternatives Versicherungsmodell ist zusätzlich ein Wechsel per 1. Juli möglich (Kündigung bis 31. März). Für Zusatzversicherungen gelten die Fristen aus deinem Vertrag.",
  },
  {
    q: "Wie viel darf ich 2026 in die Säule 3a einzahlen?",
    a: "Angestellte mit Pensionskasse können 2026 bis CHF 7’258 einzahlen. Selbständige ohne Pensionskasse bis 20 % des Erwerbseinkommens, höchstens CHF 36’288. Neu können Beitragslücken ab dem Jahr 2025 nachträglich eingekauft werden. Wir prüfen gerne, ob sich das für dich lohnt.",
  },
  {
    q: "Welche Versicherungen sind in der Schweiz obligatorisch?",
    a: "Obligatorisch sind die Krankengrundversicherung (KVG), für Angestellte die Unfallversicherung über den Arbeitgeber, die Motorfahrzeughaftpflicht für Fahrzeughalter sowie in den meisten Kantonen die Gebäudeversicherung für Eigentümer. Privathaftpflicht und Hausrat sind meist freiwillig, aber sehr empfehlenswert. In einzelnen Kantonen ist die Hausratversicherung sogar Pflicht.",
  },
  {
    q: "Wann sollte ich meine Hypothek verlängern?",
    a: "Am besten beginnst du 12 bis 18 Monate vor Ablauf mit dem Vergleich. Mit einer Forward-Hypothek kannst du dir den Zins schon heute für später sichern. Wir holen Offerten bei Banken, Versicherungen und Pensionskassen ein und verhandeln für dich.",
  },
  {
    q: "Könnt ihr meine Steuererklärung ausfüllen?",
    a: "Ja. Wir füllen deine Steuererklärung professionell aus, prüfen alle möglichen Abzüge wie Säule 3a, Berufsauslagen oder Weiterbildungskosten und reichen sie fristgerecht ein. Du erhältst vorab eine transparente Offerte.",
  },
  {
    q: "Wo findet die Beratung statt?",
    a: "In unserem Büro in Dübendorf oder ganz bequem per Video-Call. So beraten wir dich in der ganzen Schweiz.",
  },
];

/** Häufige Fragen der Krankenkassen-Seite (sichtbar + FAQPage-JSON-LD). */
export const KRANKENKASSE_FAQ: Faq[] = [
  {
    q: "Sind die Leistungen der Grundversicherung bei allen Krankenkassen gleich?",
    a: "Ja. Die Leistungen der obligatorischen Grundversicherung sind im Krankenversicherungsgesetz (KVG) festgelegt und bei allen Krankenkassen identisch. Unterschiede gibt es bei der Prämie, beim Service und bei den Versicherungsmodellen. Deshalb lohnt sich ein Vergleich fast immer.",
  },
  {
    q: "Bis wann muss ich die Grundversicherung kündigen?",
    a: "Für einen Wechsel per 1. Januar muss deine Kündigung spätestens am 30. November bei der Krankenkasse eingetroffen sein. Mit der ordentlichen Franchise von CHF 300 im Standardmodell kannst du zusätzlich per 30. Juni wechseln, mit Kündigung bis 31. März.",
  },
  {
    q: "Kann mich eine Krankenkasse in der Grundversicherung ablehnen?",
    a: "Nein. In der Grundversicherung gilt die Aufnahmepflicht: Jede Krankenkasse muss dich unabhängig von Alter und Gesundheitszustand aufnehmen. Bei Zusatzversicherungen ist das anders, dort darf die Kasse Gesundheitsfragen stellen.",
  },
  {
    q: "Muss ich beim Wechsel auch meine Zusatzversicherung wechseln?",
    a: "Nein. Grund- und Zusatzversicherung lassen sich bei verschiedenen Kassen abschliessen. Kündige eine Zusatzversicherung erst, wenn die neue schriftlich zugesagt ist. Wir prüfen beides gemeinsam mit dir.",
  },
  {
    q: "Welche Franchise lohnt sich für mich?",
    a: "Wer selten zum Arzt geht, spart mit einer hohen Franchise oft deutlich Prämie. Bei regelmässigen Behandlungen oder Medikamenten ist eine tiefe Franchise meist günstiger. Wir rechnen beide Varianten mit dir durch.",
  },
  {
    q: "Was ist der Wechselservice von Finsion?",
    a: "Mit dem kostenlosen Wechselservice prüfen wir jedes Jahr, sobald die neuen Prämien bekannt sind, welche Grundversicherung für dich am günstigsten ist. Wir melden uns rechtzeitig vor der Kündigungsfrist und erledigen auf Wunsch den Wechsel. Du kannst den Service jederzeit abbestellen.",
  },
  {
    q: "Woher stammen die Prämien im Rechner?",
    a: "Die Prämien stammen aus dem offiziellen Gesamtverzeichnis des Bundesamts für Gesundheit (BAG), das auch Priminfo verwendet. Sie gelten für das Jahr 2027 und sind auf 10 Rappen gerundet.",
  },
];
