import { normalizeDocuments } from '@omensight/graph';
import { writeJson, processedPath } from '@omensight/storage';
import type { SourceDocument, Event, Entity } from '@omensight/core';

/**
 * Etapa 2: Normalização
 * Converte os documentos brutos em Events e Entities estruturados.
 * Persiste os resultados em data/processed/.
 */
export function normalize(docs: SourceDocument[]): { events: Event[]; entities: Entity[] } {
  const result = normalizeDocuments(docs);

  writeJson(processedPath('events'), result.events);
  writeJson(processedPath('entities'), result.entities);

  console.log(
    `  [normalize] ${result.events.length} evento(s), ${result.entities.length} entidade(s)`,
  );

  return result;
}
