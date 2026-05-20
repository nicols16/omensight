export const BNDES_CKAN_BASE = 'https://dadosabertos.bndes.gov.br/api/3/action';

/**
 * Operações não automáticas — revisadas por analistas do BNDES.
 * ~23k registros, ~19 MB, atualização mensal.
 * Preferido para MVP: tamanho gerenciável via API de paginação.
 */
export const BNDES_NAO_AUTO_RESOURCE_ID = '6f56b78c-510f-44b6-8274-78a5b7e931f4';

export const BNDES_DATASET_URL =
  'https://dadosabertos.bndes.gov.br/dataset/operacoes-financiamento';

/** Dias para trás a considerar. Sobrescrito via BNDES_LOOKBACK_DAYS. */
export const DEFAULT_LOOKBACK_DAYS = Number(process.env['BNDES_LOOKBACK_DAYS'] ?? 90);

/** Máximo de registros por execução. Sobrescrito via BNDES_MAX_RECORDS. */
export const DEFAULT_MAX_RECORDS = Number(process.env['BNDES_MAX_RECORDS'] ?? 300);

/** Registros por página na API CKAN. */
export const PAGE_SIZE = 100;
