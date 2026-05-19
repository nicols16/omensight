import type { Source, MetalTag, EventType } from './schemas';

export const SOURCES: Source[] = ['bndes', 'cvm', 'b3', 'aneel'];

export const METALS: MetalTag[] = ['cobre', 'aluminio', 'bronze', 'latao', 'ligas'];

export const METAL_LABELS: Record<MetalTag, string> = {
  cobre: 'Cobre',
  aluminio: 'Alumínio',
  bronze: 'Bronze',
  latao: 'Latão',
  ligas: 'Ligas Metálicas',
};

export const SOURCE_LABELS: Record<Source, string> = {
  bndes: 'BNDES',
  cvm: 'CVM',
  b3: 'B3',
  aneel: 'ANEEL',
};

export const SOURCE_DESCRIPTIONS: Record<Source, string> = {
  bndes: 'Banco Nacional de Desenvolvimento Econômico e Social — financiamentos aprovados',
  cvm: 'Comissão de Valores Mobiliários — fatos relevantes e ofertas de valores mobiliários',
  b3: 'B3 S.A. — emissões de debêntures, debêntures incentivadas e CRIs de infraestrutura',
  aneel: 'ANEEL — pedidos de conexão, outorgas, ampliações e reforços de rede',
};

export const EVENT_TYPE_LABELS: Record<EventType, string> = {
  capex_activation: 'Ativação de CAPEX',
  financing: 'Financiamento',
  regulatory: 'Regulatório',
  debenture_issuance: 'Emissão de Debêntures',
  incentivized_debenture: 'Debênture Incentivada',
  cri_infrastructure: 'CRI Infraestrutura',
  connection_request: 'Pedido de Conexão',
  authorizing_resolution: 'Resolução Autorizativa',
  concession: 'Outorga / Concessão',
  grid_expansion: 'Ampliação de Rede',
  grid_reinforcement: 'Reforço de Rede',
  corporate_restructuring: 'Reorganização / Comunicado',
};

// Peso heurístico por tipo de evento para cálculo de confidence score.
// connection_request e debenture_issuance têm peso maior pois são sinais
// de comprometimento de capital físico real.
export const EVENT_TYPE_WEIGHT: Record<EventType, number> = {
  connection_request: 0.75,
  capex_activation: 0.70,
  incentivized_debenture: 0.68,
  debenture_issuance: 0.65,
  financing: 0.65,
  cri_infrastructure: 0.62,
  authorizing_resolution: 0.60,
  concession: 0.60,
  grid_expansion: 0.55,
  grid_reinforcement: 0.55,
  regulatory: 0.50,
  corporate_restructuring: 0.45,
};
