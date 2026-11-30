"use client";

import { useEffect, useState } from "react";
import type { PdfBericht } from "@/lib/pdf/bericht";
import { IconDownload } from "./Icons";

type Props = {
  /** Baut die Daten erst beim Klick, damit sie zum aktuellen Stand passen. */
  bericht: () => PdfBericht;
  label?: string;
  /** «knopf» = umrandeter Button, «link» = kleiner Textlink */
  variante?: "knopf" | "link";
  /** Textlink auf dunklem Grund (weiss) */
  aufDunkel?: boolean;
  className?: string;
};

/**
 * «Als PDF herunterladen» für alle Auswertungen. Das PDF entsteht im
 * Browser; jsPDF und die Schriften werden erst nachgeladen, sobald die
 * Auswertung angezeigt wird (im Leerlauf) oder spätestens beim Klick.
 */
export function PdfDownload({
  bericht,
  label = "Auswertung als PDF",
  variante = "knopf",
  aufDunkel = false,
  className = "",
}: Props) {
  const [status, setStatus] = useState<"bereit" | "laedt" | "fehler">("bereit");

  useEffect(() => {
    const laden = () => {
      import("@/lib/pdf/erstellen").then((m) => m.vorladen()).catch(() => {});
    };
    const w = window as Window & { requestIdleCallback?: (cb: () => void) => number };
    if (w.requestIdleCallback) w.requestIdleCallback(laden);
    else window.setTimeout(laden, 1500);
  }, []);

  async function klick() {
    if (status === "laedt") return;
    setStatus("laedt");
    try {
      const { pdfHerunterladen } = await import("@/lib/pdf/erstellen");
      await pdfHerunterladen(bericht());
      setStatus("bereit");
    } catch {
      setStatus("fehler");
    }
  }

  const laedt = status === "laedt";
  const inhalt = (
    <>
      {laedt ? (
        <span
          className="h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-current border-r-transparent"
          aria-hidden
        />
      ) : (
        <IconDownload className="h-4 w-4 shrink-0" />
      )}
      {laedt ? "PDF wird erstellt …" : label}
    </>
  );

  return (
    <div className={className}>
      <button
        type="button"
        onClick={klick}
        aria-busy={laedt}
        className={
          variante === "knopf"
            ? "inline-flex h-11 items-center gap-2 rounded-full border border-mist-300 bg-white px-5 text-sm font-semibold text-navy-900 transition hover:border-navy-900 disabled:opacity-60"
            : aufDunkel
              ? "inline-flex items-center gap-1.5 text-sm font-semibold text-white underline decoration-white/40 underline-offset-4 transition hover:decoration-white"
              : "inline-flex items-center gap-1.5 text-sm font-semibold text-navy-900 underline decoration-mist-300 underline-offset-4 transition hover:decoration-navy-900"
        }
      >
        {inhalt}
      </button>
      {status === "fehler" && (
        <p className={`mt-2 text-sm ${aufDunkel ? "text-white" : "text-red-700"}`} role="alert">
          Das PDF konnte gerade nicht erstellt werden. Bitte versuche es nochmals.
        </p>
      )}
    </div>
  );
}
