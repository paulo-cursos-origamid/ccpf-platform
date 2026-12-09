/**
 * Página funcional do domínio Veículos.
 *
 * A implementação consome os serviços do domínio e os mecanismos financeiros
 * compartilhados do CCPF, sempre respeitando o Espaço ativo.
 */
import { VehiclesWorkspace } from "@/modules/vehicles";

export default function VehiclesPage() {
  return <VehiclesWorkspace />;
}
