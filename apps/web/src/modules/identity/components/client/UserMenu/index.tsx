/**
 * Responsabilidade deste módulo: organiza o componente e a interface desta área.
 */
"use client";

import { useLogout } from "@/modules/identity/hooks/client";

/** Componente React `UserMenu` que renderiza a interface responsável por esta parte da tela. */
export function UserMenu() {
  const { logout } = useLogout();

  return (
    <button onClick={logout}>
      Sair
    </button>
  );
}