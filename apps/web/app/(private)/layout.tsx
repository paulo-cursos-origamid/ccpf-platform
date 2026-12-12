/**
 * Responsabilidade deste módulo: mantém a implementação deste módulo.
 */
"use client";
import { InstallAppButton } from "../../src/components/ui/layout/InstallAppButton/InstallAppButton";
import { TenantNameConfirmationGuard } from "@/modules/tenant/components/TenantNameConfirmationGuard";

import type { ReactNode } from "react";

import { AppLayout } from "@/components/layout/AppLayout";
import { AuthBoundary } from "@/modules/identity/components/client/AuthBoundary";
import { TenantProvider } from "@/modules/tenant/providers/TenantProvider";

/** Componente React `PrivateLayout` que renderiza a interface responsável por esta parte da tela. */
export default function PrivateLayout({ children }: { children: ReactNode }) {
  return (
    <AuthBoundary>
      <TenantProvider>
        <TenantNameConfirmationGuard>
        <AppLayout>{children}
        <InstallAppButton /></AppLayout>
      </TenantNameConfirmationGuard>
      </TenantProvider>
    </AuthBoundary>
  );
}
