import { PredictionForm } from "@/components/PredictionForm";

export default function HomePage() {
  return (
    <>
      <div className="mb-8 max-w-3xl">
        <h1 className="text-3xl font-semibold tracking-tight">Estimativa de risco cardíaco</h1>
        <p className="mt-2 text-ink-2">
          Informe 11 variáveis clínicas para obter a probabilidade de doença cardíaca estimada por
          uma Regressão Logística treinada no dataset Heart Failure Prediction (918 pacientes).
        </p>
      </div>
      <PredictionForm />
    </>
  );
}
