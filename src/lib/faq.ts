/**
 * Häufige Fragen der Homepage. Gleiche Quelle für den sichtbaren Text und
 * das FAQPage-JSON-LD (Google verlangt identische Inhalte).
 * Bewusst auf häufige Suchanfragen ausgerichtet (Krankenkasse wechseln,
 * Säule 3a Maximalbetrag, obligatorische Versicherungen …).
 */
import { COMPANY } from "@/lib/constants";
import { LIMITS, limitsFuer } from "@/lib/saeule3a";
import { ABZUG_JAHR, PREISE } from "@/lib/steuern";
import { HYPO, tragbarkeit } from "@/lib/hypothek";
import { BVG_GRENZEN, bvgFuer } from "@/lib/kmu";
import { VAG_PDF } from "@/lib/site";

/**
 * `link` erscheint nur sichtbar unter der Antwort (z. B. ein PDF), das
 * FAQPage-JSON-LD nutzt weiterhin nur Frage und Antworttext.
 */
export type Faq = { q: string; a: string; link?: { href: string; label: string } };

export const HOME_FAQ: Faq[] = [
  {
    q: "Was kostet die Beratung bei Finsion?",
    a: "Das Erstgespräch ist kostenlos und unverbindlich. Vermitteln wir dir eine Versicherungs- oder Vorsorgelösung, werden wir in der Regel vom Anbieter entschädigt (Courtage). Darüber informieren wir dich transparent: Die Höchstsätze pro Versicherungsart findest du in unseren Informationen nach Art. 45 VAG. Die Steuererklärung erstellen wir zum Fixpreis ab CHF 49.",
    link: { href: VAG_PDF, label: "Informationen nach Art. 45 VAG (PDF)" },
  },
  {
    q: "Was bedeutet «unabhängig» bei Finsion?",
    a: "Wir sind ungebundene Berater: Wir gehören zu keiner Bank und keiner Versicherung und vergleichen Angebote verschiedener Anbieter. Unser Ziel ist die Lösung, die zu deiner Situation passt. Es geht nicht um den Verkauf eines bestimmten Produkts.",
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
    a: "Am besten beginnst du 12 bis 18 Monate vor Ablauf mit dem Vergleich. Mit einer Forward-Hypothek kannst du dir den Zins schon heute für später sichern. Wir vergleichen Angebote von über 15 Banken und verhandeln für dich.",
  },
  {
    q: "Könnt ihr meine Steuererklärung ausfüllen?",
    a: "Ja. Wir füllen deine Steuererklärung selbst aus, prüfen alle möglichen Abzüge wie Säule 3a, Berufsauslagen oder Weiterbildungskosten und reichen sie fristgerecht ein. Der Fixpreis beginnt bei CHF 49. Auf Wunsch kommen wir zu dir nach Hause, im Preis inbegriffen.",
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

const chf = (n: number) =>
  `CHF ${new Intl.NumberFormat("de-CH").format(n).replace(/\u2019/g, "'")}`;

/**
 * Häufige Fragen der Vorsorge-Seite (Säule 3a). Abhängig vom Steuerjahr,
 * damit Höchstbeträge und Fristen nach dem Jahreswechsel automatisch stimmen.
 */
export function vorsorgeFaq(jahr: number): Faq[] {
  const akt = limitsFuer(jahr);
  const neu = LIMITS[jahr + 1];
  return [
    {
      q: "Was ist die Säule 3a?",
      a: "Die Säule 3a ist die gebundene private Vorsorge in der Schweiz. Einzahlungen kannst du vom steuerbaren Einkommen abziehen. Das Guthaben ist bis frühestens fünf Jahre vor dem AHV-Referenzalter gebunden. Ausnahmen gelten zum Beispiel für selbstbewohntes Wohneigentum, den Start in die Selbständigkeit oder die definitive Auswanderung.",
    },
    {
      q: `Wie viel kann ich ${jahr} in die Säule 3a einzahlen?`,
      a: `Angestellte mit Pensionskasse maximal ${chf(akt.max)} pro Jahr. Ohne Pensionskasse, zum Beispiel als Selbständige, bis 20 % des Nettoerwerbseinkommens, höchstens ${chf(akt.noPK)}.`,
    },
    ...(neu
      ? [
          {
            q: `Wie hoch ist der 3a-Maximalbetrag ${jahr + 1}?`,
            a: `Ab dem 1. Januar ${jahr + 1} ${neu.max > akt.max ? "steigen die Maximalbeträge" : "gelten folgende Maximalbeträge"}: Angestellte mit Pensionskasse können bis ${chf(neu.max)} pro Jahr einzahlen (${jahr}: ${chf(akt.max)}). Ohne Pensionskasse sind es bis 20 % des Erwerbseinkommens, höchstens ${chf(neu.noPK)} (${jahr}: ${chf(akt.noPK)}). Einzahlungen bis 31. Dezember ${jahr} zählen noch für das Steuerjahr ${jahr}.`,
          },
        ]
      : []),
    {
      q: "Warum Bank und Versicherung kombinieren?",
      a: "Eine 3a-Versicherung sichert deinen Sparplan ab: Wirst du erwerbsunfähig, übernimmt die Versicherung je nach Produkt die weiteren Prämien. Im Todesfall erhält deine Familie ein Kapital. Ein Bank-3a ist dafür flexibel: Du zahlst ein, wann und wie viel du möchtest. Den Bezug kannst du über mehrere Konten staffeln. Mit der Kombination nutzt du beide Vorteile und den vollen Steuerabzug.",
    },
    {
      q: "Ab welchem Betrag ist eine 3a-Versicherung möglich?",
      a: "Bei unseren Partnern ab CHF 150 pro Monat. Den restlichen Betrag zahlst du flexibel auf ein Bank-3a ein. So schöpfst du den Steuerabzug voll aus.",
    },
    {
      q: "Kostet der Vergleich etwas?",
      a: "Nein. Vergleich und Beratung sind für dich kostenlos und unverbindlich. Schliesst du über uns eine 3a-Versicherung ab, werden wir dafür von der Versicherungsgesellschaft entschädigt. Darüber informieren wir dich transparent. Den Bank-Teil eröffnest du direkt bei einer Bank deiner Wahl.",
    },
    {
      q: "Was passiert mit meinen Angaben?",
      a: "Deine Angaben werden verschlüsselt übertragen und ausschliesslich verwendet, um deinen persönlichen 3a-Vergleich zu erstellen und mit dir zu besprechen. Details findest du in der Datenschutzerklärung.",
    },
    {
      q: "Kann ich meine bestehende Säule 3a wechseln?",
      a: "Ja. 3a-Konten und Wertschriftenlösungen lassen sich meist einfach zu einem anderen Anbieter übertragen. Bei 3a-Versicherungen kann ein vorzeitiger Rückkauf Kosten verursachen. Deshalb lohnt sich eine Prüfung vor dem Wechsel.",
    },
    {
      q: `Bis wann muss ich einzahlen, um für ${jahr} Steuern zu sparen?`,
      a: "Die Einzahlung muss bis am 31. Dezember auf deinem 3a-Konto gutgeschrieben sein. Viele Anbieter haben interne Fristen Mitte bis Ende Dezember. Plane also etwas Vorlauf ein.",
    },
    {
      q: "Lohnt es sich, mehrere 3a-Konten zu haben?",
      a: "Oft ja: Mit mehreren 3a-Konten kannst du den Bezug über mehrere Jahre staffeln und so die Steuerprogression bei der Auszahlung brechen.",
    },
  ];
}

/** Häufige Fragen der Seite Steuererklärung (sichtbar + FAQPage-JSON-LD). */
export function steuerFaq(steuerjahr: number): Faq[] {
  const max3a = limitsFuer(ABZUG_JAHR).max;
  return [
    {
      q: "Was kostet die Steuererklärung bei Finsion?",
      a: `Wir arbeiten mit Fixpreisen: ${chf(PREISE.ausbildung)} für Lernende und Studierende, ${chf(PREISE.einzelperson)} für Einzelpersonen und Pensionierte, ${chf(PREISE.familie)} für Ehepaare und Familien. Pro Liegenschaft kommen ${chf(PREISE.liegenschaft)} dazu. Für Selbständige erstellen wir eine Offerte nach Aufwand.`,
    },
    {
      q: `Bis wann muss ich die Steuererklärung ${steuerjahr} einreichen?`,
      a: `In den meisten Kantonen der Deutschschweiz bis 31. März ${steuerjahr + 1}, in Bern bis 15. März, in Obwalden, Zug und Appenzell Innerrhoden bis 30. April. Massgebend ist die Frist auf deinem Formular. Eine Verlängerung ist in allen Kantonen möglich, oft kostenlos online. Wir beantragen sie für dich.`,
    },
    {
      q: "Kommt ihr auch zu mir nach Hause?",
      a: "Ja. Der Hausbesuch ist im Preis inbegriffen. Du kannst uns auch in Dübendorf besuchen oder den Termin digital per Video machen. Die Unterlagen übergibst du uns beim Termin persönlich, auf Papier oder digital.",
    },
    {
      q: "Welche Unterlagen brauche ich für die Steuererklärung?",
      a: "Lohnausweis oder Rentenbescheinigungen, den Steuerauszug oder die Kontoauszüge per 31. Dezember, die Säule-3a-Bescheinigung und Belege für Abzüge wie Weiterbildung, Kinderbetreuung, Krankheitskosten oder Spenden. Bei Wohneigentum zudem den Hypothekarzinsausweis und die Rechnungen für den Unterhalt. Im Steuer-Check erhältst du deine persönliche Checkliste.",
    },
    {
      q: "In welchen Kantonen füllt ihr Steuererklärungen aus?",
      a: "In allen Kantonen der Deutschschweiz, zum Beispiel Zürich, Bern, Luzern, Aargau, St. Gallen oder Graubünden. Für Freiburg und das Wallis klären wir die Betreuung gerne mit dir ab.",
    },
    {
      q: "Welche Abzüge werden oft vergessen?",
      a: `Häufig vergessen werden Weiterbildungskosten (bis ${chf(13000)}), die Kinderbetreuung (bis ${chf(25800)} pro Kind), Krankheits- und Zahnarztkosten über 5 % des Nettoeinkommens, Spenden ab CHF 100 und die Rückforderung der Verrechnungssteuer auf Wertschriften. Die Beträge gelten für die direkte Bundessteuer ${ABZUG_JAHR}, die Kantone haben eigene.`,
    },
    {
      q: "Lohnt sich die Säule 3a für die Steuern?",
      a: `Ja. Einzahlungen bis ${chf(max3a)} (${ABZUG_JAHR}, mit Pensionskasse) kannst du vollständig vom Einkommen abziehen. Je nach Einkommen und Wohnort senkt das deine Steuern um mehrere hundert bis über tausend Franken pro Jahr.`,
    },
    {
      q: "Wer erstellt meine Steuererklärung?",
      a: "Wir selbst. Deine Steuererklärung wird von Finsion erstellt, ohne Auslagerung an Dritte. Du prüfst sie vor dem Einreichen und unterschreibst sie.",
    },
  ];
}

/** Häufige Fragen der Seite Versicherungen (sichtbar + FAQPage-JSON-LD). */
export const VERSICHERUNG_FAQ: Faq[] = [
  {
    q: "Was kostet der Policen-Check?",
    a: "Nichts. Der Policen-Check ist für dich kostenlos und unverbindlich. Schliesst du über uns eine Versicherung ab, werden wir von der Versicherungsgesellschaft entschädigt (Courtage). Darüber informieren wir dich transparent.",
  },
  {
    q: "Welche Versicherungen sind für Privatpersonen Pflicht?",
    a: "Pflicht sind die Krankengrundversicherung, die Motorfahrzeughaftpflicht für jedes Auto und Motorrad sowie für Eigentümer in den meisten Kantonen die Gebäudeversicherung. In Nidwalden, Freiburg, Waadt und Jura sind zudem Feuer- und Elementarschäden am Hausrat obligatorisch versichert. Für Hunde verlangen viele Kantone eine Haftpflicht. Angestellte sind über den Arbeitgeber gegen Unfall versichert.",
  },
  {
    q: "Brauche ich als Mieterin oder Mieter eine Gebäudeversicherung?",
    a: "Nein. Das Gebäude versichert die Eigentümerin oder der Eigentümer. Du brauchst eine Hausratversicherung für deine Einrichtung und eine Privathaftpflicht. Sie deckt auch Schäden, die du an der Mietwohnung verursachst.",
  },
  {
    q: "Wie hoch sollte meine Hausratversicherung sein?",
    a: "So hoch, dass du deine ganze Einrichtung zum Neuwert ersetzen könntest: Möbel, Kleider, Elektronik, Sportgeräte und Vorräte. Ist die Summe zu tief, bist du unterversichert. Unser Versicherungs-Check gibt dir einen ersten Richtwert nach Zimmern, Personen und Einrichtung.",
  },
  {
    q: "Was bedeutet Unterversicherung?",
    a: `Ist deine Versicherungssumme tiefer als der Wert deiner Einrichtung, kürzt die Versicherung im Schadenfall anteilig. Beispiel: Ist dein Hausrat ${chf(100000)} wert und du hast nur ${chf(80000)} versichert, erhältst du bei einem Schaden von ${chf(10000)} nur ${chf(8000)}.`,
  },
  {
    q: "Ist die Privathaftpflicht obligatorisch?",
    a: "Nein, sie ist freiwillig. Viele Vermieter verlangen sie aber im Mietvertrag. Sie gehört zu den wichtigsten Versicherungen, denn Schäden an Personen können sehr teuer werden. Wir empfehlen eine Deckungssumme von mindestens CHF 5 Millionen.",
  },
  {
    q: "Lohnt sich eine Vollkasko für mein Auto?",
    a: "Für neue oder geleaste Autos meist ja, bei Leasing ist sie in der Regel vorgeschrieben. Bei älteren Autos lohnt sich oft der Wechsel auf Teilkasko. Sie deckt Diebstahl, Glasbruch, Elementar- und Marderschäden, aber keine selbst verursachten Schäden am eigenen Auto.",
  },
  {
    q: "Brauche ich eine Reiseversicherung, wenn meine Kreditkarte Reiseschutz hat?",
    a: "Nicht unbedingt. Viele Kreditkarten haben einen Reiseschutz, oft gilt er aber nur, wenn du die Reise mit der Karte bezahlt hast. Zudem decken manche Zusatzversicherungen der Krankenkasse Kosten im Ausland. Wir prüfen, wo du doppelt versichert bist.",
  },
  {
    q: "Wie kann ich eine Versicherung kündigen?",
    a: "Die meisten Verträge kannst du auf den Ablauf kündigen, meist mit drei Monaten Frist. Verträge, die du ab 2022 abgeschlossen hast, kannst du zudem nach drei Jahren kündigen, auch wenn sie länger laufen. Nach einem Schadenfall hast du ein ausserordentliches Kündigungsrecht, oft auch bei einer Prämienerhöhung. Wir prüfen die Fristen und übernehmen die Kündigung für dich.",
  },
  {
    q: "Kommt ihr für den Policen-Check zu mir nach Hause?",
    a: "Ja, kostenlos. Du kannst uns auch in Dübendorf besuchen oder den Termin per Video machen. Deine Policen zeigst du uns beim Termin, auf Papier oder digital.",
  },
  {
    q: "Seid ihr an eine Versicherung gebunden?",
    a: `Nein. ${COMPANY.name} ist als ungebundene Versicherungsvermittlerin im Register der FINMA eingetragen (Nr. ${COMPANY.finmaNr}). Wir vergleichen Angebote verschiedener Versicherungsgesellschaften und zeigen dir, was zu dir passt.`,
  },
];

/** Häufige Fragen der Seite Hypothek (sichtbar + FAQPage-JSON-LD). */
export function hypothekFaq(): Faq[] {
  const richtzins = `${(HYPO.richtzins.fest * 100).toFixed(1)} %`;
  const beispiel = tragbarkeit({ hypothek: 800_000, wert: 1_000_000, einkommen: 1, verpflichtungenMonat: 0, alter: 40 });
  return [
    {
      q: "Was kostet die Hypothekenberatung?",
      a: "Nichts. Die Beratung ist für dich kostenlos und unverbindlich. Kommt eine Hypothek über uns zustande, werden wir von der Bank entschädigt. Darüber informieren wir dich transparent.",
    },
    {
      q: "Wie viel Eigenkapital brauche ich für ein Eigenheim?",
      a: "In der Regel mindestens 20 % des Kaufpreises. Davon müssen mindestens 10 % aus eigenem Geld stammen, nicht aus der Pensionskasse, zum Beispiel Erspartes, Säule 3a, Schenkung oder Erbvorbezug. Dazu kommen Kaufnebenkosten von etwa 1 bis 5 % des Kaufpreises, je nach Kanton.",
    },
    {
      q: "Wie berechnen Banken die Tragbarkeit?",
      a: `Banken rechnen mit einem kalkulatorischen Zins von meist 5 %, dazu Amortisation sowie Unterhalt und Nebenkosten von zusammen 1 % des Liegenschaftswerts. Zusammen dürfen diese Kosten höchstens einen Drittel deines Bruttoeinkommens ausmachen. Beispiel: Für eine Liegenschaft von CHF 1 Mio. mit 20 % Eigenmitteln braucht es ein Bruttoeinkommen von rund ${chf(Math.round(beispiel.noetigesEinkommen / 1000) * 1000)}.`,
    },
    {
      q: "Wie lange muss ich meine Hypothek amortisieren?",
      a: "Der Teil über zwei Drittel des Belehnungswerts, die sogenannte zweite Hypothek, muss innert höchstens 15 Jahren abbezahlt werden, meist spätestens bis zur Pensionierung. Das geht direkt oder indirekt über die Säule 3a.",
    },
    {
      q: "Wann sollte ich meine Hypothek verlängern?",
      a: "Am besten beginnst du 12 bis 18 Monate vor Ablauf mit dem Vergleich. Mit einer Forward-Hypothek kannst du dir den Zins schon vorher sichern, gegen einen Aufschlag. Läuft eine Festhypothek aus, kannst du ohne Vorfälligkeitsentschädigung zu einer anderen Bank wechseln.",
    },
    {
      q: "Festhypothek oder SARON-Hypothek?",
      a: "Die Festhypothek bietet einen festen Zins für mehrere Jahre und planbare Kosten. Bei der SARON-Hypothek folgt der Zins dem Referenzzinssatz SARON. Sie ist oft günstiger, die Kosten können aber steigen. Viele kombinieren beide. Wir zeigen dir, was zu deiner Situation passt.",
    },
    {
      q: "Kann ich Geld aus der Pensionskasse oder der Säule 3a einsetzen?",
      a: `Ja, für selbst bewohntes Wohneigentum. Aus der Pensionskasse kannst du ab ${chf(HYPO.pkVorbezugMin)} vorbeziehen oder das Guthaben verpfänden. Der Vorbezug wird besteuert und senkt die Rente, ab 50 ist er begrenzt. Guthaben der Säule 3a zählen als eigenes Geld. Für Ferienwohnungen und Renditeobjekte ist beides nicht möglich.`,
    },
    {
      q: "Was gilt bei einer Ferienwohnung oder einem Renditeobjekt?",
      a: "Banken verlangen meist mindestens 25 % Eigenmittel, oft mehr. Geld aus Pensionskasse und Säule 3a darfst du dafür nicht einsetzen. Die Tragbarkeit rechnen Banken bei einer Ferienwohnung zusammen mit deiner heutigen Wohnung, bei einem Renditeobjekt mit den Mieteinnahmen.",
    },
    {
      q: "Mit welchen Banken arbeitet ihr zusammen?",
      a: "Wir vergleichen Angebote von über 15 Banken und verhandeln für dich die Konditionen. So siehst du auf einen Blick, welches Angebot zu dir passt.",
    },
    {
      q: "Welche Unterlagen brauche ich für eine Hypothek?",
      a: "Für einen Kauf brauchst du Lohnausweis, Steuererklärung, Betreibungsauszug, Pensionskassenausweis, einen Nachweis der Eigenmittel und die Verkaufsdokumentation. Für eine Verlängerung zusätzlich den heutigen Hypothekarvertrag. Wir sagen dir genau, was es braucht.",
    },
    {
      q: "Kommt ihr für die Beratung zu mir nach Hause?",
      a: "Ja, kostenlos. Du kannst uns auch in Dübendorf besuchen oder die Beratung per Video machen.",
    },
    {
      q: "Was bedeutet der Richtzins?",
      a: `Der Richtzins zeigt, ab welchem Zins Festhypotheken heute erhältlich sind: aktuell ab ${richtzins} (Stand ${HYPO.richtzins.stand}). Dein persönlicher Zins hängt von Laufzeit, Belehnung und Bonität ab. Wir holen dir konkrete Offerten ein.`,
    },
  ];
}

/** Häufige Fragen der KMU-Seite (sichtbar + FAQPage-JSON-LD). */
export function kmuFaq(jahr: number): Faq[] {
  const bvg = bvgFuer(jahr);
  const naechstes = BVG_GRENZEN[bvg.jahr + 1];
  return [
    {
      q: "Was kostet die Beratung für KMU?",
      a: "Die Erstanalyse und die Beratung zu Versicherungen und Vorsorge sind für dich kostenlos. Kommt über uns ein Vertrag zustande, werden wir vom Versicherer oder von der Pensionskasse entschädigt (Courtage). Darüber informieren wir dich transparent. Die Begleitung bei der Firmengründung mit Businessplan, Finanzplanung und steuerlicher Erstberatung ist kostenpflichtig, den Preis legen wir individuell fest.",
    },
    {
      q: "Welche Versicherungen sind für Arbeitgeber Pflicht?",
      a: `Pflicht sind AHV, IV, EO, ALV und Familienzulagen über die Ausgleichskasse, die Unfallversicherung UVG für alle Angestellten und die Pensionskasse BVG für Mitarbeitende ab einem Jahreslohn über ${chf(bvg.eintritt)}. Für Firmenfahrzeuge braucht es eine Motorfahrzeughaftpflicht, für eigene Gebäude in den meisten Kantonen eine Gebäudeversicherung. Eine Krankentaggeldversicherung schreiben viele Gesamtarbeitsverträge vor.`,
    },
    {
      q: "Ab wann ist die Pensionskasse Pflicht?",
      a: `Ab einem Jahreslohn über ${chf(bvg.eintritt)} (${bvg.jahr})${naechstes ? `, ab ${bvg.jahr + 1} über ${chf(naechstes.eintritt)}` : ""}. Versichert werden Mitarbeitende ab 17 Jahren, Altersgutschriften gibt es ab 25. Selbständige ohne Angestellte können sich freiwillig versichern.`,
    },
    {
      q: "Was kostet die Pensionskasse für ein KMU?",
      a: "Als Faustregel 12 bis 18 % der versicherten Löhne, je nach Alter der Mitarbeitenden und gewählter Lösung. Der Arbeitgeber zahlt mindestens die Hälfte. Kosten und Leistungen der Pensionskassen unterscheiden sich stark, deshalb vergleichen wir über 50 Pensionskassen für dich.",
    },
    {
      q: "Ist die Unfallversicherung UVG Pflicht?",
      a: "Ja, für alle Angestellten ab dem ersten Arbeitstag. Wer mindestens 8 Stunden pro Woche arbeitet, ist auch gegen Freizeitunfälle versichert. Inhaber einer Einzelfirma sind nicht automatisch versichert und können sich freiwillig versichern.",
    },
    {
      q: "Brauche ich eine Krankentaggeldversicherung?",
      a: "Gesetzlich ist sie nicht vorgeschrieben, aber bei Krankheit musst du den Lohn weiterzahlen. Die Krankentaggeldversicherung übernimmt meist 80 % des Lohns während bis zu 730 Tagen und schützt so dein Unternehmen. Viele Gesamtarbeitsverträge schreiben sie vor, zum Beispiel im Gastgewerbe.",
    },
    {
      q: "Welche Versicherungen braucht ein Start-up?",
      a: "Ab der ersten Anstellung die UVG und je nach Lohn das BVG. Dazu eine Betriebs- oder Berufshaftpflicht, eine Sachversicherung für Einrichtung und Geräte und je nach Geschäft eine Cyber-Versicherung. Mit unseren Start-up-Paketen startest du mit dem nötigen Schutz und passt ihn beim Wachstum an.",
    },
    {
      q: "Wie hoch sollte die Betriebs- oder Berufshaftpflicht sein?",
      a: "Wir empfehlen mindestens CHF 1 bis 5 Mio., je nach Branche, Kunden und Verträgen. Für manche Berufe ist eine Berufshaftpflicht gesetzlich vorgeschrieben, zum Beispiel im Gesundheitswesen.",
    },
    {
      q: "Was ist eine Key-Person-Versicherung?",
      a: "Sie sichert dein Unternehmen ab, wenn eine Schlüsselperson wie der Inhaber oder ein wichtiger Mitarbeiter stirbt oder invalid wird. Das Geld fliesst ins Unternehmen und überbrückt zum Beispiel einen Umsatzausfall oder die Suche nach einer Nachfolge.",
    },
    {
      q: "Kann ich die Pensionskasse wechseln?",
      a: "Ja, meist auf Ende Jahr mit einer Kündigungsfrist von mehreren Monaten. Wir vergleichen über 50 Pensionskassen, prüfen Kosten und Leistungen und begleiten den Wechsel.",
    },
    {
      q: "Unterstützt ihr bei der Firmengründung?",
      a: "Ja. Wir beraten dich zur Rechtsform, unterstützen beim Businessplan, bei der Finanzplanung und beim Kapitalbedarf, vermitteln Kontakte zu Notaren und Behörden, begleiten Bankgespräche und bieten eine steuerliche Erstberatung. Diese Begleitung ist kostenpflichtig, den Preis besprechen wir vorab mit dir.",
    },
    {
      q: "Kommt ihr zu uns in den Betrieb?",
      a: "Ja, die Erstanalyse machen wir gerne bei dir im Betrieb, kostenlos. Du kannst uns auch in Dübendorf besuchen oder den Termin per Video machen.",
    },
    {
      q: "Seid ihr an eine Versicherung gebunden?",
      a: `Nein. ${COMPANY.name} ist als ungebundene Versicherungsvermittlerin im Register der FINMA eingetragen (Nr. ${COMPANY.finmaNr}). Wir vergleichen Angebote verschiedener Versicherer und über 50 Pensionskassen.`,
    },
  ];
}
