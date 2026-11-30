"use client";

import { useEffect, useRef } from "react";
import { LOGO_WORDMARK_PATHS } from "./Logo";

/**
 * Slogan-Animation «Deine Finanzen. Deine Vision.» → FINSION.
 *
 * Alle Buchstaben sind Vektoren im Stil der Wortmarke: F, I, N, S und O
 * stammen direkt aus den Logo-Pfaden, D, E, A, Z und V sind in derselben
 * Strichstärke und Geometrie konstruiert. Aus «FINanzen» und «viSION»
 * bleiben die Logo-Buchstaben stehen, alle anderen verschwinden, danach
 * gleiten FIN und SION exakt an ihre Plätze in der Wortmarke. Läuft in
 * einer Schleife, pausiert ausserhalb des Bildschirms und bleibt bei
 * reduzierter Bewegung als ruhiger Slogan stehen.
 */

/* ------------------------------------------------------------------ */
/* Schrift im Logo-Stil                                                */
/* ------------------------------------------------------------------ */
const OBEN = 3.91; // Versalhöhe oben, wie im Logo
const UNTEN = 175.86; // Grundlinie
const HOEHE = UNTEN - OBEN;
const STRICH = 27.5; // Strichstärke der Wortmarke
const MITTE = (OBEN + UNTEN) / 2;

type Form = { rects?: [number, number, number, number][]; polys?: string[]; pfade?: { d: string; evenodd?: boolean }[] };
type Glyphe = { minX: number; breite: number; form: Form };

/** Grenzen der Logo-Buchstaben F I N S I O N (gemessen aus den Originalpfaden) */
const LOGO_X: [number, number][] = [
  [3.04, 168.15],
  [230.2, 258.09],
  [336.82, 486.07],
  [546.04, 669.25],
  [732.11, 759.99],
  [824.94, 1003.39],
  [1065.06, 1214.32],
];
const logoGlyphe = (i: number): Glyphe => ({
  minX: LOGO_X[i][0],
  breite: LOGO_X[i][1] - LOGO_X[i][0],
  form: { pfade: [{ d: LOGO_WORDMARK_PATHS[i], evenodd: true }] },
});

const p = (pts: [number, number][]) => pts.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(" ");

/** E: Stamm, drei Balken; der mittlere mit schrägem Ende wie beim Logo-F */
const E: Glyphe = (() => {
  const b = 118;
  const schraeg = STRICH * 0.474;
  return {
    minX: 0,
    breite: b,
    form: {
      rects: [
        [0, OBEN, STRICH, HOEHE],
        [0, OBEN, b, STRICH],
        [0, UNTEN - STRICH, b, STRICH],
      ],
      polys: [p([[0, MITTE - STRICH / 2], [b - 8, MITTE - STRICH / 2], [b - 8 - schraeg, MITTE + STRICH / 2], [0, MITTE + STRICH / 2]])],
    },
  };
})();

/** D: Stamm und Halbkreis */
const D: Glyphe = (() => {
  const r = HOEHE / 2;
  const b = 128;
  const cx = b - r;
  const ri = r - STRICH;
  return {
    minX: 0,
    breite: b,
    form: {
      pfade: [
        {
          d: `M0 ${OBEN}H${cx}A${r} ${r} 0 0 1 ${cx} ${UNTEN}H0Z M${STRICH} ${OBEN + STRICH}H${cx}A${ri} ${ri} 0 0 1 ${cx} ${UNTEN - STRICH}H${STRICH}Z`,
          evenodd: true,
        },
      ],
    },
  };
})();

