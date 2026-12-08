/**
 * Responsabilidade deste módulo: encapsula a lógica reutilizável de estado e integração desta área.
 */
import { useIdentity } from "../shared";


/** Hook React `useRequireAuth` que encapsula estado, efeitos ou consultas relacionadas à sua responsabilidade. */
export function useRequireAuth() {
  const identity = useIdentity();

  return identity;
}