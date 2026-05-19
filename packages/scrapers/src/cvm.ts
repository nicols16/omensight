import { createHash } from 'crypto';
import { emptyHumanFeedback, type Scraper, type SourceDocument } from '@omensight/core';
import { writeJson, rawPath } from '@omensight/storage';

function makeHash(str: string): string {
  return createHash('sha256').update(str).digest('hex').slice(0, 16);
}

const today = new Date().toISOString().slice(0, 10);

/**
 * Mock: documentos típicos da CVM (fatos relevantes e comunicados).
 * Sinais: aprovação de investimentos em transmissão e novos leilões de concessão
 * que indicam CAPEX futuro com demanda de cobre e alumínio.
 */
const MOCK_DOCS = [
  {
    source: 'cvm' as const,
    documentType: 'material_fact' as const,
    title: 'Fato Relevante — Copel Transmissão S.A. — Aprovação de Investimentos em Novos Projetos',
    url: 'https://www.rad.cvm.gov.br/ENET/frmExibirArquivoIPE.aspx?mock-copel-transmissao',
    publishedAt: '2026-05-12',
    rawPayload: {
      companhia: 'Copel Transmissão S.A.',
      cnpj: '04.368.856/0001-56',
      objeto:
        'O Conselho de Administração aprovou a execução de 3 novos projetos de transmissão elétrica ' +
        'totalizando R$ 2,3 bilhões em investimentos até 2029. Os projetos incluem 1.100 km de novas ' +
        'linhas 230/500 kV nos estados do Paraná e Santa Catarina.',
      valor: 'R$ 2,3 bilhões',
      prazoExecucao: '2026–2029',
      responsavel: 'Diretoria de Relações com Investidores',
      segmento: 'Energia Elétrica — Transmissão',
    },
  },
  {
    source: 'cvm' as const,
    documentType: 'corporate_restructuring' as const,
    title: 'Comunicado ao Mercado — Alupar Investimento S.A. — Resultado de Leilão de Transmissão ANEEL',
    url: 'https://www.rad.cvm.gov.br/ENET/frmExibirArquivoIPE.aspx?mock-alupar-leilao',
    publishedAt: '2026-05-16',
    rawPayload: {
      companhia: 'Alupar Investimento S.A.',
      cnpj: '08.364.948/0001-38',
      objeto:
        'A Alupar informa que venceu 3 lotes no Leilão de Transmissão ANEEL nº 002/2026, ' +
        'totalizando 1.240 km de novas linhas de transmissão nas regiões Norte e Nordeste. ' +
        'O investimento total estimado é de R$ 1,8 bilhão, com receita anual permitida (RAP) de R$ 180 milhões.',
      lotes: 'Lotes 04, 07 e 12 — Leilão ANEEL 002/2026',
      valor: 'R$ 1,8 bilhão (CAPEX estimado)',
      rap: 'R$ 180 milhões/ano',
      segmento: 'Energia Elétrica — Transmissão',
    },
  },
];

export const cvmScraper: Scraper = {
  id: 'cvm-scraper',
  source: 'cvm',

  async scrape(): Promise<SourceDocument[]> {
    const collectedAt = new Date().toISOString();

    const docs: SourceDocument[] = MOCK_DOCS.map((d, i) => ({
      ...d,
      id: `cvm-${makeHash(d.title)}-${i}`,
      collectedAt,
      contentHash: makeHash(d.title + d.publishedAt),
      humanFeedback: emptyHumanFeedback(),
    }));

    writeJson(rawPath('cvm', today), docs);
    return docs;
  },
};
