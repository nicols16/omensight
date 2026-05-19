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

function buildRationale(
  metal: MetalTag,
  events: Event[],
  entities: Entity[],
): string {
  const metalLabel = METAL_LABELS[metal];
  const eventTypeLabels = [...new Set(events.map((e) => EVENT_TYPE_LABELS[e.type]))];
  const signalList = eventTypeLabels.join(', ');

  const entityNames = [
    ...new Set(
      events
        .flatMap((e) => e.entityIds)
        .map((id) => entities.find((en) => en.id === id)?.name ?? '')
        .filter(Boolean),
    ),
  ]
    .slice(0, 3)
    .join(', ');

  const avgConfidence = events.reduce((s, e) => s + e.confidence, 0) / events.length;
  const intensityLabel =
    avgConfidence >= 0.70 ? 'alta probabilidade' : avgConfidence >= 0.55 ? 'probabilidade moderada' : 'sinal inicial';

  return (
    `Demanda potencial de ${metalLabel} identificada com ${intensityLabel} com base em ` +
    `${events.length} sinal(is): ${signalList}. ` +
    `Entidades envolvidas: ${entityNames || 'não identificadas'}. ` +
    `Os sinais indicam ativação de projetos de infraestrutura que tipicamente requerem ` +
    `${metalLabel} em cabos elétricos, componentes de subestação e/ou estruturas industriais.`
  );
}

/**
 * Gera hipóteses de demanda por metal agrupando eventos pelo campo metalTags.
 * Cada metal com ao menos um evento sinalizado origina uma hipótese.
 */
export function buildDemandHypotheses(
  events: Event[],
  entities: Entity[],
): DemandHypothesis[] {
  const metalMap = new Map<MetalTag, Event[]>();

  for (const event of events) {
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
