import type { Scraper, SourceDocument } from '@omensight/core';
import { writeJson, rawPath } from '@omensight/storage';
import { DEFAULT_LOOKBACK_DAYS, DEFAULT_MAX_RECORDS } from './constants';
import { fetchOperacoesRecentes } from './api';
import { toSourceDocument } from './map';

export const bndesScraper: Scraper = {
  id: 'bndes-scraper',
  source: 'bndes',

  async scrape(): Promise<SourceDocument[]> {
    const today = new Date().toISOString().slice(0, 10);
    const collectedAt = new Date().toISOString();

    const since = new Date();
    since.setDate(since.getDate() - DEFAULT_LOOKBACK_DAYS);

    try {
      const rows = await fetchOperacoesRecentes({
        since,
        maxRecords: DEFAULT_MAX_RECORDS,
      });

      const docs = rows.map((r) => toSourceDocument(r, collectedAt));
      writeJson(rawPath('bndes', today), docs);
      console.warn(
        `  [bndes] ${docs.length} operação(ões) — lookback ${DEFAULT_LOOKBACK_DAYS}d desde ${since.toISOString().slice(0, 10)}`,
      );
      return docs;
    } catch (err) {
      console.error('  [bndes] Falha na coleta:', err instanceof Error ? err.message : err);
      // Grava arquivo vazio para não quebrar as etapas seguintes do pipeline
      writeJson(rawPath('bndes', today), []);
      return [];
    }
  },
};
