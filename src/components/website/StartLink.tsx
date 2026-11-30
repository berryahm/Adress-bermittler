"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { HOME_PATH } from "@/lib/site";

/**
 * Link zur Startseite (Logo). Ist man schon auf der Startseite, lädt ein
 * Klick die Seite neu und beginnt wieder ganz oben, inklusive Animation.
 * Klicks mit Zusatztaste (neuer Tab usw.) bleiben unverändert.
 */
export function StartLink({
  className,
  children,
  ...rest
}: {
  className?: string;
  children: React.ReactNode;
  "aria-label"?: string;
}) {
  const pfad = usePathname();
  return (
    <Link
      href={HOME_PATH}
      className={className}
      onClick={(e) => {
        if (pfad !== HOME_PATH || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        e.preventDefault();
        if ("scrollRestoration" in history) history.scrollRestoration = "manual";
        window.scrollTo(0, 0);
        window.location.assign(HOME_PATH);
      }}
      {...rest}
    >
      {children}
    </Link>
  );
}
