# Omensight

Inteligência comercial industrial para antecipar demanda por metais industriais — cobre, alumínio, bronze, latão e ligas.

## O que é

O Omensight é um MVP de monitoramento de sinais econômicos de ativação de CAPEX industrial no Brasil. O sistema monitora quatro fontes públicas, estrutura os dados em um grafo relacional e gera **one-pagers analíticos** para revisão humana.

**Fontes monitoradas:**
- **BNDES** — aprovações e contratos de financiamento
- **CVM** — fatos relevantes e comunicados de companhias abertas
- **B3** — emissões de debêntures incentivadas e CRIs de infraestrutura
- **ANEEL** — pedidos de conexão (prioridade), outorgas, ampliações e reforços

## Pré-requisitos

- Node.js 20+
- pnpm 8+

```bash
# Instalar pnpm se necessário
npm install -g pnpm
```

## Instalação e execução

```bash
# 1. Instalar dependências de todos os pacotes
pnpm install

# 2. Executar o pipeline completo
pnpm pipeline
```

### Onde ver as saídas

| Diretório | Conteúdo |
|-----------|---------|
| `data/raw/{fonte}/` | Documentos brutos por fonte (`SourceDocument[]`) |
| `data/processed/events.json` | Eventos normalizados com `humanFeedback` |
| `data/processed/entities.json` | Entidades identificadas |
| `data/processed/relations.json` | Relações entre entidades |
| `data/processed/demand_hypotheses.json` | Hipóteses de demanda por metal |
| `data/reports/{id}.md` | One-pager legível para revisão humana |
| `data/reports/{id}.json` | JSON espelho com snapshot analítico completo |

## Estrutura do monorepo

```
omensight/
├── apps/
│   ├── web/           # Dashboard Next.js (em construção)
│   └── worker/        # CLI do pipeline de coleta e análise
├── packages/
│   ├── core/          # Schemas Zod + tipos + interface Scraper
│   ├── scrapers/      # Scrapers para BNDES, CVM, B3 e ANEEL
│   ├── storage/       # Leitura/escrita de JSON local
│   ├── graph/         # Normalização, relações e hipóteses de demanda
│   ├── inference/     # Prompts LLM (stub — ativar via .env)
│   └── reports/       # Geração de one-pagers Markdown + JSON espelho
├── data/
│   ├── raw/           # Dados brutos coletados (não versionados)
│   ├── processed/     # Eventos, entidades e relações normalizados
│   └── reports/       # One-pagers gerados
└── docs/
    ├── architecture.md
    ├── sources.md
    └── taxonomy.md
```

## Como evoluir

### Adicionar um scraper real

1. Crie `packages/scrapers/src/{fonte}.ts` implementando a interface `Scraper`:
   ```typescript
   import type { Scraper, SourceDocument } from '@omensight/core';
   import { writeJson, rawPath } from '@omensight/storage';

   export const minhafonteScraper: Scraper = {
     id: 'minhafonte-scraper',
     source: 'bndes', // ou 'cvm' | 'b3' | 'aneel'
     async scrape(): Promise<SourceDocument[]> {
       // fetch real aqui
       const docs: SourceDocument[] = [];
       writeJson(rawPath('bndes', new Date().toISOString().slice(0, 10)), docs);
       return docs;
     },
   };
   ```
2. Exporte em `packages/scrapers/src/index.ts` via `getAllScrapers()`

### Ativar inferência LLM

1. Configure a variável no `.env`:
   ```
   OPENAI_API_KEY=sk-...
   ```
2. Implemente `inferFromDocuments()` em `packages/inference/src/index.ts`
3. O worker já chama `inferFromDocuments()` antes da normalização quando a variável estiver presente

### Evoluir para banco de dados

1. Crie um adaptador em `packages/storage` (ex.: `src/postgres.ts`) com as mesmas assinaturas de `readJson`/`writeJson`
2. Os schemas Zod em `packages/core` já servem como contrato do modelo de dados
3. Substitua as chamadas em `apps/worker/src/steps/` gradualmente

### Registrar feedback humano

1. Execute `pnpm pipeline`
2. Abra `data/reports/{id}.json`
3. Localize o registro a revisar e preencha o campo `humanFeedback`:
   ```json
   "humanFeedback": {
     "status": "reviewed",
     "reviewer": "seu-nome",
     "materialNotes": "confirmar bitola do cabo — projeto usa CAA 954 MCM",
     "timingNotes": "obras previstas para Q3 2027",
     "demandIntensity": "high"
   }
   ```

## Preparar para GitHub

```bash
# Inicializar repositório
git init

# Copiar e configurar variáveis de ambiente
cp .env.example .env

# Primeiro commit
git add .
git commit -m "feat: initial Omensight MVP scaffold"

# Configurar remote e push
git remote add origin https://github.com/seu-usuario/omensight.git
git branch -M main
git push -u origin main
```

## Roadmap

- [ ] Scrapers reais (BNDES RSS, CVM ENET, B3 API, ANEEL SIGA)
- [ ] Integração LLM para extração de entidades e classificação CAPEX
- [ ] Dashboard web com visualização do grafo de relações
- [ ] Banco de dados (PostgreSQL + pgvector ou Neo4j)
- [ ] Alertas e notificações automáticas por e-mail/Slack
- [ ] CI/CD com GitHub Actions
- [ ] Testes automatizados (Jest/Vitest)

## Documentação

- [Arquitetura](docs/architecture.md) — diagrama de pacotes e fluxo do pipeline
- [Fontes](docs/sources.md) — BNDES, CVM, B3 e ANEEL em detalhe
- [Taxonomia](docs/taxonomy.md) — tipos de evento, entidade, relação, metais e `humanFeedback`
