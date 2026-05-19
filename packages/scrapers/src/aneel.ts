import { createHash } from 'crypto';
import { emptyHumanFeedback, type Scraper, type SourceDocument } from '@omensight/core';
import { writeJson, rawPath } from '@omensight/storage';

function makeHash(str: string): string {
  return createHash('sha256').update(str).digest('hex').slice(0, 16);
}

const today = new Date().toISOString().slice(0, 10);

/**
 * Mock: documentos da ANEEL.
 *
 * PRIORIDADE: Pedidos de Conexão (connection_request) — sinal mais forte de
 * comprometimento físico real. Uma empresa que solicita acesso à rede em alta
 * potência está efetivamente construindo ou ampliando instalações industriais.
 *
 * Também monitorados: resoluções autorizativas, outorgas, ampliações e reforços.
 */
const MOCK_DOCS = [
  {
    source: 'aneel' as const,
    documentType: 'connection_request' as const,
    title: 'Pedido de Conexão à Rede Básica — Complexo Metalúrgico de Carajás S.A. — Subestação 500 kV',
    url: 'https://siga.aneel.gov.br/SigaFront/login.aspx?mock-carajas-pedido-conexao',
    publishedAt: '2026-05-07',
    rawPayload: {
      requerente: 'Complexo Metalúrgico de Carajás S.A.',
      cnpj: '02.567.890/0001-34',
      potencia: '320 MW',
      tensao: '500 kV',
      objeto:
        'Pedido de acesso à rede básica para expansão de planta metalúrgica de ferro-gusa e ligas ' +
        'especiais em Marabá (PA). A expansão inclui 2 novos fornos elétricos de arco (FEA) de 80 MVA ' +
        'cada e modernização do sistema de distribuição interno.',
      municipio: 'Marabá (PA)',
      tipoAcesso: 'Geração + Carga (consumidor livre)',
      statusPedido: 'Protocolo recebido — aguarda estudo de viabilidade',
      protocolo: 'ANEEL-PC-2026-0891',
    },
  },
  {
    source: 'aneel' as const,
    documentType: 'grid_expansion' as const,
    title: 'Resolução Autorizativa nº 12.456 — Norte Transmissão de Energia S.A. — Nova Linha 500 kV',
    url: 'https://www.aneel.gov.br/cedoc/aren2026/mock-norte-transmissao-ra12456',
    publishedAt: '2026-05-15',
    rawPayload: {
      empresa: 'Norte Transmissão de Energia S.A.',
      cnpj: '18.234.567/0001-89',
      resolucao: 'Resolução Autorizativa nº 12.456, de 14/05/2026',
      objeto:
        'Autorização para implantação de nova linha de transmissão 500 kV, extensão 760 km, ' +
        'interligando as subestações de Tucuruí (PA) e Açailândia (MA). ' +
        'Inclui 2 novas subestações seccionadoras e reforço de 3 subestações existentes.',
      extensao: '760 km',
      tensao: '500 kV',
      prazoOutorga: '30 anos',
      rao: 'R$ 98,4 milhões/ano',
      segmento: 'Transmissão de Energia Elétrica',
    },
  },
];

export const aneelScraper: Scraper = {
  id: 'aneel-scraper',
  source: 'aneel',

  async scrape(): Promise<SourceDocument[]> {
    const collectedAt = new Date().toISOString();

    const docs: SourceDocument[] = MOCK_DOCS.map((d, i) => ({
      ...d,
      id: `aneel-${makeHash(d.title)}-${i}`,
      collectedAt,
      contentHash: makeHash(d.title + d.publishedAt),
      humanFeedback: emptyHumanFeedback(),
    }));

    writeJson(rawPath('aneel', today), docs);
    return docs;
  },
};
