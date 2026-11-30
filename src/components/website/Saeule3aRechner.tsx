"use client";

import Link from "next/link";
import { useId, useMemo, useState } from "react";
import type { PdfBericht } from "@/lib/pdf/bericht";
import { limitsFuer } from "@/lib/saeule3a";
import { IconArrowRight } from "./Icons";
import { PdfDownload } from "./PdfDownload";

const HINWEIS =
  "Vereinfachte Modellrechnung ohne Gewähr. Die effektive Steuerersparnis hängt von Wohnort, Einkommen und Zivilstand ab; die Kapitalauszahlungssteuer ist nicht berücksichtigt. Zins- und Renditeannahmen sind nicht garantiert. Wertschriften können auch an Wert verlieren.";

/** Modellannahmen – bewusst sichtbar im UI ausgewiesen. */
const RATE_ACCOUNT = 0.005; // 3a-Konto, 0.5 % p. a.
const RATE_FUNDS = 0.04; // 3a-Wertschriften, 4 % p. a. (langfristige Annahme)
const RETIREMENT_AGE = 65;
const TAX_RATES = [15, 20, 25, 30, 35];

const chf = new Intl.NumberFormat("de-CH", {
  style: "currency",
  currency: "CHF",
  maximumFractionDigits: 0,
});
const fmt = (n: number) => chf.format(Math.round(n));

/** Kapital nach `years` Jahren bei Einzahlung jeweils zu Jahresbeginn. */
function capitalPath(deposit: number, rate: number, years: number) {
  const path = [0];
  let value = 0;
  for (let y = 1; y <= years; y++) {
    value = (value + deposit) * (1 + rate);
    path.push(value);
  }
  return path;
}

