import type { Source, SourceDocument } from './schemas';

/**
 * Interface comum a todos os scrapers do Omensight.
 * Cada fonte (BNDES, CVM, B3, ANEEL) implementa esta interface.
 */
export interface Scraper {
  readonly id: string;
  readonly source: Source;
  scrape(): Promise<SourceDocument[]>;
}
