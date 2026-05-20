import {
  emptyHumanFeedback,
  METAL_LABELS,
  SOURCE_LABELS,
  EVENT_TYPE_LABELS,
  type OnePager,
  type OnePagerSnapshot,
  type SourceDocument,
  type Event,
  type Entity,
  type DemandHypothesis,
  type Relation,
} from '@omensight/core';
import type { GraphSnapshot } from '@omensight/graph';

// ---------------------------------------------------------------------------
// Helpers de formatação
// ---------------------------------------------------------------------------

function confidenceBar(score: number): string {
  const filled = Math.round(score * 10);
  return '▓'.repeat(filled) + '░'.repeat(10 - filled);
}

function confidenceLabel(score: number): string {
  if (score >= 0.70) return 'Alta';
  if (score >= 0.55) return 'Moderada';
  return 'Inicial';
}

function tierLabel(tier: string | undefined): string {
  switch (tier) {
    case 'A': return '🟢 A — One-pager gerado';
    case 'B': return '🟡 B — Monitorar';
    case 'C': return '🟠 C — Baixo valor';
    case 'D': return '🔴 D — Descartado';
    default: return '— —';
  }
}

function formatDate(iso: string): string {
  return iso.slice(0, 10);
}

function formatBrl(value: number): string {
  if (!value) return '—';
  if (value >= 1_000_000_000) return `R$ ${(value / 1_000_000_000).toFixed(1)} bi`;
  if (value >= 1_000_000) return `R$ ${(value / 1_000_000).toFixed(1)} mi`;
  return `R$ ${value.toLocaleString('pt-BR')}`;
}

// ---------------------------------------------------------------------------
// Geração de passos de validação humana por tipo de evento
// ---------------------------------------------------------------------------

