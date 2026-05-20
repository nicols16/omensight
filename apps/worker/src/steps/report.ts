import { generateOnePager, generateIndividualOnePager } from '@omensight/reports';
import type { GraphSnapshot } from '@omensight/graph';
import { writeJson, writeText, reportPath } from '@omensight/storage';

/**
 * Etapa 4: Geração de one-pagers
 *
 * Gera sempre:
 *   - {id}.md  / {id}.json — relatório agregado com top 10 e distribuição por tier
 *
 * Gera adicionalmente por evento Tier A:
 *   - {id}-tierA-{empresa}.md — one-pager individual focado na oportunidade
 */
export function generateReport(snapshot: GraphSnapshot): void {
  // --- Relatório agregado
  const { onePager, markdown, snapshotData } = generateOnePager(snapshot);

  writeText(reportPath(onePager.id, 'md'), markdown);
  writeJson(reportPath(onePager.id, 'json'), snapshotData);

  console.log(`  [report] One-pager agregado gerado:`);
  console.log(`           ${onePager.markdownPath}`);
  console.log(`           ${onePager.snapshotPath}`);
  console.log(`           Score de confiança: ${(snapshotData.confidenceScore * 100).toFixed(0)}%`);

  // --- One-pagers individuais para cada Tier A
  const tierAEvents = snapshot.events
    .filter((e) => e.relevanceTier === 'A')
    .sort((a, b) => (b.opportunityScore ?? 0) - (a.opportunityScore ?? 0));

  if (tierAEvents.length === 0) {
    console.log(`  [report] Nenhum evento Tier A — one-pagers individuais não gerados.`);
    return;
  }

  console.log(`  [report] Gerando ${tierAEvents.length} one-pager(s) individual(is) Tier A:`);

  for (const event of tierAEvents) {
    const { id, markdown: indMd } = generateIndividualOnePager(snapshot, event);
    writeText(reportPath(id, 'md'), indMd);
    console.log(`           data/reports/${id}.md  (score: ${event.opportunityScore ?? '—'})`);
  }
}
