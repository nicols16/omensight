import { collect } from './steps/collect';
import { normalize } from './steps/normalize';
import { buildRelations } from './steps/relations';
import { generateReport } from './steps/report';

/**
 * Pipeline principal do Omensight.
 *
 * Etapas:
 *   1. collect    — executa os scrapers e persiste dados brutos em data/raw/
 *   2. normalize  — extrai Events e Entities em data/processed/
 *   3. relations  — extrai Relações e DemandHypotheses
 *   4. report     — gera one-pager .md + .json espelho em data/reports/
 */
export async function runPipeline(): Promise<void> {
  console.log('\n╔══════════════════════════════════════╗');
  console.log('║     Omensight Pipeline v0.1.0        ║');
  console.log('╚══════════════════════════════════════╝\n');

  // 1. Coleta
  console.log('▶ Etapa 1/4 — Coleta');
  const docs = await collect();
  console.log(`  Total coletado: ${docs.length} documento(s)\n`);

  // 2. Normalização
  console.log('▶ Etapa 2/4 — Normalização');
  const { events, entities } = normalize(docs);
  console.log();

  // 3. Relações e hipóteses
  console.log('▶ Etapa 3/4 — Relações e Hipóteses');
  const snapshot = buildRelations(docs, events, entities);
  console.log();

  // 4. Geração do relatório
  console.log('▶ Etapa 4/4 — Geração do One-Pager');
  generateReport(snapshot);
  console.log();

  console.log('✓ Pipeline concluído com sucesso.\n');
}
