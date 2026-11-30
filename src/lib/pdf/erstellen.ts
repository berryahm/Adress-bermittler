/**
 * Erstellt die PDF-Auswertungen im Finsion-Design, komplett im Browser.
 *
 * Wird erst beim Klick auf «Als PDF herunterladen» nachgeladen (siehe
 * components/website/PdfDownload.tsx), damit jsPDF die Seiten nicht
 * langsamer macht. Schriften: Inter und Outfit als kleine Teilmengen
 * (public/fonts/pdf, SIL Open Font License).
 */
import type { jsPDF } from "jspdf";
import { LOGO_WORDMARK_PATHS } from "@/components/website/Logo";
import { COMPANY } from "@/lib/constants";
import { VAG_PDF } from "@/lib/site";
import type { Ampel, Kpi, PdfBericht, PdfBlock, Ton, Zeile } from "./bericht";

/* ------------------------------------------------------------------ */
/* Masse und Farben                                                    */
/* ------------------------------------------------------------------ */

const SEITE_B = 210;
const RAND = 18;
const BREITE = SEITE_B - 2 * RAND;
const OBEN_FOLGESEITE = 27;
const UNTEN_MAX = 274;
const PT = 0.352778; // 1 pt in mm
const ABSTAND = 5; // zwischen Blöcken

function mix(a: string, b: string, anteilA: number) {
  const h = (s: string, i: number) => parseInt(s.slice(1 + i * 2, 3 + i * 2), 16);
  return (
    "#" +
    [0, 1, 2]
      .map((i) => Math.round(h(a, i) * anteilA + h(b, i) * (1 - anteilA)).toString(16).padStart(2, "0"))
      .join("")
  );
}

const C = {
  navy: "#172540",
  sky50: "#f2f5fb",
  sky100: "#e4eaf5",
  sky200: "#c9d5ea",
  sky300: "#a9bbdc",
  mist100: "#eef0f3",
  mist200: "#e2e4e8",
  mist400: "#b7bac3",
  sun: "#f2bd57",
  weiss: "#ffffff",
};
/** Textfarben: Navy mit Deckkraft auf Weiss */
const T = {
  t80: mix(C.navy, C.weiss, 0.8),
  t70: mix(C.navy, C.weiss, 0.7),
  t55: mix(C.navy, C.weiss, 0.55),
  t45: mix(C.navy, C.weiss, 0.45),
};
/** Farben auf dunklem Grund */
const N = {
  t80: mix(C.weiss, C.navy, 0.8),
  t70: mix(C.weiss, C.navy, 0.7),
  t55: mix(C.weiss, C.navy, 0.55),
  kachel: mix(C.weiss, C.navy, 0.08),
  linie: mix(C.weiss, C.navy, 0.16),
};
const TON: Record<Ton, { bg: string; text: string; rand: string }> = {
  rot: { bg: "#fef2f2", text: "#991b1b", rand: "#fecaca" },
  gelb: { bg: mix(C.sun, C.weiss, 0.22), text: C.navy, rand: mix(C.sun, C.weiss, 0.5) },
  gruen: { bg: "#ecfdf5", text: "#065f46", rand: "#a7f3d0" },
  blau: { bg: C.sky100, text: C.navy, rand: C.sky200 },
  grau: { bg: C.mist100, text: T.t70, rand: C.mist200 },
  navy: { bg: C.navy, text: C.weiss, rand: C.navy },
};
const AMPEL_PUNKT: Record<Ampel, string> = { gruen: "#34d399", gelb: C.sun, rot: "#f87171" };
const AMPEL_BALKEN: Record<Ampel, string> = { gruen: "#10b981", gelb: C.sun, rot: "#ef4444" };

/* ------------------------------------------------------------------ */
/* Schriften                                                           */
/* ------------------------------------------------------------------ */

type Schrift = "text" | "fett" | "titel";
const SCHRIFT: Record<Schrift, [string, string]> = {
  text: ["Inter", "normal"],
  fett: ["Inter", "bold"],
  titel: ["Outfit", "normal"],
};
/** Ober- und Unterlänge in em (für die Grundlinie in einer Zeile) */
const METRIK: Record<Schrift, [number, number]> = {
  text: [0.969, 0.241],
  fett: [0.969, 0.241],
  titel: [1.0, 0.26],
};
const DATEIEN: [string, string, string][] = [
  ["Inter-Regular.ttf", "Inter", "normal"],
  ["Inter-SemiBold.ttf", "Inter", "bold"],
  ["Outfit-SemiBold.ttf", "Outfit", "normal"],
];

let schriftenLaden: Promise<Record<string, string>> | null = null;

function ladeSchriften() {
  if (!schriftenLaden) {
    schriftenLaden = Promise.all(
      DATEIEN.map(async ([datei]) => {
        const res = await fetch(`/fonts/pdf/${datei}`);
        if (!res.ok) throw new Error(`Schrift ${datei} fehlt`);
        const bytes = new Uint8Array(await res.arrayBuffer());
        let bin = "";
        for (let i = 0; i < bytes.length; i += 0x8000) {
          bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
        }
        return [datei, btoa(bin)] as const;
      }),
    )
      .then((liste) => Object.fromEntries(liste))
      .catch((e) => {
        schriftenLaden = null;
        throw e;
      });
  }
  return schriftenLaden;
}

/** Schriften schon im Hintergrund holen, damit der Klick sofort wirkt. */
export function vorladen() {
  ladeSchriften().catch(() => {});
}

/**
 * Zeichen, die alle drei Schriften enthalten. Andere Buchstaben (z. B. in
 * Namen) werden ohne Akzent geschrieben, statt als leeres Kästchen.
 */
const ERLAUBT: [number, number][] = [
  [0x20, 0x7e], [0xa0, 0xac], [0xae, 0x107], [0x10a, 0x113], [0x116, 0x11b], [0x11e, 0x123],
  [0x126, 0x127], [0x12a, 0x12b], [0x12e, 0x133], [0x136, 0x137], [0x139, 0x13e], [0x141, 0x148],
  [0x14a, 0x14d], [0x150, 0x15b], [0x15e, 0x161], [0x164, 0x165], [0x16a, 0x17e], [0x218, 0x21b],
  [0x2013, 0x2014], [0x2018, 0x201a], [0x201c, 0x201e], [0x2022, 0x2022], [0x2026, 0x2026],
  [0x2039, 0x203a], [0x20ac, 0x20ac], [0x2190, 0x2193], [0x2212, 0x2212], [0x2713, 0x2713],
];
const erlaubt = (cp: number) => ERLAUBT.some(([a, b]) => cp >= a && cp <= b);

