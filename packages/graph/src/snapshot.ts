import type {
  SourceDocument,
  Event,
  Entity,
  Relation,
  DemandHypothesis,
  Source,
} from '@omensight/core';

export type GraphSnapshot = {
  documents: SourceDocument[];
  events: Event[];
  entities: Entity[];
  relations: Relation[];
  demandHypotheses: DemandHypothesis[];
  period: string;
  sources: Source[];
};

export function buildGraphSnapshot(
  documents: SourceDocument[],
  events: Event[],
  entities: Entity[],
  relations: Relation[],
  demandHypotheses: DemandHypothesis[],
): GraphSnapshot {
  const period = new Date().toISOString().slice(0, 10);
  const sources = [...new Set(documents.map((d) => d.source))] as Source[];

  return { documents, events, entities, relations, demandHypotheses, period, sources };
}
