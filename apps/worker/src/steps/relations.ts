import { extractRelations, buildDemandHypotheses, buildGraphSnapshot } from '@omensight/graph';
import type { GraphSnapshot } from '@omensight/graph';
import { writeJson, processedPath } from '@omensight/storage';
import type { SourceDocument, Event, Entity } from '@omensight/core';

/**
 * Etapa 3: Extração de relações e hipóteses
 * Deriva relações entre entidades e hipóteses de demanda por metal.
 * Persiste em data/processed/ e retorna o GraphSnapshot completo.
 */
export function buildRelations(
  docs: SourceDocument[],
  events: Event[],
  entities: Entity[],
): GraphSnapshot {
  const relations = extractRelations(events, entities);
  const demandHypotheses = buildDemandHypotheses(events, entities);
  const snapshot = buildGraphSnapshot(docs, events, entities, relations, demandHypotheses);

  writeJson(processedPath('relations'), relations);
  writeJson(processedPath('demand_hypotheses'), demandHypotheses);

  console.log(
    `  [relations] ${relations.length} relação(ões), ${demandHypotheses.length} hipótese(s) de demanda`,
  );

  return snapshot;
}
