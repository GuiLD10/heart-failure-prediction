import { describe, expect, it } from "vitest";

import { HIGH_RISK } from "@/test/fixtures";

import { patientSchema } from "./schema";

const errorsFor = (input: unknown) => {
  const result = patientSchema.safeParse(input);
  return result.success
    ? {}
    : Object.fromEntries(result.error.issues.map((i) => [i.path[0], i.message]));
};

describe("patientSchema", () => {
  it("aceita um paciente válido", () => {
    expect(patientSchema.safeParse(HIGH_RISK).success).toBe(true);
  });

  it("aceita pressão e colesterol nulos (exame não realizado)", () => {
    expect(
      patientSchema.safeParse({ ...HIGH_RISK, RestingBP: null, Cholesterol: null }).success,
    ).toBe(true);
  });

  it("trata pressão e colesterol omitidos como null, como o default=None do Pydantic", () => {
    const { RestingBP: _bp, Cholesterol: _chol, ...rest } = HIGH_RISK;
    const result = patientSchema.parse(rest);
    expect(result.RestingBP).toBeNull();
    expect(result.Cholesterol).toBeNull();
  });

  it.each([
    ["Sex", "X", "Selecione uma opção"],
    ["ChestPainType", "abc", "Selecione uma opção"],
    ["FastingBS", 2, "Selecione uma opção"],
    ["Age", 10, "Entre 18 e 100 anos"],
    ["Age", 40.5, "Use um número inteiro"],
    ["MaxHR", 300, "Entre 60 e 220 bpm"],
    ["Cholesterol", 0, "Entre 80 e 700 mg/dl"],
    ["Oldpeak", 10, "Entre -3 e 7 mm"],
    ["Age", Number.NaN, "Informe um número válido"],
  ])("rejeita %s = %s com a mensagem certa", (field, value, message) => {
    expect(errorsFor({ ...HIGH_RISK, [field]: value })[field]).toBe(message);
  });

  it("marca campos obrigatórios ausentes", () => {
    const { Age: _omit, ...withoutAge } = HIGH_RISK;
    expect(errorsFor(withoutAge).Age).toBe("Campo obrigatório");
  });

  it("aceita Oldpeak negativo e decimal", () => {
    expect(patientSchema.safeParse({ ...HIGH_RISK, Oldpeak: -0.5 }).success).toBe(true);
  });

  it("rejeita campos extras, como a API", () => {
    expect(patientSchema.safeParse({ ...HIGH_RISK, Weight: 80 }).success).toBe(false);
  });
});
