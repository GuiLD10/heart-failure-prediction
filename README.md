# Heart Failure Prediction

Predição de doença cardíaca com Machine Learning (Naive Bayes, KNN e outros), com API em FastAPI e interface web em React.

> Projeto educacional. Não substitui avaliação médica.

Reimplementação individual, com melhorias, de um projeto feito originalmente em grupo na PUC-Campinas (disciplina de Inteligência Artificial e Aprendizado de Máquina, 2025).

## Dataset

[Heart Failure Prediction Dataset](https://www.kaggle.com/datasets/fedesoriano/heart-failure-prediction) (fedesoriano, Kaggle): 918 pacientes, 11 variáveis clínicas e o alvo `HeartDisease`. Arquivo em `data/heart.csv`.

## Estrutura

```
├── notebooks/      # experimentos (EDA, modelos)
├── backend/        # API FastAPI + pipeline salvo
├── frontend/       # React + Vite + TypeScript
└── data/           # dataset
```

## Principais achados da análise exploratória

Detalhes em [`notebooks/01_experimentos.ipynb`](notebooks/01_experimentos.ipynb).

- 172 registros (18,7%) têm `Cholesterol = 0` e 1 tem `RestingBP = 0`: são valores faltantes, não medições.
- A ausência de colesterol é informativa: 88% desses pacientes têm doença cardíaca, contra 48% dos demais.
- Alvo levemente desbalanceado (55% / 45%); `Sex` bastante desbalanceado (79% homens).
- Variáveis mais informativas: `ST_Slope`, `ChestPainType`, `ExerciseAngina`, `Oldpeak` e `MaxHR`.

## Pré-processamento

Tudo fica dentro de um `Pipeline` do scikit-learn junto com o modelo, ajustado só no treino (sem vazamento de dados).

- **Divisão 70/30 estratificada** (`random_state=42`), feita antes de qualquer transformação: 642 amostras de treino e 276 de teste.
- **Zeros inválidos** em `Cholesterol` e `RestingBP` são tratados como faltantes (`SimpleImputer(missing_values=0)`) e imputados com a mediana do treino. O colesterol ganha também um indicador de faltante, porque a ausência do exame é informativa.
- **Numéricas** (`Age, RestingBP, Cholesterol, MaxHR, Oldpeak, FastingBS`): `StandardScaler`, essencial para o KNN, que se baseia em distâncias.
- **Categóricas nominais** (`Sex, ChestPainType, RestingECG, ExerciseAngina, ST_Slope`): `OneHotEncoder(handle_unknown="ignore")` no lugar do Label Encoding do projeto original.
- O pipeline usa apenas classes do scikit-learn, então pode ser salvo com `joblib` e carregado na API sem código extra.

## Como rodar

```bash
python -m venv .venv
.venv\Scripts\activate        # Windows  (Linux/macOS: source .venv/bin/activate)
pip install -r requirements.txt
jupyter notebook notebooks/
```

*(Em construção: resultados dos modelos, API e interface serão adicionados nas próximas fases.)*
