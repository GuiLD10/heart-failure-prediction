/** Chamada do navegador para a Route Handler /api/predict. */
import {
  predictionResultSchema,
  type PatientInput,
  type PredictionMode,
  type PredictionResult,
} from "./schema";

export class PredictionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PredictionError";
  }
}

const FALLBACK_MESSAGE = "Não foi possível calcular o risco. Tente novamente.";

export async function predict(
  patient: PatientInput,
  mode: PredictionMode,
  signal?: AbortSignal,
): Promise<PredictionResult> {
  let response: Response;
  try {
    response = await fetch(`/api/predict?mode=${mode}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patient),
      signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new PredictionError("Sem conexão com o servidor. Verifique sua rede.");
  }

  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const message =
      body && typeof body === "object" && "error" in body && typeof body.error === "string"
        ? body.error
        : FALLBACK_MESSAGE;
    throw new PredictionError(message);
  }

  const parsed = predictionResultSchema.safeParse(body);
  if (!parsed.success) throw new PredictionError(FALLBACK_MESSAGE);
  return parsed.data;
}
