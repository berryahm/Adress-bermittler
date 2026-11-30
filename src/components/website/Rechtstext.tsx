/**
 * Bausteine für die rechtlichen Seiten (Impressum, Datenschutz, AGB) im
 * Design der Webseite. Die Texte stammen von der bisherigen finsion.ch.
 */
import { Eyebrow } from "./Section";

export function RechtsSeite({
  titel,
  stand,
  children,
}: {
  titel: string;
  stand?: string;
  children: React.ReactNode;
}) {
  return (
    <article className="mx-auto max-w-3xl px-5 py-14 min-[380px]:px-6 sm:px-6 sm:py-20 lg:px-8">
      <Eyebrow>Rechtliches</Eyebrow>
      <h1 className="mt-3 hyphens-auto font-display text-4xl font-semibold tracking-tight text-navy-900 [overflow-wrap:anywhere] sm:text-5xl">
        {titel}
      </h1>
      {stand && <p className="mt-3 text-sm text-navy-900/55">Stand: {stand}</p>}
      <div className="mt-10 space-y-12 text-[15px] leading-relaxed text-navy-900/75 sm:text-base [&_a]:font-medium [&_a]:text-navy-900 [&_a]:underline [&_a]:decoration-mist-300 [&_a]:underline-offset-4 hover:[&_a]:decoration-navy-900 [&_strong]:font-semibold [&_strong]:text-navy-900">
        {children}
      </div>
    </article>
  );
}

export function Abschnitt({
  titel,
  id,
  children,
}: {
  titel: string;
  /** Sprungmarke, z. B. für den Link im Cookie-Banner */
  id?: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-24">
      <h2 className="hyphens-auto font-display text-xl font-semibold text-navy-900 [overflow-wrap:anywhere] sm:text-2xl">
        {titel}
      </h2>
      <div className="mt-4 space-y-4">{children}</div>
    </section>
  );
}

export function Unter({ titel, children }: { titel: string; children: React.ReactNode }) {
  return (
    <div className="pt-1">
      <h3 className="font-semibold text-navy-900">{titel}</h3>
      <div className="mt-2 space-y-3">{children}</div>
    </div>
  );
}

export function Liste({ punkte }: { punkte: React.ReactNode[] }) {
  return (
    <ul className="space-y-2">
      {punkte.map((p, i) => (
        <li key={i} className="flex gap-3">
          <span className="mt-[0.6em] h-1.5 w-1.5 shrink-0 rounded-full bg-navy-900/40" aria-hidden />
          <span className="min-w-0">{p}</span>
        </li>
      ))}
    </ul>
  );
}

export function Adresse({ zeilen }: { zeilen: React.ReactNode[] }) {
  return (
    <p>
      {zeilen.map((z, i) => (
        <span key={i} className="block">
          {z}
        </span>
      ))}
    </p>
  );
}
