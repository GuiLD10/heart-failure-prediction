import { formatMeanStd, formatMetric } from "@/lib/format";
import { METRIC_KEYS, METRIC_LABELS, type MetricsReport } from "@/lib/metrics";

const th = "px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-ink-2";
const td = "px-3 py-2 tabular whitespace-nowrap";

/** Visão em tabela dos mesmos números do gráfico (acessível e copiável). */
export function MetricsTables({ report }: { report: MetricsReport }) {
  const finalKey = report.final_model.key;

  return (
    <div className="space-y-8">
      <div>
        <h3 className="text-lg font-semibold">Validação cruzada (treino)</h3>
        <p className="mb-3 text-sm text-ink-2">
          Média ± desvio padrão em {report.evaluation.cv_folds} folds estratificados. É a estimativa
          mais confiável do desempenho esperado.
        </p>
        <div className="overflow-x-auto rounded-xl border border-border bg-surface">
          <table className="w-full text-sm">
            <caption className="sr-only">Métricas de validação cruzada por modelo</caption>
            <thead className="border-b border-border">
              <tr>
                <th scope="col" className={th}>
                  Modelo
                </th>
                {METRIC_KEYS.map((k) => (
                  <th key={k} scope="col" className={th}>
                    {METRIC_LABELS[k]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {report.models.map((m) => (
                <tr key={m.key} className={m.key === finalKey ? "bg-surface-2" : undefined}>
                  <th scope="row" className={`${td} text-left font-medium`}>
                    {m.name}
                    {m.key === finalKey && <FinalBadge />}
                    {m.group === "original_method" && (
                      <span className="ml-2 text-xs font-normal text-ink-2">método original</span>
                    )}
                  </th>
                  {METRIC_KEYS.map((k) => (
                    <td key={k} className={td}>
                      {formatMeanStd(m.cv[k].mean, m.cv[k].std)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div>
        <h3 className="text-lg font-semibold">Conjunto de teste (limiar 50%)</h3>
        <p className="mb-3 text-sm text-ink-2">
          Avaliado uma única vez, depois de todas as escolhas. Com {report.dataset.split.n_test}{" "}
          pacientes, cada paciente vale cerca de 0,4 ponto percentual de acurácia.
        </p>
        <div className="overflow-x-auto rounded-xl border border-border bg-surface">
          <table className="w-full text-sm">
            <caption className="sr-only">Métricas no conjunto de teste por modelo</caption>
            <thead className="border-b border-border">
              <tr>
                <th scope="col" className={th}>
                  Modelo
                </th>
                {METRIC_KEYS.map((k) => (
                  <th key={k} scope="col" className={th}>
                    {METRIC_LABELS[k]}
                  </th>
                ))}
                <th scope="col" className={th}>
                  Falsos negativos
                </th>
                <th scope="col" className={th}>
                  Falsos positivos
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {report.models.map((m) => (
                <tr key={m.key} className={m.key === finalKey ? "bg-surface-2" : undefined}>
                  <th scope="row" className={`${td} text-left font-medium`}>
                    {m.name}
                    {m.key === finalKey && <FinalBadge />}
                  </th>
                  {METRIC_KEYS.map((k) => (
                    <td key={k} className={td}>
                      {formatMetric(m.test[k])}
                    </td>
                  ))}
                  <td className={td}>{m.test.confusion_matrix.fn}</td>
                  <td className={td}>{m.test.confusion_matrix.fp}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div>
        <h3 className="text-lg font-semibold">Relatório original (2025)</h3>
        <p className="mb-3 text-sm text-ink-2">{report.original_report.note}</p>
        <div className="overflow-x-auto rounded-xl border border-border bg-surface">
          <table className="w-full text-sm">
            <caption className="sr-only">Resultados do relatório original</caption>
            <thead className="border-b border-border">
              <tr>
                <th scope="col" className={th}>
                  Modelo
                </th>
                <th scope="col" className={th}>
                  Acurácia
                </th>
                <th scope="col" className={th}>
                  Precisão
                </th>
                <th scope="col" className={th}>
                  Recall
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {report.original_report.models.map((m) => (
                <tr key={m.name}>
                  <th scope="row" className={`${td} text-left font-medium`}>
                    {m.name}
                  </th>
                  <td className={td}>{formatMetric(m.accuracy)}</td>
                  <td className={td}>{formatMetric(m.precision)}</td>
                  <td className={td}>{formatMetric(m.recall)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function FinalBadge() {
  return (
    <span className="ml-2 rounded-full bg-accent px-2 py-0.5 text-xs font-medium text-accent-ink">
      final
    </span>
  );
}
