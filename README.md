# Heart Failure Prediction

Predição de doença cardíaca com Machine Learning (Naive Bayes, KNN e outros), com API em FastAPI e interface web em Next.js (React).

> Projeto educacional. Não substitui avaliação médica.

Reimplementação individual, com melhorias, de um projeto feito originalmente em grupo na PUC-Campinas (disciplina de Inteligência Artificial e Aprendizado de Máquina, 2025).

## Dataset

[Heart Failure Prediction Dataset](https://www.kaggle.com/datasets/fedesoriano/heart-failure-prediction) (fedesoriano, Kaggle): 918 pacientes, 11 variáveis clínicas e o alvo `HeartDisease`. Arquivo em `data/heart.csv`.

## Estrutura

```
├── notebooks/      # experimentos (EDA, modelos)
├── backend/        # API FastAPI + pipeline salvo
├── frontend/       # Next.js (App Router) + TypeScript
├── .github/        # CI (GitHub Actions)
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

## Resultados

Hiperparâmetros escolhidos por `GridSearchCV` com validação cruzada estratificada (5 folds) **só no treino**, usando F1 como critério. O teste (276 amostras) foi usado uma única vez, no final. Detalhes na Fase 3 do notebook.

| Modelo | F1 (CV) | ROC-AUC (CV) | Acurácia (teste) | Precisão (teste) | Recall (teste) | F1 (teste) | ROC-AUC (teste) |
|---|---|---|---|---|---|---|---|
| Naive Bayes | 0,868 ± 0,029 | 0,910 | 0,884 | 0,895 | 0,895 | 0,895 | 0,918 |
| KNN (k=10, Manhattan) | 0,878 ± 0,032 | 0,910 | 0,895 | 0,888 | 0,928 | 0,907 | 0,948 |
| Regressão Logística | 0,875 ± 0,025 | 0,919 | 0,884 | 0,890 | 0,902 | 0,896 | 0,937 |
| Random Forest | 0,875 ± 0,026 | 0,920 | 0,899 | 0,893 | 0,928 | 0,910 | 0,940 |
| Gradient Boosting | 0,867 ± 0,027 | 0,918 | 0,906 | 0,899 | 0,935 | 0,917 | 0,938 |
| *KNN k=5, método original sem escalonamento* | *0,709 ± 0,024* | *0,730* | *0,703* | *0,732* | *0,732* | *0,732* | *0,761* |

- Em validação cruzada, os modelos ajustados **empatam dentro do desvio entre folds**; a maior diferença vem do pré-processamento, não do algoritmo.
- Baixar o limiar de decisão de 0,5 para 0,4 aumenta o recall (menos falsos negativos) em troca de um pouco de precisão. Em triagem médica, esse trade-off costuma valer a pena.
- Projeto original (KNN k=5, outro split, k escolhido no teste): acurácia 0,870, precisão 0,887, recall 0,863.

## Modelo final

**Regressão Logística** (`alpha = 10`, com indicador de colesterol faltante), escolhida por empatar com os melhores em validação cruzada, produzir probabilidades contínuas (exibidas na interface) e ser interpretável pelos coeficientes.

| Arquivo | Conteúdo |
|---|---|
| `backend/models/pipeline.joblib` | pipeline completo (pré-processamento + modelo), recebe as 11 features brutas |
| `backend/models/metrics.json` | métricas de CV e teste de todos os modelos, limiares (0,5 padrão; 0,4 para priorizar recall), categorias aceitas e versões |

Para conferir o modelo salvo fora do notebook:

```bash
python backend/scripts/check_model.py
```

> O pipeline foi salvo com scikit-learn 1.10.0; carregue-o com a mesma versão.

## API (FastAPI)

| Método | Rota | Descrição |
|---|---|---|
| `GET` | `/health` | verificação simples: status, modelo carregado e versão do scikit-learn |
| `POST` | `/predict` | recebe as 11 variáveis e retorna `prediction` (0/1) e `probability` |
| `GET` | `/metrics` | métricas de todos os modelos (conteúdo de `metrics.json`) |

O corpo do `/predict` usa os mesmos nomes das colunas do dataset, validados pelo Pydantic: faixas plausíveis nas numéricas e valores permitidos nas categóricas. Campos extras e conversões implícitas de tipo (`"58"`, `true`, `58.0` em campo inteiro) são rejeitados, como no zod do frontend. `RestingBP` e `Cholesterol` aceitam `null` quando o exame não foi feito.

```json
POST /predict?mode=default
{
  "Age": 58, "Sex": "M", "ChestPainType": "ASY", "RestingBP": 140, "Cholesterol": 230,
  "FastingBS": 1, "RestingECG": "Normal", "MaxHR": 120, "ExerciseAngina": "Y",
  "Oldpeak": 1.5, "ST_Slope": "Flat"
}
```

```json
{ "prediction": 1, "probability": 0.9531, "threshold": 0.5, "mode": "default", "model": "Regressão Logística" }
```

Use `mode=high_recall` para o limiar 0,4, que reduz falsos negativos.

Variáveis de ambiente: `CORS_ORIGINS` (lista separada por vírgula; padrão `http://localhost:3000`) e `MODELS_DIR` (padrão `backend/models`).

## Interface web (Next.js)

Duas páginas: **Predição** (formulário com os 11 campos, resultado com probabilidade, limiar e modo que prioriza recall) e **Comparação de modelos** (modelo final, matrizes de confusão, gráfico de pontos com desvio da validação cruzada e tabelas).

- O navegador só conversa com o Next. Uma Route Handler (`/api/predict`) valida os dados com zod e repassa à API, então não há CORS e a URL da API não fica exposta.
- A página de métricas é um Server Component que busca `GET /metrics` no servidor, com streaming.
- Validação no formulário espelha o Pydantic; estados de carregamento e erro; layout responsivo; modo claro e escuro; aviso de projeto educacional fixo.

Detalhes de arquitetura em [`frontend/README.md`](frontend/README.md).

## Qualidade

- **Backend:** 40 testes com pytest (endpoints, validação, tipos estritos, NaN/Infinity, limiares, CORS) e verificação do pipeline salvo contra as métricas gravadas.
- **Frontend:** 33 testes com Vitest + Testing Library (schema, Route Handler, formulário, resultado), ESLint, Prettier e checagem de tipos.
- **CI:** GitHub Actions roda tudo isso, mais o build do Next, a cada push e pull request (`.github/workflows/ci.yml`).

## Como rodar

### Notebooks

```bash
python -m venv .venv
.venv\Scripts\activate        # Windows  (Linux/macOS: source .venv/bin/activate)
pip install -r requirements.txt
jupyter notebook notebooks/
```

### API

```bash
cd backend
pip install -r requirements-dev.txt
uvicorn app.main:app --reload    # http://localhost:8000/docs
pytest                           # testes da API
```

### Interface web

Com a API rodando, em outro terminal:

```bash
cd frontend
cp .env.example .env.local       # API_URL=http://localhost:8000
npm install
npm run dev                      # http://localhost:3000
npm test                         # testes do frontend
```
