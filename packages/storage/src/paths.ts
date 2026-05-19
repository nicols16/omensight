import { join } from 'path';
import { existsSync } from 'fs';

/**
 * Sobe o diretório até encontrar a raiz do monorepo
 * (identificada pela presença de pnpm-workspace.yaml + package.json).
 */
function findMonorepoRoot(startDir: string = process.cwd()): string {
  let dir = startDir;
  // eslint-disable-next-line no-constant-condition
  while (true) {
    if (
      existsSync(join(dir, 'pnpm-workspace.yaml')) &&
      existsSync(join(dir, 'package.json'))
    ) {
      return dir;
    }
    const parent = join(dir, '..');
    if (parent === dir) {
      throw new Error(`Raiz do monorepo não encontrada a partir de: ${startDir}`);
    }
    dir = parent;
  }
}

export const MONOREPO_ROOT = findMonorepoRoot();

export const DATA_DIR = process.env.OMENSIGHT_DATA_DIR
  ? join(process.cwd(), process.env.OMENSIGHT_DATA_DIR)
  : join(MONOREPO_ROOT, 'data');

export const RAW_DIR = join(DATA_DIR, 'raw');
export const PROCESSED_DIR = join(DATA_DIR, 'processed');
export const REPORTS_DIR = join(DATA_DIR, 'reports');

/** Caminho para o arquivo JSON bruto de uma fonte em uma data. */
export function rawPath(source: string, date: string): string {
  return join(RAW_DIR, source, `${date}.json`);
}

/** Caminho para um arquivo JSON processado (events, entities, relations, etc.). */
export function processedPath(name: string): string {
  return join(PROCESSED_DIR, `${name}.json`);
}

/** Caminho para um arquivo de relatório (.md ou .json espelho). */
export function reportPath(id: string, ext: 'md' | 'json'): string {
  return join(REPORTS_DIR, `${id}.${ext}`);
}
