import { z } from 'zod';

// ---------------------------------------------------------------------------
// HumanFeedback — campo reutilizável em todos os registros principais
// Permite registro posterior de feedback especializado sobre materiais,
// timing, intensidade de demanda e correções de inferência.
// ---------------------------------------------------------------------------

export const HumanFeedbackSchema = z.object({
  status: z.enum(['pending', 'reviewed']).default('pending'),
  reviewedAt: z.string().optional(),
  reviewer: z.string().optional(),
  materialNotes: z.string().optional(),
  timingNotes: z.string().optional(),
  demandIntensity: z.enum(['low', 'medium', 'high']).optional(),
  inferenceCorrections: z.string().optional(),
  generalNotes: z.string().optional(),
});

export type HumanFeedback = z.infer<typeof HumanFeedbackSchema>;

// ---------------------------------------------------------------------------
// Fontes e tipos de documento
// ---------------------------------------------------------------------------

export const SourceSchema = z.enum(['bndes', 'cvm', 'b3', 'aneel']);
export type Source = z.infer<typeof SourceSchema>;

export const DocumentTypeSchema = z.enum([
  'financing',
  'credit_approval',
  'material_fact',
  'debenture_issuance',
  'incentivized_debenture',
  'cri_infrastructure',
  'connection_request',
  'authorizing_resolution',
  'concession',
  'grid_expansion',
  'grid_reinforcement',
  'corporate_restructuring',
  'other',
]);
export type DocumentType = z.infer<typeof DocumentTypeSchema>;

// ---------------------------------------------------------------------------
// SourceDocument — documento bruto coletado de uma fonte
// ---------------------------------------------------------------------------

export const SourceDocumentSchema = z.object({
  id: z.string(),
  source: SourceSchema,
  documentType: DocumentTypeSchema.optional(),
  title: z.string(),
  url: z.string(),
  publishedAt: z.string(),
  collectedAt: z.string(),
  rawPayload: z.record(z.unknown()),
  contentHash: z.string(),
  humanFeedback: HumanFeedbackSchema,
});

export type SourceDocument = z.infer<typeof SourceDocumentSchema>;

// ---------------------------------------------------------------------------
// Event — sinal econômico extraído de um SourceDocument
// ---------------------------------------------------------------------------

export const EventTypeSchema = z.enum([
  'capex_activation',
  'financing',
  'regulatory',
  'debenture_issuance',
  'incentivized_debenture',
  'cri_infrastructure',
  'connection_request',
  'authorizing_resolution',
  'concession',
  'grid_expansion',
  'grid_reinforcement',
  'corporate_restructuring',
]);
export type EventType = z.infer<typeof EventTypeSchema>;

export const MetalTagSchema = z.enum(['cobre', 'aluminio', 'bronze', 'latao', 'ligas']);
export type MetalTag = z.infer<typeof MetalTagSchema>;

export const RelevanceTierSchema = z.enum(['A', 'B', 'C', 'D']);
export type RelevanceTier = z.infer<typeof RelevanceTierSchema>;

export const EventSchema = z.object({
  id: z.string(),
  type: EventTypeSchema,
  title: z.string(),
  description: z.string(),
  occurredAt: z.string(),
  sourceDocumentId: z.string(),
  entityIds: z.array(z.string()),
  metalTags: z.array(MetalTagSchema),
  confidence: z.number().min(0).max(1),
  /** Score comercial de 0–100. Calculado em packages/graph/src/scoring.ts. */
  opportunityScore: z.number().min(0).max(100).optional(),
  /** Tier de relevância comercial: A (one-pager) → D (descartar). */
  relevanceTier: RelevanceTierSchema.optional(),
  humanFeedback: HumanFeedbackSchema,
});

export type Event = z.infer<typeof EventSchema>;

// ---------------------------------------------------------------------------
// Entity — ator identificado na rede relacional
// ---------------------------------------------------------------------------

export const EntityKindSchema = z.enum([
  'company',
  'project',
  'regulator',
  'issuer',
  'infrastructure_asset',
]);
export type EntityKind = z.infer<typeof EntityKindSchema>;

export const EntitySchema = z.object({
  id: z.string(),
  kind: EntityKindSchema,
  name: z.string(),
  aliases: z.array(z.string()),
  metadata: z.record(z.unknown()),
  humanFeedback: HumanFeedbackSchema,
});

export type Entity = z.infer<typeof EntitySchema>;

// ---------------------------------------------------------------------------
// Relation — ligação entre duas entidades evidenciada por eventos
// ---------------------------------------------------------------------------

export const RelationTypeSchema = z.enum([
  'finances',
  'regulates',
  'supplies',
  'owns',
  'operates',
  'connects_to',
  'issues',
  'requests_connection',
]);
export type RelationType = z.infer<typeof RelationTypeSchema>;

export const RelationSchema = z.object({
  id: z.string(),
  fromEntityId: z.string(),
  toEntityId: z.string(),
  type: RelationTypeSchema,
  evidenceEventIds: z.array(z.string()),
  weight: z.number().min(0).max(1),
  humanFeedback: HumanFeedbackSchema,
});

export type Relation = z.infer<typeof RelationSchema>;

// ---------------------------------------------------------------------------
// DemandHypothesis — hipótese de demanda por metal derivada dos sinais
// ---------------------------------------------------------------------------

export const DemandHypothesisSchema = z.object({
  id: z.string(),
  metalTags: z.array(MetalTagSchema),
  rationale: z.string(),
  linkedEventIds: z.array(z.string()),
  linkedEntityIds: z.array(z.string()),
  confidence: z.number().min(0).max(1),
  humanFeedback: HumanFeedbackSchema,
});

export type DemandHypothesis = z.infer<typeof DemandHypothesisSchema>;

// ---------------------------------------------------------------------------
// OnePager — metadados leves do relatório (caminho para o par .md/.json)
// ---------------------------------------------------------------------------

export const OnePagerSchema = z.object({
  id: z.string(),
  generatedAt: z.string(),
  period: z.string(),
  summary: z.string(),
  markdownPath: z.string(),
  snapshotPath: z.string(),
});

export type OnePager = z.infer<typeof OnePagerSchema>;

// ---------------------------------------------------------------------------
// OnePagerSnapshot — conteúdo analítico completo do one-pager (o .json espelho)
// ---------------------------------------------------------------------------

export const OnePagerSnapshotSchema = z.object({
  onePagerId: z.string(),
  generatedAt: z.string(),
  period: z.string(),
  summary: z.string(),
  confidenceScore: z.number().min(0).max(1),
  events: z.array(EventSchema),
  entities: z.array(EntitySchema),
  relations: z.array(RelationSchema),
  demandHypotheses: z.array(DemandHypothesisSchema),
  validationNextSteps: z.array(z.string()),
  humanFeedback: HumanFeedbackSchema,
});

export type OnePagerSnapshot = z.infer<typeof OnePagerSnapshotSchema>;
