/**
 * Cliente da API FastAPI usado SOMENTE no servidor do Next (Route Handler e
 * Server Components). O import de "server-only" faz o build falhar se este
 * módulo for parar num bundle de cliente, garantindo que API_URL não vaze.
 */
import "server-only";

import type { MetricsReport } from "./metrics";
import {
  predictionResultSchema,
  type PatientInput,
  type PredictionMode,
  type PredictionResult,
} from "./schema";

const TIMEOUT_MS = 10_000;

export class UpstreamError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "UpstreamError";
  }
}

function apiUrl(path: string): string {
  const base = process.env.API_URL ?? "http://localhost:8000";
  return new URL(path, base.endsWith("/") ? base : `${base}/`).toString();
}

async function request(path: string, init?: RequestInit): Promise<Response> {
  let response: Response;
  try {
    response = await fetch(apiUrl(path), { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) });
  } catch (cause) {
    throw new UpstreamError(503, `API indisponível em ${path}: ${String(cause)}`);
  }
  if (!response.ok) {
    throw new UpstreamError(response.status, `API respondeu ${response.status} em ${path}`);
  }
  return response;
}

export async function fetchMetrics(): Promise<MetricsReport> {
  const response = await request("metrics");
  return (await response.json()) as MetricsReport;
}

export async function requestPrediction(
  patient: PatientInput,
  mode: PredictionMode,
): Promise<PredictionResult> {
  const response = await request(`predict?mode=${mode}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(patient),
  });
  const parsed = predictionResultSchema.safeParse(await response.json());
  if (!parsed.success) {
    throw new UpstreamError(502, "Resposta inesperada da API de predição");
  }
  return parsed.data;
}
