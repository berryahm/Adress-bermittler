"use client";

import { useEffect } from "react";
import { meldeConversion } from "@/lib/tracking";

/** Meldet beim Anzeigen einer Danke-Seite eine Conversion (Google beachtet die Einwilligung). */
export function ConversionMelden({ quelle }: { quelle: string }) {
  useEffect(() => {
    meldeConversion(quelle);
  }, [quelle]);
  return null;
}
