import type { SourceDocument } from '@omensight/core';

export { PROMPTS, buildContext } from './prompts';
export type { PromptName } from './prompts';

/**
 * Resultado de uma inferência LLM.
 * No MVP (stub), retorna sempre vazio para que o worker use as regras do graph.
 */
export type InferenceResult = {
  entityOverrides: Record<string, unknown>[];
  metalTagOverrides: Record<string, string[]>;
  summaryOverride: string | null;
};

/**
 * Stub: chama o LLM se a variável de ambiente estiver configurada.
 * No MVP, retorna resultado vazio — o graph package usa heurísticas determinísticas.
 *
 * Para ativar:
 * 1. Configure OPENAI_API_KEY ou ANTHROPIC_API_KEY no .env
 * 2. Implemente a chamada HTTP aqui
 * 3. Retorne InferenceResult preenchido
 */
export async function inferFromDocuments(
  docs: SourceDocument[],
): Promise<InferenceResult> {
  const hasLLM =
    Boolean(process.env.OPENAI_API_KEY) || Boolean(process.env.ANTHROPIC_API_KEY);

  if (!hasLLM) {
    return { entityOverrides: [], metalTagOverrides: {}, summaryOverride: null };
  }

  // TODO: implementar chamada ao LLM com os prompts de src/prompts.ts
  console.log(`[inference] LLM configurado mas stub ainda ativo. Documentos: ${docs.length}`);
  return { entityOverrides: [], metalTagOverrides: {}, summaryOverride: null };
}
