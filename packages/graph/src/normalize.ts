import { createHash } from 'crypto';
import {
  emptyHumanFeedback,
  EVENT_TYPE_WEIGHT,
  type SourceDocument,
  type Event,
  type Entity,
  type EventType,
  type MetalTag,
} from '@omensight/core';
import { scoreOpportunity, adjustConfidence } from './scoring';

function makeId(str: string): string {
  return createHash('sha256').update(str).digest('hex').slice(0, 12);
}

// ---------------------------------------------------------------------------
// Detecção de metais por palavras-chave no texto do documento
// Nunca retorna default: sem evidência = array vazio.
// ---------------------------------------------------------------------------

const METAL_PATTERNS: [RegExp, MetalTag][] = [
  [
    /transmiss[aã]o\s+el[eé]trica|linha\s+de\s+transmiss[aã]o|distribui[cç][aã]o\s+el[eé]trica|subesta[cç][aã]o|cabo\s+(el[eé]trico|de\s+energia)/i,
    'cobre',
  ],
  [/alum[íi]n[io]|alumar|metalurgia|siderurg|liga[s]?\s+de\s+alum[íi]n[io]/i, 'aluminio'],
  [/bronze|liga[s]?\s+de\s+cobre\s+e\s+estanho/i, 'bronze'],
  [/lat[aã]o|liga[s]?\s+cobre.zinco/i, 'latao'],
  [/liga[s]?\s+met[aá]lic[as]|liga[s]?\s+especiai[s]/i, 'ligas'],
];

function detectMetals(text: string): MetalTag[] {
  const metals = new Set<MetalTag>();

  for (const [pattern, metal] of METAL_PATTERNS) {
    if (pattern.test(text)) metals.add(metal);
  }

  // Infraestrutura energética: cobre (cabos) + alumínio (estruturas e condutores)
  if (/transmiss[aã]o|subesta[cç][aã]o|linha\s+de\s+transmiss[aã]o|rede\s+el[eé]trica|500\s*kv|230\s*kv/i.test(text)) {
    metals.add('cobre');
    metals.add('aluminio');
  }

  // Data centers: cabeamento estruturado e refrigeração → cobre
  if (/data\s+center|datacenter|cabeamento|rack/i.test(text)) {
    metals.add('cobre');
  }

  // Metalurgia e siderurgia: cobre + alumínio + ligas
  if (/metal[uú]rg|siderurg|forno\s+el[eé]trico|liga[s]?\s+especiai[s]/i.test(text)) {
    metals.add('cobre');
    metals.add('aluminio');
    metals.add('ligas');
  }

  // Etanol / bioenergia / usinas agroindustriais: motores e sistemas elétricos industriais → cobre
  if (/usina.*etanol|etanol.*usina|biodiesel|bioenergia|planta.*biocombust/i.test(text)) {
    metals.add('cobre');
  }

  // Papel e celulose: grandes motores industriais, caldeiras → cobre + alumínio
  if (/celulose|papel\s+e\s+celulose/i.test(text)) {
    metals.add('cobre');
    metals.add('aluminio');
  }

  // Saneamento: motores de bombeamento e fiação → cobre
  if (/saneamento|esta[cç][aã]o\s+de\s+tratamento|ETE|ETA/i.test(text)) {
    metals.add('cobre');
  }

  // Baterias / BESS: alumínio (eletrodos, carcaça) + cobre (coletores de corrente)
  if (/baterias|BESS|armazenamento\s+de\s+energia/i.test(text)) {
    metals.add('cobre');
    metals.add('aluminio');
  }

  // Sem evidência → array vazio (sem default)
  return [...metals];
}

// ---------------------------------------------------------------------------
// Mapeamento documentType → EventType
// ---------------------------------------------------------------------------

const DOC_TYPE_TO_EVENT_TYPE: Record<string, EventType> = {
  financing: 'financing',
  credit_approval: 'capex_activation',
  material_fact: 'corporate_restructuring',
  debenture_issuance: 'debenture_issuance',
  incentivized_debenture: 'incentivized_debenture',
  cri_infrastructure: 'cri_infrastructure',
  connection_request: 'connection_request',
  authorizing_resolution: 'authorizing_resolution',
  concession: 'concession',
  grid_expansion: 'grid_expansion',
  grid_reinforcement: 'grid_reinforcement',
  corporate_restructuring: 'corporate_restructuring',
};