/** `jahr` kommt vom Server (Schweizer Kalenderjahr), damit die Höchstbeträge stimmen. */
export function Saeule3aRechner({ jahr }: { jahr: number }) {
  const limit = limitsFuer(jahr);
  const [selfEmployed, setSelfEmployed] = useState(false);
  const [deposit, setDeposit] = useState(limit.max);
  const [age, setAge] = useState(30);
  const [taxRate, setTaxRate] = useState(25);
  const ids = useId();

  const max = selfEmployed ? limit.noPK : limit.max;
  const amount = Math.min(deposit, max);
  const years = Math.max(1, RETIREMENT_AGE - age);

  const { account, funds, taxPerYear, taxTotal } = useMemo(() => {
    const account = capitalPath(amount, RATE_ACCOUNT, years);
    const funds = capitalPath(amount, RATE_FUNDS, years);
    const taxPerYear = (amount * taxRate) / 100;
    return { account, funds, taxPerYear, taxTotal: taxPerYear * years };
  }, [amount, years, taxRate]);

  const finalAccount = account[account.length - 1];
  const finalFunds = funds[funds.length - 1];

  const bericht = (): PdfBericht => ({
    dateiname: "finsion-3a-rechnung.pdf",
    art: "Säule-3a-Rechner",
    titel: "Deine 3a-Modellrechnung",
    chips: [
      selfEmployed ? "Selbständig ohne PK" : "Angestellt mit PK",
      `${fmt(amount)} pro Jahr`,
      `${age} Jahre`,
      `Grenzsteuersatz ca. ${taxRate} %`,
    ],
    bloecke: [
      {
        art: "highlight",
        label: `Modellrechnung bis ${RETIREMENT_AGE}`,
        kpis: [
          { wert: fmt(taxPerYear), label: "Steuerersparnis pro Jahr", sub: "ca., je nach Wohnort" },
          { wert: fmt(taxTotal), label: `Steuerersparnis bis ${RETIREMENT_AGE}`, sub: `in ${years} Jahren` },
        ],
      },
      { art: "ueberschrift", text: `Mögliches Vorsorgekapital mit ${RETIREMENT_AGE}` },
      {
        art: "verlauf",
        linien: [
          { werte: funds, label: `3a-Wertschriften (${RATE_FUNDS * 100} %)`, ton: "navy" },
          { werte: account, label: `3a-Konto (${(RATE_ACCOUNT * 100).toLocaleString("de-CH")} %)`, ton: "grau", gestrichelt: true },
        ],
        xStart: `Heute, ${age} Jahre`,
        xEnde: `Mit ${RETIREMENT_AGE}`,
        yMax: fmt(finalFunds),
      },
      {
        art: "karte",
        titel: "Dein Kapital im Vergleich",
        zeilen: [
          { label: `3a-Konto (${(RATE_ACCOUNT * 100).toLocaleString("de-CH")} %)`, wert: fmt(finalAccount) },
          { label: `3a-Wertschriften (${RATE_FUNDS * 100} %)`, wert: fmt(finalFunds) },
          { label: "Mehr mit Wertschriften", wert: `+ ${fmt(finalFunds - finalAccount)}`, fett: true },
        ],
        schluss: ["Bei gleicher Einzahlung, ohne Kosten und Steuern beim Bezug gerechnet."],
      },
      {
        art: "hinweis",
        text: "**Tipp:** Im Säule-3a-Vergleich auf unserer Webseite rechnen wir mit deinem Profil, drei Szenarien und den Kosten der Anbieter.",
      },
    ],
    rechtliches: [HINWEIS],
    kontaktText: "Wir besprechen deine 3a-Strategie gerne persönlich. Das Erstgespräch ist kostenlos und unverbindlich.",
  });

  const switchStatus = (self: boolean) => {
    setSelfEmployed(self);
    setDeposit(self ? 15000 : limit.max);
  };

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-10">
      {/* Eingaben */}
      <div className="space-y-7">
        <div>
          <p className="text-sm font-semibold text-navy-900">Deine Situation</p>
          <div className="mt-2 grid grid-cols-2 gap-1 rounded-full bg-mist-100 p-1" role="radiogroup">
            {[
              [false, "Angestellt mit PK"],
              [true, "Selbständig ohne PK"],
            ].map(([val, label]) => (
              <button
                key={String(val)}
                type="button"
                role="radio"
                aria-checked={selfEmployed === val}
                onClick={() => switchStatus(val as boolean)}
                className={`h-10 rounded-full px-3 text-sm font-semibold transition ${
                  selfEmployed === val
                    ? "bg-white text-navy-900 shadow-sm"
                    : "text-navy-900/60 hover:text-navy-900"
                }`}
              >
                {label as string}
              </button>
            ))}
          </div>
        </div>

        <Slider
          id={`${ids}-deposit`}
          label="Einzahlung pro Jahr"
          value={amount}
          min={500}
          max={max}
          step={selfEmployed ? 250 : 50}
          display={fmt(amount)}
          onChange={setDeposit}
          hint={
            selfEmployed
              ? `Max. 20 % des Erwerbseinkommens, höchstens ${fmt(max)} (${limit.jahr})`
              : `Maximum ${limit.jahr}: ${fmt(max)}`
          }
        />

        <Slider
          id={`${ids}-age`}
          label="Dein Alter"
          value={age}
          min={18}
          max={64}
          step={1}
          display={`${age} Jahre`}
          onChange={setAge}
          hint={`${years} Jahre bis zur Pensionierung mit ${RETIREMENT_AGE}`}
        />

        <div>
          <p id={`${ids}-tax`} className="text-sm font-semibold text-navy-900">
            Dein Grenzsteuersatz (ca.)
          </p>
          <div className="mt-2 grid grid-cols-5 gap-2" role="radiogroup" aria-labelledby={`${ids}-tax`}>
            {TAX_RATES.map((t) => (
              <button
                key={t}
                type="button"
                role="radio"
                aria-checked={taxRate === t}
                onClick={() => setTaxRate(t)}
                className={`h-11 rounded-xl border text-sm font-semibold transition ${
                  taxRate === t
                    ? "border-navy-900 bg-navy-900 text-white"
                    : "border-mist-300 bg-white text-navy-900 hover:border-navy-900"
                }`}
              >
                {t} %
              </button>
            ))}
          </div>
          <p className="mt-2 text-xs leading-relaxed text-navy-900/55">
            Steuern auf deinen «letzten» Franken. Faustregel: Je höher Einkommen
            und Vermögen, desto höher der Satz, meist zwischen 15 und 35 %.
            Unsicher? Nimm 25 %.
          </p>
        </div>
      </div>

      {/* Ergebnis */}
      <div className="rounded-3xl bg-navy-900 p-6 text-white sm:p-8">
        <div className="grid gap-6 sm:grid-cols-2">
          <div>
            <p className="text-sm text-white/65">Steuern sparen pro Jahr</p>
            <BigMoney value={taxPerYear} />
          </div>
          <div>
            <p className="text-sm text-white/65">Steuerersparnis bis {RETIREMENT_AGE}</p>
            <BigMoney value={taxTotal} />
          </div>
        </div>

        <Chart account={account} funds={funds} startAge={age} />

        <dl className="mt-5 grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl bg-white/[0.07] p-4">
            <dt className="flex items-center gap-2 text-sm text-white/65">
              <span className="h-2.5 w-2.5 rounded-full bg-sky-300" />
              3a-Konto ({(RATE_ACCOUNT * 100).toLocaleString("de-CH")} %)
            </dt>
            <dd className="mt-1 font-display text-2xl font-semibold tabular-nums">
              {fmt(finalAccount)}
            </dd>
          </div>
          <div className="rounded-2xl bg-white p-4 text-navy-900">
            <dt className="flex items-center gap-2 text-sm text-navy-900/65">
              <span className="h-2.5 w-2.5 rounded-full bg-sun-400" />
              3a-Wertschriften ({RATE_FUNDS * 100} %)
            </dt>
            <dd className="mt-1 font-display text-2xl font-semibold tabular-nums">
              {fmt(finalFunds)}
            </dd>
          </div>
        </dl>
        <p className="mt-4 text-sm text-white/80">
          <strong className="font-semibold text-white">
            + {fmt(finalFunds - finalAccount)}
          </strong>{" "}
          mehr Vorsorgekapital mit Wertschriften bei gleicher Einzahlung.
        </p>

        <div className="mt-6 flex flex-col items-center gap-4 sm:flex-row sm:gap-6">
          <Link
            href="#kontakt"
            className="inline-flex h-12 w-full items-center justify-center gap-2 whitespace-nowrap rounded-full bg-white px-4 text-[15px] font-semibold text-navy-900 transition hover:bg-sky-100 sm:w-auto sm:px-6 sm:text-base"
          >
            3a-Strategie besprechen
            <IconArrowRight className="hidden h-4 w-4 shrink-0 min-[380px]:block" />
          </Link>
          <PdfDownload bericht={bericht} label="Rechnung als PDF" variante="link" aufDunkel />
        </div>

        <p className="mt-6 text-[11px] leading-relaxed text-white/45">{HINWEIS}</p>
      </div>
    </div>
  );
}

