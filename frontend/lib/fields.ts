/**
 * Metadados de apresentação dos 11 campos do formulário: rótulos, ajuda,
 * unidades e opções. Mantidos separados do schema para que a validação
 * (compartilhada com o servidor) não dependa de textos de interface.
 */
import type { PatientFormValues, PatientInput } from "./schema";

type FieldName = keyof PatientInput;

interface BaseField {
  name: FieldName;
  label: string;
  help?: string;
}

export interface NumberField extends BaseField {
  kind: "number";
  min: number;
  max: number;
  step: number;
  unit?: string;
  /** Campo pode ficar vazio (exame não realizado). */
  optional?: boolean;
}

export interface SelectField extends BaseField {
  kind: "select";
  options: { value: string; label: string }[];
  /** Converte o valor do <select> (sempre string) para o tipo do schema. */
  numeric?: boolean;
}

export type Field = NumberField | SelectField;

export interface FieldGroup {
  title: string;
  description: string;
  fields: Field[];
}

export const FIELD_GROUPS: FieldGroup[] = [
  {
    title: "Paciente",
    description: "Dados gerais e sintomas.",
    fields: [
      { kind: "number", name: "Age", label: "Idade", unit: "anos", min: 18, max: 100, step: 1 },
      {
        kind: "select",
        name: "Sex",
        label: "Sexo",
        options: [
          { value: "M", label: "Masculino" },
          { value: "F", label: "Feminino" },
        ],
      },
      {
        kind: "select",
        name: "ChestPainType",
        label: "Tipo de dor no peito",
        options: [
          { value: "TA", label: "Angina típica (TA)" },
          { value: "ATA", label: "Angina atípica (ATA)" },
          { value: "NAP", label: "Dor não anginosa (NAP)" },
          { value: "ASY", label: "Assintomático (ASY)" },
        ],
      },
      {
        kind: "select",
        name: "ExerciseAngina",
        label: "Angina induzida por exercício",
        options: [
          { value: "N", label: "Não" },
          { value: "Y", label: "Sim" },
        ],
      },
    ],
  },
  {
    title: "Exames em repouso",
    description: "Deixe pressão e colesterol em branco se não foram medidos.",
    fields: [
      {
        kind: "number",
        name: "RestingBP",
        label: "Pressão arterial em repouso",
        unit: "mmHg",
        min: 60,
        max: 250,
        step: 1,
        optional: true,
      },
      {
        kind: "number",
        name: "Cholesterol",
        label: "Colesterol sérico",
        unit: "mg/dl",
        min: 80,
        max: 700,
        step: 1,
        optional: true,
      },
      {
        kind: "select",
        name: "FastingBS",
        label: "Glicemia em jejum > 120 mg/dl",
        numeric: true,
        options: [
          { value: "0", label: "Não" },
          { value: "1", label: "Sim" },
        ],
      },
      {
        kind: "select",
        name: "RestingECG",
        label: "ECG em repouso",
        options: [
          { value: "Normal", label: "Normal" },
          { value: "ST", label: "Anormalidade ST-T (ST)" },
          { value: "LVH", label: "Hipertrofia ventricular esquerda (LVH)" },
        ],
      },
    ],
  },
  {
    title: "Teste de esforço",
    description: "Medidas no pico do exercício.",
    fields: [
      {
        kind: "number",
        name: "MaxHR",
        label: "Frequência cardíaca máxima",
        unit: "bpm",
        min: 60,
        max: 220,
        step: 1,
      },
      {
        kind: "number",
        name: "Oldpeak",
        label: "Depressão do segmento ST (Oldpeak)",
        unit: "mm",
        min: -3,
        max: 7,
        step: 0.1,
        help: "Valores negativos indicam elevação do segmento ST.",
      },
      {
        kind: "select",
        name: "ST_Slope",
        label: "Inclinação do segmento ST",
        options: [
          { value: "Up", label: "Ascendente (Up)" },
          { value: "Flat", label: "Plana (Flat)" },
          { value: "Down", label: "Descendente (Down)" },
        ],
      },
    ],
  },
];

export const EXAMPLES: Record<"high" | "low", { label: string; values: PatientFormValues }> = {
  high: {
    label: "Exemplo de risco alto",
    values: {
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
    },
  },
  low: {
    label: "Exemplo de risco baixo",
    values: {
      Age: 40,
      Sex: "F",
      ChestPainType: "ATA",
      RestingBP: 120,
      Cholesterol: 210,
      FastingBS: 0,
      RestingECG: "Normal",
      MaxHR: 170,
      ExerciseAngina: "N",
      Oldpeak: 0,
      ST_Slope: "Up",
    },
  },
};
