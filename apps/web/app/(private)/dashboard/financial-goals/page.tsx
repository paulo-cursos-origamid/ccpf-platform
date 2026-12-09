/**
 * Responsabilidade deste módulo: mantém a implementação deste módulo.
 */
import { ListFinancialGoals } from "@/modules/financial-goals/components/client/ListFinancialGoals";

/** Componente React `FinancialGoalsPage` que renderiza a interface responsável por esta parte da tela. */
export default function FinancialGoalsPage() {
  return (
    <main>
      <ListFinancialGoals />
    </main>
  );
}
