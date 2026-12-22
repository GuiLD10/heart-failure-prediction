"""Schemas Pydantic da API: entrada do /predict e respostas."""

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator


class PatientInput(BaseModel):
    """As 11 variáveis clínicas do dataset, com os mesmos nomes das colunas do CSV.

    As faixas numéricas são limites de plausibilidade clínica, um pouco mais
    largos que os valores observados no dataset. `RestingBP` e `Cholesterol`
    aceitam `null` quando o exame não foi feito; o pipeline imputa a mediana
    do treino (e, no colesterol, ativa o indicador de faltante).

    Modo estrito, como o zod do frontend: sem conversões implícitas
    ("58" -> 58, true -> 1, 58.0 -> 58 são rejeitados). Inteiros continuam
    aceitos em `Oldpeak` (float).
    """

    model_config = ConfigDict(
        strict=True,
        extra="forbid",
        json_schema_extra={
            "examples": [
                {
                    "Age": 58,
                    "Sex": "M",
                    "ChestPainType": "ASY",
                    "RestingBP": 140,
                    "Cholesterol": 230,
                    "FastingBS": 1,
                    "RestingECG": "Normal",
                    "MaxHR": 120,
                    "ExerciseAngina": "Y",
                    "Oldpeak": 1.5,
                    "ST_Slope": "Flat",
                }
            ]
        },
    )

    Age: int = Field(ge=18, le=100, description="Idade (anos)")
    Sex: Literal["M", "F"] = Field(description="Sexo: M ou F")
    ChestPainType: Literal["TA", "ATA", "NAP", "ASY"] = Field(
        description="Dor torácica: TA (angina típica), ATA (atípica), NAP (não anginosa), ASY (assintomático)"
    )
    RestingBP: int | None = Field(
        default=None, ge=60, le=250, description="Pressão arterial em repouso (mmHg); null se não medida"
    )
    Cholesterol: int | None = Field(
        default=None, ge=80, le=700, description="Colesterol sérico (mg/dl); null se não medido"
    )
    FastingBS: Literal[0, 1] = Field(description="Glicemia em jejum > 120 mg/dl: 1 = sim, 0 = não")
    RestingECG: Literal["Normal", "ST", "LVH"] = Field(
        description="ECG em repouso: Normal, ST (anormalidade ST-T) ou LVH (hipertrofia ventricular esquerda)"
    )
    MaxHR: int = Field(ge=60, le=220, description="Frequência cardíaca máxima atingida (bpm)")
    ExerciseAngina: Literal["Y", "N"] = Field(description="Angina induzida por exercício: Y ou N")
    Oldpeak: float = Field(ge=-3.0, le=7.0, description="Depressão do segmento ST (mm)")
    ST_Slope: Literal["Up", "Flat", "Down"] = Field(description="Inclinação do segmento ST: Up, Flat ou Down")

    @field_validator("FastingBS", mode="before")
    @classmethod
    def _reject_bool(cls, value: object) -> object:
        # Em Python True == 1, então Literal[0, 1] aceitaria true/false mesmo em modo estrito.
        if isinstance(value, bool):
            raise ValueError("Use 0 ou 1, não booleano")
        return value


class PredictionResponse(BaseModel):
    prediction: Literal[0, 1] = Field(description="1 = doença cardíaca prevista, 0 = normal")
    probability: float = Field(ge=0, le=1, description="Probabilidade estimada de doença cardíaca")
    threshold: float = Field(description="Limiar usado para converter a probabilidade em predição")
    mode: Literal["default", "high_recall"]
    model: str = Field(description="Nome do modelo que fez a predição")


class HealthResponse(BaseModel):
    status: Literal["ok"]
    model: str
    scikit_learn: str
