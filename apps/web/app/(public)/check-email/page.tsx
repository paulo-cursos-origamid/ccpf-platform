/**
 * Responsabilidade deste módulo: mantém a implementação deste módulo.
 */
"use client";

import { useSearchParams } from "next/navigation";

import {
  AuthLayout,
  BrandSection,
  CheckEmail,
  LoginCard,
} from "@/modules/identity/components";

/** Componente React `CheckEmailPage` que renderiza a interface responsável por esta parte da tela. */
export default function CheckEmailPage() {
  const searchParams = useSearchParams();

  const token = searchParams.get("token") ?? "";

  return (
    <AuthLayout>
      <BrandSection />

      <LoginCard>
        <CheckEmail token={token} />
      </LoginCard>
    </AuthLayout>
  );
}