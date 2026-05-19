import { generateOnePager } from '@omensight/reports';
import type { GraphSnapshot } from '@omensight/graph';
import { writeJson, writeText, reportPath } from '@omensight/storage';

/**
 * Etapa 4: Geração do one-pager
 * Produz o par obrigatório:
 *   - {id}.md  — relatório legível para revisão humana
 *   - {id}.json — JSON espelho com snapshot analítico completo
 */
export function generateReport(snapshot: GraphSnapshot): void {
  const { onePager, markdown, snapshotData } = generateOnePager(snapshot);

  writeText(reportPath(onePager.id, 'md'), markdown);
  writeJson(reportPath(onePager.id, 'json'), snapshotData);

  console.log(`  [report] One-pager gerado:`);
  console.log(`           ${onePager.markdownPath}`);
  console.log(`           ${onePager.snapshotPath}`);
  console.log(`           Score de confiança: ${(snapshotData.confidenceScore * 100).toFixed(0)}%`);
}
