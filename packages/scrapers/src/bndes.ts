import { createHash } from 'crypto';
import { emptyHumanFeedback, type Scraper, type SourceDocument } from '@omensight/core';
import { writeJson, rawPath } from '@omensight/storage';

function makeHash(str: string): string {
  return createHash('sha256').update(str).digest('hex').slice(0, 16);
}

const today = new Date().toISOString().slice(0, 10);

/**
 * Mock: documentos típicos do BNDES.
 * Sinais: aprovação de crédito e financiamentos que ativam CAPEX industrial
 * com demanda de cobre (transmissão elétrica) e alumínio (expansão metalúrgica).
 */
const MOCK_DOCS = [
  {
    source: 'bndes' as const,
    documentType: 'credit_approval' as const,
    title: 'Aprovação de Financiamento — Transmissão Norte Energia S.A. — Lote 11 (Pará)',
    url: 'https://www.bndes.gov.br/operacoes/transmissao-norte-energia-lote-11',
    publishedAt: '2026-05-10',
    rawPayload: {
      empresa: 'Transmissão Norte Energia S.A.',
      cnpj: '12.345.678/0001-90',
      valor: 'R$ 1,2 bilhão',
      objeto:
        'Construção de linha de transmissão 500 kV, extensão 860 km, estado do Pará — interligação ' +
        'da UHE Ferreira Gomes ao sistema SE/CO.',
      programa: 'BNDES Energia Sustentável',
      statusOperacao: 'Aprovado — Enquadramento PSI',
      segmento: 'Infraestrutura Energética',
      prazoExecucao: '48 meses',
    },
  },
  {
    source: 'bndes' as const,
    documentType: 'financing' as const,
    title: 'Financiamento Aprovado — Expansão Industrial — Alumar — Consórcio de Alumínio do Maranhão',
    url: 'https://www.bndes.gov.br/operacoes/alumar-expansao-sao-luis',
    publishedAt: '2026-05-14',
    rawPayload: {
      empresa: 'Alumar — Consórcio de Alumínio do Maranhão',
      cnpj: '05.678.901/0001-23',
      valor: 'R$ 780 milhões',
      objeto:
        'Expansão de capacidade produtiva de alumínio primário em 40% na planta de São Luís (MA). ' +
        'Inclui modernização de cubas eletrolíticas e ampliação de subestação interna.',
      programa: 'BNDES Indústria e Inovação',
      statusOperacao: 'Contratado',
      segmento: 'Mineração e Metalurgia',
      prazoExecucao: '36 meses',
    },
  },
];

export const bndesScraper: Scraper = {
  id: 'bndes-scraper',
  source: 'bndes',

  async scrape(): Promise<SourceDocument[]> {
    const collectedAt = new Date().toISOString();

    const docs: SourceDocument[] = MOCK_DOCS.map((d, i) => ({
      ...d,
      id: `bndes-${makeHash(d.title)}-${i}`,
      collectedAt,
      contentHash: makeHash(d.title + d.publishedAt),
      humanFeedback: emptyHumanFeedback(),
    }));

    writeJson(rawPath('bndes', today), docs);
    return docs;
  },
};
