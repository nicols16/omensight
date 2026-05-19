import type { HumanFeedback } from './schemas';

/**
 * Retorna um HumanFeedback vazio com status 'pending'.
 * Use sempre que criar um novo registro para garantir defaults consistentes.
 */
export function emptyHumanFeedback(): HumanFeedback {
  return { status: 'pending' };
}
