/**
 * Responsabilidade deste módulo: encapsula a lógica reutilizável de estado e integração desta área.
 */
import { useIdentityStore } from "../../stores/identity.store";


/** Hook React `useLogout` que encapsula estado, efeitos ou consultas relacionadas à sua responsabilidade. */
export function useLogout() {
  const logout = useIdentityStore((state) => state.logout);

  const loading = useIdentityStore((state) => state.loading);

  return {
    logout,
    loading,
  };
}