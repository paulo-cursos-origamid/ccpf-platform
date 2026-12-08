/**
 * Responsabilidade deste módulo: mantém a implementação deste módulo.
 */
import { AuthLayout } from "@/modules/identity/components";
import { RegisterForm } from "@/modules/identity/components/client/RegisterForm";


/** Componente React `RegisterPage` que renderiza a interface responsável por esta parte da tela. */
export default function RegisterPage() {
  return <AuthLayout><RegisterForm /></AuthLayout>;
}
