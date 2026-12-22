import { formatMetric, formatThreshold } from "@/lib/format";
import type { ConfusionMatrix, MetricsReport, TestMetrics } from "@/lib/metrics";

/** Cartão do modelo final: métricas-chave e matriz de confusão nos dois limiares. */
export function FinalModelSummary({ report }: { report: MetricsReport }) {
  const final = report.models.find((m) => m.key === report.final_model.key);
  if (!final) return null;

  const params = Object.entries(final.params)
    .map(([k, v]) => `${k} = ${String(v)}`)
    .join(" · ");

  return (
    <section
      aria-labelledby="modelo-final"
      className="rounded-xl border border-border bg-surface p-6 shadow-sm"
    >
      <p className="text-sm font-medium text-ink-2">Modelo usado na predição</p>
      <h2 id="modelo-final" className="mt-1 text-2xl font-semibold">
        {final.name}
      </h2>
      <p className="mt-1 font-mono text-xs text-ink-2">{params}</p>

      <dl className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Stat label="F1 (validação cruzada)" value={formatMetric(final.cv.f1.mean)} />
        <Stat label="ROC-AUC (validação cruzada)" value={formatMetric(final.cv.roc_auc.mean)} />
        <Stat label="Recall no teste" value={formatMetric(final.test.recall)} />
        <Stat label="Precisão no teste" value={formatMetric(final.test.precision)} />
      </dl>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <Confusion title="Limiar padrão" metrics={final.test} />
        {final.test_high_recall && (
          <Confusion title="Priorizando recall" metrics={final.test_high_recall} />
        )}
      </div>
      <p className="mt-4 text-sm text-ink-2">
        Baixar o limiar troca falsos negativos (doentes que passariam despercebidos) por falsos
        positivos (saudáveis encaminhados a exames). Em triagem, esse trade-off costuma valer a
        pena.
      </p>
    </section>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-ink-2">{label}</dt>
      <dd className="text-2xl font-semibold">{value}</dd>
    </div>
  );
}

function Confusion({ title, metrics }: { title: string; metrics: TestMetrics }) {
  const cm: ConfusionMatrix = metrics.confusion_matrix;
  const cell = "rounded-md p-3 text-center";

  return (
    <div>
      <h3 className="mb-2 text-sm font-semibold">
        {title} ({formatThreshold(metrics.threshold)}) · matriz de confusão no teste
      </h3>
      <table className="w-full border-separate border-spacing-1 text-sm">
        <caption className="sr-only">
          Matriz de confusão com limiar {formatThreshold(metrics.threshold)}
        </caption>
        <thead>
          <tr>
            <td />
            <th scope="col" className="text-xs font-medium text-ink-2">
              Previsto normal
            </th>
            <th scope="col" className="text-xs font-medium text-ink-2">
              Previsto doença
            </th>
          </tr>
        </thead>
        <tbody className="tabular">
          <tr>
            <th scope="row" className="pr-2 text-left text-xs font-medium text-ink-2">
              Real normal
            </th>
            <td className={`${cell} bg-surface-2`}>
              <span className="block text-lg font-semibold">{cm.tn}</span>
              <span className="text-xs text-ink-2">verdadeiros negativos</span>
            </td>
            <td className={`${cell} bg-surface-2`}>
              <span className="block text-lg font-semibold">{cm.fp}</span>
              <span className="text-xs text-ink-2">falsos positivos</span>
            </td>
          </tr>
          <tr>
            <th scope="row" className="pr-2 text-left text-xs font-medium text-ink-2">
              Real doença
            </th>
            <td className={`${cell} border border-critical bg-danger-bg`}>
              <span className="block text-lg font-semibold">{cm.fn}</span>
              <span className="text-xs">falsos negativos</span>
            </td>
            <td className={`${cell} bg-surface-2`}>
              <span className="block text-lg font-semibold">{cm.tp}</span>
              <span className="text-xs text-ink-2">verdadeiros positivos</span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}
