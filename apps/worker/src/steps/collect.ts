import { getAllScrapers } from '@omensight/scrapers';
import type { SourceDocument } from '@omensight/core';

/**
 * Etapa 1: Coleta
 * Itera sobre todos os scrapers registrados e consolida os documentos brutos.
 * Cada scraper persiste automaticamente em data/raw/{source}/{data}.json.
 */
export async function collect(): Promise<SourceDocument[]> {
  const scrapers = getAllScrapers();
  const allDocs: SourceDocument[] = [];

  for (const scraper of scrapers) {
    const docs = await scraper.scrape();
    allDocs.push(...docs);
    console.log(`  [collect] ${scraper.source.toUpperCase()}: ${docs.length} documento(s)`);
  }

  return allDocs;
}
