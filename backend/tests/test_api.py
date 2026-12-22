import numpy as np
import pytest
from fastapi.testclient import TestClient

from app.main import app

HIGH_RISK = {
    "Age": 58, "Sex": "M", "ChestPainType": "ASY", "RestingBP": 140, "Cholesterol": 230,
    "FastingBS": 1, "RestingECG": "Normal", "MaxHR": 120, "ExerciseAngina": "Y",
    "Oldpeak": 1.5, "ST_Slope": "Flat",
}
LOW_RISK = {
    "Age": 40, "Sex": "F", "ChestPainType": "ATA", "RestingBP": 120, "Cholesterol": 210,
    "FastingBS": 0, "RestingECG": "Normal", "MaxHR": 170, "ExerciseAngina": "N",
    "Oldpeak": 0.0, "ST_Slope": "Up",
}


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as c:  # o "with" executa o lifespan (carrega o modelo)
        yield c


def test_health(client):
    r = client.get("/health")
    assert r.status_code == 200
    body = r.json()
    assert body["status"] == "ok"
    assert body["model"] == "Regressão Logística"


def test_predict_high_risk(client):
    r = client.post("/predict", json=HIGH_RISK)
    assert r.status_code == 200
    body = r.json()
    assert body["prediction"] == 1
    assert 0.5 <= body["probability"] <= 1
    assert body["threshold"] == 0.5
    assert body["mode"] == "default"


def test_predict_low_risk(client):
    body = client.post("/predict", json=LOW_RISK).json()
    assert body["prediction"] == 0
    assert 0 <= body["probability"] < 0.5


def test_high_recall_mode_uses_lower_threshold(client):
    body = client.post("/predict", params={"mode": "high_recall"}, json=HIGH_RISK).json()
    assert body["threshold"] == 0.4
    assert body["mode"] == "high_recall"


def test_threshold_changes_prediction_between_modes(client):
    # Probabilidade entre 0,4 e 0,5: a classe muda conforme o modo.
    # (Troca manual do pipeline: o monkeypatch não restaura atributos do State do Starlette.)
    class FixedProba:
        def predict_proba(self, X):
            return np.array([[0.55, 0.45]])

    state = client.app.state
    original = state.pipeline
    state.pipeline = FixedProba()
    try:
        assert client.post("/predict", json=HIGH_RISK).json()["prediction"] == 0
        assert client.post("/predict", params={"mode": "high_recall"}, json=HIGH_RISK).json()["prediction"] == 1
    finally:
        state.pipeline = original


def test_missing_cholesterol_is_accepted_and_raises_risk(client):
    with_chol = client.post("/predict", json=LOW_RISK).json()["probability"]
    without_chol = client.post("/predict", json={**LOW_RISK, "Cholesterol": None}).json()["probability"]
    assert without_chol > with_chol  # o indicador de faltante aumenta o risco previsto


def test_optional_fields_can_be_omitted(client):
    payload = {k: v for k, v in HIGH_RISK.items() if k not in ("RestingBP", "Cholesterol")}
    assert client.post("/predict", json=payload).status_code == 200


@pytest.mark.parametrize("field, value", [
    ("Sex", "X"),
    ("ChestPainType", "abc"),
    ("RestingECG", "XYZ"),
    ("ST_Slope", "up"),
    ("FastingBS", 2),
    ("Age", 10),
    ("Age", 130),
    ("MaxHR", 300),
    ("Cholesterol", 0),
    ("RestingBP", 0),
    ("Oldpeak", 10),
])
def test_invalid_values_are_rejected(client, field, value):
    r = client.post("/predict", json={**HIGH_RISK, field: value})
    assert r.status_code == 422
    assert r.json()["detail"][0]["loc"][-1] == field


def test_missing_required_field_is_rejected(client):
    payload = {k: v for k, v in HIGH_RISK.items() if k != "Age"}
    assert client.post("/predict", json=payload).status_code == 422


def test_extra_field_is_rejected(client):
    assert client.post("/predict", json={**HIGH_RISK, "Weight": 80}).status_code == 422


def test_invalid_mode_is_rejected(client):
    assert client.post("/predict", params={"mode": "aggressive"}, json=HIGH_RISK).status_code == 422


def test_metrics(client):
    r = client.get("/metrics")
    assert r.status_code == 200
    body = r.json()
    assert body["final_model"]["key"] == "logistic_regression"
    assert {m["key"] for m in body["models"]} >= {"naive_bayes", "knn", "logistic_regression", "random_forest"}


def test_cors_allows_local_frontend(client):
    r = client.options("/predict", headers={
        "Origin": "http://localhost:3000",
        "Access-Control-Request-Method": "POST",
    })
    assert r.headers.get("access-control-allow-origin") == "http://localhost:3000"


def test_cors_blocks_unknown_origin(client):
    r = client.get("/health", headers={"Origin": "http://evil.example.com"})
    assert "access-control-allow-origin" not in r.headers
