"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { HOME_PATH, PHONE_HREF } from "@/lib/site";
import { IconChat, IconPhone } from "./Icons";

/**
 * Sticky Kontaktleiste auf dem Smartphone. Solange der Rechner einer Seite
 * (#rechner) im Bild ist, blendet sie sich aus, damit sie dessen Knöpfe nicht
 * verdeckt. «Beratung» springt zum Rechner der Seite, sonst zum Kontakt.
 */
export function Kontaktleiste() {
  const [verdeckt, setVerdeckt] = useState(false);

  useEffect(() => {
    const ziel = document.getElementById("rechner");
    if (!ziel || !("IntersectionObserver" in window)) return;
    const beobachter = new IntersectionObserver(([e]) => setVerdeckt(e.isIntersecting));
    beobachter.observe(ziel);
    return () => beobachter.disconnect();
  }, []);

  return (
    <div
      inert={verdeckt}
      className={`fixed inset-x-0 bottom-0 z-30 border-t border-mist-200 bg-white/95 px-5 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur min-[380px]:px-6 transition-transform duration-300 md:hidden ${
        verdeckt ? "translate-y-full" : ""
      }`}
    >
      <div className="grid grid-cols-2 gap-2">
        <a
          href={PHONE_HREF}
          className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-mist-300 font-semibold text-navy-900"
        >
          <IconPhone className="h-4 w-4" />
          Anrufen
        </a>
        <Link
          href={`${HOME_PATH}#kontakt`}
          onClick={(e) => {
            const rechner = document.getElementById("rechner");
            if (!rechner) return;
            e.preventDefault();
            rechner.scrollIntoView({ behavior: "smooth", block: "start" });
          }}
          className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-navy-900 font-semibold text-white"
        >
          <IconChat className="h-4 w-4" />
          Beratung
        </Link>
      </div>
    </div>
  );
}
