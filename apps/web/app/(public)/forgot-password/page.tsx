/**
 * Responsabilidade deste módulo: mantém a implementação deste módulo.
 */
"use client";

import { useRouter } from "next/navigation";

import {
  AuthLayout,
  BrandSection,
  ForgotPasswordForm,
  LoginCard,
} from "@/modules/identity/components";

/** Componente React `ForgotPasswordPage` que renderiza a interface responsável por esta parte da tela. */
export default function ForgotPasswordPage() {
  const router = useRouter();

  return (
    <AuthLayout>
      <BrandSection />

      <LoginCard>
        <ForgotPasswordForm
          onSuccess={() => router.push("/check-email")}
        />
      </LoginCard>
    </AuthLayout>
  );
  }
