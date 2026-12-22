# Frontend (Next.js)

Interface web do Heart Failure Prediction: formulário de predição e página de comparação de modelos.

**Stack:** Next.js 16 (App Router, Cache Components) · React 19 · TypeScript · Tailwind CSS 4 · react-hook-form + zod · Recharts · Vitest + Testing Library.

## Arquitetura

```
Navegador ──► Next.js ──────────────────────────► FastAPI (backend/)
              ├─ /              formulário (Client Component)
              ├─ /api/predict   Route Handler: valida com zod e repassa ao POST /predict
              └─ /modelos       Server Component: busca GET /metrics no servidor (streaming)
```

- **O navegador só fala com o Next.** A Route Handler `app/api/predict/route.ts` age como intermediária (BFF): não há CORS e a URL da API (`API_URL`) nunca vai para o cliente. `lib/api.ts` importa `server-only`, então o build falha se esse código parar num bundle de cliente.
- **Um contrato, dois lados.** `lib/schema.ts` (zod) espelha o schema Pydantic do backend e é usado tanto pelo formulário quanto pela Route Handler.
- **Server e Client Components.** Layout, página de métricas e tabelas rodam no servidor (menos JavaScript no navegador). Só o que é interativo é Client Component: formulário, navegação ativa e gráfico.
- **Streaming sem cache.** `/modelos` é pré-renderizada como casca estática e as métricas chegam por streaming dentro de `<Suspense>`. Assim o build não depende da API estar no ar. Se a API cair, `error.tsx` mostra uma mensagem com botão de nova tentativa.
- **Gráfico honesto.** A comparação usa pontos com barra de ±1 desvio padrão, e não barras: o eixo não começa em zero, e barras truncadas exagerariam diferenças de centésimos. As cores foram validadas para daltonismo e contraste nos modos claro e escuro, e todos os números também aparecem em tabela.

## Estrutura

```
app/
  layout.tsx            cabeçalho, aviso fixo de projeto educacional, rodapé
  page.tsx              predição
  modelos/page.tsx      comparação de modelos (+ error.tsx)
  api/predict/route.ts  Route Handler (BFF)
components/             PredictionForm, PredictionResult, ModelComparisonChart, MetricsTables...
lib/
  schema.ts             contrato zod (entrada/saída do /predict)
  fields.ts             rótulos, unidades e opções do formulário
  api.ts                cliente da API, somente servidor
  predict-client.ts     chamada do navegador para /api/predict
  metrics.ts, format.ts tipos do metrics.json e formatação pt-BR
test/                   setup do Vitest e fixtures
```

## Como rodar

Pré-requisito: a API rodando (veja o README da raiz).

```bash
cp .env.example .env.local   # API_URL=http://localhost:8000
npm install
npm run dev                  # http://localhost:3000
```

| Script                            | O que faz                           |
| --------------------------------- | ----------------------------------- |
| `npm run dev`                     | servidor de desenvolvimento         |
| `npm run build` / `npm start`     | build e servidor de produção        |
| `npm test`                        | testes (Vitest)                     |
| `npm run lint`                    | ESLint                              |
| `npm run typecheck`               | gera os tipos de rotas e roda `tsc` |
| `npm run format` / `format:check` | Prettier                            |

> O `.npmrc` usa `legacy-peer-deps=true`: o `eslint-config-next` 16.5 traz um plugin que ainda declara suporte apenas ao ESLint ≤ 9, e o npm 10.9 falha ao resolver esse conflito. Pode ser removido quando o plugin for atualizado.
