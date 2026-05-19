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

function formatDate(iso: string): string {
  return iso.slice(0, 10);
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

  for (const event of events) {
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
          `[${source}] Revisar contexto do sinal "${event.title}" — avaliar relevância ` +
            `para demanda de metais industriais.`,
        );
    }
  }

  // Deduplicar passos muito similares (mesmo prefixo [fonte])
  const seen = new Set<string>();
  return steps.filter((s) => {
    const key = s.slice(0, 60);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

// ---------------------------------------------------------------------------
// Geração do resumo executivo
// ---------------------------------------------------------------------------

function generateSummary(snapshot: GraphSnapshot, confidenceScore: number): string {
  const totalEvents = snapshot.events.length;
  const totalEntities = snapshot.entities.length;
  const sourceCounts = snapshot.sources.map(
    (s) =>
      `${SOURCE_LABELS[s]} (${snapshot.events.filter((e) => {
        const doc = snapshot.documents.find((d) => d.id === e.sourceDocumentId);
        return doc?.source === s;
      }).length})`,
  );

  const metals = [...new Set(snapshot.events.flatMap((e) => e.metalTags))]
    .map((m) => `**${METAL_LABELS[m]}**`)
    .join(' e ');

  return (
    `Foram identificados ${totalEvents} sinal(is) de ativação de CAPEX industrial, ` +
    `distribuídos entre ${sourceCounts.join(', ')}. ` +
    `O mapeamento relacional registrou ${totalEntities} entidade(s) ativa(s). ` +
    `Os sinais apontam para demanda potencial de ${metals || '**metais industriais**'} ` +
    `com score de confiança ${confidenceLabel(confidenceScore).toLowerCase()} de ${(confidenceScore * 100).toFixed(0)}%. ` +
    `Revisão humana requerida antes de uso comercial.`
  );
}

// ---------------------------------------------------------------------------
// Renderização do Markdown
// ---------------------------------------------------------------------------

function renderMarkdown(snap: OnePagerSnapshot, docs: SourceDocument[]): string {
  const docBySource = new Map<string, SourceDocument[]>();
  for (const doc of docs) {
    if (!docBySource.has(doc.source)) docBySource.set(doc.source, []);
    docBySource.get(doc.source)!.push(doc);
  }

  const eventByDocId = new Map(snap.events.map((e) => [e.sourceDocumentId, e]));
  const entityMap = new Map(snap.entities.map((e) => [e.id, e]));

  // --- Cabeçalho
  const lines: string[] = [
    `# Omensight — One-Pager Analítico`,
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
    `> Confiança ${confidenceLabel(snap.confidenceScore).toLowerCase()}. Os sinais indicam ativação de projetos, ` +
      `mas requerem validação humana quanto a timing e volumes reais de compra de materiais.`,
    ``,
    `---`,
    ``,
    `## Sinais por Fonte`,
    ``,
  ];

  // --- Sinais por fonte
  const sourceOrder = ['bndes', 'cvm', 'b3', 'aneel'];
  for (const source of sourceOrder) {
    const sourceDocs = docBySource.get(source) ?? [];
    if (sourceDocs.length === 0) continue;

    lines.push(`### ${SOURCE_LABELS[source as keyof typeof SOURCE_LABELS] ?? source} — ${sourceDocs.length} sinal(is)`, ``);

    for (const doc of sourceDocs) {
      const event = eventByDocId.get(doc.id);
      const eventLabel = event ? EVENT_TYPE_LABELS[event.type] : '—';
      const confidence = event ? `${(event.confidence * 100).toFixed(0)}%` : '—';
      const metals = event ? event.metalTags.map((m) => METAL_LABELS[m]).join(', ') : '—';

      lines.push(
        `- **${doc.title}**`,
        `  - Tipo: \`${eventLabel}\` | Confiança: ${confidence} | Metais: ${metals}`,
        `  - Publicado: ${formatDate(doc.publishedAt)}`,
        event?.description ? `  - ${event.description.slice(0, 120)}${event.description.length > 120 ? '…' : ''}` : '',
        ``,
      );
    }
  }

  lines.push(`---`, ``, `## Hipóteses de Demanda`, ``);

  // --- Hipóteses de demanda
  if (snap.demandHypotheses.length === 0) {
    lines.push(`_Nenhuma hipótese gerada._`, ``);
  } else {
    for (const hyp of snap.demandHypotheses) {
      const metalLabels = hyp.metalTags.map((m) => METAL_LABELS[m]).join(', ');
      lines.push(
        `### ${metalLabels} — Confiança: ${(hyp.confidence * 100).toFixed(0)}%`,
        ``,
        hyp.rationale,
        ``,
        `**Sinais vinculados:** ${hyp.linkedEventIds.length}`,
        `**Entidades vinculadas:** ${hyp.linkedEntityIds.map((id) => entityMap.get(id)?.name ?? id).join(', ')}`,
        ``,
      );
    }
  }

  lines.push(`---`, ``, `## Entidades em Destaque`, ``);

  // --- Entidades
  lines.push(`| Nome | Tipo | Fonte |`, `|------|------|-------|`);
  for (const entity of snap.entities.slice(0, 10)) {
    const source = (entity.metadata['source'] as string) ?? '—';
    lines.push(`| ${entity.name} | ${entity.kind} | ${SOURCE_LABELS[source as keyof typeof SOURCE_LABELS] ?? source} |`);
  }
  lines.push(``);

  lines.push(`---`, ``, `## Relações Identificadas`, ``);

  // --- Relações
  if (snap.relations.length === 0) {
    lines.push(`_Nenhuma relação extraída._`, ``);
  } else {
    lines.push(`| De | Tipo | Para | Peso |`, `|----|------|------|------|`);
    for (const rel of snap.relations.slice(0, 10)) {
      const from = entityMap.get(rel.fromEntityId)?.name ?? rel.fromEntityId;
      const to = entityMap.get(rel.toEntityId)?.name ?? rel.toEntityId;
      lines.push(`| ${from} | \`${rel.type}\` | ${to} | ${(rel.weight * 100).toFixed(0)}% |`);
    }
    lines.push(``);
  }

  lines.push(`---`, ``, `## Próximos Passos de Validação`, ``);

  // --- Passos de validação
  snap.validationNextSteps.forEach((step, i) => {
    lines.push(`${i + 1}. ${step}`);
  });
  lines.push(``);

  lines.push(
    `---`,
    ``,
    `> **Revisão humana requerida.** Preencha o campo \`humanFeedback\` no arquivo \`.json\` espelho ` +
      `para registrar feedback especializado sobre materiais, timing e intensidade de demanda.`,
    ``,
    `_Arquivo JSON espelho: \`${snap.onePagerId}.json\`_`,
  );

  return lines.filter((l) => l !== undefined).join('\n');
}

// ---------------------------------------------------------------------------
// generateOnePager — exportação principal do pacote
// ---------------------------------------------------------------------------

export function generateOnePager(snapshot: GraphSnapshot): {
  onePager: OnePager;
  markdown: string;
  snapshotData: OnePagerSnapshot;
} {
  const id = `omensight-${snapshot.period}-${Date.now()}`;
  const generatedAt = new Date().toISOString();

  const confidenceScore =
    snapshot.events.length > 0
      ? Math.round(
          (snapshot.events.reduce((s, e) => s + e.confidence, 0) / snapshot.events.length) * 100,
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
