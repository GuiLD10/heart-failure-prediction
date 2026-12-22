/** Tipos do relatório de métricas gerado na Fase 4 (backend/models/metrics.json). */

export const METRIC_KEYS = ["accuracy", "precision", "recall", "f1", "roc_auc"] as const;
export type MetricKey = (typeof METRIC_KEYS)[number];

export const METRIC_LABELS: Record<MetricKey, string> = {
  accuracy: "Acurácia",
  precision: "Precisão",
  recall: "Recall",
  f1: "F1",
  roc_auc: "ROC-AUC",
};

export interface ConfusionMatrix {
  tn: number;
  fp: number;
  fn: number;
  tp: number;
}

export type TestMetrics = Record<MetricKey, number> & {
  threshold: number;
  confusion_matrix: ConfusionMatrix;
};

export interface ModelReport {
  key: string;
  name: string;
  group: "tuned" | "original_method";
  params: Record<string, string | number | boolean | null>;
  cv: Record<MetricKey, { mean: number; std: number }>;
  test: TestMetrics;
  test_high_recall: TestMetrics | null;
}

export interface MetricsReport {
  dataset: {
    name: string;
    n_samples: number;
    n_features: number;
    positive_rate: number;
    split: {
      test_size: number;
      stratify: boolean;
      random_state: number;
      n_train: number;
      n_test: number;
    };
  };
  evaluation: { cv_folds: number; selection_metric: MetricKey; metrics: MetricKey[] };
  final_model: {
    key: string;
    name: string;
    params: Record<string, string | number | boolean | null>;
    threshold_default: number;
    threshold_high_recall: number;
  };
  models: ModelReport[];
  original_report: {
    note: string;
    models: { name: string; accuracy: number; precision: number; recall: number }[];
  };
}
