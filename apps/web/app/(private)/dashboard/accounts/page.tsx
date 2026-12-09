/**
 * Responsabilidade deste módulo: mantém a implementação deste módulo.
 */
import { ListAccounts } from "@/modules/accounts/components/client/ListAccounts";

/** Componente React `AccountsPage` que renderiza a interface responsável por esta parte da tela. */
export default function AccountsPage() {
  return (
    <main>
      <ListAccounts />
    </main>
  );
}
