#!/usr/bin/env python3
"""Plausibilitätsprüfung der importierten Prämiendaten (scripts/praemien/import_bag.py).

Aufruf: python3 scripts/praemien/validate.py 2027
Bricht mit Exit-Code 1 ab, wenn harte Fehler gefunden werden.
"""
import json
import sys
from collections import defaultdict
from pathlib import Path

jahr = sys.argv[1] if len(sys.argv) > 1 else "2027"
base = Path("src/data/praemien") / jahr
plz = json.loads((base / "plz.json").read_text(encoding="utf-8"))
kantone = {p.stem: json.loads(p.read_text(encoding="utf-8")) for p in base.glob("[A-Z][A-Z].json")}

errors: list[str] = []
soft = defaultdict(int)

# 1) Stichproben direkt aus dem gedruckten Gesamtverzeichnis (Seiten 568/569/600)
def find(kt, m, v, a, r, t=None, k="einzeln"):
    for x in kantone[kt]["tarife"]:
        if (x["m"], x["v"], x["a"], x["r"], x["k"]) == (m, v, a, r, k) and (t is None or x["t"] == t):
            return x
    return None

checks = [
    ("ZH", "STANDARD", "Agrisano", "erwachsene", 1, None, "mu", "300", 681.4),
    ("ZH", "STANDARD", "Agrisano", "erwachsene", 1, None, "ou", "2500", 525.4),
    ("ZH", "STANDARD", "Wädenswil", "erwachsene", 2, None, "ou", "2500", 403.1),
    ("AG", "STANDARD", "Birchmeier", "erwachsene", 0, None, "mu", "300", 603.7),
    ("ZH", "PRAXIS", "Agrisano", "kinder", 2, "AGRIeco", "mu", "0", 117.3),
    ("ZH", "PRAXIS", "Agrisano", "kinder", 2, "AGRIeco", "mu", "200", 106.5),
    ("ZH", "PRAXIS", "Agrisano", "kinder", 2, "AGRIeco", "ou", "600", 80.8),
]
for kt, m, v, a, r, t, side, fr, soll in checks:
    x = find(kt, m, v, a, r, t)
    ist = x[side].get(fr) if x else None
    if ist != soll:
        errors.append(f"Stichprobe {kt} {m} {v} {a} R{r} {side}/{fr}: soll {soll}, ist {ist}")

# Nicht angebotene Franchisen müssen fehlen (leere Felder in der PDF)
x = find("ZH", "STANDARD", "KPT", "erwachsene", 1)
if not x or "2000" in x["mu"] or "2000" in x["ou"]:
    errors.append("KPT ZH R1: Franchise 2000 sollte fehlen (nicht angeboten)")
x = find("ZH", "PRAXIS", "Agrisano", "kinder", 2, "AGRIeco")
if not x or "100" in x["mu"]:
    errors.append("Agrisano AGRIeco ZH R2 Kinder: Franchise 100 sollte fehlen")

# 2) Strukturprüfungen
for kt, d in kantone.items():
    tabellen = defaultdict(int)
    for x in d["tarife"]:
        tabellen[(x["m"], x["a"], x["r"])] += 1
        basis = "0" if x["a"] == "kinder" else "300"
        if x["m"] == "STANDARD" and x["k"] == "einzeln" and basis not in x["mu"]:
            errors.append(f"{kt} {x['v']} {x['a']} R{x['r']}: ordentliche Franchise {basis} fehlt")
        for side in ("mu", "ou"):
            vals = [x[side][f] for f in sorted(x[side], key=int)]
            if any(b > a + 0.05 for a, b in zip(vals, vals[1:])):
                soft["Prämie steigt mit höherer Franchise"] += 1
            if any(not (5 <= p <= 2000) for p in vals):
                errors.append(f"{kt} {x['v']} {x['a']}: unplausibler Betrag {vals}")
        for f, p in x["ou"].items():
            if f in x["mu"] and x["mu"][f] + 0.05 < p:
                soft["ohne Unfall teurer als mit Unfall"] += 1
        if not x["mu"] and not x["ou"]:
            errors.append(f"{kt} {x['v']}: Zeile ohne Prämien")
    for (m, a, r), n in tabellen.items():
        if m == "STANDARD" and n < 5:
            errors.append(f"{kt} STANDARD {a} R{r}: nur {n} Versicherer")

# 3) Jede PLZ-Region muss Standardprämien haben
fehlend = set()
for nr, orte in plz.items():
    for o in orte:
        kt, r = o["kanton"], o["region"]
        if kt not in kantone or not any(
            x["r"] == r and x["m"] == "STANDARD" for x in kantone[kt]["tarife"]
        ):
            fehlend.add((kt, r))
if fehlend:
    errors.append(f"PLZ-Regionen ohne Prämien: {sorted(fehlend)}")

total = sum(len(d["tarife"]) for d in kantone.values())
print(f"{len(kantone)} Kantone, {total} Tarifzeilen, {len(plz)} PLZ geprüft")
for k, n in soft.items():
    print(f"Hinweis: {n}× {k}")
for e in errors[:30]:
    print("FEHLER:", e)
print("OK" if not errors else f"{len(errors)} Fehler")
sys.exit(1 if errors else 0)
