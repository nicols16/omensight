import type { SourceDocument } from '@omensight/core';

export type PromptName =
  | 'extract_entities'
  | 'classify_capex'
  | 'tag_metals'
  | 'summarize_period';

/**
 * Templates de prompt para cada tarefa de inferência.
 * Preparados para integração futura com OpenAI ou Anthropic.
 */
export const PROMPTS: Record<PromptName, (context: string) => string> = {
  extract_entities: (context) =>
    `Você é um analista de inteligência industrial brasileiro. Extraia as entidades do texto abaixo ` +
    `no formato JSON: empresas, projetos, ativos de infraestrutura e órgãos reguladores.\n\n` +
    `Texto:\n${context}\n\nRetorne apenas JSON válido.`,

  classify_capex: (context) =>
    `Classifique se o documento abaixo representa uma ativação de CAPEX industrial relevante ` +
    `para demanda de metais (cobre, alumínio, bronze, latão ou ligas). ` +
    `Responda com: {"isCapex": boolean, "confidence": 0-1, "justification": "..."}\n\n` +
    `Documento:\n${context}`,

  tag_metals: (context) =>
    `Identifique quais metais industriais (cobre, alumínio, bronze, latão, ligas metálicas) ` +
    `são demandados pelo projeto descrito abaixo. Justifique cada metal identificado.\n\n` +
    `Contexto:\n${context}\n\nRetorne JSON: {"metals": [...], "justifications": {...}}`,

  summarize_period: (context) =>
    `Escreva um resumo executivo em português de 2-3 parágrafos sobre os sinais econômicos ` +
    `do período descrito abaixo, focando em implicações para a demanda de metais industriais.\n\n` +
    `Sinais do período:\n${context}`,
};

export function buildContext(docs: SourceDocument[]): string {
  return docs
    .map(
      (d) =>
        `[${d.source.toUpperCase()}] ${d.title}\n` +
        `Publicado: ${d.publishedAt}\n` +
        `${JSON.stringify(d.rawPayload, null, 2)}`,
    )
    .join('\n\n---\n\n');
}
