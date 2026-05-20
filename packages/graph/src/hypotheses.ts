import { createHash } from 'crypto';
import {
  emptyHumanFeedback,
  METAL_LABELS,
  EVENT_TYPE_LABELS,
  type Event,
  type Entity,
  type DemandHypothesis,
  type MetalTag,
} from '@omensight/core';

function makeId(str: string): string {
  return createHash('sha256').update(str).digest('hex').slice(0, 12);
}

// ---------------------------------------------------------------------------
// Casos de uso típicos por metal — para a inferência material
// ---------------------------------------------------------------------------

const METAL_USE_CASES: Record<MetalTag, string> = {
  cobre:
    'cabos de energia (MT/AT), enrolamentos de motores, barramentos de subestação e fiação estruturada',
  aluminio:
    'cabos condutores de alta tensão (ACSR/AAC), estruturas de subestação, chapas industriais e componentes de dissipação',
  bronze:
    'rolamentos, buchas, componentes hidráulicos e conectores elétricos de alta condutividade',
  latao:
    'válvulas, conexões hidráulicas, componentes de instrumentação e terminais elétricos',
  ligas:
    'componentes estruturais especiais, peças de fundição para equipamentos industriais e metalurgia de precisão',
};

// ---------------------------------------------------------------------------
// Validações humanas sugeridas por metal
// ---------------------------------------------------------------------------

const METAL_VALIDATION: Record<MetalTag, string> = {
  cobre:
    'Confirmar bitola e extensão dos cabos previstos no projeto; cruzar com licitações de materiais elétricos e cronograma de obra.',
  aluminio:
    'Verificar especificação de condutores (ACSR vs. AAC) e volume em toneladas; identificar fornecedores homologados já envolvidos.',
  bronze:
    'Validar lista de equipamentos rotativos e hidráulicos do projeto; estimar volume de buchas e rolamentos por faixa de potência.',
  latao:
    'Confirmar escopo de instrumentação e tubulação; verificar especificação de válvulas e conexões com engenharia do projeto.',
  ligas:
    'Consultar memorial descritivo de fundição ou usinagem; identificar fornecedores de peças especiais já contratados ou em processo.',
};

// ---------------------------------------------------------------------------
// buildRationale — gera texto estruturado em 4 seções para cada hipótese
// ---------------------------------------------------------------------------

function buildRationale(
  metal: MetalTag,
  events: Event[],
  entities: Entity[],
): string {
  const metalLabel = METAL_LABELS[metal];

  // Ordena por confidence desc para selecionar o evento âncora
  const sorted = [...events].sort((a, b) => b.confidence - a.confidence);
  const anchor = sorted[0];

  // Filtra só Tier A e B para nomear entidades no fato observado
  const relevantEvents = events.filter(
    (e) => e.relevanceTier === 'A' || e.relevanceTier === 'B',
  );
  const entityNames = [
    ...new Set(
      (relevantEvents.length > 0 ? relevantEvents : events)
        .flatMap((e) => e.entityIds)
        .map((id) => entities.find((en) => en.id === id)?.name ?? '')
        .filter(Boolean),
    ),
  ]
    .slice(0, 3)
    .join(', ');

  const eventTypeLabels = [
    ...new Set(events.map((e) => EVENT_TYPE_LABELS[e.type])),
  ].join(', ');

  const avgConfidence =
    events.reduce((s, e) => s + e.confidence, 0) / events.length;

  const confidenceLabel =
    avgConfidence >= 0.70
      ? 'Alta'
      : avgConfidence >= 0.55
      ? 'Moderada'
      : 'Inicial';

  const tierACnt = events.filter((e) => e.relevanceTier === 'A').length;
  const tierBCnt = events.filter((e) => e.relevanceTier === 'B').length;
  const tierLine =
    tierACnt > 0
      ? `${tierACnt} sinal(is) Tier A` + (tierBCnt > 0 ? ` e ${tierBCnt} Tier B` : '')
      : tierBCnt > 0
      ? `${tierBCnt} sinal(is) Tier B`
      : `${events.length} sinal(is) monitorados`;

  // --- 4 seções estruturadas
  const fato = [
    `**Fato observado:** ${events.length} sinal(is) de ${eventTypeLabels} identificado(s)`,
    entityNames ? ` para: ${entityNames}.` : '.',
    anchor
      ? ` Sinal de maior confiança: "${anchor.title.slice(0, 90)}${anchor.title.length > 90 ? '…' : ''}".`
      : '',
  ].join('');

  const inferencia = [
    `**Inferência material:** Projetos deste perfil tipicamente requerem `,
    `**${metalLabel}** em ${METAL_USE_CASES[metal]}. `,
    `${tierLine} com score médio de confiança ${(avgConfidence * 100).toFixed(0)}%.`,
  ].join('');

  const confianca = [
    `**Nível de confiança: ${confidenceLabel} (${(avgConfidence * 100).toFixed(0)}%).** `,
    avgConfidence >= 0.70
      ? 'Sinais fortes com alto compromisso de capital e implantação física confirmada.'
      : avgConfidence >= 0.55
      ? 'Sinais moderados — comprometimento de capital indicado mas cronograma de compras não confirmado.'
      : 'Sinal inicial — pode indicar intenção sem cronograma definido; monitorar evoluções.',
  ].join('');

  const validacao = [
    `**Requer validação humana:** `,
    METAL_VALIDATION[metal],
  ].join('');

  return [fato, inferencia, confianca, validacao].join('\n\n');
}

// ---------------------------------------------------------------------------
// buildDemandHypotheses — filtra eventos relevantes antes de agrupar
// ---------------------------------------------------------------------------

export function buildDemandHypotheses(
  events: Event[],
  entities: Entity[],
): DemandHypothesis[] {
  // Só gerar hipóteses a partir de eventos com metalTags definidas (sem default vazio)
  // e que não sejam Tier D
  const relevantEvents = events.filter(
    (e) => e.metalTags.length > 0 && e.relevanceTier !== 'D',
  );

  const metalMap = new Map<MetalTag, Event[]>();

  for (const event of relevantEvents) {
    for (const metal of event.metalTags) {
      if (!metalMap.has(metal)) metalMap.set(metal, []);
      metalMap.get(metal)!.push(event);
    }
  }

  const hypotheses: DemandHypothesis[] = [];

  for (const [metal, metalEvents] of metalMap) {
    const avgConfidence =
      Math.round(
        (metalEvents.reduce((s, e) => s + e.confidence, 0) / metalEvents.length) * 100,
      ) / 100;

    const linkedEntityIds = [...new Set(metalEvents.flatMap((e) => e.entityIds))];

    hypotheses.push({
      id: makeId(`hyp-${metal}-${metalEvents.map((e) => e.id).join('')}`),
      metalTags: [metal],
      rationale: buildRationale(metal, metalEvents, entities),
      linkedEventIds: metalEvents.map((e) => e.id),
      linkedEntityIds,
      confidence: avgConfidence,
      humanFeedback: emptyHumanFeedback(),
    });
  }

  // Ordena por confidence desc
  return hypotheses.sort((a, b) => b.confidence - a.confidence);
}
