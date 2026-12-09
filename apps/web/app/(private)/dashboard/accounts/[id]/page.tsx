/**
 * Responsabilidade deste módulo: mantém a implementação deste módulo.
 */
import { AccountDetails } from "@/modules/accounts/components/client/AccountDetails";

/** Define o contrato de dados usado por `AccountDetailsPageProps`. */
interface AccountDetailsPageProps {
  params: Promise<{
    id: string;
  }>;
}

/** Componente React `AccountDetailsPage` que renderiza a interface responsável por esta parte da tela. */
export default async function AccountDetailsPage({
  params,
}: AccountDetailsPageProps) {
  const { id } = await params;

  return (
    <main>
      <AccountDetails accountId={id} />
    </main>
  );
}
