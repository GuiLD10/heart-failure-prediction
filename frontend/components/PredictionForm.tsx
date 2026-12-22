"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useRef, useState } from "react";
import { useForm, type UseFormRegister, type FieldErrors } from "react-hook-form";

import { EXAMPLES, FIELD_GROUPS, type Field } from "@/lib/fields";
import { predict, PredictionError } from "@/lib/predict-client";
import {
  patientSchema,
  type PatientFormValues,
  type PatientInput,
  type PredictionResult as Result,
} from "@/lib/schema";

import { PredictionResult } from "./PredictionResult";

type Status =
  | { state: "idle" }
  | { state: "loading" }
  | { state: "success"; result: Result }
  | { state: "error"; message: string };

const EMPTY_VALUES: Partial<PatientFormValues> = { RestingBP: null, Cholesterol: null };

export function PredictionForm() {
  const [status, setStatus] = useState<Status>({ state: "idle" });
  const [highRecall, setHighRecall] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<PatientFormValues, unknown, PatientInput>({
    resolver: zodResolver(patientSchema),
    defaultValues: EMPTY_VALUES,
    mode: "onTouched",
  });

  useEffect(() => () => abortRef.current?.abort(), []);

  useEffect(() => {
    if (status.state === "success" || status.state === "error") {
      resultRef.current?.focus();
    }
  }, [status.state]);

  /** Cancela a predição em andamento, para que uma resposta atrasada não apareça depois. */
  const cancelPending = () => {
    abortRef.current?.abort();
    abortRef.current = null;
  };

  const onSubmit = async (patient: PatientInput) => {
    cancelPending();
    const controller = new AbortController();
    abortRef.current = controller;

    setStatus({ state: "loading" });
    try {
      const result = await predict(
        patient,
        highRecall ? "high_recall" : "default",
        controller.signal,
      );
      // A resposta pode ter chegado depois de "Limpar"/"Exemplo" ou de um novo envio.
      if (controller.signal.aborted) return;
      setStatus({ state: "success", result });
    } catch (error) {
      if (controller.signal.aborted) return;
      const message =
        error instanceof PredictionError ? error.message : "Erro inesperado. Tente novamente.";
      setStatus({ state: "error", message });
    }
  };

  const fillExample = (key: keyof typeof EXAMPLES) => {
    cancelPending();
    reset(EXAMPLES[key].values);
    setStatus({ state: "idle" });
  };

  const clear = () => {
    cancelPending();
    reset(EMPTY_VALUES);
    setStatus({ state: "idle" });
  };

  const loading = status.state === "loading";

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <form
        onSubmit={(event) => void handleSubmit(onSubmit)(event)}
        noValidate
        aria-describedby="form-ajuda"
      >
        <p id="form-ajuda" className="mb-3 text-sm text-ink-2">
          Todos os campos são obrigatórios, exceto pressão e colesterol.
        </p>
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <span className="text-sm text-ink-2">Preencher com:</span>
          {(Object.keys(EXAMPLES) as (keyof typeof EXAMPLES)[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => fillExample(key)}
              className="rounded-md border border-border px-3 py-1.5 text-sm hover:bg-surface-2"
            >
              {EXAMPLES[key].label}
            </button>
          ))}
        </div>

        <div className="space-y-6">
          {FIELD_GROUPS.map((group) => (
            <fieldset
              key={group.title}
              className="rounded-xl border border-border bg-surface p-5 shadow-sm"
            >
              <legend className="px-1 text-base font-semibold">{group.title}</legend>
              <p className="mb-4 text-sm text-ink-2">{group.description}</p>
              <div className="grid gap-4 sm:grid-cols-2">
                {group.fields.map((field) => (
                  <FormField key={field.name} field={field} register={register} errors={errors} />
                ))}
              </div>
            </fieldset>
          ))}
        </div>

        <div className="mt-6 rounded-xl border border-border bg-surface p-5 shadow-sm">
          <label className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              checked={highRecall}
              onChange={(e) => setHighRecall(e.target.checked)}
              className="mt-1 h-4 w-4 accent-[var(--accent)]"
            />
            <span>
              <span className="font-medium">Priorizar recall (limiar de 40%)</span>
              <span className="block text-sm text-ink-2">
                Reduz falsos negativos (doentes classificados como saudáveis), em troca de mais
                falsos positivos. Indicado para triagem.
              </span>
            </span>
          </label>

          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-md bg-accent px-5 py-2.5 font-medium text-accent-ink hover:opacity-90 disabled:cursor-wait disabled:opacity-60"
            >
              {loading && (
                <span
                  aria-hidden
                  className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
                />
              )}
              {loading ? "Calculando…" : "Calcular risco"}
            </button>
            <button
              type="button"
              onClick={clear}
              className="rounded-md border border-border px-5 py-2.5 font-medium hover:bg-surface-2"
            >
              Limpar
            </button>
          </div>
        </div>
      </form>

      <div
        ref={resultRef}
        tabIndex={-1}
        aria-live="polite"
        className="outline-none lg:sticky lg:top-6 lg:self-start"
      >
        {status.state === "success" && <PredictionResult result={status.result} />}
        {status.state === "error" && (
          <div role="alert" className="rounded-xl border border-critical bg-danger-bg p-6">
            <p className="font-semibold">Não foi possível calcular o risco</p>
            <p className="mt-1 text-sm">{status.message}</p>
          </div>
        )}
        {status.state === "loading" && (
          <div className="animate-pulse rounded-xl border border-border bg-surface p-6" aria-busy>
            <div className="h-4 w-24 rounded bg-surface-2" />
            <div className="mt-3 h-7 w-3/4 rounded bg-surface-2" />
            <div className="mt-5 h-12 w-32 rounded bg-surface-2" />
            <div className="mt-5 h-3 w-full rounded bg-surface-2" />
            <span className="sr-only">Calculando o risco…</span>
          </div>
        )}
        {status.state === "idle" && (
          <div className="rounded-xl border border-dashed border-border p-6 text-sm text-ink-2">
            Preencha os dados clínicos e clique em <strong>Calcular risco</strong>. O resultado
            aparece aqui, com a probabilidade estimada e o limiar usado na decisão.
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Converte o valor bruto do campo para o tipo do schema. O react-hook-form também
 * chama esta função com o valor padrão (null/undefined), não só com strings do DOM;
 * sem este cuidado, Number(null) viraria 0 e falharia na faixa de pressão/colesterol.
 */
function parseFieldValue(field: Field, raw: unknown) {
  const empty = raw === "" || raw === null || raw === undefined;
  if (field.kind === "number") {
    if (empty) return field.optional ? null : undefined;
    return Number(raw);
  }
  if (empty) return undefined;
  return field.numeric ? Number(raw) : raw;
}

const inputClass =
  "mt-1 block w-full rounded-md border bg-surface px-3 py-2 text-ink shadow-sm aria-[invalid=true]:border-critical";

function FormField({
  field,
  register,
  errors,
}: {
  field: Field;
  register: UseFormRegister<PatientFormValues>;
  errors: FieldErrors<PatientFormValues>;
}) {
  const id = `campo-${field.name}`;
  const error = errors[field.name]?.message;
  const describedBy = [error ? `${id}-erro` : null, field.help ? `${id}-ajuda` : null]
    .filter(Boolean)
    .join(" ");

  const common = {
    id,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": describedBy || undefined,
  } as const;

  return (
    <div>
      <label htmlFor={id} className="text-sm font-medium">
        {field.label}
        {field.kind === "number" && field.unit && (
          <span className="font-normal text-ink-2"> ({field.unit})</span>
        )}
        {field.kind === "number" && field.optional && (
          <span className="font-normal text-ink-2"> · opcional</span>
        )}
      </label>

      {field.kind === "number" ? (
        <input
          {...common}
          type="number"
          inputMode="decimal"
          min={field.min}
          max={field.max}
          step={field.step}
          placeholder={field.optional ? "Não medido" : `${field.min}–${field.max}`}
          className={`${inputClass} border-border tabular`}
          {...register(field.name, {
            setValueAs: (v: unknown) => parseFieldValue(field, v),
          })}
        />
      ) : (
        <select
          {...common}
          defaultValue=""
          className={`${inputClass} border-border`}
          {...register(field.name, {
            setValueAs: (v: unknown) => parseFieldValue(field, v),
          })}
        >
          <option value="" disabled>
            Selecione…
          </option>
          {field.options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      )}

      {field.help && (
        <p id={`${id}-ajuda`} className="mt-1 text-xs text-ink-2">
          {field.help}
        </p>
      )}
      {error && (
        <p id={`${id}-erro`} className="mt-1 text-xs font-medium text-critical">
          {error}
        </p>
      )}
    </div>
  );
}
