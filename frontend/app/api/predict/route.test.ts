// @vitest-environment node
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { HIGH_RISK, jsonResponse, POSITIVE_RESULT } from "@/test/fixtures";

import { POST } from "./route";

const call = (body: unknown, query = "") =>
  POST(
    new NextRequest(`http://localhost:3000/api/predict${query}`, {
      method: "POST",
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );

describe("POST /api/predict", () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("API_URL", "http://api.test:8000");
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    fetchMock.mockReset();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("repassa a predição para a API e devolve o resultado", async () => {
    fetchMock.mockResolvedValue(jsonResponse(POSITIVE_RESULT));

    const response = await call(HIGH_RISK);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(POSITIVE_RESULT);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("http://api.test:8000/predict?mode=default");
    expect(init?.method).toBe("POST");
    expect(JSON.parse(init?.body as string)).toEqual(HIGH_RISK);
  });

  it("encaminha o modo high_recall", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ ...POSITIVE_RESULT, threshold: 0.4, mode: "high_recall" }),
    );

    await call(HIGH_RISK, "?mode=high_recall");

    expect(fetchMock.mock.calls[0][0]).toBe("http://api.test:8000/predict?mode=high_recall");
  });

  it("rejeita modo inválido sem chamar a API", async () => {
    const response = await call(HIGH_RISK, "?mode=aggressive");
    expect(response.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejeita JSON malformado", async () => {
    const response = await call("{not json");
    expect(response.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("valida os dados antes de chamar a API e informa os campos com erro", async () => {
    const response = await call({ ...HIGH_RISK, Age: 10, Sex: "X" });

    expect(response.status).toBe(422);
    const body = await response.json();
    expect(Object.keys(body.fields)).toEqual(expect.arrayContaining(["Age", "Sex"]));
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("responde 502 com mensagem genérica quando a API está fora do ar", async () => {
    fetchMock.mockRejectedValue(new TypeError("fetch failed: ECONNREFUSED 10.0.0.1"));

    const response = await call(HIGH_RISK);

    expect(response.status).toBe(502);
    const body = await response.json();
    expect(body.error).toMatch(/indisponível/);
    expect(JSON.stringify(body)).not.toContain("10.0.0.1"); // não vaza detalhes internos
  });

  it("responde 502 quando a API devolve um formato inesperado", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ foo: "bar" }));
    expect((await call(HIGH_RISK)).status).toBe(502);
  });

  it("propaga 422 quando a própria API recusa os dados", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ detail: [] }, 422));
    expect((await call(HIGH_RISK)).status).toBe(422);
  });
});
