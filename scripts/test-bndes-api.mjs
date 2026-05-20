/**
 * Teste rápido da API CKAN do BNDES — sem dependências externas.
 * Verifica conexão, campos e serializa uma amostra em data/raw/bndes/.
 *
 * Uso: node scripts/test-bndes-api.mjs
 *
 * Variáveis de ambiente:
 *   BNDES_LOOKBACK_DAYS  (padrão: 90)
 *   BNDES_MAX_RECORDS    (padrão: 300)
 */
import { writeFileSync, mkdirSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { createHash } from 'crypto';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');

const RESOURCE_ID = '6f56b78c-510f-44b6-8274-78a5b7e931f4';
const BASE = 'https://dadosabertos.bndes.gov.br/api/3/action';
const DATASET_URL = 'https://dadosabertos.bndes.gov.br/dataset/operacoes-financiamento';
const PAGE_SIZE = 100;

const LOOKBACK_DAYS = Number(process.env.BNDES_LOOKBACK_DAYS ?? 90);
const MAX_RECORDS = Number(process.env.BNDES_MAX_RECORDS ?? 300);

function formatBrl(value) {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function makeHash(str) {
  return createHash('sha256').update(str).digest('hex').slice(0, 16);
}

async function fetchOperacoes(since, maxRecords) {
  const records = [];
  let offset = 0;

  while (records.length < maxRecords) {
    const url = new URL(`${BASE}/datastore_search`);
    url.searchParams.set('resource_id', RESOURCE_ID);
    url.searchParams.set('limit', String(PAGE_SIZE));
    url.searchParams.set('offset', String(offset));
    url.searchParams.set('sort', 'data_da_contratacao desc');

    process.stdout.write(`  página offset=${offset}... `);
    const res = await fetch(url.toString(), {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(30_000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status} ${res.statusText}`);

    const body = await res.json();
    if (!body.success) throw new Error(`CKAN: ${JSON.stringify(body.error)}`);

    const batch = body.result.records;
    console.log(`${batch.length} registros`);
    if (batch.length === 0) break;

    let stoppedEarly = false;
    for (const row of batch) {
      const dt = new Date(row.data_da_contratacao);
      if (dt < since) {
        // Ordenado DESC: a partir daqui só há datas mais antigas
        stoppedEarly = true;
        break;
      }
      records.push(row);
      if (records.length >= maxRecords) {
        stoppedEarly = true;
        break;
      }
    }

    if (stoppedEarly) break;
    offset += PAGE_SIZE;
    if (offset >= body.result.total) break;
  }

  return records;
}

function toDoc(r, collectedAt) {
  const publishedAt = r.data_da_contratacao.slice(0, 10);
  const title = `${r.cliente} — ${(r.descricao_do_projeto ?? '').trim().slice(0, 100)}`;
  const status = (r.situacao_do_contrato ?? '').toUpperCase();
  const documentType = /EXECU|VIGENTE|CONTRATADO/.test(status) ? 'financing' : 'credit_approval';

  return {
    id: `bndes-${r.numero_do_contrato}-${r._id}`,
    source: 'bndes',
    documentType,
    title,
    url: DATASET_URL,
    publishedAt,
    collectedAt,
    contentHash: makeHash(`${r.numero_do_contrato}${publishedAt}${r.valor_contratado_reais}`),
    humanFeedback: { status: 'pending' },
    rawPayload: {
      ...r,
      empresa: r.cliente,
      objeto: (r.descricao_do_projeto ?? '').trim(),
      valor: formatBrl(r.valor_contratado_reais),
      municipio: r.municipio,
      uf: r.uf,
      setor: r.setor_bndes,
      subsetor: r.subsetor_bndes,
      areaOperacional: r.area_operacional,
      programa: r.produto,
      instrumentoFinanceiro: r.instrumento_financeiro,
      statusOperacao: r.situacao_do_contrato,
      dataContratacao: publishedAt,
      valorNumerico: r.valor_contratado_reais,
      valorDesembolsado: r.valor_desembolsado_reais,
      fonte: 'BNDES Dados Abertos',
      fonteUrl: DATASET_URL,
      numeroContrato: r.numero_do_contrato,
    },
  };
}

async function main() {
  console.log('▶ BNDES — teste de API CKAN\n');

  const since = new Date();
  since.setDate(since.getDate() - LOOKBACK_DAYS);
  console.log(`  Lookback : ${LOOKBACK_DAYS} dias — desde ${since.toISOString().slice(0, 10)}`);
  console.log(`  Máximo   : ${MAX_RECORDS} registros\n`);

  const records = await fetchOperacoes(since, MAX_RECORDS);
  console.log(`\n  Total coletado: ${records.length} registro(s)\n`);

  if (records.length === 0) {
    console.log('  Nenhum registro no período. Tente aumentar BNDES_LOOKBACK_DAYS.');
    return;
  }

  console.log('  Amostra (3 primeiros):\n');
  for (const r of records.slice(0, 3)) {
    console.log(`  • ${r.cliente}`);
    console.log(`    Projeto: ${(r.descricao_do_projeto ?? '').trim().slice(0, 80)}`);
    console.log(`    Valor: ${formatBrl(r.valor_contratado_reais)} | UF: ${r.uf} | ${r.municipio}`);
    console.log(`    Setor: ${r.setor_bndes} / ${r.subsetor_bndes}`);
    console.log(`    Status: ${r.situacao_do_contrato} | Data: ${r.data_da_contratacao.slice(0, 10)}\n`);
  }

  const collectedAt = new Date().toISOString();
  const today = collectedAt.slice(0, 10);
  const docs = records.map((r) => toDoc(r, collectedAt));

  const outDir = join(ROOT, 'data', 'raw', 'bndes');
  if (!existsSync(outDir)) mkdirSync(outDir, { recursive: true });

  const outPath = join(outDir, `${today}.json`);
  writeFileSync(outPath, JSON.stringify(docs, null, 2), 'utf-8');

  console.log(`  ✓ Salvo em: data/raw/bndes/${today}.json`);
  console.log(`  ✓ ${docs.length} SourceDocument(s) gerado(s)\n`);
}

main().catch((err) => {
  console.error('\n✗ Erro:', err.message ?? err);
  process.exit(1);
});
