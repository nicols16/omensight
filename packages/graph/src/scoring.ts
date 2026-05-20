import type { SourceDocument, RelevanceTier } from '@omensight/core';

// ---------------------------------------------------------------------------
// Padrões de descarte imediato (Tier D)
// ---------------------------------------------------------------------------

const DISCARD_PATTERNS: RegExp[] = [
  /pesquisa\s+gen[eé]tica|modificad[ao]\s+geneticamente|variedades.*gen[eé]tica/i,
  /reflorestamento|agrofloresta|silvicultura|restaura[cç][aã]o\s+florestal/i,
  /programa\s+jovem|cidadania|assistencia\s+social|bolsa\s+fam[ií]lia/i,
  /gest[aã]o\s+p[uú]blica|moderniza[cç][aã]o\s+tribut[aá]ria/i,
  /apoio\s+institucional|fortalecimento\s+institucional/i,
  /capital\s+de\s+giro/i,
  /microcr[eé]dito|microfinan[cç]/i,
  /turismo\s+comunit[aá]rio|ecoturismo/i,
];

// ---------------------------------------------------------------------------
// Padrões de alta prioridade comercial (boost forte)
// ---------------------------------------------------------------------------

const PRIORITY_PATTERNS: [RegExp, number][] = [
  // Transmissão elétrica — máxima demanda de cobre + alumínio
  [/implanta[cç][aã]o.*transmiss[aã]o|linha\s+de\s+transmiss[aã]o/i, 35],
  [/subesta[cç][aã]o/i, 30],
  // Data center — cobre estruturado
  [/data\s+center|datacenter/i, 30],
  // Implantação de planta industrial genérica
  [/implanta[cç][aã]o\s+de\s+(planta|usina|f[aá]brica|unidade\s+industrial)/i, 28],
  // Expansão de capacidade produtiva
  [/expans[aã]o\s+de\s+capacidade\s+produtiva|amplia[cç][aã]o.*capacidade/i, 25],
  // Siderurgia / metalurgia
  [/siderurgia|metalurgia|forno\s+(el[eé]trico|a\s+arco)|a[cç]aria/i, 25],
  // Etanol / bioenergia
  [/implanta[cç][aã]o.*etanol|usina.*etanol|biodiesel|bioenergia|biocombust[íi]vel/i, 22],
  // Baterias / BESS
  [/baterias|BESS|armazenamento\s+de\s+energia/i, 22],
  // Papel e celulose
  [/celulose|papel\s+e\s+celulose|planta.*celulose/i, 20],
  // Saneamento
  [/saneamento|esta[cç][aã]o\s+de\s+tratamento|ETE|ETA/i, 18],
  // Alimentos com linha industrial automatizada
  [/linha\s+de\s+produ[cç][aã]o|linha\s+autom[aá]tica|planta.*alimentos|f[aá]brica.*alimentos/i, 15],
];

// ---------------------------------------------------------------------------
// Setores BNDES de alta relevância industrial
// ---------------------------------------------------------------------------

const HIGH_VALUE_SECTORS = /ENERGIA|INFRAESTRUTURA|MINERAC|METALURGI|SIDERURGI|QUIMICA|PETROQUIMICA/i;
const MEDIUM_VALUE_SECTORS = /INDUSTRIA|LOGISTICA|TRANSPOR|AGROPEC|ALIMENTOS|BEBIDAS/i;

// ---------------------------------------------------------------------------
// scoreOpportunity — calcula score 0-100 e tier A/B/C/D
// ---------------------------------------------------------------------------

export function scoreOpportunity(doc: SourceDocument): {
  opportunityScore: number;
  relevanceTier: RelevanceTier;
} {
  const text = (doc.title + ' ' + JSON.stringify(doc.rawPayload)).normalize('NFD');
  const p = doc.rawPayload as Record<string, unknown>;

  // --- Descarte imediato por modalidade não reembolsável
  const modalidade = String(p['modalidade_de_apoio'] ?? '').toUpperCase();
  if (modalidade.includes('NÃO REEMBOLSÁVEL') || modalidade.includes('NAO REEMBOLSAVEL')) {
    return { opportunityScore: 5, relevanceTier: 'D' };
  }

  // --- Descarte por padrões de baixo valor comercial
  if (DISCARD_PATTERNS.some((rx) => rx.test(text))) {
    return { opportunityScore: 10, relevanceTier: 'D' };
  }

  const valor = Number(p['valorNumerico'] ?? 0);
  const setor = String(p['setor'] ?? p['setor_bndes'] ?? '').toUpperCase();
  const isPrioritySector = HIGH_VALUE_SECTORS.test(setor);
  const isMediumSector = MEDIUM_VALUE_SECTORS.test(setor);

  // --- Descarte por valor muito pequeno fora de setor relevante
  if (valor < 1_000_000 && !isPrioritySector && !isMediumSector) {
    return { opportunityScore: 12, relevanceTier: 'D' };
  }

  // --- Score base por valor contratado
  let score = 0;
  if (valor >= 500_000_000) score += 40;
  else if (valor >= 100_000_000) score += 30;
  else if (valor >= 50_000_000) score += 22;
  else if (valor >= 10_000_000) score += 14;
  else if (valor >= 1_000_000) score += 7;

  // --- Boost por palavras-chave prioritárias (acumula)
  for (const [pattern, boost] of PRIORITY_PATTERNS) {
    if (pattern.test(text)) {
      score += boost;
      break; // só o maior match por documento para não inflar demais
    }
  }

  // --- Boost por setor
  if (isPrioritySector) score += 12;
  else if (isMediumSector) score += 6;

  // --- Penalidade por natureza pública (menor urgência de compra privada)
  const natureza = String(p['natureza_do_cliente'] ?? '').toUpperCase();
  if (/ADMIN.*P[ÚU]BLICA|ADMINISTRA.*PUBLICA|GOVERNO|MUNICIPIO|ESTADO/.test(natureza)) {
    score -= 18;
  }

  // --- Penalidade por P&D sem implantação física (não descartados acima)
  const instrumento = String(p['instrumento_financeiro'] ?? p['produto'] ?? '').toUpperCase();
  if (/INOVACAO|INOVA[CÇ]|P&D|PESQUISA|FUNDO\s+SOCIO/.test(instrumento)) {
    score -= 15;
  }

  score = Math.max(0, Math.min(100, score));

  const tier: RelevanceTier =
    score >= 65 ? 'A' : score >= 40 ? 'B' : score >= 18 ? 'C' : 'D';

  return { opportunityScore: score, relevanceTier: tier };
}

// ---------------------------------------------------------------------------
// adjustConfidence — modula confidence base pelo opportunityScore
// ---------------------------------------------------------------------------

/**
 * Ajusta o confidence base (derivado do EVENT_TYPE_WEIGHT) pelo opportunityScore.
 * Range: ±0.20 sobre o base, limitado a [0.10, 0.95].
 */
export function adjustConfidence(baseConfidence: number, opportunityScore: number): number {
  const delta = (opportunityScore - 50) / 250; // -0.20 a +0.20
  return Math.max(0.10, Math.min(0.95, baseConfidence + delta));
}
