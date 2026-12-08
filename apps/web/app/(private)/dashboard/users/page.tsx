/**
 * Responsabilidade deste módulo: mantém a implementação deste módulo.
 */
import { ListUsers } from "@/modules/identity/components/client/ListUsers";
import { PlatformPermissionAccessGuard } from "@/modules/identity/components/client/PlatformPermissionAccessGuard";
import { PLATFORM_PERMISSIONS } from "@/modules/identity/utils";

/** Componente React `UsersPage` que renderiza a interface responsável por esta parte da tela. */
export default function UsersPage() {
  return (
    <PlatformPermissionAccessGuard permission={PLATFORM_PERMISSIONS.USERS_READ}>
      <main>
        <ListUsers />
      </main>
    </PlatformPermissionAccessGuard>
  );
}
