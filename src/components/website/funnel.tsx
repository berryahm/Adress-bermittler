/**
 * Gemeinsame Bausteine der Lead-Funnels (Hypotheken-Check und folgende):
 * Formatierung, Validierung, Auswahl-Elemente, Eingabefelder, Kontakt-Schritte
 * und die Analyse-Animation.
 */
import { useId } from "react";
import { IconCheck, IconPhone } from "./Icons";
import { emailPlausibel, namePlausibel, telefonPlausibel } from "@/lib/validation";

/* ------------------------------------------------------------------ */
/* Formatierung und Validierung                                        */
/* ------------------------------------------------------------------ */
export const fmt = (n: number) =>
  new Intl.NumberFormat("de-CH", { maximumFractionDigits: 0 }).format(n).replace(/’/g, "'");
export const chf = (n: number) => `CHF\u00a0${fmt(n)}`;
/** 0.3333 → «33 %», mit Stellen: 0.013 → «1.3 %» */
export const prozent = (anteil: number, stellen = 0) => `${(anteil * 100).toFixed(stellen)}\u00a0%`;
/** Formatierte Eingabe «80'000» → 80000 (leer → 0) */
export const zahl = (s: string) => Number(s.replace(/\D/g, "")) || 0;
/** Zinseingabe «1,85» oder «1.85» → 0.0185 (ungültig → NaN) */
export const zinsAnteil = (s: string) => {
  const n = Number(s.replace(",", "."));
  return s.trim() === "" ? NaN : n / 100;
};

