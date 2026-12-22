import type { PatientInput, PredictionResult } from "@/lib/schema";

export const HIGH_RISK: PatientInput = {
  Age: 58,
  Sex: "M",
  ChestPainType: "ASY",
  RestingBP: 140,
  Cholesterol: 230,
  FastingBS: 1,
  RestingECG: "Normal",
  MaxHR: 120,
  ExerciseAngina: "Y",
  Oldpeak: 1.5,
  ST_Slope: "Flat",
};

export const POSITIVE_RESULT: PredictionResult = {
  prediction: 1,
  probability: 0.9531,
  threshold: 0.5,
  mode: "default",
  model: "Regressão Logística",
};

export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}
