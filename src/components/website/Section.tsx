/** Gemeinsame Überschriften-Bausteine der Webseite (Eyebrow mit F-Schrägbalken). */

export function Eyebrow({
  children,
  tone = "dark",
}: {
  children: React.ReactNode;
  tone?: "dark" | "light";
}) {
  return (
    <p
      className={`inline-flex items-center gap-3 text-sm font-semibold uppercase tracking-[0.16em] ${
        tone === "dark" ? "text-navy-900/60" : "text-white/60"
      }`}
    >
      <span
        aria-hidden
        className={`slant inline-block h-2.5 w-6 ${
          tone === "dark" ? "bg-navy-900" : "bg-white"
        }`}
      />
      {children}
    </p>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  lead,
  center,
  id,
}: {
  eyebrow: string;
  title: React.ReactNode;
  lead?: React.ReactNode;
  center?: boolean;
  id?: string;
}) {
  return (
    <div className={center ? "mx-auto max-w-3xl text-center" : "mx-auto max-w-3xl text-center sm:mx-0 sm:text-left"}>
      <Eyebrow>{eyebrow}</Eyebrow>
      <h2
        id={id}
        className="mt-4 text-balance font-display text-[34px] font-semibold leading-[1.08] tracking-tight text-navy-900 sm:text-5xl"
      >
        {title}
      </h2>
      {lead && (
        <p className="mt-5 text-pretty text-lg leading-relaxed text-navy-900/65">{lead}</p>
      )}
    </div>
  );
}
