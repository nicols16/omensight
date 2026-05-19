# Arquitetura — Omensight

## Visão Geral

O Omensight é um monorepo TypeScript que coleta sinais econômicos de fontes públicas brasileiras, estrutura os dados em um grafo relacional e gera one-pagers analíticos para revisão humana.

## Diagrama de Pacotes

```
apps/worker  ──────────────────────────────────────────────────────────────┐
  src/pipeline.ts                                                           │
  src/steps/collect.ts      → @omensight/scrapers                          │
  src/steps/normalize.ts    → @omensight/graph                             │
  src/steps/relations.ts    → @omensight/graph                             │
  src/steps/report.ts       → @omensight/reports                           │
                                                                            │
packages/scrapers → packages/core, packages/storage                        │
packages/graph    → packages/core                                          │
packages/reports  → packages/core, packages/graph                         │
packages/storage  → (sem dependências internas)                           │
packages/core     → zod (única dependência externa)                       │
packages/inference → packages/core  (stub — ativado via .env)             │
                                                                            │
apps/web          → packages/core  (dashboard Next.js — em construção)    │
└──────────────────────────────────────────────────────────────────────────┘
```

## Fluxo do Pipeline

```
1. collect
   ┌──────────────────────────────────────────────────────┐
   │  getAllScrapers() → [bndes, cvm, b3, aneel]           │
   │  cada scraper.scrape() → SourceDocument[]             │
   │  persiste em data/raw/{source}/{data}.json            │
   └──────────────────────────────────────────────────────┘
                             │
                             ▼
2. normalize
   ┌──────────────────────────────────────────────────────┐
   │  normalizeDocuments(docs) → { events, entities }      │
   │  detectMetals() — heurística por palavras-chave       │
   │  resolveEventType() — mapeamento documentType→event   │
   │  persiste data/processed/events.json                  │
   │  persiste data/processed/entities.json                │
   └──────────────────────────────────────────────────────┘
                             │
                             ▼
3. relations
   ┌──────────────────────────────────────────────────────┐
   │  extractRelations(events, entities) → Relation[]      │
   │  buildDemandHypotheses(events, entities)              │
   │  buildGraphSnapshot(...)  → GraphSnapshot             │
   │  persiste data/processed/relations.json               │
   │  persiste data/processed/demand_hypotheses.json       │
   └──────────────────────────────────────────────────────┘
                             │
                             ▼
4. report
   ┌──────────────────────────────────────────────────────┐
   │  generateOnePager(snapshot)                           │
   │  renderMarkdown() → {id}.md                          │
   │  { onePager, snapshotData } → {id}.json              │
   │  persiste data/reports/{id}.md    (legível)          │
   │  persiste data/reports/{id}.json  (espelho analítico) │
   └──────────────────────────────────────────────────────┘
```

## Par .md / .json do One-Pager

Cada execução do pipeline gera dois arquivos em `data/reports/`:

| Arquivo | Uso |
|---------|-----|
| `omensight-{data}-{ts}.md` | Leitura humana — revisão direta |
| `omensight-{data}-{ts}.json` | Fonte estruturada — `OnePagerSnapshot` |

O `.json` espelho contém:
- `events[]`, `entities[]`, `relations[]` — objetos completos
- `demandHypotheses[]` — hipóteses por metal com rationale
- `confidenceScore` — score 0–1 agregado do período
- `validationNextSteps[]` — ações concretas para validação
- `humanFeedback` — campo vazio para preenchimento humano

## Modelo de Dados

```
SourceDocument
  ├── id, source, documentType, title, url
  ├── publishedAt, collectedAt, rawPayload, contentHash
  └── humanFeedback: HumanFeedback

Event
  ├── id, type, title, description, occurredAt
  ├── sourceDocumentId, entityIds[], metalTags[], confidence
  └── humanFeedback: HumanFeedback

Entity
  ├── id, kind, name, aliases[], metadata
  └── humanFeedback: HumanFeedback

Relation
  ├── id, fromEntityId, toEntityId, type
  ├── evidenceEventIds[], weight
  └── humanFeedback: HumanFeedback

DemandHypothesis
  ├── id, metalTags[], rationale
  ├── linkedEventIds[], linkedEntityIds[], confidence
  └── humanFeedback: HumanFeedback

OnePagerSnapshot
  ├── onePagerId, generatedAt, period, summary, confidenceScore
  ├── events[], entities[], relations[], demandHypotheses[]
  ├── validationNextSteps[]
  └── humanFeedback: HumanFeedback
```

## HumanFeedback

Campo presente em todos os registros principais. Permite registro posterior de feedback especializado:

```typescript
{
  status: 'pending' | 'reviewed',
  reviewer?: string,
  materialNotes?: string,       // ex.: "confirmar se é cobre nu ou encordoado"
  timingNotes?: string,         // ex.: "obra prevista para H2 2027"
  demandIntensity?: 'low' | 'medium' | 'high',
  inferenceCorrections?: string, // correções para retreinar heurísticas
  generalNotes?: string
}
```

## Evolução Prevista

| Fase | Mudança |
|------|---------|
| Scrapers reais | Implementar HTTP/API em packages/scrapers |
| LLM | Preencher `inferFromDocuments()` em packages/inference |
| Banco de dados | Substituir packages/storage por adaptador PostgreSQL/Neo4j |
| Dashboard | Construir apps/web com visualização do grafo |
| Alertas | Adicionar notificações quando confidence > threshold |
