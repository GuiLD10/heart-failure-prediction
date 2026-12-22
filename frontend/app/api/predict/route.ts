/**
 * POST /api/predict — intermediário (BFF) entre o navegador e a API FastAPI.
 *
 * - O navegador só fala com o próprio Next: sem CORS e sem expor API_URL.
 * - A entrada é validada aqui com o mesmo schema do formulário antes de
 *   chegar ao backend (que valida de novo com Pydantic).
 * - Erros do backend são traduzidos para mensagens estáveis, sem detalhes internos.
 */
import type { NextRequest } from "next/server";
import { z } from "zod";

import { requestPrediction, UpstreamError } from "@/lib/api";
import { patientSchema, predictionModeSchema } from "@/lib/schema";

export async function POST(request: NextRequest) {
  const mode = predictionModeSchema.safeParse(
    request.nextUrl.searchParams.get("mode") ?? "default",
  );
  if (!mode.success) {
    return Response.json({ error: "Modo de predição inválido." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Corpo da requisição não é um JSON válido." }, { status: 400 });
  }

  const patient = patientSchema.safeParse(body);
  if (!patient.success) {
    return Response.json(
      { error: "Dados do paciente inválidos.", fields: z.flattenError(patient.error).fieldErrors },
      { status: 422 },
    );
  }

  try {
    return Response.json(await requestPrediction(patient.data, mode.data));
  } catch (error) {
    console.error("[api/predict]", error);
    if (error instanceof UpstreamError && error.status === 422) {
      return Response.json({ error: "A API recusou os dados enviados." }, { status: 422 });
    }
    return Response.json(
      { error: "Serviço de predição indisponível. Tente novamente em instantes." },
      { status: 502 },
    );
  }
}
