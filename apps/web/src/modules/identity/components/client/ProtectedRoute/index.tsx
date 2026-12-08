/**
 * Responsabilidade deste módulo: organiza o componente e a interface desta área.
 */
"use client";

import type { ReactNode } from "react";

/** Define o contrato de dados usado por `ProtectedRouteProps`. */
interface ProtectedRouteProps {
  children: ReactNode;
}

/** Componente React `ProtectedRoute` que renderiza a interface responsável por esta parte da tela. */
export function ProtectedRoute({
  children,
}: ProtectedRouteProps) {
  return <>{children}</>;
}