function resolveEventType(doc: SourceDocument): EventType {
  if (doc.documentType && DOC_TYPE_TO_EVENT_TYPE[doc.documentType]) {
    return DOC_TYPE_TO_EVENT_TYPE[doc.documentType];
  }
  const sourceDefaults: Record<string, EventType> = {
    bndes: 'financing',
    cvm: 'corporate_restructuring',
    b3: 'debenture_issuance',
    aneel: 'regulatory',
  };
  return sourceDefaults[doc.source] ?? 'regulatory';
}

// ---------------------------------------------------------------------------
// Extração de nomes de entidade a partir do rawPayload
// ---------------------------------------------------------------------------

function extractEntityName(doc: SourceDocument): string {
  const p = doc.rawPayload as Record<string, string>;
  return (
    p['empresa'] ??
    p['emissor'] ??
    p['requerente'] ??
    p['companhia'] ??
    'Entidade Desconhecida'
  );
}

function extractProjectDescription(doc: SourceDocument): string | null {
  const p = doc.rawPayload as Record<string, string>;
  const raw = p['objeto'] ?? p['projeto'] ?? null;
  if (!raw) return null;
  return raw.length > 80 ? raw.slice(0, 80) + '…' : raw;
}

function buildDescription(doc: SourceDocument): string {
  const p = doc.rawPayload as Record<string, string>;
  const parts: string[] = [];
  if (p['objeto']) parts.push(p['objeto']);
  if (p['valor'] ?? p['volume']) parts.push(`Valor: ${p['valor'] ?? p['volume']}`);
  if (p['potencia']) parts.push(`Potência: ${p['potencia']}`);
  if (p['extensao']) parts.push(`Extensão: ${p['extensao']}`);
  if (p['programa']) parts.push(`Programa: ${p['programa']}`);
  return parts.join(' | ') || doc.title;
}

// ---------------------------------------------------------------------------
// normalizeDocuments — converte SourceDocument[] em Events + Entities
// ---------------------------------------------------------------------------

export function normalizeDocuments(docs: SourceDocument[]): {
  events: Event[];
  entities: Entity[];
} {
  const events: Event[] = [];
  const entities: Entity[] = [];
  const entityIndex = new Map<string, Entity>();

  for (const doc of docs) {
    const fullText = doc.title + ' ' + JSON.stringify(doc.rawPayload);
    const metalTags = detectMetals(fullText);
    const eventType = resolveEventType(doc);
    const baseConfidence = EVENT_TYPE_WEIGHT[eventType] ?? 0.50;

    // --- Score e tier comercial
    const { opportunityScore, relevanceTier } = scoreOpportunity(doc);
    const confidence = adjustConfidence(baseConfidence, opportunityScore);

    // --- Entidade principal (empresa)
    const entityName = extractEntityName(doc);
    const entityKind =
      doc.source === 'b3' ? 'issuer' : 'company';

    const entityId = makeId(entityName.toLowerCase());
    if (!entityIndex.has(entityId)) {
      const entity: Entity = {
        id: entityId,
        kind: entityKind,
        name: entityName,
        aliases: [],
        metadata: { source: doc.source },
        humanFeedback: emptyHumanFeedback(),
      };
      entityIndex.set(entityId, entity);
      entities.push(entity);
    }

    // --- Entidade secundária (projeto / ativo de infraestrutura)
    let assetEntityId: string | null = null;
    const projectDesc = extractProjectDescription(doc);
    if (projectDesc) {
      const assetName = projectDesc;
      assetEntityId = makeId('asset-' + assetName.toLowerCase());
      if (!entityIndex.has(assetEntityId)) {
        const assetEntity: Entity = {
          id: assetEntityId,
          kind: 'infrastructure_asset',
          name: assetName,
          aliases: [],
          metadata: { source: doc.source, documentType: doc.documentType ?? 'other' },
          humanFeedback: emptyHumanFeedback(),
        };
        entityIndex.set(assetEntityId, assetEntity);
        entities.push(assetEntity);
      }
    }

    const entityIds = [entityId, ...(assetEntityId ? [assetEntityId] : [])];

    const event: Event = {
      id: makeId(doc.id + eventType),
      type: eventType,
      title: doc.title,
      description: buildDescription(doc),
      occurredAt: doc.publishedAt,
      sourceDocumentId: doc.id,
      entityIds,
      metalTags,
      confidence,
      opportunityScore,
      relevanceTier,
      humanFeedback: emptyHumanFeedback(),
    };

    events.push(event);
  }

  return { events, entities };
}