/** A und V: zwei Schenkel mit flacher Spitze, Strich wie das N des Logos */
const SCHENKEL_B = 164;
const SCHENKEL_D = 29.53; // waagrechte Stärke eines schrägen Strichs
const A: Glyphe = (() => {
  const m = SCHENKEL_B / 2;
  const innenY = UNTEN - HOEHE * ((m - SCHENKEL_D) / (m - SCHENKEL_D / 2));
  return {
    minX: 0,
    breite: SCHENKEL_B,
    form: {
      polys: [
        p([[0, UNTEN], [m - SCHENKEL_D / 2, OBEN], [m + SCHENKEL_D / 2, OBEN], [SCHENKEL_B, UNTEN], [SCHENKEL_B - SCHENKEL_D, UNTEN], [m, innenY], [SCHENKEL_D, UNTEN]]),
      ],
      rects: [[34, 100.25, SCHENKEL_B - 68, STRICH]],
    },
  };
})();
const V: Glyphe = (() => {
  const m = SCHENKEL_B / 2;
  const innenY = OBEN + HOEHE * ((m - SCHENKEL_D) / (m - SCHENKEL_D / 2));
  return {
    minX: 0,
    breite: SCHENKEL_B,
    form: {
      polys: [
        p([[0, OBEN], [m - SCHENKEL_D / 2, UNTEN], [m + SCHENKEL_D / 2, UNTEN], [SCHENKEL_B, OBEN], [SCHENKEL_B - SCHENKEL_D, OBEN], [m, innenY], [SCHENKEL_D, OBEN]]),
      ],
    },
  };
})();

/** Z: zwei Balken und eine Diagonale, die leicht in die Balken greift (keine Haarlinie) */
const Z: Glyphe = (() => {
  const b = 134;
  const dz = 35.85;
  const y1 = OBEN + STRICH;
  const y2 = UNTEN - STRICH;
  const e = 4;
  const dx = ((b - dz) / (y2 - y1)) * e;
  return {
    minX: 0,
    breite: b,
    form: {
      rects: [
        [0, OBEN, b, STRICH],
        [0, UNTEN - STRICH, b, STRICH],
      ],
      polys: [p([[b - dz + dx, y1 - e], [b, y1 - e], [b, y1], [dz - dx, y2 + e], [0, y2 + e], [0, y2]])],
    },
  };
})();

const GLYPHEN: Record<string, Glyphe> = {
  D,
  E,
  A,
  V,
  Z,
  F: logoGlyphe(0),
  I: logoGlyphe(1),
  N: logoGlyphe(2),
  S: logoGlyphe(3),
  O: logoGlyphe(5),
};

/* ------------------------------------------------------------------ */
/* Satz und Endlage                                                    */
/* ------------------------------------------------------------------ */
const ABSTAND = 34; // Buchstabenabstand im Slogan (enger als im Logo)
const WORT = 85; // Wortabstand
const ZEILE_2 = 252; // Versalhöhe plus Zeilenabstand
const SKALA = 1.55; // Grösse der Wortmarke am Schluss

type Buchstabe = {
  key: string;
  glyphe: Glyphe;
  x: number;
  y: number;
  zeile: 1 | 2;
  nr: number; // Reihenfolge innerhalb der Zeile
  logo: number | null; // Platz in FINSION
  grund: number; // Deckkraft im Slogan
};

function setze(woerter: string[], y: number, zeile: 1 | 2, logo: Record<number, number>) {
  const liste: Buchstabe[] = [];
  let x = 0;
  let nr = 0;
  woerter.forEach((wort, w) => {
    if (w > 0) x += WORT - ABSTAND;
    for (const z of wort) {
      const g = z === "I" && logo[nr] === 4 ? logoGlyphe(4) : z === "N" && logo[nr] === 6 ? logoGlyphe(6) : GLYPHEN[z];
      liste.push({ key: `${zeile}-${nr}`, glyphe: g, x, y, zeile, nr, logo: logo[nr] ?? null, grund: w === 0 ? 0.42 : 1 });
      x += g.breite + ABSTAND;
      nr++;
    }
  });
  return { liste, breite: x - ABSTAND };
}

// DEINE FINANZEN: F I N (Positionen 5, 6, 7) werden zu F I N der Wortmarke
const Z1 = setze(["DEINE", "FINANZEN"], 0, 1, { 5: 0, 6: 1, 7: 2 });
// DEINE VISION: S I O N (Positionen 7, 8, 9, 10) werden zu S I O N
const Z2 = setze(["DEINE", "VISION"], ZEILE_2, 2, { 7: 3, 8: 4, 9: 5, 10: 6 });
const BREITE = Math.max(Z1.breite, Z2.breite);
const LOGO_BREITE = (LOGO_X[6][1] - LOGO_X[0][0]) * SKALA;
const LOGO_Y0 = (OBEN + UNTEN + ZEILE_2) / 2 - MITTE * SKALA;

