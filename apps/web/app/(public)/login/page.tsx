/**
 * Responsabilidade deste módulo: mantém a implementação deste módulo.
 */
import {
  AuthLayout,
  BrandSection,
  LoginCard,
  LoginForm,
} from "@/modules/identity/components";

/** Componente React `LoginPage` que renderiza a interface responsável por esta parte da tela. */
export default function LoginPage() {
  return (
    <AuthLayout>
      <BrandSection />

      <LoginCard>
        <LoginForm />
      </LoginCard>
    </AuthLayout>
  );
}
