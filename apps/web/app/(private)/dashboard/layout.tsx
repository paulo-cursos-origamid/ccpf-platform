/**
 * Responsabilidade deste módulo: mantém a implementação deste módulo.
 */
import type { ReactNode } from "react";

/** Componente React `DashboardLayout` que renderiza a interface responsável por esta parte da tela. */
export default function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <>{children}</>;
}