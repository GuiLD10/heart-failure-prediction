/**
 * Contrato de dados com a API, compartilhado entre o formulário (cliente) e a
 * Route Handler (servidor). As regras espelham o schema Pydantic do backend
 * (backend/app/schemas.py): mesmas faixas numéricas e mesmas categorias.
 */
import { z } from "zod";

export const SEX = ["M", "F"] as const;
export const CHEST_PAIN_TYPES = ["ASY", "ATA", "NAP", "TA"] as const;
export const RESTING_ECG = ["Normal", "ST", "LVH"] as const;
export const EXERCISE_ANGINA = ["N", "Y"] as const;
export const ST_SLOPES = ["Up", "Flat", "Down"] as const;

const REQUIRED = "Campo obrigatório";
const SELECT = "Selecione uma opção";

/** Número obrigatório dentro de uma faixa. `undefined` = campo vazio; `NaN` = texto inválido. */
function boundedNumber(min: number, max: number, unit: string, { integer = true } = {}) {
  let schema = z.number({
    error: (issue) => (issue.input === undefined ? REQUIRED : "Informe um número válido"),
  });
  if (integer) schema = schema.int({ error: "Use um número inteiro" });
  const range = `Entre ${min} e ${max}${unit ? ` ${unit}` : ""}`;
  return schema.min(min, { error: range }).max(max, { error: range });
}

export const patientSchema = z.strictObject({
  Age: boundedNumber(18, 100, "anos"),
  Sex: z.enum(SEX, { error: SELECT }),
  ChestPainType: z.enum(CHEST_PAIN_TYPES, { error: SELECT }),
  /** null = não medido; o pipeline imputa a mediana do treino. */
  RestingBP: boundedNumber(60, 250, "mmHg").nullable().default(null),
  /** null = não medido; o pipeline imputa a mediana e ativa o indicador de faltante. */
  Cholesterol: boundedNumber(80, 700, "mg/dl").nullable().default(null),
  FastingBS: z.literal([0, 1], { error: SELECT }),
  RestingECG: z.enum(RESTING_ECG, { error: SELECT }),
  MaxHR: boundedNumber(60, 220, "bpm"),
  ExerciseAngina: z.enum(EXERCISE_ANGINA, { error: SELECT }),
  Oldpeak: boundedNumber(-3, 7, "mm", { integer: false }),
  ST_Slope: z.enum(ST_SLOPES, { error: SELECT }),
});

export type PatientInput = z.output<typeof patientSchema>;
export type PatientFormValues = z.input<typeof patientSchema>;

export const predictionModeSchema = z.enum(["default", "high_recall"]);
export type PredictionMode = z.infer<typeof predictionModeSchema>;

export const predictionResultSchema = z.object({
  prediction: z.literal([0, 1]),
  probability: z.number().min(0).max(1),
  threshold: z.number().min(0).max(1),
  mode: predictionModeSchema,
  model: z.string(),
});
export type PredictionResult = z.infer<typeof predictionResultSchema>;
