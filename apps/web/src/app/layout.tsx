import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Omensight',
  description: 'Inteligência comercial industrial para antecipar demanda por metais industriais',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