const tf = (x: number, y: number, s = 1) => `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) scale(${s})`;
const sloganTf = (b: Buchstabe, dy = 0) => tf(b.x - b.glyphe.minX, b.y + dy);
const logoTf = (x0: number, dy = 0) => tf(x0, LOGO_Y0 + dy, SKALA);

/* ------------------------------------------------------------------ */
/* Ablauf (Sekunden)                                                   */
/* ------------------------------------------------------------------ */
const DAUER = 11;
const START = 2.3; // Beim Laden direkt mit sichtbarem Slogan einsteigen
const EIN = 0.55;
const SANFT = "cubic-bezier(0.2, 0.8, 0.2, 1)";
const GLEITEN = "cubic-bezier(0.65, 0, 0.35, 1)";

function keyframes(b: Buchstabe, logoX0: number): Keyframe[] {
  const o = (t: number) => Math.min(1, Math.max(0, t / DAUER));
  const ein = b.zeile === 1 ? 0.2 + 0.045 * b.nr : 1.05 + 0.045 * b.nr;
  const anfang: Keyframe[] = [
    { offset: 0, opacity: 0, transform: sloganTf(b, 26) },
    { offset: o(ein), opacity: 0, transform: sloganTf(b, 26), easing: SANFT },
    { offset: o(ein + EIN), opacity: b.grund, transform: sloganTf(b) },
  ];
  if (b.logo === null) {
    const versatz = 0.025 * (b.zeile === 1 ? b.nr : b.nr + 2);
    return [
      ...anfang,
      { offset: o(4.0 + versatz), opacity: b.grund, transform: sloganTf(b), easing: "ease-in-out" },
      { offset: o(4.5 + versatz), opacity: 0.12, transform: sloganTf(b) },
      { offset: o(4.95), opacity: 0.12, transform: sloganTf(b), easing: "ease-in" },
      { offset: o(5.4), opacity: 0, transform: sloganTf(b, 16) },
      { offset: 1, opacity: 0, transform: sloganTf(b, 16) },
    ];
  }
  return [
    ...anfang,
    { offset: o(5.3), opacity: 1, transform: sloganTf(b), easing: GLEITEN },
    { offset: o(6.7), opacity: 1, transform: logoTf(logoX0) },
    { offset: o(10.0), opacity: 1, transform: logoTf(logoX0), easing: "ease-in" },
    { offset: o(10.6), opacity: 0, transform: logoTf(logoX0, -14) },
    { offset: 1, opacity: 0, transform: logoTf(logoX0, -14) },
  ];
}

