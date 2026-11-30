/**
 * Text mit **fett** markierten Stellen. Gleiche Schreibweise wie in den
 * PDF-Auswertungen, damit Seite und PDF dieselben Texte nutzen.
 */
export function Fett({ text, className = "text-navy-900" }: { text: string; className?: string }) {
  return (
    <>
      {text.split("**").map((t, i) =>
        i % 2 === 1 ? (
          <b key={i} className={className}>
            {t}
          </b>
        ) : (
          t
        ),
      )}
    </>
  );
}
