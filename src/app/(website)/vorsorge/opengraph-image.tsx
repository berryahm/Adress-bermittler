import { ImageResponse } from "next/og";
import { LOGO_F_PATH, LOGO_WORDMARK_PATHS } from "@/components/website/Logo";

export const alt = "Finsion: Säule 3a vergleichen und Steuern sparen";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpengraphImage() {
  const topics = ["3a-Konto", "Wertschriften", "3a-Versicherung", "Kostenlos in 2 Min."];
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#172540",
          padding: "72px 80px",
          position: "relative",
          color: "white",
        }}
      >
        <svg
          viewBox="0 0 172 180"
          width="560"
          height="586"
          style={{ position: "absolute", right: -60, top: 40, opacity: 0.07 }}
        >
          <path d={LOGO_F_PATH} fill="#d1d3d8" />
        </svg>
        <svg viewBox="3 0 1212 180" width="364" height="54">
          {LOGO_WORDMARK_PATHS.map((d) => (
            <path key={d.slice(0, 16)} d={d} fill="white" fillRule="evenodd" />
          ))}
        </svg>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 76, fontWeight: 700, lineHeight: 1.05, letterSpacing: -2 }}>
            Säule 3a vergleichen und Steuern sparen.
          </div>
          <div style={{ marginTop: 24, fontSize: 32, color: "rgba(255,255,255,0.72)" }}>
            Kapital bis 65, Steuerersparnis und deine ideale Aufteilung
          </div>
        </div>
        <div style={{ display: "flex", gap: 14 }}>
          {topics.map((t) => (
            <div
              key={t}
              style={{
                display: "flex",
                padding: "12px 24px",
                borderRadius: 999,
                border: "2px solid rgba(255,255,255,0.25)",
                fontSize: 26,
              }}
            >
              {t}
            </div>
          ))}
        </div>
      </div>
    ),
    size,
  );
}