/* Schräger Markenbalken (wie das F-Signet) unter FIN und SION */
const NEIGUNG = Math.tan((25 * Math.PI) / 180);
type Balken = { key: string; x0: number; x1: number; y: number };
const balkenFuer = (liste: Buchstabe[], key: string): Balken => {
  const teil = liste.filter((b) => b.logo !== null);
  const erster = teil[0];
  const letzter = teil[teil.length - 1];
  return { key, x0: erster.x - 6, x1: letzter.x + letzter.glyphe.breite + 10, y: erster.y };
};
/** Links (Desktop) oder zentriert (Handy): Zeilen und Wortmarke verschieben */
type Ausrichtung = "links" | "mitte";
function anordnung(a: Ausrichtung) {
  const dx = (breite: number) => (a === "mitte" ? (BREITE - breite) / 2 : 0);
  const buchstaben = [
    ...Z1.liste.map((b) => ({ ...b, x: b.x + dx(Z1.breite) })),
    ...Z2.liste.map((b) => ({ ...b, x: b.x + dx(Z2.breite) })),
  ];
  return {
    buchstaben,
    logoX0: dx(LOGO_BREITE) - LOGO_X[0][0] * SKALA,
    balken: [balkenFuer(buchstaben.filter((b) => b.zeile === 1), "fin"), balkenFuer(buchstaben.filter((b) => b.zeile === 2), "sion")],
  };
}
const ANORDNUNG = { links: anordnung("links"), mitte: anordnung("mitte") };
const BALKEN_H = 58;
const balkenPunkte = (b: Balken) => {
  const oben = b.y + UNTEN - BALKEN_H + 10;
  const unten = b.y + UNTEN + 10;
  const v = BALKEN_H * NEIGUNG;
  return p([[b.x0 + v, oben], [b.x1 + v, oben], [b.x1, unten], [b.x0, unten]]);
};
const streck = (b: Balken, k: number) => `translate(${b.x0}px, 0px) scale(${k}, 1) translate(${-b.x0}px, 0px)`;
function balkenKeyframes(b: Balken, i: number): Keyframe[] {
  const o = (t: number) => t / DAUER;
  const t0 = 4.25 + i * 0.12;
  return [
    { offset: 0, opacity: 0, transform: streck(b, 0) },
    { offset: o(t0), opacity: 1, transform: streck(b, 0), easing: SANFT },
    { offset: o(t0 + 0.55), opacity: 1, transform: streck(b, 1) },
    { offset: o(5.3), opacity: 1, transform: streck(b, 1), easing: "ease-in" },
    { offset: o(5.75), opacity: 0, transform: streck(b, 1) },
    { offset: 1, opacity: 0, transform: streck(b, 1) },
  ];
}

function Zeichen({ form }: { form: Form }) {
  return (
    <>
      {form.rects?.map(([x, y, w, h]) => <rect key={`${x}-${y}-${w}`} x={x} y={y} width={w} height={h} />)}
      {form.polys?.map((pts) => <polygon key={pts} points={pts} />)}
      {form.pfade?.map((f) => <path key={f.d.slice(0, 24)} d={f.d} fillRule={f.evenodd ? "evenodd" : undefined} />)}
    </>
  );
}

export function SloganAnimation({ className, ausrichtung = "links" }: { className?: string; ausrichtung?: Ausrichtung }) {
  const { buchstaben, logoX0, balken: balkenListe } = ANORDNUNG[ausrichtung];
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || typeof svg.animate !== "function") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const gruppen = [...svg.querySelectorAll<SVGGElement>("[data-buchstabe]")];
    const balken = [...svg.querySelectorAll<SVGPolygonElement>("[data-balken]")];
    const optionen = { duration: DAUER * 1000, iterations: Infinity };
    const animationen = [
      ...balken.map((el) => {
        const i = Number(el.dataset.balken);
        return el.animate(balkenKeyframes(balkenListe[i], i), optionen);
      }),
      ...gruppen.map((g) => g.animate(keyframes(buchstaben[Number(g.dataset.buchstabe)], logoX0), optionen)),
    ];
    animationen.forEach((a) => (a.currentTime = START * 1000));
    const beobachter = new IntersectionObserver(([e]) => {
      animationen.forEach((a) => (e.isIntersecting ? a.play() : a.pause()));
    });
    beobachter.observe(svg);
    return () => {
      beobachter.disconnect();
      animationen.forEach((a) => a.cancel());
    };
  }, [buchstaben, logoX0, balkenListe]);

  return (
    <svg
      ref={svgRef}
      viewBox={`-4 -6 ${BREITE + 8} ${ZEILE_2 + UNTEN + 16}`}
      className={className}
      fill="currentColor"
      aria-hidden
      focusable="false"
    >
      {balkenListe.map((b, i) => (
        <polygon
          key={b.key}
          data-balken={i}
          points={balkenPunkte(b)}
          fill="var(--color-sky-200)"
          style={{ opacity: 0, transformBox: "view-box", transformOrigin: "0 0" }}
        />
      ))}
      {buchstaben.map((b, i) => (
        <g
          key={b.key}
          data-buchstabe={i}
          style={{ transform: sloganTf(b), opacity: b.grund, transformBox: "view-box", transformOrigin: "0 0" }}
        >
          <Zeichen form={b.glyphe.form} />
        </g>
      ))}
    </svg>
  );
}
