#!/usr/bin/env python3
"""
Importiert die offiziellen Krankenkassenprämien (Grundversicherung) des
Bundesamts für Gesundheit (BAG) aus den Priminfo-Downloads und schreibt
kompakte JSON-Dateien für die Prämien-API (/api/praemien).

Quellen (jährlich Ende September / Oktober aktualisiert):
  https://www.priminfo.admin.ch/de/downloads/aktuell
    - gesamtbericht_ch-<JAHR>.pdf   «Gesamtverzeichnis aller Prämien»
    - praemienregionen-<JAHR>.xlsx  PLZ / Gemeinde -> Prämienregion

Aufruf:
  python3 scripts/praemien/import_bag.py --jahr 2027 \\
      --pdf gesamtbericht_ch-2027.pdf --regionen praemienregionen-2027.xlsx

Voraussetzungen: poppler-utils (pdftotext) und openpyxl.

Hinweis: Die gedruckte Übersicht rundet Prämien auf 10 Rappen. Sobald die
vollständige CSV von opendata.swiss vorliegt, kann sie dieses Skript ersetzen;
das Ausgabeformat bleibt gleich.
"""
from __future__ import annotations

import argparse
import html
import json
import re
import subprocess
import sys
from collections import defaultdict
from pathlib import Path

import openpyxl

# Modelltypen gemäss BAG: PRAXIS (Arztpraxis: Hausarzt/HMO), TEL_DIG
# (telefonisch/digital), PHARM (Apotheke), FLEX (flexibel)
MODELL_TITEL = {
    "Grundversicherung": "STANDARD",
    "PRAXIS": "PRAXIS",
    "TEL_DIG": "TELMED",
    "PHARM": "APOTHEKE",
    "FLEX": "FLEX",
}
NUM_RE = re.compile(r"^\d{1,4}\.\d{1,2}$")
INT_RE = re.compile(r"^\d{1,4}$")
WORD_RE = re.compile(
    r'<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">(.*?)</word>'
)
KIND_VARIANTE_RE = re.compile(
    r"(drei und mehr|trois enfants|ab 3\. kind|dès le 3|3ème enfant)", re.I
)
KIND_ZUSATZ_RE = re.compile(
    r",\s*(Ein Kind|Drei und mehr Kinder|ab 3\. Kind)\b.*$", re.I
)


def words_by_page(pdf: Path, first: int, last: int):
    out = subprocess.run(
        ["pdftotext", "-bbox", "-f", str(first), "-l", str(last), str(pdf), "-"],
        check=True,
        capture_output=True,
        text=True,
    ).stdout
    for page_no, chunk in enumerate(out.split("<page ")[1:], start=first):
        words = [
            (float(a), float(b), float(c), float(d), html.unescape(t))
            for a, b, c, d, t in WORD_RE.findall(chunk)
        ]
        yield page_no, words


def group_lines(words, tol=2.5):
    lines: list[list] = []
    for w in sorted(words, key=lambda w: (w[1], w[0])):
        if lines and abs(lines[-1][0][1] - w[1]) <= tol:
            lines[-1].append(w)
        else:
            lines.append([w])
    return [sorted(l, key=lambda w: w[0]) for l in lines]


def text_of(line):
    return " ".join(w[4] for w in line)


def parse_page(page_no, words, warnings, fallback_modell=None):
    lines = group_lines(words)
    texts = [text_of(l) for l in lines]
    def is_header(t):
        return "Region /" in t and ("Région" in t or "Regione" in t)

    if not any(is_header(t) for t in texts):
        return None

    titel = next((t for t in texts if t.startswith("Prämien –")), None)
    if titel is None:
        modell = fallback_modell  # Folgeseite einer langen Tabelle ohne Titel
    else:
        modell = MODELL_TITEL.get(titel.replace("Prämien –", "").strip())
        if not modell:
            warnings.append(f"S.{page_no}: unbekannter Modelltyp «{titel}»")
    if not modell:
        return None

    kanton_m = next(
        (re.search(r"\b20\d\d ([A-Z]{2})\b", t) for t in texts if re.search(r"\b20\d\d [A-Z]{2}\b", t)),
        None,
    )
    # Deutsche Bezeichnung steht auf allen Seiten (auch FR/IT-Kantone)
    alter_line = next((t for t in texts if "Erwachsene" in t or "Kinder /" in t), "")
    if "Junge" in alter_line:
        alter = "junge_erwachsene"
    elif "Kinder" in alter_line:
        alter = "kinder"
    else:
        alter = "erwachsene"

    hi = next(i for i, t in enumerate(texts) if is_header(t))
    header = lines[hi]
    region_word_idx = next(i for i, w in enumerate(header) if w[4] in ("Région", "Regione"))
    region = int(header[region_word_idx + 1][4])
    split_left = next(w[0] for w in header if w[4] == "Region")
    split_right = header[region_word_idx + 1][2]
    cols = []  # (x_center, side, franchise)
    for w in header:
        if INT_RE.match(w[4]) and w is not header[region_word_idx + 1]:
            side = "mu" if w[2] <= split_left else "ou" if w[0] >= split_right else None
            if side:
                cols.append(((w[0] + w[2]) / 2, side, int(w[4])))

    rows = []
    for line in lines[hi + 1 :]:
        t = text_of(line)
        if t.startswith(("Bundesamt", "Office fédéral", "Ufficio federale")):
            break
        nums = [w for w in line if NUM_RE.match(w[4])]
        name = " ".join(w[4] for w in line if not NUM_RE.match(w[4])).strip()
        if not nums:
            if name and rows:
                rows[-1]["name"] += " " + name  # Umbruch: Fortsetzung des Namens
            continue
        row = {"name": name, "mu": {}, "ou": {}}
        for w in nums:
            xc = (w[0] + w[2]) / 2
            x, side, fr = min(cols, key=lambda c: abs(c[0] - xc))
            if abs(x - xc) > 18:
                warnings.append(f"S.{page_no}: Zahl {w[4]} keiner Spalte zuordenbar ({name})")
                continue
            if str(fr) in row[side]:
                warnings.append(f"S.{page_no}: Spalte {side}/{fr} doppelt ({name})")
            row[side][str(fr)] = float(w[4])
        rows.append(row)

    return {
        "seite": page_no,
        "modell": modell,
        "kanton": kanton_m.group(1) if kanton_m else None,
        "alter": alter,
        "region": region,
        "franchisen": sorted({c[2] for c in cols}),
        "rows": rows,
    }


