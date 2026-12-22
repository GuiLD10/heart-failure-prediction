"use client";

import { useId, useMemo, useState } from "react";
import {
  CartesianGrid,
  ErrorBar,
  Legend,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
} from "recharts";

import { formatMeanStd, formatMetric } from "@/lib/format";
import { METRIC_KEYS, METRIC_LABELS, type MetricKey, type ModelReport } from "@/lib/metrics";

/**
 * Dot plot: para cada modelo, a média em validação cruzada (com barra de ±1
 * desvio padrão) e o valor no teste. Pontos, e não barras, porque o eixo não
 * começa em zero: as diferenças entre modelos são de centésimos, e barras
 * truncadas exagerariam visualmente essas diferenças.
 */

interface Row {
  label: string;
  key: string;
  cv: number;
  cvStd: number;
  test: number;
}

const ROW_HEIGHT = 44;

export function ModelComparisonChart({
  models,
  finalModelKey,
}: {
  models: ModelReport[];
  finalModelKey: string;
}) {
  const [metric, setMetric] = useState<MetricKey>("f1");
  const [showOriginal, setShowOriginal] = useState(true);
  const checkboxId = useId();

  const rows = useMemo<Row[]>(
    () =>
      models
        .filter((m) => showOriginal || m.group === "tuned")
        .map((m) => ({
          key: m.key,
          label: m.key === finalModelKey ? `${m.name} (final)` : m.name,
          cv: m.cv[metric].mean,
          cvStd: m.cv[metric].std,
          test: m.test[metric],
        })),
    [models, metric, showOriginal, finalModelKey],
  );

  // Eixo de 0,05 em 0,05 a partir do menor valor visível (com a barra de erro), até 1.
  const ticks = useMemo(() => {
    const low = Math.min(...rows.flatMap((r) => [r.cv - r.cvStd, r.test]));
    const start = Math.max(0, Math.floor(low * 20) / 20);
    const count = Math.round((1 - start) * 20);
    return Array.from({ length: count + 1 }, (_, i) => Math.round((start + i * 0.05) * 100) / 100);
  }, [rows]);

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-x-6 gap-y-3">
        <div role="group" aria-label="Métrica exibida" className="flex flex-wrap gap-1">
          {METRIC_KEYS.map((key) => (
            <button
              key={key}
              type="button"
              aria-pressed={metric === key}
              onClick={() => setMetric(key)}
              className={`rounded-md border px-3 py-1.5 text-sm ${
                metric === key
                  ? "border-accent bg-accent text-accent-ink"
                  : "border-border hover:bg-surface-2"
              }`}
            >
              {METRIC_LABELS[key]}
            </button>
          ))}
        </div>
        <label htmlFor={checkboxId} className="flex items-center gap-2 text-sm">
          <input
            id={checkboxId}
            type="checkbox"
            checked={showOriginal}
            onChange={(e) => setShowOriginal(e.target.checked)}
            className="h-4 w-4 accent-[var(--accent)]"
          />
          Incluir reproduções do método original
        </label>
      </div>

      <figure>
        <figcaption className="mb-2 text-sm text-ink-2">
          {METRIC_LABELS[metric]} por modelo: média na validação cruzada (5 folds, treino) com ±1
          desvio padrão, e valor no conjunto de teste (276 pacientes).
        </figcaption>
        <ScatterChart
          responsive
          layout="vertical"
          style={{ width: "100%", height: rows.length * ROW_HEIGHT + 80 }}
          margin={{ top: 8, right: 24, bottom: 8, left: 8 }}
        >
          <CartesianGrid horizontal={false} stroke="var(--grid)" />
          <XAxis
            type="number"
            dataKey="value"
            domain={[ticks[0], 1]}
            ticks={ticks}
            interval={0}
            tickFormatter={(v: number) => v.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
            tick={{ fill: "var(--ink-2)", fontSize: 12 }}
            stroke="var(--axis)"
            allowDataOverflow
          />
          <YAxis
            type="category"
            dataKey="label"
            allowDuplicatedCategory={false}
            width={250}
            tick={{ fill: "var(--ink)", fontSize: 12 }}
            stroke="var(--axis)"
            tickLine={false}
          />
          <Tooltip
            cursor={{ stroke: "var(--axis)", strokeDasharray: "3 3" }}
            content={(props) => <ChartTooltip {...props} rows={rows} metric={metric} />}
          />
          <Legend
            verticalAlign="top"
            align="left"
            itemSorter={null}
            formatter={(value: string) => <span style={{ color: "var(--ink-2)" }}>{value}</span>}
            wrapperStyle={{ paddingBottom: 8, fontSize: 13 }}
          />
          <Scatter
            name="Validação cruzada (média ± desvio)"
            data={rows.map((r) => ({ label: r.label, value: r.cv, err: r.cvStd }))}
            fill="var(--series-1)"
            shape="circle"
            isAnimationActive={false}
          >
            <ErrorBar
              dataKey="err"
              direction="x"
              width={6}
              stroke="var(--series-1)"
              strokeWidth={2}
            />
          </Scatter>
          <Scatter
            name="Teste"
            data={rows.map((r) => ({ label: r.label, value: r.test }))}
            fill="var(--series-2)"
            shape="diamond"
            isAnimationActive={false}
          />
        </ScatterChart>
      </figure>
    </div>
  );
}

function ChartTooltip({
  active,
  payload,
  rows,
  metric,
}: TooltipContentProps & { rows: Row[]; metric: MetricKey }) {
  const label = (payload?.[0]?.payload as { label?: string } | undefined)?.label;
  const row = rows.find((r) => r.label === label);
  if (!active || !row) return null;

  return (
    <div className="rounded-md border border-border bg-surface px-3 py-2 text-sm shadow-md">
      <p className="font-semibold">{row.label}</p>
      <p className="mt-1 flex items-center gap-2 tabular">
        <span aria-hidden className="inline-block h-2.5 w-2.5 rounded-full bg-series-1" />
        CV: {formatMeanStd(row.cv, row.cvStd)}
      </p>
      <p className="flex items-center gap-2 tabular">
        <span aria-hidden className="inline-block h-2.5 w-2.5 rotate-45 bg-series-2" />
        Teste: {formatMetric(row.test)}
      </p>
      <p className="mt-1 text-xs text-ink-2">{METRIC_LABELS[metric]}</p>
    </div>
  );
}
