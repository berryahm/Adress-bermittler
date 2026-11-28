/**
 * Eigene Illustrationen in den Finsion-Markenfarben (Navy #172540,
 * Grau #D1D3D8 + abgeleitete Blautöne). Alle Grafiken sind inline-SVG:
 * keine zusätzlichen Requests, gestochen scharf auf jedem Display.
 */
import type { ServiceId } from "@/lib/site";

const C = {
  navy: "#172540",
  navy7: "#2b3f69",
  navy5: "#5670a3",
  sky3: "#a9bbdc",
  sky2: "#c9d5ea",
  sky1: "#e4eaf5",
  mist: "#d1d3d8",
  white: "#ffffff",
  sun: "#f2bd57",
  sunEdge: "#dea443",
};

/* ------------------------------------------------------------------ */
/* Hero: Schweizer Bergpanorama mit Zuhause unter dem Schutzschild     */
/* ------------------------------------------------------------------ */
export function HeroScene({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 560 520"
      className={className}
      aria-hidden
      focusable="false"
    >
      <defs>
        <clipPath id="hero-clip">
          <circle cx="280" cy="262" r="236" />
        </clipPath>
        <linearGradient id="hero-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#dbe3f2" />
          <stop offset="1" stopColor="#f2f5fb" />
        </linearGradient>
      </defs>

      {/* F-Motiv: schräge Balken im Hintergrund */}
      <path d="M392 36h150l-22 30H370Z" fill={C.navy} className="animate-slide" />
      <path
        d="M430 78h96l-16 22h-96Z"
        fill={C.sky3}
        className="animate-slide [animation-delay:-4.5s]"
      />

      <g clipPath="url(#hero-clip)">
        <rect width="560" height="520" fill="url(#hero-sky)" />

        {/* Sonne */}
        <circle cx="168" cy="132" r="58" fill={C.sun} opacity="0.22" className="svg-anim animate-glow" />
        <circle cx="168" cy="132" r="36" fill={C.sun} />

        {/* Wolken */}
        <g fill={C.white} className="animate-drift">
          <rect x="250" y="104" width="92" height="22" rx="11" />
          <rect x="276" y="90" width="44" height="26" rx="13" />
          <rect x="70" y="196" width="70" height="18" rx="9" opacity="0.9" />
        </g>

        {/* Hintere Bergkette */}
        <path
          d="M30 410 140 250l50 50 80-110 90 130 60-60 120 150Z"
          fill={C.sky2}
        />
        <g fill={C.white}>
          <path d="m270 190-25.5 35 11.5-6 10 9 12-10 16 7Z" />
          <path d="m140 250-18.3 25 9.3-5 9 8 10-9 15 6Z" />
          <path d="m420 260-20 20 10-4 9 8 9-9 9 5Z" />
        </g>

        {/* Vordere Bergkette */}
        <path
          d="M-10 440 90 330l40 40 70-80 70 90 40-30 60 50 40-36 80 76v40H-10Z"
          fill={C.sky3}
        />

        {/* Hügel / Boden */}
        <path
          d="M-10 430c90-30 190-28 290 0s200 22 290-8v120H-10Z"
          fill="#d6dfef"
        />
        <path
          d="M-10 462c110-22 230-18 330 4s170 12 250-6v80H-10Z"
          fill={C.sky2}
        />

        {/* Weg zur Tür */}
        <path d="M262 426h26l22 74h-70Z" fill="#eef2f9" />

        {/* Baum links */}
        <rect x="150" y="372" width="7" height="54" rx="3" fill={C.navy7} />
        <circle cx="153" cy="362" r="24" fill={C.navy5} />
        <circle cx="140" cy="378" r="15" fill={C.navy5} />
        <circle cx="167" cy="380" r="13" fill={C.navy5} />

        {/* Baum rechts */}
        <rect x="392" y="384" width="6" height="42" rx="3" fill={C.navy7} />
        <circle cx="395" cy="376" r="18" fill={C.sky3} />
        <circle cx="395" cy="376" r="18" fill={C.navy5} opacity="0.55" />

        {/* Haus */}
        <rect x="302" y="282" width="16" height="40" fill={C.navy7} />
        <rect x="208" y="330" width="124" height="98" rx="2" fill={C.white} />
        <path d="M194 340 270 272l76 68Z" fill={C.navy} />
        <circle cx="270" cy="318" r="10" fill={C.sky3} stroke={C.white} strokeWidth="3" />
        <rect x="257" y="374" width="27" height="54" rx="3" fill={C.navy7} />
        <circle cx="278" cy="403" r="2" fill={C.sun} />
        <rect x="221" y="352" width="26" height="24" rx="2" fill={C.sun} />
        <rect x="294" y="352" width="26" height="24" rx="2" fill={C.sky3} />
        <path
          d="M234 352v24M221 364h26M307 352v24M294 364h26"
          stroke={C.white}
          strokeWidth="2.5"
        />
      </g>

      {/* Schutzschild über dem Zuhause */}
      <g className="svg-anim animate-bob">
        <path
          d="M412 150 452 136l40 14v34c0 28-17 47-40 56-23-9-40-28-40-56Z"
          fill={C.navy}
        />
        <path
          d="m434 186 12 12 24-26"
          fill="none"
          stroke={C.white}
          strokeWidth="7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Spot-Illustrationen je Sparte (160 × 120)                           */
/* ------------------------------------------------------------------ */
function SpotFrame({ children }: { children: React.ReactNode }) {
  return (
    <>
      <circle cx="80" cy="64" r="50" fill={C.sky1} />
      <path d="M118 12h30l-8 11h-30Z" fill={C.sky3} />
      {children}
    </>
  );
}

function Krankenkasse() {
  return (
    <SpotFrame>
      <path
        d="M14 34h14l6-12 8 24 6-12h12"
        fill="none"
        stroke={C.navy5}
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect x="36" y="42" width="78" height="52" rx="9" fill={C.white} stroke={C.sky2} strokeWidth="2" />
      <path d="M45 42h60a9 9 0 0 1 9 9v5H36v-5a9 9 0 0 1 9-9Z" fill={C.navy} />
      <rect x="46" y="66" width="34" height="5" rx="2.5" fill={C.sky2} />
      <rect x="46" y="77" width="22" height="5" rx="2.5" fill={C.sky2} />
      <circle cx="112" cy="86" r="21" fill={C.navy7} />
      <path
        d="M112 96c-8.5-6-13-10-13-15.2a6.4 6.4 0 0 1 13-1.6 6.4 6.4 0 0 1 13 1.6c0 5.2-4.5 9.2-13 15.2Z"
        fill={C.white}
      />
      <path d="M112 79.5v9M107.5 84h9" stroke={C.navy7} strokeWidth="2.6" strokeLinecap="round" />
    </SpotFrame>
  );
}

function Versicherungen() {
  return (
    <SpotFrame>
      {[
        [24, 78],
        [136, 72],
        [30, 100],
        [140, 96],
      ].map(([x, y]) => (
        <path
          key={`${x}-${y}`}
          d={`M${x} ${y}c3.2 4.8 4 6.8 0 9.4-4-2.6-3.2-4.6 0-9.4Z`}
          fill={C.sky3}
        />
      ))}
      <path d="M80 10v8" stroke={C.navy} strokeWidth="3.5" strokeLinecap="round" />
      <path
        d="M34 60c4-24 22-42 46-42s42 18 46 42c-5-6-10-6-15 0-5-6-10.5-6-15.5 0-5-6-10.5-6-15.5 0-5-6-10.5-6-15.5 0-5-6-10.5-6-15.5 0-4.5-6-9.5-6-15 0Z"
        fill={C.navy}
      />
      <path
        d="M80 18c-9 10-13 26-14.5 42M80 18c9 10 13 26 14.5 42"
        stroke={C.navy7}
        strokeWidth="2"
        fill="none"
      />
      <path d="m58 86 22-18 22 18Z" fill={C.navy5} />
      <rect x="62" y="84" width="36" height="26" rx="2" fill={C.white} />
      <rect x="76" y="94" width="9" height="16" rx="1.5" fill={C.navy7} />
      <rect x="66" y="90" width="7" height="7" rx="1" fill={C.sun} />
      <rect x="88" y="90" width="7" height="7" rx="1" fill={C.sky3} />
    </SpotFrame>
  );
}

function Vorsorge() {
  const coin = (x: number, y: number) => (
    <rect
      key={`${x}-${y}`}
      x={x}
      y={y}
      width="30"
      height="8"
      rx="4"
      fill={C.sun}
      stroke={C.sunEdge}
      strokeWidth="1.5"
    />
  );
  return (
    <SpotFrame>
      {[0, 1].map((i) => coin(30, 100 - i * 8))}
      {[0, 1, 2, 3].map((i) => coin(64, 100 - i * 8))}
      {[0, 1, 2, 3, 4, 5].map((i) => coin(98, 100 - i * 8))}
      <path d="M113 60V40" stroke={C.navy7} strokeWidth="3" strokeLinecap="round" />
      <path d="M113 48c-2-10-10-14-20-13 1 9 9 14 20 13Z" fill={C.navy5} />
      <path d="M113 42c3-10 11-13 20-11-2 9-10 13-20 11Z" fill={C.navy} />
      <path
        d="M24 64 44 50l14 8 26-24"
        fill="none"
        stroke={C.navy}
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M74 32h12v12" fill="none" stroke={C.navy} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
    </SpotFrame>
  );
}

function Hypothek() {
  return (
    <SpotFrame>
      <rect x="44" y="56" width="58" height="46" rx="2" fill={C.white} stroke={C.sky2} strokeWidth="2" />
      <path d="m34 61 39-32 39 32Z" fill={C.navy} />
      <rect x="66" y="76" width="15" height="26" rx="2" fill={C.navy7} />
      <rect x="51" y="68" width="10" height="10" rx="1.5" fill={C.sky3} />
      <rect x="86" y="68" width="10" height="10" rx="1.5" fill={C.sun} />
      <circle cx="120" cy="42" r="17" fill={C.navy7} />
      <circle cx="114.5" cy="36.5" r="3.4" fill="none" stroke={C.white} strokeWidth="2.4" />
      <circle cx="125.5" cy="47.5" r="3.4" fill="none" stroke={C.white} strokeWidth="2.4" />
      <path d="m126 34-12 16" stroke={C.white} strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="128" cy="104" r="8" fill="none" stroke={C.navy} strokeWidth="4" />
      <path d="M120 104H98M103 104v6M109 104v5" stroke={C.navy} strokeWidth="4" strokeLinecap="round" />
    </SpotFrame>
  );
}

function Steuern() {
  return (
    <SpotFrame>
      <rect x="38" y="22" width="62" height="84" rx="7" fill={C.white} stroke={C.sky2} strokeWidth="2" />
      <rect x="48" y="34" width="28" height="7" rx="3.5" fill={C.navy} />
      <rect x="48" y="50" width="42" height="4.5" rx="2.25" fill={C.sky2} />
      <rect x="48" y="60" width="34" height="4.5" rx="2.25" fill={C.sky2} />
      <rect x="48" y="70" width="38" height="4.5" rx="2.25" fill={C.sky2} />
      <rect x="48" y="80" width="24" height="4.5" rx="2.25" fill={C.sky2} />
      <rect x="106" y="28" width="34" height="48" rx="6" fill={C.navy7} />
      <rect x="111" y="33" width="24" height="10" rx="2" fill={C.sky1} />
      {[0, 1, 2].map((r) =>
        [0, 1, 2].map((c) => (
          <rect
            key={`${r}-${c}`}
            x={111 + c * 8.5}
            y={48 + r * 8.5}
            width="6"
            height="6"
            rx="1.5"
            fill={r === 2 && c === 2 ? C.sun : C.sky3}
          />
        )),
      )}
      <circle cx="98" cy="96" r="16" fill={C.navy} />
      <path
        d="m90.5 96 5 5 9.5-10"
        fill="none"
        stroke={C.white}
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </SpotFrame>
  );
}

function Kmu() {
  return (
    <SpotFrame>
      <path d="M22 108h118" stroke={C.sky2} strokeWidth="3" strokeLinecap="round" />
      <rect x="30" y="58" width="28" height="50" rx="2" fill={C.navy5} />
      {[0, 1, 2].map((r) => (
        <rect key={r} x="37" y={66 + r * 12} width="14" height="6" rx="1" fill={C.white} opacity="0.85" />
      ))}
      <rect x="56" y="24" width="48" height="84" rx="3" fill={C.navy} />
      {[0, 1, 2, 3, 4].map((r) =>
        [0, 1, 2].map((c) => (
          <rect
            key={`${r}-${c}`}
            x={63 + c * 12.5}
            y={33 + r * 13}
            width="8"
            height="8"
            rx="1.2"
            fill={(r + c) % 4 === 1 ? C.sun : C.sky3}
          />
        )),
      )}
      <rect x="74" y="94" width="12" height="14" rx="1.5" fill={C.sky1} />
      <rect x="96" y="80" width="42" height="28" rx="5" fill={C.white} stroke={C.navy} strokeWidth="3" />
      <path d="M109 80v-5a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v5" fill="none" stroke={C.navy} strokeWidth="3" />
      <path d="M96 91h42" stroke={C.navy} strokeWidth="3" />
      <rect x="113" y="87" width="8" height="8" rx="2" fill={C.sun} />
    </SpotFrame>
  );
}

const SPOTS: Record<ServiceId, () => React.ReactElement> = {
  krankenkasse: Krankenkasse,
  versicherungen: Versicherungen,
  vorsorge: Vorsorge,
  hypothek: Hypothek,
  steuern: Steuern,
  kmu: Kmu,
};

export function ServiceIllustration({
  id,
  className,
}: {
  id: ServiceId;
  className?: string;
}) {
  const Spot = SPOTS[id];
  return (
    <svg viewBox="0 0 160 120" className={className} aria-hidden focusable="false">
      <Spot />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Beratungsszene für den Kontaktbereich                               */
/* ------------------------------------------------------------------ */
export function ConsultScene({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 320 200" className={className} aria-hidden focusable="false">
      <path d="M210 18h96l-14 20h-96Z" fill={C.navy5} opacity="0.55" />
      {/* Bildschirm mit Videoberatung */}
      <rect x="40" y="30" width="170" height="112" rx="10" fill={C.white} />
      <rect x="50" y="40" width="150" height="84" rx="6" fill={C.sky1} />
      <circle cx="125" cy="72" r="15" fill={C.navy5} />
      <path d="M97 124c3-18 14-28 28-28s25 10 28 28Z" fill={C.navy5} />
      <rect x="160" y="96" width="34" height="24" rx="4" fill={C.white} />
      <circle cx="177" cy="104" r="5" fill={C.sky3} />
      <path d="M168 120c1.5-6 5-9 9-9s7.5 3 9 9Z" fill={C.sky3} />
      <rect x="110" y="142" width="30" height="16" fill={C.sky3} />
      <rect x="88" y="158" width="74" height="7" rx="3.5" fill={C.sky3} />
      {/* Sprechblasen */}
      <rect x="196" y="58" width="96" height="40" rx="12" fill={C.sun} />
      <path d="M210 98v12l14-12Z" fill={C.sun} />
      <rect x="208" y="70" width="54" height="5" rx="2.5" fill={C.navy} opacity="0.85" />
      <rect x="208" y="81" width="36" height="5" rx="2.5" fill={C.navy} opacity="0.5" />
      <rect x="222" y="118" width="84" height="34" rx="12" fill={C.navy7} />
      <path d="M290 152v10l-12-10Z" fill={C.navy7} />
      <path
        d="m238 135 6 6 12-13"
        fill="none"
        stroke={C.white}
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect x="264" y="132" width="28" height="5" rx="2.5" fill={C.white} opacity="0.7" />
    </svg>
  );
}