def split_name(name: str, modell: str):
    variante = "ab3" if KIND_VARIANTE_RE.search(name) else "einzeln"
    clean = KIND_ZUSATZ_RE.sub("", name).strip().rstrip(",")
    parts = [p.strip() for p in clean.split(",", 1)]
    versicherer = parts[0]
    tarif = parts[1] if len(parts) > 1 and modell != "STANDARD" else None
    return versicherer, tarif, variante


def import_regionen(xlsx: Path):
    wb = openpyxl.load_workbook(xlsx, read_only=True, data_only=True)
    ws = wb["B_NPA"]
    plz = defaultdict(list)
    seen = set()
    for row in ws.iter_rows(values_only=True):
        if not isinstance(row[1], int):
            continue
        _, nr, ort, kanton, region, bfs, gemeinde = row[:7]
        key = (nr, kanton, region, bfs)
        if key in seen:
            continue
        seen.add(key)
        plz[str(nr)].append(
            {"ort": ort, "kanton": kanton, "region": region, "bfs": bfs, "gemeinde": gemeinde}
        )
    return dict(sorted(plz.items()))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--jahr", type=int, required=True)
    ap.add_argument("--pdf", type=Path, required=True)
    ap.add_argument("--regionen", type=Path, required=True)
    ap.add_argument("--out", type=Path, default=Path("src/data/praemien"))
    ap.add_argument("--stand", default="")
    args = ap.parse_args()

    pages = int(
        re.search(
            r"Pages:\s+(\d+)",
            subprocess.run(["pdfinfo", str(args.pdf)], capture_output=True, text=True).stdout,
        ).group(1)
    )

    warnings: list[str] = []
    tables = []
    last_modell = None
    for page_no, words in words_by_page(args.pdf, 1, pages):
        text = " ".join(w[4] for w in words)
        if "Entsandte" in text or "détachés" in text:
            continue  # Prämien für Entsandte (EU) nicht relevant
        t = parse_page(page_no, words, warnings, last_modell)
        if t and t["kanton"]:
            tables.append(t)
            last_modell = t["modell"]

    by_kanton = defaultdict(list)
    for t in tables:
        for r in t["rows"]:
            versicherer, tarif, variante = split_name(r["name"], t["modell"])
            by_kanton[t["kanton"]].append(
                {
                    "m": t["modell"],
                    "v": versicherer,
                    "t": tarif,
                    "a": t["alter"],
                    "r": t["region"],
                    "k": variante,
                    "mu": r["mu"],
                    "ou": r["ou"],
                }
            )

    out_dir = args.out / str(args.jahr)
    out_dir.mkdir(parents=True, exist_ok=True)
    quelle = (
        f"Bundesamt für Gesundheit (BAG), Priminfo, Gesamtverzeichnis aller Prämien {args.jahr}"
        + (f" ({args.stand})" if args.stand else "")
    )
    for kanton, tarife in sorted(by_kanton.items()):
        (out_dir / f"{kanton}.json").write_text(
            json.dumps(
                {"jahr": args.jahr, "kanton": kanton, "quelle": quelle, "tarife": tarife},
                ensure_ascii=False,
                separators=(",", ":"),
            ),
            encoding="utf-8",
        )
    (out_dir / "plz.json").write_text(
        json.dumps(import_regionen(args.regionen), ensure_ascii=False, separators=(",", ":")),
        encoding="utf-8",
    )

    total = sum(len(v) for v in by_kanton.values())
    print(f"{len(tables)} Tabellen, {len(by_kanton)} Kantone, {total} Tarifzeilen -> {out_dir}")
    for w in warnings[:40]:
        print("WARNUNG:", w, file=sys.stderr)
    if warnings:
        print(f"{len(warnings)} Warnungen", file=sys.stderr)


if __name__ == "__main__":
    main()
