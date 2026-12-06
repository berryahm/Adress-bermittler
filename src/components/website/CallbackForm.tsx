"use client";

import { useActionState, useEffect, useRef } from "react";
import {
  submitCallbackRequest,
  type CallbackFormState,
} from "@/app/(website)/actions";
import { CALLBACK_TOPICS } from "@/lib/site";
import { meldeConversion, type KontaktFuerMessung } from "@/lib/tracking";
import { wirktWieBot } from "@/lib/validation";
import { IconArrowRight, IconCheck } from "./Icons";

const initialState: CallbackFormState = { ok: false };

export type PrefillDetail = { topic?: string; message?: string };

/** Andere Komponenten (z. B. Finanz-Check) können das Formular vorbefüllen. */
export const PREFILL_EVENT = "finsion:prefill";

export function CallbackForm() {
  const [state, formAction, pending] = useActionState(
    submitCallbackRequest,
    initialState,
  );
  // Unkontrolliert (defaultValue), damit der Form-Reset von React 19 nach
  // einem Validierungsfehler die Werte aus `state.values` wiederherstellt.
  const topicRef = useRef<HTMLSelectElement>(null);
  const messageRef = useRef<HTMLTextAreaElement>(null);
  // Für die erweiterten Conversions: E-Mail und Telefon beim Absenden merken
  const kontaktRef = useRef<KontaktFuerMessung | null>(null);
  // Bot im versteckten Feld: Der Server meldet «ok», gezählt wird aber nichts
  const botRef = useRef(false);
  const absenden = (fd: FormData) => {
    kontaktRef.current = { email: String(fd.get("email") ?? ""), telefon: String(fd.get("phone") ?? "") };
    botRef.current = wirktWieBot(fd.get("company_website"));
    formAction(fd);
  };
  const errs = state.fieldErrors ?? {};
  const v = state.values;

  useEffect(() => {
    const onPrefill = (e: Event) => {
      const detail = (e as CustomEvent<PrefillDetail>).detail ?? {};
      if (detail.topic && topicRef.current) topicRef.current.value = detail.topic;
      if (detail.message && messageRef.current)
        messageRef.current.value = detail.message;
    };
    window.addEventListener(PREFILL_EVENT, onPrefill);
    return () => window.removeEventListener(PREFILL_EVENT, onPrefill);
  }, []);

  useEffect(() => {
    if (state.ok && !botRef.current) meldeConversion("kontaktformular", kontaktRef.current);
  }, [state.ok]);

  if (state.ok) {
    return (
      <div className="flex min-h-[420px] flex-col items-center justify-center text-center" role="status">
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-navy-900 text-white">
          <IconCheck className="h-8 w-8" />
        </span>
        <h3 className="mt-6 font-display text-2xl font-semibold text-navy-900">
          Danke, wir haben deine Anfrage!
        </h3>
        <p className="mt-3 max-w-sm text-navy-900/70">
          Wir melden uns so rasch wie möglich bei dir, um einen Termin für
          dein kostenloses Erstgespräch zu vereinbaren.
        </p>
      </div>
    );
  }

  return (
    <form action={absenden} noValidate className="grid gap-4 sm:grid-cols-2">
      {/* Honeypot gegen Spam-Bots */}
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Webseite
          <input type="text" name="company_website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <fieldset className="sm:col-span-2">
        <legend className="text-sm font-semibold text-navy-900">
          Anrede<span className="text-navy-500"> *</span>
        </legend>
        <div className="mt-2 flex gap-2">
          {[
            ["weiblich", "Frau"],
            ["männlich", "Herr"],
          ].map(([value, label]) => (
            <label
              key={value}
              className="relative inline-flex h-11 cursor-pointer items-center rounded-full border border-mist-300 px-5 text-sm font-medium text-navy-900 transition has-[:checked]:border-navy-900 has-[:checked]:bg-navy-900 has-[:checked]:text-white has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-navy-600 has-[:focus-visible]:ring-offset-2"
            >
              <input
                type="radio"
                name="gender"
                value={value}
                defaultChecked={v?.gender === value}
                className="sr-only"
                required
              />
              {label}
            </label>
          ))}
        </div>
        <FieldError id="gender" msg={errs.gender} />
      </fieldset>

      <Field id="firstName" defaultValue={v?.firstName} label="Vorname" autoComplete="given-name" error={errs.firstName} />
      <Field id="lastName" defaultValue={v?.lastName} label="Nachname" autoComplete="family-name" error={errs.lastName} />
      <Field
        id="phone"
        defaultValue={v?.phone}
        label="Telefon"
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        placeholder="079 123 45 67"
        error={errs.phone}
      />
      <Field
        id="email"
        defaultValue={v?.email}
        label="E-Mail"
        type="email"
        inputMode="email"
        autoComplete="email"
        placeholder="name@beispiel.ch"
        error={errs.email}
      />

      <div className="sm:col-span-2">
        <label htmlFor="topic" className="block text-sm font-semibold text-navy-900">
          Worum geht es?<span className="text-navy-500"> *</span>
        </label>
        {/* key: Der Form-Reset von React stellt bei <select> den Startwert
            wieder her. Neu aufgebaut gilt die Wahl aus `state.values`. */}
        <select
          key={v?.topic ?? ""}
          id="topic"
          name="topic"
          ref={topicRef}
          defaultValue={v?.topic ?? ""}
          aria-invalid={errs.topic ? true : undefined}
          aria-describedby={errs.topic ? "topic-error" : undefined}
          className={`mt-1.5 block h-12 w-full rounded-xl border bg-white px-3.5 text-base text-navy-900 outline-none transition focus:border-navy-900 focus:ring-4 focus:ring-sky-100 ${
            errs.topic ? "border-red-500" : "border-mist-300"
          }`}
        >
          <option value="" disabled>
            Bitte wählen …
          </option>
          {CALLBACK_TOPICS.map((t) => (
            <option key={t.id} value={t.id}>
              {t.label}
            </option>
          ))}
        </select>
        <FieldError id="topic" msg={errs.topic} />
      </div>

      <div className="sm:col-span-2">
        <label htmlFor="message" className="block text-sm font-semibold text-navy-900">
          Nachricht <span className="font-normal text-navy-900/50">(optional)</span>
        </label>
        <textarea
          id="message"
          name="message"
          rows={3}
          maxLength={2000}
          ref={messageRef}
          defaultValue={v?.message ?? ""}
          placeholder="z. B. «Meine Hypothek läuft im Sommer aus» oder beste Zeit für einen Rückruf"
          className="mt-1.5 block w-full resize-y rounded-xl border border-mist-300 bg-white px-3.5 py-3 text-base text-navy-900 outline-none transition placeholder:text-navy-900/35 focus:border-navy-900 focus:ring-4 focus:ring-sky-100"
        />
      </div>

      <div className="sm:col-span-2">
        <label className="flex items-start gap-3 text-sm leading-relaxed text-navy-900/80">
          <input
            type="checkbox"
            name="consent"
            defaultChecked={v?.consent}
            className="mt-1 h-4 w-4 shrink-0 accent-navy-900"
            aria-describedby={errs.consent ? "consent-error" : undefined}
          />
          <span>
            Ich möchte von der Finsion GmbH telefonisch oder per E-Mail
            kontaktiert werden und akzeptiere die{" "}
            <a
              href="/datenschutz"
              className="font-medium text-navy-900 underline underline-offset-2"
            >
              Datenschutzerklärung
            </a>
            .
          </span>
        </label>
        <FieldError id="consent" msg={errs.consent} />
      </div>

      {state.formError && (
        <p className="sm:col-span-2 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
          {state.formError}
        </p>
      )}

      <div className="flex flex-col gap-3 sm:col-span-2 sm:flex-row sm:items-center">
        <button
          type="submit"
          disabled={pending}
          className="inline-flex h-13 w-full items-center justify-center gap-2 rounded-full bg-navy-900 px-7 py-3.5 sm:w-auto text-base font-semibold text-white shadow-lg shadow-navy-900/20 transition hover:bg-navy-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pending ? (
            "Wird gesendet …"
          ) : (
            <>
              <span className="sm:hidden">Erstgespräch anfragen</span>
              <span className="hidden sm:inline">Kostenloses Erstgespräch anfragen</span>
            </>
          )}
          {!pending && <IconArrowRight className="h-4 w-4" />}
        </button>
        <p className="text-xs text-navy-900/55">
          100 % kostenlos &amp; unverbindlich.
        </p>
      </div>
    </form>
  );
}

function Field({
  id,
  label,
  type = "text",
  autoComplete,
  inputMode,
  placeholder,
  defaultValue,
  error,
}: {
  id: string;
  defaultValue?: string;
  label: string;
  type?: string;
  autoComplete?: string;
  inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
  placeholder?: string;
  error?: string;
}) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-semibold text-navy-900">
        {label}
        <span className="text-navy-500"> *</span>
      </label>
      <input
        id={id}
        name={id}
        type={type}
        required
        autoComplete={autoComplete}
        inputMode={inputMode}
        placeholder={placeholder}
        defaultValue={defaultValue}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`mt-1.5 block h-12 w-full rounded-xl border bg-white px-3.5 text-base text-navy-900 outline-none transition placeholder:text-navy-900/35 focus:border-navy-900 focus:ring-4 focus:ring-sky-100 ${
          error ? "border-red-500" : "border-mist-300"
        }`}
      />
      <FieldError id={id} msg={error} />
    </div>
  );
}

function FieldError({ id, msg }: { id: string; msg?: string }) {
  if (!msg) return null;
  return (
    <p id={`${id}-error`} className="mt-1.5 text-sm text-red-700" role="alert">
      {msg}
    </p>
  );
}
