import { createHash } from 'crypto';
import { emptyHumanFeedback, type Scraper, type SourceDocument } from '@omensight/core';
import { writeJson, rawPath } from '@omensight/storage';

function makeHash(str: string): string {
  return createHash('sha256').update(str).digest('hex').slice(0, 16);
}

const today = new Date().toISOString().slice(0, 10);

/**
 * Mock: documentos da B3 focados em emissões de debêntures incentivadas e CRIs
 * de infraestrutura, logística, data centers e ativos industriais.
 *
 * Estes instrumentos sinalizam captação de capital para CAPEX — o tipo de sinal
 * mais relevante para antecipar demanda por metais industriais via B3.
 *
 * Excluídos: comunicados genéricos ao mercado (IRO, earnings calls, etc.).
 */
const MOCK_DOCS = [
  {
    source: 'b3' as const,
    documentType: 'incentivized_debenture' as const,
    title: '2ª Emissão de Debêntures Incentivadas (Lei 12.431) — Empresa de Transmissão de Energia do Nordeste S.A.',
    url: 'https://www.b3.com.br/pt_br/produtos-e-servicos/negociacao/renda-fixa/debentures/mock-eten-2a-emissao',
    publishedAt: '2026-05-08',
    rawPayload: {
      emissor: 'Empresa de Transmissão de Energia do Nordeste S.A. (ETEN)',
      cnpj: '17.890.123/0001-45',
      tipoDebenture: 'Debênture Incentivada — Lei 12.431, Art. 2º',
      volume: 'R$ 680 milhões',
      series: '2 séries — IPCA + 6,10% a.a.',
      prazo: '15 anos (vencimento 2041)',
      objeto:
        'Captação para implantação de sistema de transmissão 500 kV no Nordeste: ' +
        '620 km de linhas de transmissão e 4 subestações nos estados do Ceará, ' +
        'Piauí e Maranhão. Projeto integrante do Leilão ANEEL 001/2024.',
      coordenador: 'Banco BTG Pactual S.A.',
      rating: 'AAA (Fitch)',
      segmento: 'Infraestrutura Energética',
    },
  },
  {
    source: 'b3' as const,
    documentType: 'cri_infrastructure' as const,
    title: 'CRI de Infraestrutura — 1ª Série — Data Center do Brasil Ltda. — Campus Hortolândia (SP)',
    url: 'https://www.b3.com.br/pt_br/produtos-e-servicos/negociacao/renda-fixa/cri/mock-dcb-hortlandia',
    publishedAt: '2026-05-13',
    rawPayload: {
      emissor: 'Data Center do Brasil Ltda.',
      cnpj: '33.456.789/0001-12',
      tipoInstrumento: 'CRI Infraestrutura — Lei 14.801/2024',
      volume: 'R$ 280 milhões',
      series: '1 série — CDI + 1,85% a.a.',
      prazo: '10 anos (vencimento 2036)',
      objeto:
        'Construção de campus de data centers em Hortolândia (SP): 4 módulos de 8 MW cada, ' +
        'infraestrutura de refrigeração, sistemas de distribuição de energia redundante e ' +
        'cabeamento estruturado. Capacidade total: 32 MW com expansão prevista para 64 MW.',
      coordenador: 'XP Investimentos',
      rating: 'AA+ (S&P)',
      segmento: 'Data Center / Infraestrutura Digital',
    },
  },
];

export const b3Scraper: Scraper = {
  id: 'b3-scraper',
  source: 'b3',

  async scrape(): Promise<SourceDocument[]> {
    const collectedAt = new Date().toISOString();

    const docs: SourceDocument[] = MOCK_DOCS.map((d, i) => ({
      ...d,
      id: `b3-${makeHash(d.title)}-${i}`,
      collectedAt,
      contentHash: makeHash(d.title + d.publishedAt),
      humanFeedback: emptyHumanFeedback(),
    }));

    writeJson(rawPath('b3', today), docs);
    return docs;
  },
};
