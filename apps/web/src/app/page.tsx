import { SOURCES, SOURCE_LABELS, SOURCE_DESCRIPTIONS, METALS, METAL_LABELS } from '@omensight/core';

const styles = {
  page: {
    maxWidth: '800px',
    margin: '0 auto',
    padding: '4rem 2rem',
  } as React.CSSProperties,
  badge: {
    display: 'inline-block',
    padding: '0.2em 0.7em',
    background: 'var(--accent-glow)',
    border: '1px solid var(--accent)',
    borderRadius: '999px',
    color: 'var(--accent)',
    fontSize: '0.75rem',
    letterSpacing: '0.1em',
    textTransform: 'uppercase' as const,
    marginBottom: '1.5rem',
  },
  h1: {
    fontSize: '2.5rem',
    fontWeight: 700,
    letterSpacing: '-0.03em',
    marginBottom: '1rem',
  },
  lead: {
    fontSize: '1.125rem',
    color: 'var(--text-muted)',
    marginBottom: '3rem',
    maxWidth: '560px',
  },
  section: {
    marginBottom: '2.5rem',
  },
  h2: {
    fontSize: '0.75rem',
    fontWeight: 600,
    letterSpacing: '0.1em',
    textTransform: 'uppercase' as const,
    color: 'var(--text-muted)',
    marginBottom: '1rem',
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
    gap: '0.75rem',
  },
  card: {
    background: 'var(--surface)',
    border: '1px solid var(--border)',
    borderRadius: '8px',
    padding: '1rem',
  },
  cardTitle: {
    fontWeight: 600,
    marginBottom: '0.25rem',
  },
  cardDesc: {
    fontSize: '0.8rem',
    color: 'var(--text-muted)',
  },
  codeBlock: {
    background: 'var(--surface)',
    border: '1px solid var(--border)',
    borderRadius: '8px',
    padding: '1.25rem',
    fontFamily: 'var(--font-mono)',
    fontSize: '0.875rem',
    marginBottom: '1rem',
  },
  footer: {
    borderTop: '1px solid var(--border)',
    paddingTop: '2rem',
    marginTop: '3rem',
    color: 'var(--text-muted)',
    fontSize: '0.875rem',
  },
};

export default function HomePage() {
  return (
    <main style={styles.page}>
      <div style={styles.badge}>MVP v0.1.0</div>

      <h1 style={styles.h1}>Omensight</h1>
      <p style={styles.lead}>
        Inteligência comercial industrial para antecipar demanda por metais industriais.
        Monitora sinais econômicos de ativação de CAPEX e gera relatórios analíticos
        para revisão humana.
      </p>

      {/* Fontes monitoradas */}
      <section style={styles.section}>
        <h2 style={styles.h2}>Fontes Monitoradas</h2>
        <div style={styles.grid}>
          {SOURCES.map((source) => (
            <div key={source} style={styles.card}>
              <div style={styles.cardTitle}>{SOURCE_LABELS[source]}</div>
              <div style={styles.cardDesc}>{SOURCE_DESCRIPTIONS[source]}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Metais rastreados */}
      <section style={styles.section}>
        <h2 style={styles.h2}>Metais Rastreados</h2>
        <div style={{ ...styles.grid, gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))' }}>
          {METALS.map((metal) => (
            <div key={metal} style={styles.card}>
              <div style={styles.cardTitle}>{METAL_LABELS[metal]}</div>
              <div style={styles.cardDesc}><code>{metal}</code></div>
            </div>
          ))}
        </div>
      </section>

      {/* Como rodar */}
      <section style={styles.section}>
        <h2 style={styles.h2}>Como Rodar o Pipeline</h2>
        <div style={styles.codeBlock}>
          <div style={{ color: 'var(--text-muted)', marginBottom: '0.5rem' }}># Instalar dependências</div>
          <div>pnpm install</div>
          <br />
          <div style={{ color: 'var(--text-muted)', marginBottom: '0.5rem' }}># Executar pipeline completo</div>
          <div>pnpm pipeline</div>
          <br />
          <div style={{ color: 'var(--text-muted)', marginBottom: '0.5rem' }}># Ver relatório gerado</div>
          <div>cat data/reports/omensight-*.md</div>
        </div>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
          Saídas em <code>data/raw/</code>, <code>data/processed/</code> e <code>data/reports/</code>.
          Consulte o <code>README.md</code> para instruções completas.
        </p>
      </section>

      <footer style={styles.footer}>
        <p>Dashboard em construção. MVP funcional via CLI: <code>pnpm pipeline</code>.</p>
      </footer>
    </main>
  );
}
