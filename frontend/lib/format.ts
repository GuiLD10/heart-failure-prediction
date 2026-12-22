const decimal = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 3,
  maximumFractionDigits: 3,
});

const percent = new Intl.NumberFormat("pt-BR", {
  style: "percent",
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

const percentInteger = new Intl.NumberFormat("pt-BR", {
  style: "percent",
  maximumFractionDigits: 0,
});

/** 0.8961 -> "0,896" */
export const formatMetric = (value: number) => decimal.format(value);

/** 0.8961 -> "89,6%" */
export const formatPercent = (value: number) => percent.format(value);

/** 0.4 -> "40%" */
export const formatThreshold = (value: number) => percentInteger.format(value);

/** 0.875, 0.025 -> "0,875 ± 0,025" */
export const formatMeanStd = (mean: number, std: number) =>
  `${formatMetric(mean)} ± ${formatMetric(std)}`;
