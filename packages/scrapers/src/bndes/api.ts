import {
  BNDES_CKAN_BASE,
  BNDES_NAO_AUTO_RESOURCE_ID,
  PAGE_SIZE,
} from './constants';
import type { BndesRecord } from './types';

/**
 * Busca operações não automáticas do BNDES via API CKAN Datastore.
 *
 * A API está ordenada por data_da_contratacao DESC, então os registros
 * mais recentes chegam primeiro. Paramos quando a data do registro é
 * anterior a `since` (usando `return` para sair da função).
 *
 * Endpoint: GET /api/3/action/datastore_search?sort=data_da_contratacao+desc
 */
export async function fetchOperacoesRecentes(opts: {
  since: Date;
  maxRecords: number;
}): Promise<BndesRecord[]> {
  const records: BndesRecord[] = [];
  let offset = 0;

  while (records.length < opts.maxRecords) {
    const url = new URL(`${BNDES_CKAN_BASE}/datastore_search`);
    url.searchParams.set('resource_id', BNDES_NAO_AUTO_RESOURCE_ID);
    url.searchParams.set('limit', String(PAGE_SIZE));
    url.searchParams.set('offset', String(offset));
    url.searchParams.set('sort', 'data_da_contratacao desc');

    const res = await fetch(url.toString(), {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(30_000),
    });

    if (!res.ok) {
      throw new Error(`BNDES CKAN HTTP ${res.status} ${res.statusText}`);
    }

    const body = (await res.json()) as {
      success: boolean;
      error?: unknown;
      result: { records: BndesRecord[]; total: number };
    };

    if (!body.success) {
      throw new Error(`BNDES CKAN erro: ${JSON.stringify(body.error)}`);
    }

    const batch = body.result.records;
    if (batch.length === 0) break;

    for (const row of batch) {
      const dt = new Date(row.data_da_contratacao);
      // Como está ordenado DESC, ao cruzar `since` não haverá mais registros novos
      if (dt < opts.since) {
        return records;
      }
      records.push(row);
      if (records.length >= opts.maxRecords) return records;
    }

    offset += PAGE_SIZE;
    if (offset >= body.result.total) break;
  }

  return records;
}
