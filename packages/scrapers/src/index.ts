import type { Scraper } from '@omensight/core';
import { bndesScraper } from './bndes';
import { cvmScraper } from './cvm';
import { b3Scraper } from './b3';
import { aneelScraper } from './aneel';

export { bndesScraper } from './bndes';
export { cvmScraper } from './cvm';
export { b3Scraper } from './b3';
export { aneelScraper } from './aneel';

/** Retorna todos os scrapers registrados na ordem de coleta. */
export function getAllScrapers(): Scraper[] {
  return [bndesScraper, cvmScraper, b3Scraper, aneelScraper];
}
