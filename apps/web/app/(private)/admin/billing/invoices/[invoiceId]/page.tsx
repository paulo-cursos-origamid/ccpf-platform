/**
 * Responsabilidade deste módulo: mantém a implementação deste módulo.
 */
import { AdminInvoiceDetail } from "@/modules/billing/components";
import { PlatformPermissionAccessGuard } from "@/modules/identity/components/client/PlatformPermissionAccessGuard";
import { PLATFORM_PERMISSIONS } from "@/modules/identity/utils";

/** Define o contrato de dados usado por `AdminInvoiceDetailPageProps`. */
interface AdminInvoiceDetailPageProps {
  params: Promise<{
    invoiceId: string;
  }>;
}

/** Componente React `AdminInvoiceDetailPage` que renderiza a interface responsável por esta parte da tela. */
export default async function AdminInvoiceDetailPage({
  params,
}: AdminInvoiceDetailPageProps) {
  const { invoiceId } = await params;

  return (
    <PlatformPermissionAccessGuard
      permission={PLATFORM_PERMISSIONS.BILLING_MANAGE}
    >
      <AdminInvoiceDetail invoiceId={invoiceId} />
    </PlatformPermissionAccessGuard>
  );
}
