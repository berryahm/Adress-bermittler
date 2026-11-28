/**
 * Finsion Logo – Original-Vektorpfade aus der gelieferten EPS-Datei
 * (vector2.eps), unverändert übernommen. Farbe über `currentColor`,
 * damit dasselbe Logo auf hellem (Navy) und dunklem (Weiss) Grund
 * funktioniert. Markenfarbe: #172540.
 */

const F_PATH =
  "M36.84 88.42H15.34L3.04 114.35H36.66V175.86H62.08L63.18 113.8H145.73L158.31 88.42H62.9V30.7H168.15V3.91H36.84Z";

const WORDMARK_PATHS = [
  F_PATH,
  // I
  "M230.2 175.86H258.09V3.91H230.2Z",
  // N
  "M458.19 125L364.7 3.91H336.82V175.86H364.7V53.11L458.19 175.86H486.07V3.91H458.19Z",
  // S
  "M627.86 79.45C616.83 76.25 606.1 72.79 596.15 68.7C596.15 68.7 580.66 63.41 581.02 48.47C581.39 33.52 591.96 29.51 591.96 29.51C619.66 16.39 648.82 42.27 648.82 42.27L663.4 20.4C638.25-3.29 602.71 0.17 602.71 0.17C557.15 4 554.42 44.46 554.42 44.46C550.77 73.07 569.65 90.81 601.16 99.75C616.89 104.55 630.67 110.11 637.88 118.27C644.81 125.1 641.16 139.95 633.51 146.52C609.09 167.38 574.46 141.78 574.46 141.78L562.98 133.03L546.04 155.99C576.83 178.18 613.09 185.96 641.53 172.39C641.53 172.39 668.14 162.19 669.23 126.47C670.32 90.75 627.86 79.45 627.86 79.45Z",
  // I
  "M732.11 175.86H759.99V3.91H732.11Z",
  // O
  "M914.17 152.3C879.7 152.3 851.76 124.35 851.76 89.88C851.76 55.41 879.7 27.47 914.17 27.47C948.64 27.47 976.59 55.41 976.59 89.88C976.59 124.35 948.64 152.3 914.17 152.3ZM914.17 0.66C864.89 0.66 824.94 40.6 824.94 89.88C824.94 139.16 864.89 179.11 914.17 179.11C963.45 179.11 1003.39 139.16 1003.39 89.88C1003.39 40.6 963.45 0.66 914.17 0.66Z",
  // N
  "M1186.44 3.91V125L1092.95 3.91H1065.06V175.86H1092.95V53.11L1186.44 175.86H1214.32V3.91Z",
];

type LogoProps = {
  className?: string;
  title?: string;
};

/** Wortmarke «FINSION» (Seitenverhältnis ca. 6.7 : 1). */
export function Wordmark({ className, title = "Finsion" }: LogoProps) {
  return (
    <svg
      viewBox="3 0 1212 180"
      fill="currentColor"
      fillRule="evenodd"
      role="img"
      aria-label={title}
      className={className}
    >
      <title>{title}</title>
      {WORDMARK_PATHS.map((d) => (
        <path key={d.slice(0, 16)} d={d} />
      ))}
    </svg>
  );
}

/** Signet «F» – z. B. als Wasserzeichen oder Icon. */
export function FMark({
  className,
  title,
}: LogoProps) {
  return (
    <svg
      viewBox="0 0 172 180"
      fill="currentColor"
      className={className}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      {title && <title>{title}</title>}
      <path d={F_PATH} />
    </svg>
  );
}

export const LOGO_F_PATH = F_PATH;
export const LOGO_WORDMARK_PATHS = WORDMARK_PATHS;
