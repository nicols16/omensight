# Taxonomia — Omensight

## Metais Monitorados

| Tag | Nome | Principais Aplicações Monitoradas |
|-----|------|----------------------------------|
| `cobre` | Cobre | Cabos de transmissão, cabos de distribuição, cabeamento estruturado, componentes de subestação, motores, transformadores |
| `aluminio` | Alumínio | Condutores de linha de transmissão (CAA/CAL), estruturas industriais, cubas eletrolíticas, perfis e chapas |
| `bronze` | Bronze | Buchas, rolamentos industriais, válvulas, conexões elétricas de alta temperatura |
| `latao` | Latão | Conectores elétricos, terminais, peças de precisão industrial |
| `ligas` | Ligas Metálicas | Ligas especiais de fornos elétricos, superligas, ligas de alumínio estrutural |

---

## Tipos de Evento (EventType)

| Valor | Label | Peso | Fonte Típica |
|-------|-------|------|--------------|
| `connection_request` | Pedido de Conexão | 0.75 | ANEEL |
| `capex_activation` | Ativação de CAPEX | 0.70 | BNDES |
| `incentivized_debenture` | Debênture Incentivada | 0.68 | B3 |
| `debenture_issuance` | Emissão de Debêntures | 0.65 | B3 |
| `financing` | Financiamento | 0.65 | BNDES |
| `cri_infrastructure` | CRI Infraestrutura | 0.62 | B3 |
| `authorizing_resolution` | Resolução Autorizativa | 0.60 | ANEEL |
| `concession` | Outorga / Concessão | 0.60 | ANEEL |
| `grid_expansion` | Ampliação de Rede | 0.55 | ANEEL |
| `grid_reinforcement` | Reforço de Rede | 0.55 | ANEEL |
| `regulatory` | Regulatório | 0.50 | ANEEL |
| `corporate_restructuring` | Reorganização / Comunicado | 0.45 | CVM |

**Nota:** O peso base é o confidence score inicial do evento. Pode ser ajustado via `humanFeedback.demandIntensity`.

---

## Tipos de Entidade (EntityKind)

| Valor | Descrição | Exemplos |
|-------|-----------|---------|
| `company` | Empresa privada ou estatal | Copel Transmissão, Alumar |
| `issuer` | Emissora de valores mobiliários (B3) | ETEN, Data Center do Brasil |
| `project` | Projeto específico identificado | "Lote 11 — Pará" |
| `regulator` | Órgão regulador | ANEEL, BNDES, CVM |
| `infrastructure_asset` | Ativo físico de infraestrutura | "Linha 500kV Tucuruí–Açailândia" |

---

## Tipos de Relação (RelationType)

| Valor | Descrição | Exemplo |
|-------|-----------|---------|
| `finances` | Entidade financia outra | BNDES → empresa |
| `issues` | Emissor lança instrumento | Empresa → projeto |
| `requests_connection` | Empresa solicita acesso à rede | Metalúrgica → subestação |
| `regulates` | Órgão regula empresa/projeto | ANEEL → transmissora |
| `operates` | Empresa opera ativo | Transmissora → linha |
| `owns` | Empresa detém ativo | Holding → subsidiária |
| `supplies` | Fornecedor de materiais (futuro) | Fornecedor → projeto |
| `connects_to` | Conexão genérica | entidade → entidade |

---

## HumanFeedback

Campo presente em todos os registros principais (`SourceDocument`, `Event`, `Entity`, `Relation`, `DemandHypothesis`, `OnePagerSnapshot`).

| Campo | Tipo | Descrição |
|-------|------|-----------|
| `status` | `'pending' \| 'reviewed'` | Estado da revisão (default: `pending`) |
| `reviewedAt` | `string` (ISO) | Data/hora da revisão |
| `reviewer` | `string` | Nome ou ID do revisor |
| `materialNotes` | `string` | Notas sobre especificação do material (tipo de cabo, liga, bitola) |
| `timingNotes` | `string` | Correção de timing (início real de obra, janela de compra) |
| `demandIntensity` | `'low' \| 'medium' \| 'high'` | Avaliação humana da intensidade de demanda |
| `inferenceCorrections` | `string` | Correções de inferência para aprimorar as heurísticas |
| `generalNotes` | `string` | Observações livres |

**Como usar:**
1. Execute `pnpm pipeline`
2. Abra o `.json` espelho em `data/reports/`
3. Localize o registro a revisar
4. Preencha os campos relevantes e mude `status` para `'reviewed'`
5. Guarde as correções — elas orientarão a evolução das heurísticas

---

## DemandHypothesis

Gerada automaticamente em `packages/graph/src/hypotheses.ts`.

| Campo | Descrição |
|-------|-----------|
| `metalTags` | Metal(ais) da hipótese |
| `rationale` | Justificativa textual derivada dos eventos vinculados |
| `linkedEventIds` | IDs dos eventos que sustentam a hipótese |
| `linkedEntityIds` | IDs das entidades envolvidas |
| `confidence` | Média das confidence dos eventos vinculados |
| `humanFeedback` | Campo para avaliação do especialista |

**Fluxo de validação recomendado:**
1. Revisar `rationale` — está coerente com o contexto do projeto?
2. Confirmar `metalTags` — há outros metais relevantes não identificados?
3. Ajustar `demandIntensity` — o volume de CAPEX justifica alta/média/baixa demanda?
4. Registrar `timingNotes` — quando a demanda real deve ocorrer?
