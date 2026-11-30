/**
 * Datenmodell für die PDF-Auswertungen.
 *
 * Bewusst ohne jsPDF: Die Rechner bauen nur diese einfachen Daten. Das
 * eigentliche PDF entsteht erst beim Klick auf «Als PDF herunterladen»
 * (lib/pdf/erstellen.ts wird dann nachgeladen) und komplett im Browser.
 * Die Angaben verlassen das Gerät dafür nicht.
 *
 * Fliesstext darf **fett** markierte Stellen enthalten.
 */

export type Ton = "rot" | "gelb" | "gruen" | "blau" | "grau" | "navy";
export type Ampel = "gruen" | "gelb" | "rot";

export type Kpi = { wert: string; label: string; sub?: string };

export type Zeile = { label: string; wert: string; fett?: boolean };

export type PdfBlock =
  /** Zwischentitel */
  | { art: "ueberschrift"; text: string }
  /** Absatz, optional klein (Fussnote) */
  | { art: "text"; text: string; klein?: boolean }
  /** Dunkle Ergebnis-Box wie auf der Webseite */
  | {
      art: "highlight";
      label?: string;
      ampel?: Ampel;
      titel?: string;
      wert?: string;
      wertSub?: string;
      text?: string;
      kpis?: Kpi[];
      zeilen?: Zeile[];
      punkte?: string[];
      fuss?: string;
    }
  /** Helle Karte mit Rahmen */
  | {
      art: "karte";
      titel: string;
      badge?: { text: string; ton: Ton };
      wert?: string;
      text?: string[];
      zeilen?: Zeile[];
      haken?: { text: string; ok: boolean }[];
      punkte?: string[];
      balken?: { anteil: number; skala: number; marke: number; markeText: string; ton: Ampel };
      /** Absätze nach Zeilen, Balken und Haken */
      schluss?: string[];
      fuss?: string;
    }
  /** Liste mit Status-Etiketten (z. B. Versicherungen im Überblick) */
  | {
      art: "status";
      items: { titel: string; text: string; status?: string; ton?: Ton; pflicht?: boolean }[];
    }
  /** Abhak-Liste zum Ausdrucken */
  | { art: "checkliste"; items: { text: string; erledigt?: boolean }[] }
  /** Nummerierte Schritte */
  | { art: "schritte"; items: string[] }
  /** Tabelle; `anteil` = relative Spaltenbreite */
  | {
      art: "tabelle";
      spalten: { titel: string; anteil: number; rechts?: boolean; fett?: boolean; leise?: boolean }[];
      zeilen: {
        zellen: string[];
        unter?: string[];
        markiert?: boolean;
        /** kleines Etikett hinter dem Text einer Spalte, z. B. «heute» */
        etikett?: { text: string; spalte: number };
      }[];
    }
  /** Hinweis-Box */
  | { art: "hinweis"; text: string; ton?: "blau" | "gelb" | "rot" }
  /** Zweifarbiger Balken mit Legende (z. B. Aufteilung 3a) */
  | { art: "aufteilung"; teile: { label: string; anteil: number; ton: "navy" | "blau" }[] }
  /** Liniengrafik mit Bandbreite (z. B. Kapitalverlauf) */
  | {
      art: "verlauf";
      band?: { unten: number[]; oben: number[]; label: string };
      linien: { werte: number[]; label: string; ton: "navy" | "grau"; gestrichelt?: boolean }[];
      xStart: string;
      xEnde: string;
      yMax: string;
    };

export type PdfBericht = {
  /** z. B. "finsion-versicherungs-check.pdf" */
  dateiname: string;
  /** Kleine Zeile über dem Titel, z. B. "Versicherungs-Check" */
  art: string;
  /** z. B. "Dein Versicherungs-Check, Anna" */
  titel: string;
  /** Eckdaten als kleine Etiketten unter dem Titel */
  chips?: string[];
  bloecke: PdfBlock[];
  /** Kleingedrucktes am Schluss (ohne FINMA-Zeile, die kommt automatisch) */
  rechtliches: string[];
  /** Text in der Kontakt-Box am Schluss */
  kontaktText?: string;
};
