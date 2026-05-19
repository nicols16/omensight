import { createHash } from 'crypto';
import { emptyHumanFeedback, type Event, type Entity, type Relation } from '@omensight/core';

function makeId(str: string): string {
  return createHash('sha256').update(str).digest('hex').slice(0, 12);
}

const FINANCING_TYPES = new Set([
  'financing',
  'capex_activation',
  'debenture_issuance',
  'incentivized_debenture',
  'cri_infrastructure',
]);

const REGULATORY_TYPES = new Set([
  'authorizing_resolution',
  'concession',
  'grid_expansion',
  'grid_reinforcement',
  'regulatory',
]);

function resolveRelationType(
  event: Event,
  primary: Entity,
  secondary: Entity,
): Relation['type'] {
  if (event.type === 'connection_request') return 'requests_connection';
  if (FINANCING_TYPES.has(event.type)) {
    return primary.kind === 'issuer' ? 'issues' : 'finances';
  }
  if (REGULATORY_TYPES.has(event.type)) return 'regulates';
  if (secondary.kind === 'infrastructure_asset') return 'operates';
  return 'connects_to';
}

/**
 * Extrai relações entre entidades a partir dos eventos normalizados.
 * Cada evento com ≥2 entidades gera uma relação entre a primária e as demais.
 */
export function extractRelations(events: Event[], entities: Entity[]): Relation[] {
  const relations: Relation[] = [];
  const relIndex = new Map<string, Relation>();
  const entityMap = new Map(entities.map((e) => [e.id, e]));

  for (const event of events) {
    const [primaryId, ...secondaryIds] = event.entityIds;
    if (!primaryId || secondaryIds.length === 0) continue;

    const primary = entityMap.get(primaryId);
    if (!primary) continue;

    for (const secondaryId of secondaryIds) {
      const secondary = entityMap.get(secondaryId);
      if (!secondary) continue;

      const relType = resolveRelationType(event, primary, secondary);
      const relKey = `${primaryId}-${relType}-${secondaryId}`;

      if (relIndex.has(relKey)) {
        // Se a relação já existe, apenas adiciona o evento como evidência
        const existing = relIndex.get(relKey)!;
        if (!existing.evidenceEventIds.includes(event.id)) {
          existing.evidenceEventIds.push(event.id);
          existing.weight = Math.min(1, existing.weight + 0.05);
        }
        continue;
      }

      const relation: Relation = {
        id: makeId(relKey + event.id),
        fromEntityId: primaryId,
        toEntityId: secondaryId,
        type: relType,
        evidenceEventIds: [event.id],
        weight: event.confidence,
        humanFeedback: emptyHumanFeedback(),
      };

      relIndex.set(relKey, relation);
      relations.push(relation);
    }
  }

  return relations;
}
