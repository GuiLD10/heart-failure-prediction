import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { HIGH_RISK, jsonResponse, POSITIVE_RESULT } from "@/test/fixtures";

import { PredictionForm } from "./PredictionForm";

describe("PredictionForm", () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => vi.stubGlobal("fetch", fetchMock));
  afterEach(() => {
    fetchMock.mockReset();
    vi.unstubAllGlobals();
  });

  it("mostra erros de validação e não chama a API com o formulário vazio", async () => {
    const user = userEvent.setup();
    render(<PredictionForm />);

    await user.click(screen.getByRole("button", { name: "Calcular risco" }));

    expect(await screen.findAllByText("Campo obrigatório")).not.toHaveLength(0);
    expect(screen.getAllByText("Selecione uma opção")).not.toHaveLength(0);
    expect(screen.getByLabelText(/^Idade/)).toHaveAttribute("aria-invalid", "true");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("preenche o exemplo, envia para /api/predict e mostra o resultado", async () => {
    fetchMock.mockResolvedValue(jsonResponse(POSITIVE_RESULT));
    const user = userEvent.setup();
    render(<PredictionForm />);

    await user.click(screen.getByRole("button", { name: "Exemplo de risco alto" }));
    await user.click(screen.getByRole("button", { name: "Calcular risco" }));

    expect(await screen.findByRole("heading", { name: /risco elevado/i })).toBeInTheDocument();
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/predict?mode=default");
    expect(JSON.parse(init?.body as string)).toEqual(HIGH_RISK);
  });

  it("envia campos opcionais vazios como null e respeita o modo high_recall", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ ...POSITIVE_RESULT, threshold: 0.4, mode: "high_recall" }),
    );
    const user = userEvent.setup();
    render(<PredictionForm />);

    await user.click(screen.getByRole("button", { name: "Exemplo de risco alto" }));
    await user.clear(screen.getByLabelText(/^Colesterol sérico/));
    await user.click(screen.getByRole("checkbox", { name: /priorizar recall/i }));
    await user.click(screen.getByRole("button", { name: "Calcular risco" }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/predict?mode=high_recall");
    expect(JSON.parse(init?.body as string).Cholesterol).toBeNull();
  });

  it("aceita pressão e colesterol nunca preenchidos (enviados como null)", async () => {
    fetchMock.mockResolvedValue(jsonResponse(POSITIVE_RESULT));
    const user = userEvent.setup();
    render(<PredictionForm />);

    await user.type(screen.getByLabelText(/^Idade/), "58");
    await user.selectOptions(screen.getByLabelText(/^Sexo/), "M");
    await user.selectOptions(screen.getByLabelText(/^Tipo de dor/), "ASY");
    await user.selectOptions(screen.getByLabelText(/^Angina induzida/), "Y");
    await user.selectOptions(screen.getByLabelText(/^Glicemia/), "1");
    await user.selectOptions(screen.getByLabelText(/^ECG/), "Normal");
    await user.type(screen.getByLabelText(/^Frequência cardíaca/), "120");
    await user.type(screen.getByLabelText(/^Depressão do segmento ST/), "1.5");
    await user.selectOptions(screen.getByLabelText(/^Inclinação/), "Flat");
    await user.click(screen.getByRole("button", { name: "Calcular risco" }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(JSON.parse(fetchMock.mock.calls[0][1]?.body as string)).toEqual({
      ...HIGH_RISK,
      RestingBP: null,
      Cholesterol: null,
    });
  });

  it("mostra a mensagem de erro quando o servidor falha", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ error: "Serviço de predição indisponível." }, 502));
    const user = userEvent.setup();
    render(<PredictionForm />);

    await user.click(screen.getByRole("button", { name: "Exemplo de risco baixo" }));
    await user.click(screen.getByRole("button", { name: "Calcular risco" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Serviço de predição indisponível.");
  });
});
