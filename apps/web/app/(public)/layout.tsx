/**
 * Responsabilidade deste módulo: mantém a implementação deste módulo.
 */
import type { Metadata } from "next";

/** Implementa o comportamento exportado `metadata` neste módulo. */
export const metadata: Metadata = {
  title: "CCPF — Centro de Controle Pessoal Financeiro",
  description:
    "Organize suas finanças, contas, transações e espaços em um só lugar.",
};

/** Define o contrato de dados usado por `PublicLayoutProps`. */
interface PublicLayoutProps {
  children: React.ReactNode;
}

/** Componente React `PublicLayout` que renderiza a interface responsável por esta parte da tela. */
export default function PublicLayout({
  children,
}: PublicLayoutProps) {
  return <>{children}</>;
}
