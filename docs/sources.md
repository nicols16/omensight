# Fontes Monitoradas — Omensight

## 1. BNDES — Banco Nacional de Desenvolvimento Econômico e Social

**Sinal principal:** Aprovações e contratos de financiamento para projetos industriais e de infraestrutura.

**Por que importa:** Financiamentos aprovados pelo BNDES indicam comprometimento de capital para execução de obras — o passo imediatamente anterior à compra de materiais como cabos de cobre, estruturas de alumínio e componentes de subestação.

**Tipos de documento monitorados:**
- `credit_approval` — Aprovação de financiamento / enquadramento
- `financing` — Contrato de financiamento assinado

**URL de referência:** https://dadosabertos.bndes.gov.br/dataset/operacoes-financiamento

**API utilizada:** CKAN Datastore — operações não automáticas (revisadas por analistas BNDES)
- Resource ID: `6f56b78c-510f-44b6-8274-78a5b7e931f4`
- ~23k registros, ~19 MB, atualização mensal
- Sem necessidade de download de CSV

**Variáveis de ambiente:**
| Variável | Padrão | Descrição |
|----------|--------|-----------|
| `BNDES_LOOKBACK_DAYS` | `90` | Dias para trás a coletar |
| `BNDES_MAX_RECORDS` | `300` | Máximo de registros por execução |

**Como rodar:**

```bash
# Pipeline completo (recomendado)
pnpm pipeline

# Saída gerada em:
# data/raw/bndes/YYYY-MM-DD.json
```

**Campos relevantes no rawPayload:**
- `empresa` (`cliente`) — nome do tomador
- `objeto` (`descricao_do_projeto`) — descrição do projeto (fonte principal de metal tags)
- `valor` — volume formatado em BRL
- `valorNumerico` — valor contratado numérico em reais
- `municipio`, `uf` — localização
- `setor`, `subsetor` — classificação BNDES
- `programa` (`produto`) — produto BNDES (FINEM, MPME, etc.)
- `statusOperacao` (`situacao_do_contrato`) — status atual
- `dataContratacao` — data no formato `YYYY-MM-DD`
- `numeroContrato` — identificador do contrato
- `fonteUrl` — URL do dataset público

**Keywords → metais:**
- "transmissão elétrica", "linha de transmissão", "subestação" → **cobre + alumínio**
- "metalurgia", "siderurgia", "expansão industrial" → **alumínio + ligas**
- "distribuição elétrica" → **cobre**

---

## 2. CVM — Comissão de Valores Mobiliários

**Sinal principal:** Fatos relevantes e comunicados ao mercado que anunciam investimentos, emissões ou reorganizações de empresas de infraestrutura e indústria pesada.

**Por que importa:** Companhias abertas são obrigadas a divulgar decisões materiais. Aprovação de CAPEX pelo conselho, vitória em leilão ou reorganização societária antecipa fluxo de caixa destinado a obras.

**Tipos de documento monitorados:**
- `material_fact` — Fato relevante (aprovação de investimento, leilão, etc.)
- `corporate_restructuring` — Comunicado de reorganização ou nova concessão

**URL de referência:** https://www.rad.cvm.gov.br/ENET/frmConsultaExternaCVM.aspx

**Sistema:** EDGAR/ENET — buscar por categoria "Fato Relevante" e "Comunicado ao Mercado"

**Filtros recomendados para MVP real:**
- Setor: "Energia Elétrica", "Metalurgia/Siderurgia", "Logística"
- Assunto: "Investimentos", "Leilões", "Captação de Recursos"

---

## 3. B3 — Brasil, Bolsa, Balcão

**Sinal principal:** Emissões de debêntures incentivadas (Lei 12.431) e CRIs de infraestrutura vinculados a projetos de energia, logística, data centers e ativos industriais.

**Por que importa:** Debêntures incentivadas e CRIs de infraestrutura financiam CAPEX de longo prazo. A captação indica que o projeto tem credibilidade suficiente para atrair mercado de capitais — e que a execução (com compra de materiais) está próxima.

**Tipos de documento monitorados (PRIORIDADE):**
- `incentivized_debenture` — Debênture incentivada Lei 12.431 (isenção IR)
- `cri_infrastructure` — CRI de Infraestrutura Lei 14.801/2024
- `debenture_issuance` — Emissão de debêntures para projetos de infraestrutura/industrial

**Excluir:** comunicados genéricos, earnings releases, alterações de rating sem projeto novo.

**URL de referência:** https://www.b3.com.br/pt_br/produtos-e-servicos/negociacao/renda-fixa/debentures-incentivadas.htm

**Campos relevantes:**
- `emissor` — nome da empresa emissora
- `tipoDebenture` / `tipoInstrumento` — classificação do instrumento
- `volume` — volume captado (proxy de CAPEX)
- `objeto` — descrição do projeto (fonte de metal tags e setores)
- `prazo` — prazo de vencimento (indica projetos de longo prazo)

**Keywords → setores relevantes:**
- "transmissão", "subestação", "linha de transmissão" → energia elétrica → **cobre + alumínio**
- "data center", "campus", "cabeamento" → tech infra → **cobre**
- "logística", "armazém", "galpão" → industrial → **alumínio**
- "siderurgia", "metalurgia", "fundição" → heavy industry → **cobre + alumínio + ligas**

---

## 4. ANEEL — Agência Nacional de Energia Elétrica

**Sinal principal (PRIORITÁRIO): Pedidos de Conexão** à rede básica e de distribuição.

**Por que importa:** Um Pedido de Conexão com alta potência (>10 MW) indica que uma empresa está construindo ou expandindo instalações que demandarão cabos de cobre/alumínio, transformadores e equipamentos de subestação. É o sinal mais próximo do ato de compra de materiais.

**Tipos de documento monitorados:**
- `connection_request` ⚡ **PRIORIDADE MÁXIMA** — pedido de acesso à rede
- `authorizing_resolution` — resolução autorizativa para nova instalação
- `concession` — outorga de concessão (30 anos)
- `grid_expansion` — autorização para ampliação de rede
- `grid_reinforcement` — autorização para reforço de rede existente

**URLs de referência:**
- SIGA (Sistema de Acompanhamento de Informações de Acesso): https://siga.aneel.gov.br
- Banco de Informações de Geração (BIG): https://www.aneel.gov.br/informacoes-tecnicas
- Diário Oficial + Resoluções: https://www.aneel.gov.br/cedoc

**Campos relevantes no Pedido de Conexão:**
- `requerente` — empresa solicitante
- `potencia` — potência solicitada em MW (proxy de escala do projeto)
- `tensao` — tensão kV (define tipo de cabo e equipamento)
- `municipio` — localização (contexto de polo industrial)
- `objeto` — descrição da instalação

**Heurística de peso:**
- Pedidos ≥ 50 MW em municípios com polo industrial → **alta relevância**
- Reforços de rede existente → relevância moderada (pode ser manutenção)

**Potência → estimativa de cobre (referência orientativa):**
| Potência | Cabo aprox. | Cobre estimado |
|----------|-------------|----------------|
| 10–50 MW | 185–300 mm² | 0,5–2 ton/km |
| 50–200 MW | 300–500 mm² | 2–5 ton/km |
| >200 MW | ≥630 mm² / dupla | 5–10+ ton/km |
