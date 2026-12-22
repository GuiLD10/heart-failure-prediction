import { formatPercent, formatThreshold } from "@/lib/format";
import type { PredictionResult as Result } from "@/lib/schema";

export function PredictionResult({ result }: { result: Result }) {
  const positive = result.prediction === 1;
  const pct = Math.round(result.probability * 1000) / 10;

  return (
    <section
      aria-labelledby="resultado-titulo"
      className="rounded-xl border border-border bg-surface p-6 shadow-sm"
    >
      <p className="text-sm font-medium text-ink-2">Resultado</p>

      <h2 id="resultado-titulo" className="mt-1 flex items-center gap-2 text-2xl font-semibold">
        {positive ? (
          <svg aria-hidden viewBox="0 0 20 20" className="h-6 w-6 fill-critical">
            <path d="M10 1.5 19 17.5H1L10 1.5zm-1 6v5h2v-5H9zm0 6.5v2h2v-2H9z" />
          </svg>
        ) : (
          <svg aria-hidden viewBox="0 0 20 20" className="h-6 w-6 fill-good">
            <path d="M10 1a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm-1.2 12.6L4.9 9.7l1.4-1.4 2.5 2.5 4.9-4.9 1.4 1.4-6.3 6.3z" />
          </svg>
        )}
        {positive ? "Risco elevado de doença cardíaca" : "Risco baixo de doença cardíaca"}
      </h2>

      <p className="mt-4 text-5xl font-semibold tracking-tight">
        {formatPercent(result.probability)}
      </p>
      <p className="text-sm text-ink-2">probabilidade estimada pelo modelo</p>

      <div className="mt-5">
        <div
          role="meter"
          aria-label="Probabilidade estimada de doença cardíaca"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pct}
          aria-valuetext={formatPercent(result.probability)}
          className="relative h-3 rounded-full bg-surface-2"
        >
          <div
            className={`h-3 rounded-full ${positive ? "bg-critical" : "bg-good"}`}
            style={{ width: `${pct}%` }}
          />
          <div
            aria-hidden
            className="absolute -top-1 h-5 w-0.5 bg-ink"
            style={{ left: `${result.threshold * 100}%` }}
          />
        </div>
        <div className="relative mt-1 h-5 text-xs text-ink-2" aria-hidden>
          <span className="absolute left-0">0%</span>
          <span
            className="absolute -translate-x-1/2"
            style={{ left: `${result.threshold * 100}%` }}
          >
            limiar {formatThreshold(result.threshold)}
          </span>
          <span className="absolute right-0">100%</span>
        </div>
      </div>

      <p className="mt-4 text-sm text-ink-2">
        Classificado como <strong className="text-ink">{positive ? "positivo" : "negativo"}</strong>{" "}
        porque a probabilidade está {positive ? "acima" : "abaixo"} do limiar de{" "}
        {formatThreshold(result.threshold)}
        {result.mode === "high_recall" ? " (modo que prioriza recall)" : ""}. Modelo: {result.model}
        .
      </p>

      <p className="mt-4 rounded-md bg-surface-2 p-3 text-sm">
        Este resultado é uma estimativa estatística de um projeto educacional, treinada em um
        dataset pequeno. <strong>Não é diagnóstico</strong> e não substitui avaliação médica.
      </p>
    </section>
  );
}
