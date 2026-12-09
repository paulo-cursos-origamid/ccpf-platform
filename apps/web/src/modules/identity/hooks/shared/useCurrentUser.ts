/**
 * Responsabilidade deste módulo: encapsula a lógica reutilizável de estado e integração desta área.
 */
import { useIdentityStore } from "../../stores/identity.store";


/** Hook React `useCurrentUser` que encapsula estado, efeitos ou consultas relacionadas à sua responsabilidade. */
export function useCurrentUser() {
  return useIdentityStore((state) => state.user);
}