export const NAME_RE = /^\p{L}[\p{L}\p{M}' .-]*$/u;
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;
const EMAIL_TYPOS: Record<string, string> = {
  "gmial.com": "gmail.com", "gmai.com": "gmail.com", "gamil.com": "gmail.com",
  "gmail.co": "gmail.com", "gmail.ch": "gmail.com", "bluewin.com": "bluewin.ch",
  "bluwin.ch": "bluewin.ch", "bluewin.c": "bluewin.ch", "hotmial.com": "hotmail.com",
  "hotmail.co": "hotmail.com", "outlok.com": "outlook.com", "icloud.co": "icloud.com",
  "gmx.c": "gmx.ch",
};
export const gross = (s: string) =>
  s === s.toLowerCase() || s === s.toUpperCase()
    ? s.toLowerCase().replace(/(^|[\s'-])(\p{L})/gu, (_m, a, b) => a + b.toUpperCase())
    : s;
export function normTelefon(raw: string) {
  let d = raw.replace(/[^\d+]/g, "");
  if (d.startsWith("+41")) d = d.slice(3);
  else if (d.startsWith("0041")) d = d.slice(4);
  else if (d.startsWith("41") && d.length === 11) d = d.slice(2);
  d = d.replace(/\D/g, "");
  if (d.startsWith("0")) d = d.slice(1);
  return /^[1-9]\d{8}$/.test(d) ? d : null;
}
export const fmtTelefon = (d: string) => `${d.slice(0, 2)} ${d.slice(2, 5)} ${d.slice(5, 7)} ${d.slice(7)}`;
export const gueltigePlz = (p: string) => /^\d{4}$/.test(p) && +p >= 1000 && +p <= 9699;

export function trackingAusUrl() {
  const q = new URLSearchParams(window.location.search);
  const tracking: Record<string, string> = {};
  ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "gclid", "fbclid"].forEach((k) => {
    const v = q.get(k);
    if (v) tracking[k] = v;
  });
  return tracking;
}

/* ------------------------------------------------------------------ */
/* Kontakt                                                             */
/* ------------------------------------------------------------------ */
export type Kontakt = {
  anrede: "" | "weiblich" | "männlich";
  vorname: string;
  nachname: string;
  telefon: string;
  email: string;
  /** Honeypot */
  website: string;
};
export const LEERER_KONTAKT: Kontakt = { anrede: "", vorname: "", nachname: "", telefon: "", email: "", website: "" };
export type Fehler = { text: string; feld?: string } | null;

export function pruefeKontakt(schritt: "name" | "telefon" | "email", k: Kontakt): Fehler {
  if (schritt === "name") {
    if (!k.anrede) return { text: "Bitte wähle eine Anrede.", feld: "anrede" };
    const v = k.vorname.trim().replace(/\s+/g, " ");
    const n = k.nachname.trim().replace(/\s+/g, " ");
    if (v.length < 2 || !NAME_RE.test(v)) return { text: "Bitte gib deinen Vornamen ein.", feld: "vorname" };
    if (n.length < 2 || !NAME_RE.test(n)) return { text: "Bitte gib deinen Nachnamen ein.", feld: "nachname" };
    if (!namePlausibel(v)) return { text: "Bitte gib deinen echten Vornamen ein.", feld: "vorname" };
    if (!namePlausibel(n)) return { text: "Bitte gib deinen echten Nachnamen ein.", feld: "nachname" };
    return null;
  }
  if (schritt === "telefon") {
    if (!normTelefon(k.telefon))
      return { text: "Bitte gib eine gültige Schweizer Telefonnummer ein, z. B. 079 123 45 67.", feld: "telefon" };
    return telefonPlausibel(k.telefon) ? null : { text: "Bitte gib deine echte Telefonnummer ein.", feld: "telefon" };
  }
  if (!EMAIL_RE.test(k.email.trim())) return { text: "Bitte gib eine gültige E-Mail-Adresse ein.", feld: "email" };
  return emailPlausibel(k.email) ? null : { text: "Bitte gib deine echte E-Mail-Adresse ein.", feld: "email" };
}

/** Bereinigt Namen und Telefonnummer nach erfolgreicher Prüfung */
export function kontaktBereinigt(schritt: string, k: Kontakt): Kontakt {
  if (schritt === "name")
    return { ...k, vorname: gross(k.vorname.trim().replace(/\s+/g, " ")), nachname: gross(k.nachname.trim().replace(/\s+/g, " ")) };
  if (schritt === "telefon") {
    const d = normTelefon(k.telefon);
    if (d) return { ...k, telefon: fmtTelefon(d) };
  }
  return k;
}

/* ------------------------------------------------------------------ */
/* Darstellung                                                         */
/* ------------------------------------------------------------------ */
export const inputCls =
  "mt-1.5 block h-12 w-full rounded-xl border bg-white px-3.5 text-base text-navy-900 outline-none transition placeholder:text-navy-900/35 focus:border-navy-900 focus:ring-4 focus:ring-sky-100";
export const rand = (fehler: boolean) => (fehler ? "border-red-500" : "border-mist-300");

export function Titel({ titel, sub }: { titel: string; sub: string }) {
  return (
    <>
      <h3 data-step-titel tabIndex={-1} className="font-display text-2xl font-semibold leading-tight text-navy-900 outline-none">
        {titel}
      </h3>
      <p className="mt-1.5 text-sm leading-relaxed text-navy-900/60">{sub}</p>
    </>
  );
}

export function Optionen<T extends string>({
  name,
  wert,
  optionen,
  onWahl,
}: {
  name: string;
  wert?: T;
  optionen: { v: T; titel: string; text?: string; icon?: React.ReactNode }[];
  onWahl: (v: T) => void;
}) {
  return (
    <div className="mt-5 grid grid-cols-[minmax(0,1fr)] gap-2.5" role="group" aria-label={name}>
      {optionen.map((o) => {
        const aktiv = wert === o.v;
        return (
          <button
            key={o.v}
            type="button"
            aria-pressed={aktiv}
            onClick={() => onWahl(o.v)}
            className={`flex items-center gap-4 rounded-2xl border px-4 py-3.5 text-left transition ${
              aktiv ? "border-navy-900 bg-sky-50 ring-1 ring-navy-900" : "border-mist-300 bg-white hover:border-navy-900/50"
            }`}
          >
            {o.icon && (
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-navy-900">{o.icon}</span>
            )}
            <span className="min-w-0 flex-1">
              <span className="block font-semibold text-navy-900">{o.titel}</span>
              {o.text && <span className="block text-sm text-navy-900/60">{o.text}</span>}
            </span>
            <span
              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${
                aktiv ? "border-navy-900 bg-navy-900" : "border-mist-400"
              }`}
            >
              {aktiv && <span className="h-2 w-2 rounded-full bg-white" />}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function Chips<T extends string | number>({
  label,
  hinweis,
  wert,
  optionen,
  onWahl,
  fehler,
}: {
  label: string;
  hinweis?: string;
  wert: T | null | undefined;
  optionen: { v: T; titel: string }[];
  onWahl: (v: T) => void;
  fehler?: boolean;
}) {
  return (
    <div className="mt-5">
      <p className="text-sm font-semibold text-navy-900">{label}</p>
      {hinweis && <p className="text-xs text-navy-900/55">{hinweis}</p>}
      <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label={label}>
        {optionen.map((o) => (
          <button
            key={String(o.v)}
            type="button"
            aria-pressed={wert === o.v}
            onClick={() => onWahl(o.v)}
            className={`h-11 min-w-[3.25rem] rounded-xl border px-4 text-sm font-semibold transition ${
              wert === o.v
                ? "border-navy-900 bg-navy-900 text-white"
                : `${fehler ? "border-red-500" : "border-mist-300"} text-navy-900 hover:border-navy-900/50`
            }`}
          >
            {o.titel}
          </button>
        ))}
      </div>
    </div>
  );
}

export function Mehrfach<T extends string>({
  name,
  optionen,
  gewaehlt,
  onToggle,
}: {
  name: string;
  optionen: { id: T; titel: string; text?: string }[];
  gewaehlt: T[];
  onToggle: (id: T) => void;
}) {
  return (
    <div className="mt-5 grid grid-cols-[minmax(0,1fr)] gap-2 sm:grid-cols-2" role="group" aria-label={name}>
      {optionen.map((o) => {
        const aktiv = gewaehlt.includes(o.id);
        return (
          <button
            key={o.id}
            type="button"
            aria-pressed={aktiv}
            onClick={() => onToggle(o.id)}
            className={`flex items-center gap-3 rounded-xl border px-3.5 py-3 text-left text-sm font-medium transition ${
              aktiv ? "border-navy-900 bg-sky-50 text-navy-900 ring-1 ring-navy-900" : "border-mist-300 text-navy-900/80 hover:border-navy-900/50"
            }`}
          >
            <span
              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 ${
                aktiv ? "border-navy-900 bg-navy-900 text-white" : "border-mist-400"
              }`}
            >
              {aktiv && <IconCheck className="h-3.5 w-3.5" />}
            </span>
            <span className="min-w-0">
              <span className="block">{o.titel}</span>
              {o.text && <span className="block text-xs font-normal text-navy-900/55">{o.text}</span>}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function Hinweis({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <p className="mt-3 flex items-start gap-2.5 rounded-2xl bg-sky-50 px-4 py-3 text-sm leading-relaxed text-navy-900/80">
      <span className="mt-0.5 shrink-0 text-navy-900">{icon}</span>
      <span>{children}</span>
    </p>
  );
}

/** Betrag in CHF mit Tausendertrennzeichen */
export function BetragFeld({
  label,
  wert,
  onChange,
  placeholder,
  hinweis,
  fehler,
}: {
  label: string;
  wert: string;
  onChange: (v: string) => void;
  placeholder?: string;
  hinweis?: string;
  fehler?: boolean;
}) {
  const id = useId();
  return (
    <div className="mt-4">
      <label htmlFor={id} className="block text-sm font-semibold text-navy-900">
        {label}
      </label>
      <span
        className={`mt-1.5 flex h-12 items-center overflow-hidden rounded-xl border bg-white transition focus-within:border-navy-900 focus-within:ring-4 focus-within:ring-sky-100 ${rand(!!fehler)}`}
      >
        <span aria-hidden className="flex h-full items-center border-r border-mist-200 bg-mist-50 px-3 text-base font-medium text-navy-900/70">
          CHF
        </span>
        <input
          id={id}
          value={wert}
          onChange={(e) => {
            const z = e.target.value.replace(/\D/g, "").slice(0, 9);
            onChange(z ? fmt(Number(z)) : "");
          }}
          inputMode="numeric"
          enterKeyHint="next"
          placeholder={placeholder}
          aria-describedby={hinweis ? `${id}-hinweis` : undefined}
          aria-invalid={fehler || undefined}
          className="h-full min-w-0 flex-1 bg-transparent px-3.5 text-base text-navy-900 outline-none placeholder:text-navy-900/35"
        />
      </span>
      {hinweis && (
        <p id={`${id}-hinweis`} className="mt-1 text-xs text-navy-900/55">
          {hinweis}
        </p>
      )}
    </div>
  );
}

/** Zinssatz in Prozent, z. B. «1.85» */
export function ProzentFeld({
  label,
  wert,
  onChange,
  placeholder,
  hinweis,
  fehler,
}: {
  label: string;
  wert: string;
  onChange: (v: string) => void;
  placeholder?: string;
  hinweis?: string;
  fehler?: boolean;
}) {
  const id = useId();
  return (
    <div className="mt-4">
      <label htmlFor={id} className="block text-sm font-semibold text-navy-900">
        {label}
      </label>
      <span
        className={`mt-1.5 flex h-12 items-center overflow-hidden rounded-xl border bg-white transition focus-within:border-navy-900 focus-within:ring-4 focus-within:ring-sky-100 ${rand(!!fehler)}`}
      >
        <input
          id={id}
          value={wert}
          onChange={(e) => onChange(e.target.value.replace(/[^\d.,]/g, "").replace(/([.,].*)[.,]/, "$1").slice(0, 5))}
          inputMode="decimal"
          enterKeyHint="next"
          placeholder={placeholder}
          aria-describedby={hinweis ? `${id}-hinweis` : undefined}
          aria-invalid={fehler || undefined}
          className="h-full min-w-0 flex-1 bg-transparent px-3.5 text-base text-navy-900 outline-none placeholder:text-navy-900/35"
        />
        <span aria-hidden className="flex h-full items-center border-l border-mist-200 bg-mist-50 px-3 text-base font-medium text-navy-900/70">
          %
        </span>
      </span>
      {hinweis && (
        <p id={`${id}-hinweis`} className="mt-1 text-xs text-navy-900/55">
          {hinweis}
        </p>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Kontakt-Schritte                                                    */
/* ------------------------------------------------------------------ */
export function NameSchritt({
  titel,
  sub = "Damit wir dich beim Termin richtig ansprechen.",
  k,
  setze,
  fehlerFeld,
  children,
}: {
  titel: string;
  sub?: string;
  k: Kontakt;
  setze: <K extends keyof Kontakt>(f: K, v: Kontakt[K]) => void;
  fehlerFeld?: string;
  /** Zusätzliche Felder zwischen Titel und Anrede, z. B. die Firma */
  children?: React.ReactNode;
}) {
  return (
    <>
      <Titel titel={titel} sub={sub} />
      {children}
      <div className="mt-5 flex gap-2" role="radiogroup" aria-label="Anrede">
        {(
          [
            ["weiblich", "Frau"],
            ["männlich", "Herr"],
          ] as const
        ).map(([v, l]) => (
          <button
            key={v}
            type="button"
            role="radio"
            aria-checked={k.anrede === v}
            onClick={() => setze("anrede", v)}
            className={`h-11 rounded-full border px-5 text-sm font-semibold transition ${
              k.anrede === v
                ? "border-navy-900 bg-navy-900 text-white"
                : `${fehlerFeld === "anrede" ? "border-red-500" : "border-mist-300"} text-navy-900 hover:border-navy-900`
            }`}
          >
            {l}
          </button>
        ))}
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="block text-sm font-semibold text-navy-900">
          Vorname
          <input
            value={k.vorname}
            onChange={(e) => setze("vorname", e.target.value)}
            autoComplete="given-name"
            autoCapitalize="words"
            enterKeyHint="next"
            placeholder="z. B. Anna"
            className={`${inputCls} ${rand(fehlerFeld === "vorname")}`}
          />
        </label>
        <label className="block text-sm font-semibold text-navy-900">
          Nachname
          <input
            value={k.nachname}
            onChange={(e) => setze("nachname", e.target.value)}
            autoComplete="family-name"
            autoCapitalize="words"
            enterKeyHint="next"
            placeholder="z. B. Muster"
            className={`${inputCls} ${rand(fehlerFeld === "nachname")}`}
          />
        </label>
      </div>
    </>
  );
}

export function TelefonSchritt({
  k,
  setze,
  fehlerFeld,
}: {
  k: Kontakt;
  setze: <K extends keyof Kontakt>(f: K, v: Kontakt[K]) => void;
  fehlerFeld?: string;
}) {
  return (
    <>
      <Titel titel="Unter welcher Nummer erreichen wir dich?" sub="Für die Terminvereinbarung. Kein Spam." />
      <label className="mt-5 block text-sm font-semibold text-navy-900">
        Telefonnummer
        <span
          className={`mt-1.5 flex h-12 items-center overflow-hidden rounded-xl border bg-white transition focus-within:border-navy-900 focus-within:ring-4 focus-within:ring-sky-100 ${rand(fehlerFeld === "telefon")}`}
        >
          <span className="flex h-full items-center gap-1.5 border-r border-mist-200 bg-mist-50 px-3 text-base font-medium text-navy-900/70">
            <IconPhone className="h-4 w-4" />
            +41
          </span>
          <input
            type="tel"
            value={k.telefon}
            onChange={(e) => setze("telefon", e.target.value.replace(/[^\d+ ]/g, ""))}
            onBlur={() => {
              const d = normTelefon(k.telefon);
              if (d) setze("telefon", fmtTelefon(d));
            }}
            inputMode="tel"
            autoComplete="tel-national"
            enterKeyHint="next"
            placeholder="79 123 45 67"
            className="h-full min-w-0 flex-1 bg-transparent px-3.5 text-base text-navy-900 outline-none placeholder:text-navy-900/35"
          />
        </span>
      </label>
    </>
  );
}

export function EmailSchritt({
  sub,
  k,
  setze,
  fehlerFeld,
  vorschlag,
  setVorschlag,
}: {
  sub: string;
  k: Kontakt;
  setze: <K extends keyof Kontakt>(f: K, v: Kontakt[K]) => void;
  fehlerFeld?: string;
  vorschlag: string | null;
  setVorschlag: (s: string | null) => void;
}) {
  const pruefeTippfehler = () => {
    const v = k.email.trim();
    const at = v.lastIndexOf("@");
    const fix = at > 0 ? EMAIL_TYPOS[v.slice(at + 1).toLowerCase()] : undefined;
    setVorschlag(fix ? v.slice(0, at + 1) + fix : null);
  };
  return (
    <>
      <Titel titel="Wie lautet deine E-Mail-Adresse?" sub={sub} />
      <label className="mt-5 block text-sm font-semibold text-navy-900">
        E-Mail-Adresse
        <input
          type="email"
          value={k.email}
          onChange={(e) => {
            setze("email", e.target.value);
            if (vorschlag) setVorschlag(null);
          }}
          onBlur={pruefeTippfehler}
          inputMode="email"
          autoComplete="email"
          autoCapitalize="off"
          spellCheck={false}
          enterKeyHint="go"
          placeholder="name@beispiel.ch"
          className={`${inputCls} ${rand(fehlerFeld === "email")}`}
        />
      </label>
      {vorschlag && (
        <p className="mt-2 text-sm text-navy-900/70">
          Meintest du{" "}
          <button
            type="button"
            onClick={() => {
              setze("email", vorschlag);
              setVorschlag(null);
            }}
            className="font-semibold text-navy-900 underline underline-offset-2"
          >
            {vorschlag}
          </button>
          ?
        </p>
      )}
      <input
        type="text"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden
        value={k.website}
        onChange={(e) => setze("website", e.target.value)}
        className="absolute -left-[9999px] h-0 w-0 opacity-0"
      />
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Analyse-Animation                                                   */
/* ------------------------------------------------------------------ */
export function Analyse({ titel, stand, items }: { titel: string; stand: number; items: string[] }) {
  return (
    <div className="py-4 text-center" aria-live="polite">
      <div className="mx-auto h-14 w-14 animate-spin rounded-full border-4 border-sky-100 border-t-navy-900" aria-hidden />
      <h3 className="mt-6 font-display text-2xl font-semibold text-navy-900">{titel}</h3>
      <p className="mt-1 text-sm text-navy-900/60">Einen Moment bitte, wir werten deine Angaben aus.</p>
      <ul className="mx-auto mt-6 grid max-w-sm gap-2.5 text-left">
        {items.map((t, i) => {
          const fertig = i < stand;
          const aktiv = i === stand;
          return (
            <li key={t} className={`flex items-center gap-3 text-sm transition ${fertig || aktiv ? "text-navy-900" : "text-navy-900/35"}`}>
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                  fertig ? "bg-navy-900 text-white" : aktiv ? "border-2 border-navy-900" : "border-2 border-mist-300"
                }`}
              >
                {fertig && <IconCheck className="h-3.5 w-3.5" />}
              </span>
              {t}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Spielt die Analyse-Schritte ab (schneller bei reduzierter Bewegung) */
export async function analyseAbspielen(anzahl: number, setStand: (i: number) => void) {
  const reduziert = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ms = reduziert ? 250 : 550;
  for (let i = 0; i < anzahl; i++) {
    setStand(i);
    await new Promise((r) => setTimeout(r, ms));
  }
  setStand(anzahl);
  await new Promise((r) => setTimeout(r, reduziert ? 100 : 350));
}
