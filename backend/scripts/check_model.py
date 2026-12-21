"""Verifica o pipeline salvo na Fase 4, fora do notebook.

Uso (a partir da raiz do repositório):
    python backend/scripts/check_model.py

O script:
1. carrega backend/models/pipeline.joblib e backend/models/metrics.json;
2. confere se a versão do scikit-learn é a mesma do treino;
3. refaz a divisão treino/teste com os mesmos parâmetros e confirma que o
   modelo carregado reproduz as métricas de teste gravadas no JSON;
4. faz uma predição de exemplo com dados brutos (como virão da API).
"""

import json
import sys
from pathlib import Path

import joblib
import pandas as pd
import sklearn
from sklearn.metrics import accuracy_score, f1_score, precision_score, recall_score, roc_auc_score
from sklearn.model_selection import train_test_split

ROOT = Path(__file__).resolve().parents[2]
MODELS_DIR = ROOT / "backend" / "models"
DATA_PATH = ROOT / "data" / "heart.csv"
TARGET = "HeartDisease"
TOLERANCE = 1e-4


def main() -> int:
    pipeline = joblib.load(MODELS_DIR / "pipeline.joblib")
    metrics = json.loads((MODELS_DIR / "metrics.json").read_text(encoding="utf-8"))
    final = metrics["final_model"]
    print(f"Modelo final: {final['name']} {final['params']}")

    trained_version = final["versions"]["scikit_learn"]
    if sklearn.__version__ != trained_version:
        print(f"AVISO: scikit-learn {sklearn.__version__} instalado, mas o modelo foi salvo com {trained_version}.")

    # Reproduz o split e confere as métricas de teste gravadas
    df = pd.read_csv(DATA_PATH)
    X, y = df.drop(columns=TARGET), df[TARGET]
    split = metrics["dataset"]["split"]
    _, X_test, _, y_test = train_test_split(
        X, y, test_size=split["test_size"], stratify=y, random_state=split["random_state"]
    )
    proba = pipeline.predict_proba(X_test)[:, 1]
    pred = (proba >= final["threshold_default"]).astype(int)
    computed = {
        "accuracy": accuracy_score(y_test, pred),
        "precision": precision_score(y_test, pred),
        "recall": recall_score(y_test, pred),
        "f1": f1_score(y_test, pred),
        "roc_auc": roc_auc_score(y_test, proba),
    }
    saved = next(m for m in metrics["models"] if m["key"] == final["key"])["test"]

    ok = True
    print("\nMétricas de teste (calculado | salvo):")
    for name, value in computed.items():
        match = abs(value - saved[name]) < TOLERANCE
        ok &= match
        print(f"  {name:<10} {value:.4f} | {saved[name]:.4f} {'OK' if match else 'DIVERGENTE'}")

    # Predição de exemplo com dados brutos
    examples = pd.DataFrame([
        {"Age": 58, "Sex": "M", "ChestPainType": "ASY", "RestingBP": 140, "Cholesterol": 0,
         "FastingBS": 1, "RestingECG": "Normal", "MaxHR": 120, "ExerciseAngina": "Y",
         "Oldpeak": 1.5, "ST_Slope": "Flat"},
        {"Age": 40, "Sex": "F", "ChestPainType": "ATA", "RestingBP": 120, "Cholesterol": 210,
         "FastingBS": 0, "RestingECG": "Normal", "MaxHR": 170, "ExerciseAngina": "N",
         "Oldpeak": 0.0, "ST_Slope": "Up"},
    ])
    print("\nPredições de exemplo:")
    for (_, row), p in zip(examples.iterrows(), pipeline.predict_proba(examples)[:, 1]):
        label = int(p >= final["threshold_default"])
        print(f"  {row['Age']} anos, {row['Sex']}, {row['ChestPainType']}, ST_Slope={row['ST_Slope']}"
              f" -> prediction={label}, probability={p:.3f}")

    print("\nTudo certo." if ok else "\nFALHA: o modelo carregado não reproduz as métricas salvas.")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
