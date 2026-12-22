"""API FastAPI para o modelo de predição de doença cardíaca.

Rodar (a partir de backend/):
    uvicorn app.main:app --reload

Documentação interativa: http://localhost:8000/docs
"""

import json
import logging
import os
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Any, Literal

import joblib
import pandas as pd
import sklearn
from fastapi import FastAPI, Query, Request
from fastapi.middleware.cors import CORSMiddleware

from .schemas import HealthResponse, PatientInput, PredictionResponse

logger = logging.getLogger("heart_api")

MODELS_DIR = Path(os.getenv("MODELS_DIR", Path(__file__).resolve().parents[1] / "models"))
CORS_ORIGINS = [o.strip() for o in os.getenv("CORS_ORIGINS", "http://localhost:5173").split(",") if o.strip()]

# Ordem das colunas usada no treino
FEATURES = [
    "Age", "Sex", "ChestPainType", "RestingBP", "Cholesterol", "FastingBS",
    "RestingECG", "MaxHR", "ExerciseAngina", "Oldpeak", "ST_Slope",
]
# O pipeline trata 0 como "não medido" nessas colunas (SimpleImputer(missing_values=0))
MISSING_AS_ZERO = ("RestingBP", "Cholesterol")


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Carrega o pipeline e as métricas uma vez, na inicialização."""
    metrics = json.loads((MODELS_DIR / "metrics.json").read_text(encoding="utf-8"))
    final = metrics["final_model"]
    trained_version = final["versions"]["scikit_learn"]
    if sklearn.__version__ != trained_version:
        logger.warning("scikit-learn %s instalado, mas o modelo foi salvo com %s.", sklearn.__version__, trained_version)

    app.state.pipeline = joblib.load(MODELS_DIR / final["artifact"])
    app.state.metrics = metrics
    app.state.thresholds = {
        "default": final["threshold_default"],
        "high_recall": final["threshold_high_recall"],
    }
    app.state.model_name = final["name"]
    yield


app = FastAPI(
    title="Heart Failure Prediction API",
    description=(
        "Predição de doença cardíaca a partir de 11 variáveis clínicas.\n\n"
        "**Projeto educacional. Não substitui avaliação médica.**"
    ),
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)


def to_dataframe(patient: PatientInput) -> pd.DataFrame:
    row = patient.model_dump()
    for col in MISSING_AS_ZERO:
        if row[col] is None:
            row[col] = 0
    return pd.DataFrame([row], columns=FEATURES)


@app.get("/health", response_model=HealthResponse, tags=["status"])
def health(request: Request) -> HealthResponse:
    return HealthResponse(status="ok", model=request.app.state.model_name, scikit_learn=sklearn.__version__)


@app.post("/predict", response_model=PredictionResponse, tags=["predição"])
def predict(
    patient: PatientInput,
    request: Request,
    mode: Literal["default", "high_recall"] = Query(
        "default",
        description="default: limiar 0,5. high_recall: limiar 0,4, reduz falsos negativos em troca de mais falsos positivos.",
    ),
) -> PredictionResponse:
    state = request.app.state
    probability = float(state.pipeline.predict_proba(to_dataframe(patient))[0, 1])
    threshold = state.thresholds[mode]
    return PredictionResponse(
        prediction=int(probability >= threshold),
        probability=round(probability, 4),
        threshold=threshold,
        mode=mode,
        model=state.model_name,
    )


@app.get("/metrics", tags=["métricas"])
def metrics(request: Request) -> dict[str, Any]:
    """Métricas de validação cruzada e de teste de todos os modelos (gerado na Fase 4)."""
    return request.app.state.metrics
