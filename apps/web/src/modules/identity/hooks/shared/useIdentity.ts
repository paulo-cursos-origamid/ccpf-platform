/**
 * Responsabilidade deste módulo: encapsula a lógica reutilizável de estado e integração desta área.
 */
import { useIdentityStore } from "../../stores/identity.store";


/** Hook React `useIdentity` que encapsula estado, efeitos ou consultas relacionadas à sua responsabilidade. */
export function useIdentity() {
  const user = useIdentityStore((state) => state.user);

  const loading = useIdentityStore((state) => state.loading);

  const isAuthenticated = useIdentityStore(
    (state) => state.isAuthenticated,
  );

  return {
    user,
    loading,
    isAuthenticated,
  };
}