function generateValidationSteps(
  events: Event[],
  entities: Entity[],
  docs: SourceDocument[],
): string[] {
  const steps: string[] = [];
  const docMap = new Map(docs.map((d) => [d.id, d]));
  const entityMap = new Map(entities.map((e) => [e.id, e]));

  // Só gera steps para Tier A e B
  const relevantEvents = events.filter(
    (e) => e.relevanceTier === 'A' || e.relevanceTier === 'B',
  );

  for (const event of relevantEvents) {
    const doc = docMap.get(event.sourceDocumentId);
    const source = doc ? SOURCE_LABELS[doc.source] : '?';
    const primaryEntity = entityMap.get(event.entityIds[0] ?? '') ?? null;
    const name = primaryEntity?.name ?? 'entidade';

    switch (event.type) {
      case 'connection_request':
        steps.push(
          `[${source}] Verificar potência e cronograma do Pedido de Conexão de ${name} ` +
            `junto ao ONS/ANEEL — confirmar volume de cobre e alumínio para subestação e linha.`,
        );
        break;
      case 'incentivized_debenture':
      case 'debenture_issuance':
        steps.push(
          `[${source}] Confirmar desembolso e cronograma de obra das debêntures de ${name} ` +
            `— cruzar com licitações de materiais elétricos e cabos.`,
        );
        break;
      case 'cri_infrastructure':
        steps.push(
          `[${source}] Validar estágio de construção do projeto financiado pelo CRI de ${name} ` +
            `— verificar demanda de cabeamento estruturado e infraestrutura de refrigeração.`,
        );
        break;
      case 'capex_activation':
      case 'financing':
        steps.push(
          `[${source}] Cruzar financiamento aprovado de ${name} com cronograma de compras de ` +
            `materiais e início de obras — confirmar demanda de cabos e componentes.`,
        );
        break;
      case 'concession':
      case 'authorizing_resolution':
      case 'grid_expansion':
      case 'grid_reinforcement':
        steps.push(
          `[${source}] Verificar prazo de início de construção autorizado para ${name} ` +
            `— consultar resultado de licitações para cabos e equipamentos de subestação.`,
        );
        break;
      default:
        steps.push(
          `[${source}] Revisar contexto do sinal "${event.title.slice(0, 60)}" — avaliar relevância ` +
            `para demanda de metais industriais.`,
        );
    }
  }

  const seen = new Set<string>();
  return steps.filter((s) => {
    const key = s.slice(0, 60);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

// ---------------------------------------------------------------------------
// Resumo executivo (relatório agregado)
// ---------------------------------------------------------------------------

function generateSummary(snapshot: GraphSnapshot, confidenceScore: number): string {
  const totalEvents = snapshot.events.length;
  const tierA = snapshot.events.filter((e) => e.relevanceTier === 'A').length;
  const tierB = snapshot.events.filter((e) => e.relevanceTier === 'B').length;
  const tierD = snapshot.events.filter((e) => e.relevanceTier === 'D').length;

  const sourceCounts = snapshot.sources.map(
    (s) =>
      `${SOURCE_LABELS[s]} (${snapshot.events.filter((e) => {
        const doc = snapshot.documents.find((d) => d.id === e.sourceDocumentId);
        return doc?.source === s;
      }).length})`,
  );

  const metals = [
    ...new Set(
      snapshot.events
        .filter((e) => e.relevanceTier !== 'D')
        .flatMap((e) => e.metalTags),
    ),
  ]
    .map((m) => `**${METAL_LABELS[m]}**`)
    .join(' e ');

  return (
    `Foram analisados ${totalEvents} sinal(is) de ${sourceCounts.join(', ')}. ` +
    `Classificação: **${tierA} Tier A** (one-pagers gerados), **${tierB} Tier B** (monitorar), ` +
    `${tierD} descartados (Tier D). ` +
    `Os sinais relevantes apontam para demanda potencial de ${metals || '**metais industriais**'} ` +
    `com score de confiança ${confidenceLabel(confidenceScore).toLowerCase()} de ${(confidenceScore * 100).toFixed(0)}%. ` +
    `Revisão humana requerida antes de uso comercial.`
  );
}

// ---------------------------------------------------------------------------
// Seção Top 10 Oportunidades Priorizadas
// ---------------------------------------------------------------------------

function renderTop10(events: Event[], docs: SourceDocument[], entities: Entity[]): string[] {
  const docMap = new Map(docs.map((d) => [d.id, d]));
  const entityMap = new Map(entities.map((e) => [e.id, e]));

  const ranked = [...events]
    .filter((e) => e.relevanceTier !== 'D' && (e.opportunityScore ?? 0) > 0)
    .sort((a, b) => (b.opportunityScore ?? 0) - (a.opportunityScore ?? 0))
    .slice(0, 10);

  if (ranked.length === 0) return ['_Nenhuma oportunidade ranqueada._', ''];

  const lines: string[] = [
    '| # | Empresa | Score | Tier | Valor | Metais | Data |',
    '|---|---------|-------|------|-------|--------|------|',
  ];

  ranked.forEach((event, idx) => {
    const doc = docMap.get(event.sourceDocumentId);
    const p = (doc?.rawPayload ?? {}) as Record<string, unknown>;
    const entityName =
      entityMap.get(event.entityIds[0] ?? '')?.name ?? '—';
    const valor = formatBrl(Number(p['valorNumerico'] ?? 0));
    const metals = event.metalTags.map((m) => METAL_LABELS[m]).join(', ') || '—';
    const tier = event.relevanceTier ?? '—';
    const score = event.opportunityScore ?? 0;

    lines.push(
      `| ${idx + 1} | ${entityName.slice(0, 40)} | **${score}** | ${tier} | ${valor} | ${metals} | ${formatDate(event.occurredAt)} |`,
    );
  });

  return [...lines, ''];
}

// ---------------------------------------------------------------------------
// Renderização do Markdown — relatório agregado
// ---------------------------------------------------------------------------

function renderMarkdown(snap: OnePagerSnapshot, docs: SourceDocument[]): string {
  const docBySource = new Map<string, SourceDocument[]>();
  for (const doc of docs) {
    if (!docBySource.has(doc.source)) docBySource.set(doc.source, []);
    docBySource.get(doc.source)!.push(doc);
  }

  const eventByDocId = new Map(snap.events.map((e) => [e.sourceDocumentId, e]));
  const entityMap = new Map(snap.entities.map((e) => [e.id, e]));

  const tierACnt = snap.events.filter((e) => e.relevanceTier === 'A').length;
  const tierBCnt = snap.events.filter((e) => e.relevanceTier === 'B').length;
  const tierCCnt = snap.events.filter((e) => e.relevanceTier === 'C').length;
  const tierDCnt = snap.events.filter((e) => e.relevanceTier === 'D').length;

  const lines: string[] = [
    `# Omensight — One-Pager Analítico Agregado`,
    ``,
    `**Período:** ${snap.period} | **Gerado em:** ${formatDate(snap.generatedAt)} | **ID:** \`${snap.onePagerId}\``,
    ``,
    `---`,
    ``,
    `## Resumo Executivo`,
    ``,
    snap.summary,
    ``,
    `---`,
    ``,
    `## Score de Confiança`,
    ``,
    `\`${confidenceBar(snap.confidenceScore)} ${(snap.confidenceScore * 100).toFixed(0)}%\` — **${confidenceLabel(snap.confidenceScore)}**`,
    ``,
    `> Confiança ${confidenceLabel(snap.confidenceScore).toLowerCase()}. Sinais requerem validação humana quanto a timing e volumes reais.`,
    ``,
    `---`,
    ``,
    `## Distribuição por Tier`,
    ``,
    `| Tier | Qtd | Significado |`,
    `|------|-----|-------------|`,
    `| 🟢 A | ${tierACnt} | One-pager individual gerado |`,
    `| 🟡 B | ${tierBCnt} | Monitorar / enriquecer |`,
    `| 🟠 C | ${tierCCnt} | Baixo valor comercial |`,
    `| 🔴 D | ${tierDCnt} | Descartado |`,
    ``,
    `---`,
    ``,
    `## Top 10 Oportunidades Priorizadas`,
    ``,
    ...renderTop10(snap.events, docs, snap.entities),
    `---`,
    ``,
    `## Sinais Tier A e B por Fonte`,
    ``,
  ];

  // --- Sinais por fonte (filtra Tier D)
  const sourceOrder = ['bndes', 'cvm', 'b3', 'aneel'];
  for (const source of sourceOrder) {
    const sourceDocs = (docBySource.get(source) ?? []).filter((doc) => {
      const event = eventByDocId.get(doc.id);
      return event?.relevanceTier === 'A' || event?.relevanceTier === 'B';
    });
    if (sourceDocs.length === 0) continue;

    lines.push(
      `### ${SOURCE_LABELS[source as keyof typeof SOURCE_LABELS] ?? source} — ${sourceDocs.length} sinal(is) relevante(s)`,
      ``,
    );

    for (const doc of sourceDocs) {
      const event = eventByDocId.get(doc.id);
      const eventLabel = event ? EVENT_TYPE_LABELS[event.type] : '—';
      const confidence = event ? `${(event.confidence * 100).toFixed(0)}%` : '—';
      const metals = event?.metalTags.length
        ? event.metalTags.map((m) => METAL_LABELS[m]).join(', ')
        : '_sem metal identificado_';
      const score = event?.opportunityScore ?? '—';
      const tier = event?.relevanceTier ?? '—';

      lines.push(
        `- **${doc.title.slice(0, 100)}**`,
        `  - Tier: \`${tier}\` | Score: **${score}** | Tipo: \`${eventLabel}\` | Confiança: ${confidence} | Metais: ${metals}`,
        `  - Publicado: ${formatDate(doc.publishedAt)}`,
        event?.description
          ? `  - ${event.description.slice(0, 150)}${event.description.length > 150 ? '…' : ''}`
          : '',
        ``,
      );
    }
  }

  lines.push(`---`, ``, `## Hipóteses de Demanda`, ``);

  if (snap.demandHypotheses.length === 0) {
    lines.push(`_Nenhuma hipótese gerada com sinais relevantes._`, ``);
  } else {
    for (const hyp of snap.demandHypotheses) {
      const metalLabels = hyp.metalTags.map((m) => METAL_LABELS[m]).join(', ');
      lines.push(
        `### ${metalLabels} — Confiança: ${(hyp.confidence * 100).toFixed(0)}%`,
        ``,
        hyp.rationale,
        ``,
        `**Sinais vinculados:** ${hyp.linkedEventIds.length}`,
        `**Entidades vinculadas:** ${hyp.linkedEntityIds.map((id) => entityMap.get(id)?.name ?? id).slice(0, 5).join(', ')}`,
        ``,
      );
    }
  }

  lines.push(`---`, ``, `## Próximos Passos de Validação`, ``);

  snap.validationNextSteps.forEach((step, i) => {
    lines.push(`${i + 1}. ${step}`);
  });
  lines.push(``);

  lines.push(
    `---`,
    ``,
    `> **Revisão humana requerida.** Preencha \`humanFeedback\` no arquivo \`.json\` espelho ` +
      `para registrar feedback sobre materiais, timing e intensidade de demanda.`,
    ``,
    `_Arquivo JSON espelho: \`${snap.onePagerId}.json\`_`,
  );

  return lines.filter((l) => l !== undefined).join('\n');
}

// ---------------------------------------------------------------------------
// Renderização do Markdown — one-pager individual (Tier A)
// ---------------------------------------------------------------------------

export function renderIndividualMarkdown(
  event: Event,
  doc: SourceDocument | undefined,
  entities: Entity[],
  hyps: DemandHypothesis[],
  period: string,
  generatedAt: string,
): string {
  const entityMap = new Map(entities.map((e) => [e.id, e]));
  const p = (doc?.rawPayload ?? {}) as Record<string, unknown>;

  const empresa = String(p['empresa'] ?? p['cliente'] ?? 'Empresa não identificada');
  const objeto = String(p['objeto'] ?? p['descricao_do_projeto'] ?? doc?.title ?? '—');
  const valor = formatBrl(Number(p['valorNumerico'] ?? 0));
  const uf = String(p['uf'] ?? '—');
  const municipio = String(p['municipio'] ?? '—');
  const setor = String(p['setor'] ?? p['setor_bndes'] ?? '—');
  const programa = String(p['programa'] ?? p['produto'] ?? '—');
  const status = String(p['statusOperacao'] ?? p['situacao_do_contrato'] ?? '—');

  const metals = event.metalTags.length
    ? event.metalTags.map((m) => `**${METAL_LABELS[m]}**`).join(', ')
    : '_sem metal identificado_';

  const relatedHyps = hyps.filter((h) =>
    event.metalTags.some((m) => h.metalTags.includes(m)),
  );

  const lines: string[] = [
    `# Omensight — Oportunidade Tier A`,
    ``,
    `**${empresa}**`,
    ``,
    `**Período:** ${period} | **Gerado em:** ${formatDate(generatedAt)} | **Score:** ${event.opportunityScore ?? '—'} | **Tier:** A`,
    ``,
    `---`,
    ``,
    `## Dados da Operação`,
    ``,
    `| Campo | Valor |`,
    `|-------|-------|`,
    `| Empresa | ${empresa} |`,
    `| Projeto | ${objeto.slice(0, 120)}${objeto.length > 120 ? '…' : ''} |`,
    `| Valor contratado | ${valor} |`,
    `| Município / UF | ${municipio} / ${uf} |`,
    `| Setor | ${setor} |`,
    `| Programa | ${programa} |`,
    `| Status | ${status} |`,
    `| Data | ${formatDate(event.occurredAt)} |`,
    `| Fonte | ${doc ? SOURCE_LABELS[doc.source] : '—'} |`,
    ``,
    `---`,
    ``,
    `## Sinal Detectado`,
    ``,
    `- **Tipo:** \`${EVENT_TYPE_LABELS[event.type]}\``,
    `- **Confiança:** \`${confidenceBar(event.confidence)} ${(event.confidence * 100).toFixed(0)}%\` — **${confidenceLabel(event.confidence)}**`,
    `- **Score de oportunidade:** **${event.opportunityScore ?? '—'} / 100**`,
    `- **Metais sinalizados:** ${metals}`,
    ``,
    `---`,
    ``,
    `## Hipóteses de Demanda`,
    ``,
  ];

  if (relatedHyps.length === 0) {
    lines.push(`_Nenhuma hipótese vinculada a este evento._`, ``);
  } else {
    for (const hyp of relatedHyps) {
      const metalLabels = hyp.metalTags.map((m) => METAL_LABELS[m]).join(', ');
      lines.push(
        `### ${metalLabels}`,
        ``,
        hyp.rationale,
        ``,
      );
    }
  }

  lines.push(
    `---`,
    ``,
    `## Entidades Vinculadas`,
    ``,
    ...event.entityIds
      .map((id) => entityMap.get(id))
      .filter(Boolean)
      .map((e) => `- **${e!.name}** (\`${e!.kind}\`)`),
    ``,
    `---`,
    ``,
    `> **Ação recomendada:** Confirmar cronograma de compras e contato comercial junto à empresa ou EPC responsável pela obra.`,
    ``,
    `> **Revisão humana requerida** antes de uso comercial.`,
  );

  return lines.filter((l) => l !== undefined).join('\n');
}

// ---------------------------------------------------------------------------
// generateOnePager — relatório agregado
// ---------------------------------------------------------------------------

export function generateOnePager(snapshot: GraphSnapshot): {
  onePager: OnePager;
  markdown: string;
  snapshotData: OnePagerSnapshot;
} {
  const id = `omensight-${snapshot.period}-${Date.now()}`;
  const generatedAt = new Date().toISOString();

  // Confidence score calculado só sobre eventos relevantes (não D)
  const relevantEvents = snapshot.events.filter((e) => e.relevanceTier !== 'D');
  const confidenceScore =
    relevantEvents.length > 0
      ? Math.round(
          (relevantEvents.reduce((s, e) => s + e.confidence, 0) / relevantEvents.length) * 100,
        ) / 100
      : 0;

  const summary = generateSummary(snapshot, confidenceScore);

  const validationNextSteps = generateValidationSteps(
    snapshot.events,
    snapshot.entities,
    snapshot.documents,
  );

  const snapshotData: OnePagerSnapshot = {
    onePagerId: id,
    generatedAt,
    period: snapshot.period,
    summary,
    confidenceScore,
    events: snapshot.events,
    entities: snapshot.entities,
    relations: snapshot.relations,
    demandHypotheses: snapshot.demandHypotheses,
    validationNextSteps,
    humanFeedback: emptyHumanFeedback(),
  };

  const markdown = renderMarkdown(snapshotData, snapshot.documents);

  const markdownPath = `data/reports/${id}.md`;
  const snapshotPath = `data/reports/${id}.json`;

  const onePager: OnePager = {
    id,
    generatedAt,
    period: snapshot.period,
    summary,
    markdownPath,
    snapshotPath,
  };

  return { onePager, markdown, snapshotData };
}

// ---------------------------------------------------------------------------
// generateIndividualOnePager — one-pager por evento Tier A
// ---------------------------------------------------------------------------

export function generateIndividualOnePager(
  snapshot: GraphSnapshot,
  event: Event,
): { id: string; markdown: string } {
  const doc = snapshot.documents.find((d) => d.id === event.sourceDocumentId);
  const period = snapshot.period;
  const generatedAt = new Date().toISOString();

  const markdown = renderIndividualMarkdown(
    event,
    doc,
    snapshot.entities,
    snapshot.demandHypotheses,
    period,
    generatedAt,
  );

  const empresa = ((doc?.rawPayload as Record<string, unknown>)?.['empresa'] as string) ?? 'empresa';
  const slug = empresa
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 40);

  const id = `omensight-${period}-tierA-${slug}-${Date.now()}`;

  return { id, markdown };
}
