/**
 * Responsabilidade deste módulo: organiza o componente e a interface desta área.
 */
import { useCurrentUser } from "@/modules/identity/hooks/shared";


/** Componente React `UserAvatar` que renderiza a interface responsável por esta parte da tela. */
export function UserAvatar() {
  const user = useCurrentUser();

  return <span>{user?.name}</span>;
}