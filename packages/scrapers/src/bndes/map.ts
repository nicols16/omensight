import { createHash } from 'crypto';
import { emptyHumanFeedback, type SourceDocument } from '@omensight/core';
import { BNDES_DATASET_URL } from './constants';
import type { BndesRecord } from './types';

function makeHash(str: string): string {
  return createHash('sha256').update(str).digest('hex').slice(0, 16);
}

/** Formata número para exibição em BRL, ex: 12500000 → "R$ 12.500.000,00" */
function formatBrl(value: number): string {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

/** Extrai só a parte da data de um timestamp ISO, ex: "2024-03-01T00:00:00" → "2024-03-01" */
function isoDate(timestamp: string): string {
  return timestamp.slice(0, 10);
}

function resolveDocumentType(
  record: BndesRecord,
): 'financing' | 'credit_approval' {
  const status = (record.situacao_do_contrato ?? '').toUpperCase();
  // "EM EXECUÇÃO", "VIGENTE" → contrato ativo = financing
  // "APROVADO", outros → credit_approval
  if (/EXECU|VIGENTE|CONTRATADO/.test(status)) return 'financing';
  return 'credit_approval';
}

export function toSourceDocument(
  record: BndesRecord,
  collectedAt: string,
): SourceDocument {
  const title = `${record.cliente} — ${(record.descricao_do_projeto ?? '').trim().slice(0, 100)}`;
  const publishedAt = isoDate(record.data_da_contratacao);

  return {
    id: `bndes-${record.numero_do_contrato}-${record._id}`,
    source: 'bndes',
    documentType: resolveDocumentType(record),
    title,
    url: BNDES_DATASET_URL,
    publishedAt,
    collectedAt,
    contentHash: makeHash(
      `${record.numero_do_contrato}${publishedAt}${record.valor_contratado_reais}`,
    ),
    humanFeedback: emptyHumanFeedback(),
    rawPayload: {
      // payload bruto completo
      ...record,
      // aliases normalizados para compatibilidade com graph/normalize.ts
      empresa: record.cliente,
      objeto: (record.descricao_do_projeto ?? '').trim(),
      valor: formatBrl(record.valor_contratado_reais),
      municipio: record.municipio,
      uf: record.uf,
      setor: record.setor_bndes,
      subsetor: record.subsetor_bndes,
      areaOperacional: record.area_operacional,
      programa: record.produto,
      instrumentoFinanceiro: record.instrumento_financeiro,
      statusOperacao: record.situacao_do_contrato,
      dataContratacao: publishedAt,
      valorNumerico: record.valor_contratado_reais,
      valorDesembolsado: record.valor_desembolsado_reais,
      fonte: 'BNDES Dados Abertos',
      fonteUrl: BNDES_DATASET_URL,
      numeroContrato: record.numero_do_contrato,
    },
  };
}
