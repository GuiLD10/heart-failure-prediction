import type { Metadata } from "next";
import { Suspense } from "react";

import { FinalModelSummary } from "@/components/FinalModelSummary";
import { MetricsTables } from "@/components/MetricsTables";
import { ModelComparisonChart } from "@/components/ModelComparisonChart";
import { fetchMetrics } from "@/lib/api";

export const metadata: Metadata = {
  title: "Comparação de modelos",
  description: "Métricas de validação cruzada e de teste dos modelos avaliados.",
};

export default function ModelsPage() {
  return (
    <>
      <div className="mb-8 max-w-3xl">
        <h1 className="text-3xl font-semibold tracking-tight">Comparação de modelos</h1>
        <p className="mt-2 text-ink-2">
          Cinco modelos com hiperparâmetros escolhidos por validação cruzada só no treino, mais três
          reproduções do método do projeto original no mesmo split. O teste foi usado uma única vez.
        </p>
      </div>
      {/* Dados buscados por requisição (sem cache) e transmitidos via streaming:
          a casca da página é pré-renderizada e o build não depende da API. */}
      <Suspense fallback={<ReportSkeleton />}>
        <ModelsReport />
      </Suspense>
    </>
  );
}

async function ModelsReport() {
  const report = await fetchMetrics();
  const final = report.final_model.key;

  return (
    <div className="space-y-10">
      <FinalModelSummary report={report} />

      <section
        aria-labelledby="comparacao"
        className="rounded-xl border border-border bg-surface p-6 shadow-sm"
      >
        <h2 id="comparacao" className="text-xl font-semibold">
          Desempenho por modelo
        </h2>
        <p className="mb-5 mt-1 text-sm text-ink-2">
          Os modelos ajustados empatam dentro do desvio entre folds: o que mais pesa é o
          pré-processamento, não o algoritmo. Compare o KNN do método original sem escalonamento.
        </p>
        <ModelComparisonChart models={report.models} finalModelKey={final} />
      </section>

      <section aria-labelledby="tabelas">
        <h2 id="tabelas" className="mb-4 text-xl font-semibold">
          Tabelas
        </h2>
        <MetricsTables report={report} />
      </section>
    </div>
  );
}

function ReportSkeleton() {
  return (
    <div className="space-y-10" aria-busy aria-label="Carregando métricas">
      {[220, 420, 320].map((h) => (
        <div
          key={h}
          className="animate-pulse rounded-xl border border-border bg-surface"
          style={{ height: h }}
        />
      ))}
    </div>
  );
}