const plain = new Intl.NumberFormat("de-CH", { maximumFractionDigits: 0 });

function BigMoney({ value }: { value: number }) {
  return (
    <p className="mt-1 whitespace-nowrap font-display text-[28px] font-semibold leading-tight tabular-nums min-[380px]:text-[34px] xl:text-[42px]">
      <span className="mr-1.5 text-lg font-medium text-white/60">CHF</span>
      {plain.format(Math.round(value))}
    </p>
  );
}

function Slider({
  id,
  label,
  value,
  min,
  max,
  step,
  display,
  hint,
  onChange,
}: {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  display: string;
  hint?: string;
  onChange: (v: number) => void;
}) {
  const fill = ((value - min) / (max - min)) * 100;
  return (
    <div>
      <div className="flex items-baseline justify-between gap-4">
        <label htmlFor={id} className="text-sm font-semibold text-navy-900">
          {label}
        </label>
        <output htmlFor={id} className="font-display text-xl font-semibold tabular-nums text-navy-900">
          {display}
        </output>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="range-navy mt-3 w-full"
        style={{ "--fill": `${fill}%` } as React.CSSProperties}
      />
      {hint && <p className="mt-2 text-xs text-navy-900/55">{hint}</p>}
    </div>
  );
}

/** Schlanker SVG-Chart ohne Chart-Library. */
function Chart({
  account,
  funds,
  startAge,
}: {
  account: number[];
  funds: number[];
  startAge: number;
}) {
  const W = 560;
  const H = 200;
  const pad = { l: 6, r: 8, t: 16, b: 26 };
  const maxV = Math.max(...funds, 1);
  const n = funds.length - 1;
  const x = (i: number) => pad.l + (i / n) * (W - pad.l - pad.r);
  const y = (v: number) => pad.t + (1 - v / maxV) * (H - pad.t - pad.b);
  const line = (arr: number[]) =>
    arr.map((v, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join("");
  const area = (arr: number[]) =>
    `${line(arr)}L${x(n).toFixed(1)} ${y(0)}L${x(0)} ${y(0)}Z`;
  const midIdx = Math.round(n / 2);

  return (
    <figure className="mt-8">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full"
        role="img"
        aria-label={`Kapitalentwicklung bis 65: Konto ${fmt(account[n])}, Wertschriften ${fmt(funds[n])}`}
      >
        {[0.25, 0.5, 0.75].map((f) => (
          <line
            key={f}
            x1="0"
            x2={W}
            y1={pad.t + f * (H - pad.t - pad.b)}
            y2={pad.t + f * (H - pad.t - pad.b)}
            stroke="white"
            strokeOpacity="0.08"
          />
        ))}
        <defs>
          <linearGradient id="g-funds" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffffff" stopOpacity="0.14" />
            <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="g-account" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#a9bbdc" stopOpacity="0.35" />
            <stop offset="1" stopColor="#a9bbdc" stopOpacity="0.05" />
          </linearGradient>
        </defs>
        <path d={area(funds)} fill="url(#g-funds)" />
        <path d={area(account)} fill="url(#g-account)" />
        <path d={line(funds)} fill="none" stroke="#f2bd57" strokeWidth="3" strokeLinejoin="round" />
        <path d={line(account)} fill="none" stroke="#a9bbdc" strokeWidth="3" strokeLinejoin="round" />
        <circle cx={x(n)} cy={y(funds[n])} r="5" fill="#f2bd57" />
        <circle cx={x(n)} cy={y(account[n])} r="5" fill="#a9bbdc" />
        <g fill="white" fillOpacity="0.5" fontSize="12">
          <text x="2" y={H - 6}>{startAge}</text>
          <text x={x(midIdx)} y={H - 6} textAnchor="middle">{startAge + midIdx}</text>
          <text x={W - 2} y={H - 6} textAnchor="end">{RETIREMENT_AGE} Jahre</text>
        </g>
      </svg>
    </figure>
  );
}
