import { runPipeline } from './pipeline';

runPipeline().catch((err: unknown) => {
  console.error('\n✗ Erro no pipeline:', err);
  process.exit(1);
});