export function sauber(s: string) {
  let out = "";
  const vorbereitet = s
    .replace(/\u202f/g, "\u00a0")
    .replace(/\u00ad/g, "")
    .replace(/\t/g, " ")
    // Beträge zusammenhalten: «CHF 1'000» bricht nie zwischen CHF und Zahl
    .replace(/CHF (?=[\d+-])/g, "CHF\u00a0");
  for (const ch of vorbereitet) {
    const cp = ch.codePointAt(0)!;
    if (cp === 10 || erlaubt(cp)) {
      out += ch;
      continue;
    }
    const basis = ch.normalize("NFD").replace(/[̀-ͯ]/g, "");
    out += basis && [...basis].every((c) => erlaubt(c.codePointAt(0)!)) ? basis : "?";
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Text mit Umbruch und **fett**                                       */
/* ------------------------------------------------------------------ */

type Wort = { text: string; fett: boolean; breite: number };
type Stil = { schrift: "text" | "titel"; groesse: number; faktor?: number; farbe: string; farbeFett?: string };

function setzeSchrift(doc: jsPDF, s: Schrift, groesse: number) {
  const [name, stil] = SCHRIFT[s];
  doc.setFont(name, stil);
  doc.setFontSize(groesse);
}

const schriftVon = (stil: Stil, fett: boolean): Schrift =>
  stil.schrift === "titel" ? "titel" : fett ? "fett" : "text";

const zeilenhoehe = (stil: Stil) => stil.groesse * PT * (stil.faktor ?? 1.45);

function umbrechen(doc: jsPDF, text: string, breite: number, stil: Stil): Wort[][] {
  const teile = sauber(text)
    .split("**")
    .map((t, i) => ({ text: t, fett: i % 2 === 1 }))
    .filter((t) => t.text);
  const zeilen: Wort[][] = [[]];
  let x = 0;
  const mess = (t: string, fett: boolean) => {
    setzeSchrift(doc, schriftVon(stil, fett), stil.groesse);
    return doc.getTextWidth(t);
  };
  const neueZeile = () => {
    const z = zeilen[zeilen.length - 1];
    while (z.length && z[z.length - 1].text === " ") z.pop();
    zeilen.push([]);
    x = 0;
  };
  for (const teil of teile) {
    for (const stueck of teil.text.split(/( +|\n)/)) {
      if (!stueck) continue;
      const z = zeilen[zeilen.length - 1];
      if (stueck === "\n") {
        neueZeile();
        continue;
      }
      if (/^ +$/.test(stueck)) {
        if (z.length === 0) continue;
        const b = mess(" ", teil.fett);
        z.push({ text: " ", fett: teil.fett, breite: b });
        x += b;
        continue;
      }
      let b = mess(stueck, teil.fett);
      if (x + b > breite + 0.01 && z.length > 0) neueZeile();
      if (b > breite) {
        // Überlanges Wort (z. B. Adresse) zeichenweise trennen
        let rest = stueck;
        while (rest) {
          let n = rest.length;
          while (n > 1 && mess(rest.slice(0, n), teil.fett) > breite - x) n--;
          const stueckB = mess(rest.slice(0, n), teil.fett);
          zeilen[zeilen.length - 1].push({ text: rest.slice(0, n), fett: teil.fett, breite: stueckB });
          x += stueckB;
          rest = rest.slice(n);
          if (rest) neueZeile();
        }
        continue;
      }
      b = mess(stueck, teil.fett);
      zeilen[zeilen.length - 1].push({ text: stueck, fett: teil.fett, breite: b });
      x += b;
    }
  }
  const letzte = zeilen[zeilen.length - 1];
  while (letzte.length && letzte[letzte.length - 1].text === " ") letzte.pop();
  if (zeilen.length > 1 && letzte.length === 0) zeilen.pop();
  return zeilen;
}

/** Grundlinie innerhalb einer Zeile (Abstand von oben) */
function grundlinie(stil: Stil, s: Schrift) {
  const em = stil.groesse * PT;
  const [ob, un] = METRIK[s];
  return (zeilenhoehe(stil) - (ob + un) * em) / 2 + ob * em;
}

function zeichneZeile(doc: jsPDF, z: Wort[], x: number, yOben: number, stil: Stil, rechts = false) {
  const gesamt = z.reduce((s, w) => s + w.breite, 0);
  let cx = rechts ? x - gesamt : x;
  for (const w of z) {
    const s = schriftVon(stil, w.fett);
    if (w.text !== " ") {
      setzeSchrift(doc, s, stil.groesse);
      doc.setTextColor(w.fett && stil.farbeFett ? stil.farbeFett : stil.farbe);
      doc.text(w.text, cx, yOben + grundlinie(stil, s));
    }
    cx += w.breite;
  }
}

/** Mehrzeiliger Text an fester Stelle. Gibt die Höhe zurück. */
function textBlock(doc: jsPDF, text: string, x: number, y: number, breite: number, stil: Stil, zeichnen: boolean) {
  const zeilen = umbrechen(doc, text, breite, stil);
  const zh = zeilenhoehe(stil);
  if (zeichnen) zeilen.forEach((z, i) => zeichneZeile(doc, z, x, y + i * zh, stil));
  return zeilen.length * zh;
}

/* ------------------------------------------------------------------ */
/* Kleine Grafiken                                                     */
/* ------------------------------------------------------------------ */

function haken(doc: jsPDF, x: number, y: number, g: number, farbe: string, dicke = 0.35) {
  doc.setDrawColor(farbe);
  doc.setLineWidth(dicke);
  doc.setLineCap("round");
  doc.setLineJoin("round");
  doc.moveTo(x, y + g * 0.55);
  doc.lineTo(x + g * 0.36, y + g * 0.9);
  doc.lineTo(x + g, y + g * 0.15);
  doc.stroke();
}

function etikett(doc: jsPDF, text: string, x: number, y: number, ton: Ton, zeichnen: boolean) {
  const t = TON[ton];
  setzeSchrift(doc, "fett", 7);
  const b = doc.getTextWidth(sauber(text)) + 4;
  const h = 4.4;
  if (zeichnen) {
    doc.setFillColor(t.bg);
    doc.setDrawColor(t.rand);
    doc.setLineWidth(0.2);
    doc.roundedRect(x, y, b, h, h / 2, h / 2, ton === "navy" ? "F" : "FD");
    doc.setTextColor(t.text);
    doc.text(sauber(text), x + 2, y + 3.05);
  }
  return b;
}

function logo(doc: jsPDF, x: number, y: number, breite: number, farbe = C.navy) {
  const s = breite / 1212;
  const vbX = 3;
  doc.setFillColor(farbe);
  for (const d of LOGO_WORDMARK_PATHS) {
    const t = d.match(/[MLHVCZz]|-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/g) ?? [];
    let i = 0;
    let cmd = "";
    let cx = 0;
    let cy = 0;
    let sx = 0;
    let sy = 0;
    const n = () => parseFloat(t[i++]);
    const X = (v: number) => x + (v - vbX) * s;
    const Y = (v: number) => y + v * s;
    while (i < t.length) {
      if (/[A-Za-z]/.test(t[i])) cmd = t[i++];
      if (cmd === "M") {
        cx = n();
        cy = n();
        sx = cx;
        sy = cy;
        doc.moveTo(X(cx), Y(cy));
        cmd = "L";
      } else if (cmd === "L") {
        cx = n();
        cy = n();
        doc.lineTo(X(cx), Y(cy));
      } else if (cmd === "H") {
        cx = n();
        doc.lineTo(X(cx), Y(cy));
      } else if (cmd === "V") {
        cy = n();
        doc.lineTo(X(cx), Y(cy));
      } else if (cmd === "C") {
        const a = n(), b = n(), c = n(), e = n();
        cx = n();
        cy = n();
        doc.curveTo(X(a), Y(b), X(c), Y(e), X(cx), Y(cy));
      } else if (cmd === "Z" || cmd === "z") {
        doc.close();
        cx = sx;
        cy = sy;
        if (i < t.length && !/[A-Za-z]/.test(t[i])) i++;
      } else {
        i++;
      }
    }
    doc.fillEvenOdd();
  }
}

/* ------------------------------------------------------------------ */
/* Seiten-Layout                                                       */
/* ------------------------------------------------------------------ */

type Ctx = { doc: jsPDF; y: number; bericht: PdfBericht; origin: string };

function kopfFolgeseite(ctx: Ctx) {
  const { doc } = ctx;
  logo(doc, RAND, 12, 24);
  setzeSchrift(doc, "text", 7.5);
  doc.setTextColor(T.t55);
  doc.text(sauber(ctx.bericht.titel), SEITE_B - RAND, 15.4, { align: "right" });
  doc.setDrawColor(C.mist200);
  doc.setLineWidth(0.25);
  doc.line(RAND, 20.5, SEITE_B - RAND, 20.5);
}

function neueSeite(ctx: Ctx) {
  ctx.doc.addPage();
  kopfFolgeseite(ctx);
  ctx.y = OBEN_FOLGESEITE;
}

/** Sorgt dafür, dass `h` Millimeter auf der Seite Platz haben. */
function platz(ctx: Ctx, h: number) {
  if (ctx.y + h > UNTEN_MAX) neueSeite(ctx);
}

function kopfErsteSeite(ctx: Ctx) {
  const { doc, bericht } = ctx;
  logo(doc, RAND, 13, 32);
  const datum = new Intl.DateTimeFormat("de-CH", { day: "numeric", month: "long", year: "numeric" }).format(new Date());
  setzeSchrift(doc, "text", 8);
  doc.setTextColor(T.t55);
  doc.text(`Erstellt am ${datum}`, SEITE_B - RAND, 17.3, { align: "right" });
  doc.setDrawColor(C.mist200);
  doc.setLineWidth(0.25);
  doc.line(RAND, 23, SEITE_B - RAND, 23);

  setzeSchrift(doc, "fett", 7.5);
  doc.setTextColor(T.t45);
  doc.text(sauber(bericht.art).toUpperCase(), RAND, 31.5, { charSpace: 0.35 });

  const titelStil: Stil = { schrift: "titel", groesse: 21, faktor: 1.18, farbe: C.navy };
  const h = textBlock(doc, bericht.titel, RAND, 33.2, BREITE, titelStil, true);
  ctx.y = 33.2 + h + 2.5;

  if (bericht.chips?.length) {
    setzeSchrift(doc, "text", 7.5);
    let x = RAND;
    const hoehe = 5.2;
    for (const c of bericht.chips.map(sauber)) {
      const b = doc.getTextWidth(c) + 5;
      if (x + b > SEITE_B - RAND) {
        x = RAND;
        ctx.y += hoehe + 1.6;
      }
      doc.setFillColor(C.mist100);
      doc.roundedRect(x, ctx.y, b, hoehe, hoehe / 2, hoehe / 2, "F");
      doc.setTextColor(T.t80);
      doc.text(c, x + 2.5, ctx.y + 3.55);
      x += b + 1.6;
    }
    ctx.y += hoehe;
  }
  ctx.y += 6;
}

function fusszeilen(ctx: Ctx) {
  const { doc } = ctx;
  const n = doc.getNumberOfPages();
  const web = COMPANY.website.replace(/^https?:\/\//, "");
  for (let i = 1; i <= n; i++) {
    doc.setPage(i);
    doc.setDrawColor(C.mist200);
    doc.setLineWidth(0.25);
    doc.line(RAND, 280.5, SEITE_B - RAND, 280.5);
    setzeSchrift(doc, "text", 7);
    doc.setTextColor(T.t55);
    doc.text(`${COMPANY.name} · ${COMPANY.phone} · ${COMPANY.email} · ${web}`, RAND, 285);
    doc.text(`Seite ${i} von ${n}`, SEITE_B - RAND, 285, { align: "right" });
    setzeSchrift(doc, "text", 6.5);
    doc.setTextColor(T.t45);
    doc.text(
      `Ungebundene Versicherungsvermittlerin, im Register der FINMA eingetragen (Registernummer ${COMPANY.finmaNr})`,
      RAND,
      288.8,
    );
  }
}

/* ------------------------------------------------------------------ */
/* Blöcke                                                              */
/* ------------------------------------------------------------------ */

const FLIESS: Stil = { schrift: "text", groesse: 9.5, farbe: T.t80, farbeFett: C.navy };
const KLEIN: Stil = { schrift: "text", groesse: 7.5, faktor: 1.5, farbe: T.t55, farbeFett: T.t80 };

/** Text Zeile für Zeile, mit Seitenumbruch mitten im Absatz */
function absatz(ctx: Ctx, text: string, stil: Stil, x = RAND, breite = BREITE) {
  const zeilen = umbrechen(ctx.doc, text, breite, stil);
  const zh = zeilenhoehe(stil);
  for (const z of zeilen) {
    platz(ctx, zh);
    zeichneZeile(ctx.doc, z, x, ctx.y, stil);
    ctx.y += zh;
  }
}

function zeilenListe(doc: jsPDF, zeilen: Zeile[], x: number, y: number, breite: number, dunkel: boolean, zeichnen: boolean) {
  let h = 0;
  for (const z of zeilen) {
    const stil: Stil = {
      schrift: "text",
      groesse: 9,
      faktor: 1.5,
      farbe: dunkel ? (z.fett ? C.weiss : N.t80) : z.fett ? C.navy : T.t80,
    };
    setzeSchrift(doc, z.fett ? "fett" : "text", 9);
    const wertB = doc.getTextWidth(sauber(z.wert));
    if (z.fett) {
      h += 1.2;
      if (zeichnen) {
        doc.setDrawColor(dunkel ? N.linie : C.mist200);
        doc.setLineWidth(0.25);
        doc.line(x, y + h - 0.6, x + breite, y + h - 0.6);
      }
    }
    const labelStil = { ...stil, farbeFett: stil.farbe };
    const lz = umbrechen(doc, z.fett ? `**${z.label}**` : z.label, breite - wertB - 6, labelStil);
    const zh = zeilenhoehe(stil);
    if (zeichnen) {
      lz.forEach((l, i) => zeichneZeile(doc, l, x, y + h + i * zh, labelStil));
      zeichneZeile(doc, [{ text: sauber(z.wert), fett: !!z.fett, breite: wertB }], x + breite, y + h, labelStil, true);
    }
    h += lz.length * zh;
  }
  return h;
}

function punkteListe(doc: jsPDF, punkte: string[], x: number, y: number, breite: number, dunkel: boolean, zeichnen: boolean) {
  const stil: Stil = { schrift: "text", groesse: 9, faktor: 1.45, farbe: dunkel ? N.t80 : T.t80, farbeFett: dunkel ? C.weiss : C.navy };
  let h = 0;
  for (const p of punkte) {
    const th = textBlock(doc, p, x + 5.5, y + h, breite - 5.5, stil, zeichnen);
    if (zeichnen) haken(doc, x + 0.3, y + h + 1.2, 2.8, dunkel ? C.sky300 : C.navy);
    h += th + 1.2;
  }
  return h - (punkte.length ? 1.2 : 0);
}

function kpiReihe(doc: jsPDF, kpis: Kpi[], x: number, y: number, breite: number, zeichnen: boolean) {
  const luecke = 2.5;
  const b = (breite - luecke * (kpis.length - 1)) / kpis.length;
  const wertStil: Stil = { schrift: "titel", groesse: 16, faktor: 1.15, farbe: C.weiss };
  const labelStil: Stil = { schrift: "text", groesse: 7.5, faktor: 1.35, farbe: N.t70 };
  const subStil: Stil = { schrift: "text", groesse: 7, faktor: 1.35, farbe: N.t55 };
  const innen = b - 6;
  const hoehen = kpis.map(
    (k) =>
      zeilenhoehe(wertStil) +
      0.8 +
      umbrechen(doc, k.label, innen, labelStil).length * zeilenhoehe(labelStil) +
      (k.sub ? umbrechen(doc, k.sub, innen, subStil).length * zeilenhoehe(subStil) : 0),
  );
  const h = Math.max(...hoehen) + 6;
  if (zeichnen) {
    kpis.forEach((k, i) => {
      const kx = x + i * (b + luecke);
      doc.setFillColor(N.kachel);
      doc.roundedRect(kx, y, b, h, 2.5, 2.5, "F");
      let ky = y + 3;
      ky += textBlock(doc, k.wert, kx + 3, ky, innen, wertStil, true) + 0.8;
      ky += textBlock(doc, k.label, kx + 3, ky, innen, labelStil, true);
      if (k.sub) textBlock(doc, k.sub, kx + 3, ky, innen, subStil, true);
    });
  }
  return h;
}

function highlight(ctx: Ctx, b: Extract<PdfBlock, { art: "highlight" }>) {
  const { doc } = ctx;
  const p = 6;
  const innen = BREITE - 2 * p;
  const inhalt = (y0: number, zeichnen: boolean) => {
    let y = y0;
    const luecke = (mm: number) => {
      if (y > y0) y += mm;
    };
    if (b.label) {
      y += textBlock(doc, b.label, RAND + p, y, innen, { schrift: "text", groesse: 8.5, faktor: 1.35, farbe: N.t70 }, zeichnen);
    }
    if (b.titel) {
      luecke(1.2);
      const versatz = b.ampel ? 5 : 0;
      const stil: Stil = { schrift: "titel", groesse: 15, faktor: 1.22, farbe: C.weiss };
      if (zeichnen && b.ampel) {
        doc.setFillColor(AMPEL_PUNKT[b.ampel]);
        doc.circle(RAND + p + 1.5, y + zeilenhoehe(stil) / 2, 1.5, "F");
      }
      y += textBlock(doc, b.titel, RAND + p + versatz, y, innen - versatz, stil, zeichnen);
    }
    if (b.wert) {
      luecke(0.6);
      y += textBlock(doc, b.wert, RAND + p, y, innen, { schrift: "titel", groesse: 24, faktor: 1.15, farbe: C.weiss }, zeichnen);
      if (b.wertSub) {
        y += textBlock(doc, b.wertSub, RAND + p, y + 0.6, innen, { schrift: "text", groesse: 8, faktor: 1.4, farbe: N.t55 }, zeichnen) + 0.6;
      }
    }
    if (b.text) {
      luecke(1.5);
      y += textBlock(doc, b.text, RAND + p, y, innen, { schrift: "text", groesse: 9, faktor: 1.45, farbe: N.t80, farbeFett: C.weiss }, zeichnen);
    }
    if (b.kpis?.length) {
      luecke(3.5);
      y += kpiReihe(doc, b.kpis, RAND + p, y, innen, zeichnen);
    }
    if (b.zeilen?.length) {
      luecke(3.5);
      y += zeilenListe(doc, b.zeilen, RAND + p, y, innen, true, zeichnen);
    }
    if (b.punkte?.length) {
      luecke(3.5);
      y += punkteListe(doc, b.punkte, RAND + p, y, innen, true, zeichnen);
    }
    if (b.fuss) {
      luecke(4);
      if (zeichnen) {
        doc.setDrawColor(N.linie);
        doc.setLineWidth(0.25);
        doc.line(RAND + p, y, RAND + p + innen, y);
      }
      y += 4;
      y += textBlock(doc, b.fuss, RAND + p, y, innen, { schrift: "text", groesse: 8.5, faktor: 1.45, farbe: N.t80, farbeFett: C.weiss }, zeichnen);
    }
    return y - y0;
  };
  const h = inhalt(0, false) + 2 * p;
  platz(ctx, h);
  doc.setFillColor(C.navy);
  doc.roundedRect(RAND, ctx.y, BREITE, h, 4, 4, "F");
  inhalt(ctx.y + p, true);
  ctx.y += h;
}

function karteInhalt(doc: jsPDF, b: Extract<PdfBlock, { art: "karte" }>, x: number, y0: number, innen: number, zeichnen: boolean) {
  let y = y0;
  const titelStil: Stil = { schrift: "text", groesse: 10, faktor: 1.4, farbe: C.navy, farbeFett: C.navy };
  setzeSchrift(doc, "fett", 7);
  const badgeB = b.badge ? doc.getTextWidth(sauber(b.badge.text)) + 4 + 2.5 : 0;
  const tz = umbrechen(doc, `**${b.titel}**`, innen - badgeB, titelStil);
  const zh = zeilenhoehe(titelStil);
  if (zeichnen) tz.forEach((z, i) => zeichneZeile(doc, z, x, y + i * zh, titelStil));
  if (b.badge) {
    const letzte = tz[tz.length - 1].reduce((s, w) => s + w.breite, 0);
    etikett(doc, b.badge.text, x + letzte + 2.5, y + (tz.length - 1) * zh + (zh - 4.4) / 2, b.badge.ton, zeichnen);
  }
  y += tz.length * zh;
  if (b.wert) {
    y += 0.8;
    y += textBlock(doc, b.wert, x, y, innen, { schrift: "titel", groesse: 16, faktor: 1.2, farbe: C.navy }, zeichnen);
  }
  for (const t of b.text ?? []) {
    y += 1.2;
    y += textBlock(doc, t, x, y, innen, { schrift: "text", groesse: 9, faktor: 1.45, farbe: T.t70, farbeFett: C.navy }, zeichnen);
  }
  if (b.zeilen?.length) {
    y += 1.5;
    y += zeilenListe(doc, b.zeilen, x, y, innen, false, zeichnen);
  }
  if (b.balken) {
    const k = b.balken;
    y += 2.5;
    if (zeichnen) {
      doc.setFillColor(C.mist100);
      doc.roundedRect(x, y, innen, 2.4, 1.2, 1.2, "F");
      const w = Math.max(2.4, Math.min(k.anteil / k.skala, 1) * innen);
      doc.setFillColor(AMPEL_BALKEN[k.ton]);
      doc.roundedRect(x, y, w, 2.4, 1.2, 1.2, "F");
      const mx = x + (k.marke / k.skala) * innen;
      doc.setFillColor(C.navy);
      doc.rect(mx - 0.25, y - 1, 0.5, 4.4, "F");
      setzeSchrift(doc, "text", 7);
      doc.setTextColor(T.t55);
      doc.text(sauber(k.markeText), mx, y + 6.6, { align: "center" });
    }
    y += 8;
  }
  if (b.haken?.length) {
    y += 1.5;
    for (const hk of b.haken) {
      const stil: Stil = { schrift: "text", groesse: 9, faktor: 1.45, farbe: T.t80 };
      const th = textBlock(doc, hk.text, x + 6, y, innen - 6, stil, zeichnen);
      if (zeichnen) {
        doc.setFillColor(hk.ok ? "#10b981" : "#ef4444");
        doc.circle(x + 1.9, y + zeilenhoehe(stil) / 2, 1.9, "F");
        if (hk.ok) haken(doc, x + 0.95, y + zeilenhoehe(stil) / 2 - 0.95, 1.9, C.weiss, 0.35);
        else {
          setzeSchrift(doc, "fett", 7);
          doc.setTextColor(C.weiss);
          doc.text("!", x + 1.9, y + zeilenhoehe(stil) / 2 + 1.25, { align: "center" });
        }
      }
      y += th + 1;
    }
    y -= 1;
  }
  if (b.punkte?.length) {
    y += 1.8;
    y += punkteListe(doc, b.punkte, x, y, innen, false, zeichnen);
  }
  for (const t of b.schluss ?? []) {
    y += 1.5;
    y += textBlock(doc, t, x, y, innen, { schrift: "text", groesse: 9, faktor: 1.45, farbe: T.t70, farbeFett: C.navy }, zeichnen);
  }
  if (b.fuss) {
    y += 1.8;
    y += textBlock(doc, b.fuss, x, y, innen, { schrift: "text", groesse: 7.5, faktor: 1.45, farbe: T.t55 }, zeichnen);
  }
  return y - y0;
}

function karte(ctx: Ctx, b: Extract<PdfBlock, { art: "karte" }>) {
  const { doc } = ctx;
  const p = 5;
  const innen = BREITE - 2 * p;
  const h = karteInhalt(doc, b, RAND + p, 0, innen, false) + 2 * p - 0.5;
  platz(ctx, h);
  doc.setDrawColor(C.mist200);
  doc.setLineWidth(0.3);
  doc.roundedRect(RAND, ctx.y, BREITE, h, 3, 3, "S");
  karteInhalt(doc, b, RAND + p, ctx.y + p - 0.3, innen, true);
  ctx.y += h;
}

function statusListe(ctx: Ctx, b: Extract<PdfBlock, { art: "status" }>) {
  const { doc } = ctx;
  const p = 4.5;
  const innen = BREITE - 2 * p;
  b.items.forEach((it, idx) => {
    const inhalt = (y0: number, zeichnen: boolean) => {
      // Titel mit Etiketten
      const titelStil: Stil = { schrift: "text", groesse: 9.5, faktor: 1.4, farbe: C.navy, farbeFett: C.navy };
      setzeSchrift(doc, "fett", 7);
      const etiketten = [
        ...(it.status ? [{ text: it.status, ton: it.ton ?? ("blau" as Ton) }] : []),
        ...(it.pflicht ? [{ text: "Pflicht", ton: "navy" as Ton }] : []),
      ];
      const etB = etiketten.reduce((s, e) => s + doc.getTextWidth(sauber(e.text)) + 4 + 1.8, 0);
      const tz = umbrechen(doc, `**${it.titel}**`, innen - etB - 1, titelStil);
      const zh = zeilenhoehe(titelStil);
      if (zeichnen) tz.forEach((z, i) => zeichneZeile(doc, z, RAND + p, y0 + i * zh, titelStil));
      let ex = RAND + p + tz[tz.length - 1].reduce((s, w) => s + w.breite, 0) + 2.5;
      for (const e of etiketten) {
        ex += etikett(doc, e.text, ex, y0 + (tz.length - 1) * zh + (zh - 4.4) / 2, e.ton, zeichnen) + 1.8;
      }
      let y = y0 + tz.length * zh + 0.8;
      y += textBlock(doc, it.text, RAND + p, y, innen, { schrift: "text", groesse: 8.8, faktor: 1.45, farbe: T.t70, farbeFett: C.navy }, zeichnen);
      return y - y0;
    };
    const h = inhalt(0, false) + 2 * p - 0.6;
    platz(ctx, h);
    doc.setDrawColor(C.mist200);
    doc.setLineWidth(0.3);
    doc.roundedRect(RAND, ctx.y, BREITE, h, 3, 3, "S");
    inhalt(ctx.y + p - 0.3, true);
    ctx.y += h + (idx < b.items.length - 1 ? 2.2 : 0);
  });
}

function checkliste(ctx: Ctx, b: Extract<PdfBlock, { art: "checkliste" }>) {
  const { doc } = ctx;
  const stil: Stil = { schrift: "text", groesse: 9.5, faktor: 1.45, farbe: T.t80, farbeFett: C.navy };
  const zh = zeilenhoehe(stil);
  b.items.forEach((it, idx) => {
    const zeilen = umbrechen(doc, it.text, BREITE - 8, stil);
    const h = zeilen.length * zh;
    platz(ctx, h);
    const kasten = 3.8;
    const ky = ctx.y + (zh - kasten) / 2;
    if (it.erledigt) {
      doc.setFillColor(C.navy);
      doc.roundedRect(RAND, ky, kasten, kasten, 0.7, 0.7, "F");
      haken(doc, RAND + 0.75, ky + 0.75, kasten - 1.5, C.weiss, 0.4);
    } else {
      doc.setDrawColor(C.mist400);
      doc.setLineWidth(0.35);
      doc.roundedRect(RAND, ky, kasten, kasten, 0.7, 0.7, "S");
    }
    zeilen.forEach((z, i) => zeichneZeile(doc, z, RAND + 8, ctx.y + i * zh, stil));
    ctx.y += h + (idx < b.items.length - 1 ? 1.6 : 0);
  });
}

function schritte(ctx: Ctx, b: Extract<PdfBlock, { art: "schritte" }>) {
  const { doc } = ctx;
  const stil: Stil = { schrift: "text", groesse: 9.5, faktor: 1.45, farbe: T.t80, farbeFett: C.navy };
  b.items.forEach((t, i) => {
    const h = textBlock(doc, t, RAND + 8.5, 0, BREITE - 8.5, stil, false);
    platz(ctx, h);
    doc.setFillColor(C.navy);
    doc.circle(RAND + 2.6, ctx.y + zeilenhoehe(stil) / 2, 2.6, "F");
    setzeSchrift(doc, "fett", 7.5);
    doc.setTextColor(C.weiss);
    doc.text(String(i + 1), RAND + 2.6, ctx.y + zeilenhoehe(stil) / 2 + 0.95, { align: "center" });
    textBlock(doc, t, RAND + 8.5, ctx.y, BREITE - 8.5, stil, true);
    ctx.y += h + (i < b.items.length - 1 ? 2.2 : 0);
  });
}

function tabelle(ctx: Ctx, b: Extract<PdfBlock, { art: "tabelle" }>) {
  const { doc } = ctx;
  const summe = b.spalten.reduce((s, c) => s + c.anteil, 0);
  const pad = 2.5;
  const breiten = b.spalten.map((c) => (c.anteil / summe) * BREITE);
  const xs = breiten.map((_, i) => RAND + breiten.slice(0, i).reduce((s, w) => s + w, 0));
  const kopfStil: Stil = { schrift: "text", groesse: 7, faktor: 1.3, farbe: T.t45, farbeFett: T.t45 };
  const zellStil = (i: number): Stil => ({
    schrift: "text",
    groesse: 9,
    faktor: 1.35,
    farbe: b.spalten[i].leise ? T.t45 : C.navy,
    farbeFett: C.navy,
  });
  const unterStil: Stil = { schrift: "text", groesse: 7.5, faktor: 1.35, farbe: T.t55 };

  const kopf = () => {
    platz(ctx, 7 + 9);
    b.spalten.forEach((c, i) => {
      const t = `**${sauber(c.titel).toUpperCase()}**`;
      const z = umbrechen(doc, t, breiten[i] - 2 * pad, kopfStil)[0] ?? [];
      zeichneZeile(doc, z, c.rechts ? xs[i] + breiten[i] - pad : xs[i] + pad, ctx.y, kopfStil, c.rechts);
    });
    ctx.y += zeilenhoehe(kopfStil) + 1.4;
    doc.setDrawColor(C.mist200);
    doc.setLineWidth(0.3);
    doc.line(RAND, ctx.y, RAND + BREITE, ctx.y);
  };
  kopf();
  for (const z of b.zeilen) {
    const zellen = z.zellen.map((t, i) => {
      const stil = zellStil(i);
      const mitEtikett = z.etikett && z.etikett.spalte === i;
      const reserve = mitEtikett ? (setzeSchrift(doc, "fett", 7), doc.getTextWidth(sauber(z.etikett!.text)) + 6.5) : 0;
      const haupt = umbrechen(doc, b.spalten[i].fett && t ? `**${t}**` : t, breiten[i] - 2 * pad - reserve, stil);
      const unter = z.unter?.[i] ? umbrechen(doc, z.unter[i], breiten[i] - 2 * pad, unterStil) : [];
      return { haupt, unter, stil, h: haupt.length * zeilenhoehe(stil) + unter.length * zeilenhoehe(unterStil) };
    });
    const h = Math.max(...zellen.map((c) => c.h)) + 2 * 2.2;
    if (ctx.y + h > UNTEN_MAX) {
      neueSeite(ctx);
      kopf();
    }
    if (z.markiert) {
      doc.setFillColor(C.sky50);
      doc.rect(RAND, ctx.y + 0.15, BREITE, h - 0.3, "F");
    }
    zellen.forEach((c, i) => {
      const rechts = b.spalten[i].rechts;
      const x = rechts ? xs[i] + breiten[i] - pad : xs[i] + pad;
      let y = ctx.y + 2.2;
      c.haupt.forEach((l) => {
        zeichneZeile(doc, l, x, y, c.stil, rechts);
        y += zeilenhoehe(c.stil);
      });
      if (z.etikett && z.etikett.spalte === i) {
        const breite1 = (c.haupt[0] ?? []).reduce((s, w) => s + w.breite, 0);
        etikett(doc, z.etikett.text, x + breite1 + 2, ctx.y + 2.2 + (zeilenhoehe(c.stil) - 4.4) / 2, "navy", true);
      }
      c.unter.forEach((l) => {
        zeichneZeile(doc, l, x, y, unterStil, rechts);
        y += zeilenhoehe(unterStil);
      });
    });
    ctx.y += h;
    doc.setDrawColor(C.mist200);
    doc.setLineWidth(0.2);
    doc.line(RAND, ctx.y, RAND + BREITE, ctx.y);
  }
}

function hinweis(ctx: Ctx, b: Extract<PdfBlock, { art: "hinweis" }>) {
  const { doc } = ctx;
  const p = 4.5;
  const stil: Stil = { schrift: "text", groesse: 9, faktor: 1.45, farbe: b.ton === "rot" ? "#991b1b" : T.t80, farbeFett: b.ton === "rot" ? "#7f1d1d" : C.navy };
  const h = textBlock(doc, b.text, RAND + p, 0, BREITE - 2 * p, stil, false) + 2 * p - 0.4;
  platz(ctx, h);
  doc.setFillColor(b.ton === "rot" ? "#fef2f2" : b.ton === "gelb" ? mix(C.sun, C.weiss, 0.16) : C.sky50);
  doc.roundedRect(RAND, ctx.y, BREITE, h, 3, 3, "F");
  textBlock(doc, b.text, RAND + p, ctx.y + p - 0.2, BREITE - 2 * p, stil, true);
  ctx.y += h;
}

function aufteilung(ctx: Ctx, b: Extract<PdfBlock, { art: "aufteilung" }>) {
  const { doc } = ctx;
  platz(ctx, 12);
  const summe = b.teile.reduce((s, t) => s + t.anteil, 0) || 1;
  let x = RAND;
  doc.setFillColor(C.mist100);
  doc.roundedRect(RAND, ctx.y, BREITE, 3, 1.5, 1.5, "F");
  b.teile.forEach((t) => {
    const w = (t.anteil / summe) * BREITE;
    if (w <= 0) return;
    doc.setFillColor(t.ton === "navy" ? C.navy : C.sky300);
    doc.roundedRect(x, ctx.y, w, 3, 1.5, 1.5, "F");
    x += w;
  });
  ctx.y += 6;
  let lx = RAND;
  setzeSchrift(doc, "text", 8.5);
  b.teile.forEach((t) => {
    doc.setFillColor(t.ton === "navy" ? C.navy : C.sky300);
    doc.circle(lx + 1.2, ctx.y + 1.6, 1.2, "F");
    doc.setTextColor(T.t70);
    const s = sauber(t.label);
    doc.text(s, lx + 3.6, ctx.y + 2.6);
    lx += doc.getTextWidth(s) + 10;
  });
  ctx.y += 4;
}

function verlauf(ctx: Ctx, b: Extract<PdfBlock, { art: "verlauf" }>) {
  const { doc } = ctx;
  const h = 46;
  platz(ctx, h + 16);
  const top = ctx.y + 5;
  const alle = [...(b.band ? [...b.band.oben, ...b.band.unten] : []), ...b.linien.flatMap((l) => l.werte)];
  const max = Math.max(...alle, 1);
  const n = Math.max(b.band?.oben.length ?? 0, ...b.linien.map((l) => l.werte.length));
  const X = (i: number) => RAND + (n > 1 ? (i / (n - 1)) * BREITE : 0);
  const Y = (v: number) => top + h - (v / max) * h;

  setzeSchrift(doc, "text", 7.5);
  doc.setTextColor(T.t55);
  doc.text(sauber(b.yMax), RAND, ctx.y + 2.6);
  doc.setDrawColor(C.mist200);
  doc.setLineWidth(0.2);
  doc.setLineDashPattern([0.8, 0.8], 0);
  doc.line(RAND, top, RAND + BREITE, top);
  doc.setLineDashPattern([], 0);
  doc.line(RAND, top + h, RAND + BREITE, top + h);

  if (b.band) {
    doc.setFillColor(C.sky100);
    b.band.oben.forEach((v, i) => (i === 0 ? doc.moveTo(X(i), Y(v)) : doc.lineTo(X(i), Y(v))));
    for (let i = b.band.unten.length - 1; i >= 0; i--) doc.lineTo(X(i), Y(b.band.unten[i]));
    doc.close();
    doc.fill();
  }
  for (const l of b.linien) {
    doc.setDrawColor(l.ton === "navy" ? C.navy : C.mist400);
    doc.setLineWidth(l.ton === "navy" ? 0.6 : 0.45);
    doc.setLineCap("round");
    doc.setLineJoin("round");
    if (l.gestrichelt) doc.setLineDashPattern([1.2, 1.1], 0);
    l.werte.forEach((v, i) => (i === 0 ? doc.moveTo(X(i), Y(v)) : doc.lineTo(X(i), Y(v))));
    doc.stroke();
    doc.setLineDashPattern([], 0);
  }
  setzeSchrift(doc, "text", 7.5);
  doc.setTextColor(T.t55);
  doc.text(sauber(b.xStart), RAND, top + h + 4);
  doc.text(sauber(b.xEnde), RAND + BREITE, top + h + 4, { align: "right" });

  // Legende
  let lx = RAND;
  const ly = top + h + 9;
  const eintrag = (zeichne: () => void, text: string) => {
    zeichne();
    setzeSchrift(doc, "text", 8);
    doc.setTextColor(T.t70);
    const s = sauber(text);
    doc.text(s, lx + 6, ly + 1);
    lx += 6 + doc.getTextWidth(s) + 7;
  };
  for (const l of b.linien) {
    eintrag(() => {
      doc.setDrawColor(l.ton === "navy" ? C.navy : C.mist400);
      doc.setLineWidth(l.ton === "navy" ? 0.6 : 0.45);
      if (l.gestrichelt) doc.setLineDashPattern([1.2, 1.1], 0);
      doc.line(lx, ly, lx + 4.5, ly);
      doc.setLineDashPattern([], 0);
    }, l.label);
  }
  if (b.band) {
    const band = b.band;
    eintrag(() => {
      doc.setFillColor(C.sky100);
      doc.rect(lx, ly - 1.4, 4.5, 2.8, "F");
    }, band.label);
  }
  ctx.y = ly + 3;
}

function block(ctx: Ctx, b: PdfBlock, erster: boolean) {
  switch (b.art) {
    case "ueberschrift": {
      const stil: Stil = { schrift: "titel", groesse: 13, faktor: 1.25, farbe: C.navy };
      const h = textBlock(ctx.doc, b.text, RAND, 0, BREITE, stil, false);
      if (!erster) ctx.y += 3.5;
      platz(ctx, h + 22);
      textBlock(ctx.doc, b.text, RAND, ctx.y, BREITE, stil, true);
      ctx.y += h + 2.2;
      return;
    }
    case "text":
      absatz(ctx, b.text, b.klein ? KLEIN : FLIESS);
      return;
    case "highlight":
      return highlight(ctx, b);
    case "karte":
      return karte(ctx, b);
    case "status":
      return statusListe(ctx, b);
    case "checkliste":
      return checkliste(ctx, b);
    case "schritte":
      return schritte(ctx, b);
    case "tabelle":
      return tabelle(ctx, b);
    case "hinweis":
      return hinweis(ctx, b);
    case "aufteilung":
      return aufteilung(ctx, b);
    case "verlauf":
      return verlauf(ctx, b);
  }
}

function kontaktBox(ctx: Ctx) {
  const { doc, bericht } = ctx;
  const p = 6;
  const innen = BREITE - 2 * p;
  const titelStil: Stil = { schrift: "titel", groesse: 13, faktor: 1.25, farbe: C.navy };
  const textStil: Stil = { schrift: "text", groesse: 9, faktor: 1.45, farbe: T.t70, farbeFett: C.navy };
  const text =
    bericht.kontaktText ??
    "Wir besprechen dein Ergebnis gerne persönlich mit dir. Das Erstgespräch ist kostenlos und unverbindlich.";
  const web = COMPANY.website.replace(/^https?:\/\//, "");
  const kontakte: [string, string, string][] = [
    ["Telefon", COMPANY.phone, `tel:${COMPANY.phone.replace(/\s/g, "")}`],
    ["E-Mail", COMPANY.email, `mailto:${COMPANY.email}`],
    ["Web", web, COMPANY.website],
  ];
  const h =
    2 * p +
    textBlock(doc, "Fragen zu deiner Auswertung?", RAND + p, 0, innen, titelStil, false) +
    1 +
    textBlock(doc, text, RAND + p, 0, innen, textStil, false) +
    3.5 +
    9;
  platz(ctx, h);
  doc.setFillColor(C.sky50);
  doc.roundedRect(RAND, ctx.y, BREITE, h, 4, 4, "F");
  let y = ctx.y + p;
  y += textBlock(doc, "Fragen zu deiner Auswertung?", RAND + p, y, innen, titelStil, true) + 1;
  y += textBlock(doc, text, RAND + p, y, innen, textStil, true) + 3.5;
  let x = RAND + p;
  for (const [label, wert, href] of kontakte) {
    setzeSchrift(doc, "text", 7.5);
    doc.setTextColor(T.t55);
    doc.text(label, x, y + 2.6);
    setzeSchrift(doc, "fett", 9.5);
    doc.setTextColor(C.navy);
    doc.text(wert, x, y + 7.2);
    const b = Math.max(doc.getTextWidth(wert), 12);
    doc.link(x, y, b, 8.5, { url: href });
    x += b + 12;
  }
  ctx.y += h;
}

function rechtliches(ctx: Ctx) {
  const { doc, bericht } = ctx;
  ctx.y += 7;
  platz(ctx, 16);
  setzeSchrift(doc, "fett", 7.5);
  doc.setTextColor(T.t55);
  doc.text("Rechtliche Hinweise", RAND, ctx.y + 2.6);
  ctx.y += 4.6;
  const absaetze = [
    ...bericht.rechtliches,
    `${COMPANY.name}, ungebundene Versicherungsvermittlerin, im Register der FINMA eingetragen (Registernummer ${COMPANY.finmaNr}). Dieses PDF wurde direkt in deinem Browser erstellt.`,
  ];
  absaetze.forEach((t, i) => {
    absatz(ctx, t, KLEIN);
    if (i < absaetze.length - 1) ctx.y += 1.2;
  });
  // Link auf die Informationen nach Art. 45 VAG
  const zh = zeilenhoehe(KLEIN);
  platz(ctx, zh + 1.2);
  ctx.y += 1.2;
  const linkText = "Informationen nach Art. 45 VAG (PDF)";
  setzeSchrift(doc, "fett", 7.5);
  doc.setTextColor(C.navy);
  doc.text(linkText, RAND, ctx.y + grundlinie(KLEIN, "fett"));
  const b = doc.getTextWidth(linkText);
  doc.setDrawColor(C.sky300);
  doc.setLineWidth(0.2);
  doc.line(RAND, ctx.y + grundlinie(KLEIN, "fett") + 0.7, RAND + b, ctx.y + grundlinie(KLEIN, "fett") + 0.7);
  doc.link(RAND, ctx.y, b, zh, { url: `${ctx.origin}${VAG_PDF}` });
  ctx.y += zh;
}

/* ------------------------------------------------------------------ */
/* Öffentliche Funktionen                                              */
/* ------------------------------------------------------------------ */

export async function erstellePdf(bericht: PdfBericht): Promise<Blob> {
  const [{ jsPDF }, schriften] = await Promise.all([import("jspdf"), ladeSchriften()]);
  const doc = new jsPDF({ unit: "mm", format: "a4", compress: true, putOnlyUsedFonts: true });
  for (const [datei, name, stil] of DATEIEN) {
    doc.addFileToVFS(datei, schriften[datei]);
    doc.addFont(datei, name, stil);
  }
  doc.setProperties({
    title: sauber(bericht.titel),
    subject: sauber(bericht.art),
    author: COMPANY.name,
    creator: COMPANY.website.replace(/^https?:\/\//, ""),
    keywords: `${COMPANY.name}, ${sauber(bericht.art)}, Auswertung`,
  });
  doc.setLanguage("de-CH");

  const ctx: Ctx = {
    doc,
    y: 0,
    bericht,
    origin: typeof window !== "undefined" ? window.location.origin : COMPANY.website,
  };
  kopfErsteSeite(ctx);
  bericht.bloecke.forEach((b, i) => {
    if (i > 0) ctx.y += ABSTAND;
    block(ctx, b, i === 0);
  });
  ctx.y += ABSTAND + 2;
  kontaktBox(ctx);
  rechtliches(ctx);
  fusszeilen(ctx);
  return doc.output("blob");
}

/** Erstellt das PDF und startet den Download (auch auf iPhone und Android). */
export async function pdfHerunterladen(bericht: PdfBericht) {
  const blob = await erstellePdf(bericht);
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = bericht.dateiname;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
