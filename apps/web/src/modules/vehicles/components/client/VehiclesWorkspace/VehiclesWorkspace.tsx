"use client";
import { FormActions } from "@/components/ui/forms";

/**
 * Tela funcional do domínio Veículos.
 *
 * Os dados são carregados pelos serviços do módulo e respeitam o Espaço ativo.
 * Operações financeiras são encaminhadas ao backend, que utiliza o ledger e
 * as contas centrais do CCPF em vez de manter saldos paralelos neste domínio.
 */
import { useMemo, useState, type FormEvent } from "react";
import { ArrowRight, ArrowUpRight, Car, Plus } from "@/components/icons";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  CurrencyInput,
  Field,
  Input,
  Select,
  Switch,
  Textarea,
} from "@/components/ui/forms";

import { useAccounts } from "@/modules/accounts/hooks";
import { useCategories } from "@/modules/categories/hooks";
import { useCreditCards } from "@/modules/credit-cards/hooks/client/useCreditCards";

import { useVehicles } from "../../../hooks";
import { vehiclesService } from "../../../services/vehicles.service";
import type {
  CreateVehicleInput,
  CreateVehicleOperationInput,
  Vehicle,
  VehicleFuelType,
  VehicleMaintenanceItem,
  VehicleMaintenancePart,
  VehicleMaintenancePlan,
  VehicleMaintenancePlanStatus,
  CreateVehicleMaintenancePlanInput,
  VehicleMaintenanceType,
  VehicleOperation,
  VehicleOperationType,
} from "../../../types";

import styles from "../VehiclesPreview/VehiclesPreview.module.scss";

type TabId = "overview" | "vehicles" | "operations" | "history" | "maintenance";
type FormMode = "vehicle" | "operation" | null;

type VehicleDetailSelection =
  | { kind: "operation"; operation: VehicleOperation }
  | {
      kind: "maintenance";
      operation: VehicleOperation;
      item: VehicleMaintenanceItem;
    }
  | {
      kind: "part";
      operation: VehicleOperation;
      item: VehicleMaintenanceItem;
      part: VehicleMaintenancePart;
    }
  | null;

const tabs: { id: TabId; label: string }[] = [
  { id: "overview", label: "Visão geral" },
  { id: "vehicles", label: "Gerenciamento" },
  { id: "operations", label: "Operações" },
  { id: "history", label: "Histórico" },
  { id: "maintenance", label: "Planejamento" },
];

const currency = (value: string | number | null | undefined) =>
  new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(Number(value ?? 0));

const dateLabel = (value: string) =>
  new Intl.DateTimeFormat("pt-BR", { dateStyle: "medium" }).format(
    new Date(value),
  );

/** Mantém quilômetros, litros e consumo legíveis sem perder a precisão útil. */
const numberLabel = (
  value: number | null | undefined,
  maximumFractionDigits = 1,
) =>
  value == null || !Number.isFinite(value)
    ? "—"
    : new Intl.NumberFormat("pt-BR", {
        minimumFractionDigits: maximumFractionDigits,
        maximumFractionDigits: maximumFractionDigits,
      }).format(value);

const localDateInput = () => {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
};

const operationLabels: Record<VehicleOperationType, string> = {
  FUELING: "Abastecimento",
  MAINTENANCE: "Manutenção",
  EXPENSE: "Despesa",
  OTHER: "Outra operação",
};

const financialLabels: Record<string, string> = {
  NOT_APPLICABLE: "Sem movimentação financeira",
  PENDING: "Pendente",
  PAID: "Pago",
  REVERSED: "Estornado",
};

const operationStatusLabels: Record<string, string> = {
  SCHEDULED: "Agendada",
  IN_PROGRESS: "Em andamento",
  COMPLETED: "Concluída",
  CANCELED: "Cancelada",
};

const maintenanceTypeLabels: Record<VehicleMaintenanceType, string> = {
  MECHANICAL: "Mecânica",
  ELECTRICAL: "Elétrica",
  TIRE_SHOP: "Borracharia",
  BODYWORK_PAINT: "Funilaria e pintura",
  OIL_CHANGE: "Troca de óleo",
  ALIGNMENT_BALANCING: "Alinhamento e balanceamento",
  BRAKES: "Freios",
  SUSPENSION: "Suspensão",
  ENGINE: "Motor",
  AIR_CONDITIONING: "Ar-condicionado",
  PREVENTIVE_INSPECTION: "Revisão preventiva",
  GLASS_ACCESSORIES: "Vidros e acessórios",
  CLEANING: "Limpeza",
  DOCUMENTATION: "Documentação",
  OTHER: "Outro",
};

const paymentMethodLabels: Record<string, string> = {
  CASH: "Dinheiro",
  PIX: "PIX",
  DEBIT_CARD: "Cartão de débito",
  CREDIT_CARD: "Cartão de crédito",
  BANK_TRANSFER: "Transferência bancária",
  BOLETO: "Boleto",
  OTHER: "Outro",
};

// Os rótulos mantêm os enums da API fora da interface apresentada ao usuário.
const fuelTypeLabels: Record<VehicleFuelType, string> = {
  GASOLINE: "Gasolina",
  ETHANOL: "Etanol",
  FLEX: "Flex",
  DIESEL: "Diesel",
  GNV: "GNV",
  ELECTRIC: "Elétrico",
  HYBRID: "Híbrido",
  OTHER: "Outro",
};

// Define os combustíveis que podem ser escolhidos em cada abastecimento.
const fuelOptionsByVehicle: Record<VehicleFuelType, VehicleFuelType[]> = {
  FLEX: ["GASOLINE", "ETHANOL"],
  GASOLINE: ["GASOLINE"],
  ETHANOL: ["ETHANOL"],
  DIESEL: ["DIESEL"],
  GNV: ["GNV"],
  ELECTRIC: ["ELECTRIC"],
  HYBRID: ["GASOLINE", "ETHANOL", "ELECTRIC"],
  OTHER: ["GASOLINE", "ETHANOL", "DIESEL", "GNV", "ELECTRIC", "OTHER"],
};

// Paleta alinhada às cores já utilizadas nos gráficos financeiros do CCPF.
const expenseChartColors = {
  fueling: "#047857",
  maintenance: "#fbb755",
  other: "#818cf8",
};

const fuelChartColors: Record<VehicleFuelType, string> = {
  GASOLINE: "#047857",
  ETHANOL: "#fbb755",
  FLEX: "#a78bfa",
  DIESEL: "#6366f1",
  GNV: "#38bdf8",
  ELECTRIC: "#14b8a6",
  HYBRID: "#a78bfa",
  OTHER: "#f97373",
};

function errorMessage(error: unknown) {
  if (error instanceof Error) return error.message;
  return "Não foi possível concluir a operação. Verifique os dados e tente novamente.";
}

/**
 * Aplica a máscara dos padrões brasileiros antigo e Mercosul durante a digitação.
 * A pontuação é removida no envio para manter o formato esperado pela API.
 */
function formatVehiclePlate(value: string): string {
  const normalized = value
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 7);
  const isMercosul = /^[A-Z]{3}[0-9][A-Z]/.test(normalized);

  if (isMercosul || normalized.length <= 3) return normalized;
  return `${normalized.slice(0, 3)}-${normalized.slice(3)}`;
}

/** Aceita números decimais digitados com vírgula ou ponto. */
function parseLocalizedNumber(
  value: FormDataEntryValue | string | null,
): number {
  const normalized = String(value ?? "")
    .trim()
    .replace(",", ".");
  if (!normalized) return 0;
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : 0;
}

/** Limita casas decimais nos valores calculados automaticamente. */
function formatCalculatedNumber(value: number, decimals: number): string {
  return Number(value.toFixed(decimals)).toString().replace(".", ",");
}

function VehicleForm({
  vehicle,
  saving,
  onCancel,
  onSave,
}: {
  vehicle: Vehicle | null;
  saving: boolean;
  onCancel: () => void;
  onSave: (data: CreateVehicleInput) => Promise<void>;
}) {
  const [plate, setPlate] = useState(formatVehiclePlate(vehicle?.plate ?? ""));
  const [acquisitionValue, setAcquisitionValue] = useState<number | null>(
    vehicle?.acquisitionValue ? Number(vehicle.acquisitionValue) : null,
  );

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);

    await onSave({
      name: String(data.get("name") ?? "").trim(),
      plate: String(data.get("plate") ?? "")
        .replace(/[^A-Z0-9]/gi, "")
        .toUpperCase(),
      brand: String(data.get("brand") ?? "").trim(),
      model: String(data.get("model") ?? "").trim(),
      version: String(data.get("version") ?? "").trim() || undefined,
      manufactureYear: Number(data.get("manufactureYear")) || undefined,
      modelYear: Number(data.get("modelYear")) || undefined,
      color: String(data.get("color") ?? "").trim() || undefined,
      type: String(data.get("type") || "CAR") as CreateVehicleInput["type"],
      fuelType: String(
        data.get("fuelType") || "FLEX",
      ) as CreateVehicleInput["fuelType"],
      transmission: String(
        data.get("transmission") || "",
      ) as CreateVehicleInput["transmission"],
      currentOdometer: Number(data.get("currentOdometer")) || 0,
      tankCapacity:
        String(data.get("tankCapacity") ?? "").trim() === ""
          ? null
          : Number(data.get("tankCapacity")),
      acquisitionValue: acquisitionValue ?? undefined,
      acquisitionDate: String(data.get("acquisitionDate") ?? "") || undefined,
      responsible: String(data.get("responsible") ?? "").trim() || undefined,
      notes: String(data.get("notes") ?? "").trim() || undefined,
    });
  }

  return (
    <section className={styles.formPanel}>
      <div className={styles.panelHeader}>
        <div>
          <h2 id="vehicle-form-title">
            {vehicle ? "Editar veículo" : "Cadastrar veículo"}
          </h2>
          <p>Os dados serão vinculados ao Espaço atualmente selecionado.</p>
        </div>
        <button type="button" className={styles.formClose} onClick={onCancel}>
          Fechar
        </button>
      </div>

      <form className={styles.dataForm} onSubmit={submit}>
        <label>
          Nome de identificação
          <input
            name="name"
            required
            defaultValue={vehicle?.name ?? ""}
            placeholder="Ex.: Carro da família"
          />
        </label>
        <label>
          Placa
          <input
            name="plate"
            required
            value={plate}
            onChange={(event) =>
              setPlate(formatVehiclePlate(event.target.value))
            }
            placeholder="ABC1D23 ou ABC-1234"
            maxLength={8}
            autoCapitalize="characters"
          />
        </label>
        <label>
          Marca
          <input name="brand" required defaultValue={vehicle?.brand ?? ""} />
        </label>
        <label>
          Modelo
          <input name="model" required defaultValue={vehicle?.model ?? ""} />
        </label>
        <label>
          Versão
          <input name="version" defaultValue={vehicle?.version ?? ""} />
        </label>
        <label>
          Ano de fabricação
          <input
            name="manufactureYear"
            type="number"
            min="1900"
            max="2100"
            defaultValue={vehicle?.manufactureYear ?? ""}
          />
        </label>
        <label>
          Ano do modelo
          <input
            name="modelYear"
            type="number"
            min="1900"
            max="2100"
            defaultValue={vehicle?.modelYear ?? ""}
          />
        </label>
        <label>
          Cor
          <input name="color" defaultValue={vehicle?.color ?? ""} />
        </label>
        <label>
          Tipo
          <Select name="type" defaultValue={vehicle?.type ?? "CAR"}>
            <option value="CAR">Carro</option>
            <option value="MOTORCYCLE">Motocicleta</option>
            <option value="UTILITY">Utilitário</option>
            <option value="TRUCK">Caminhão</option>
            <option value="BUS">Ônibus</option>
            <option value="OTHER">Outro</option>
          </Select>
        </label>
        <label>
          Combustível
          <Select name="fuelType" defaultValue={vehicle?.fuelType ?? "FLEX"}>
            <option value="FLEX">Flex</option>
            <option value="GASOLINE">Gasolina</option>
            <option value="ETHANOL">Etanol</option>
            <option value="DIESEL">Diesel</option>
            <option value="GNV">GNV</option>
            <option value="ELECTRIC">Elétrico</option>
            <option value="HYBRID">Híbrido</option>
            <option value="OTHER">Outro</option>
          </Select>
        </label>
        <label>
          Transmissão
          <Select
            name="transmission"
            defaultValue={vehicle?.transmission ?? ""}
          >
            <option value="">Não informado</option>
            <option value="MANUAL">Manual</option>
            <option value="AUTOMATIC">Automática</option>
            <option value="CVT">CVT</option>
            <option value="SEMI_AUTOMATIC">Semiautomática</option>
            <option value="OTHER">Outra</option>
          </Select>
        </label>
        <label>
          Quilometragem atual
          <input
            name="currentOdometer"
            type="number"
            min="0"
            defaultValue={vehicle?.currentOdometer ?? 0}
          />
        </label>
        <label>
          Capacidade do tanque (litros)
          <input
            name="tankCapacity"
            type="number"
            min="1"
            max="5000"
            step="0.01"
            defaultValue={vehicle?.tankCapacity ?? ""}
            placeholder="Ex.: 55,5"
          />
          <small>Opcional. Informe a capacidade nominal do tanque.</small>
        </label>
        <Field
          label="Valor de aquisição (R$)"
          htmlFor="vehicle-acquisition-value"
        >
          <CurrencyInput
            id="vehicle-acquisition-value"
            name="acquisitionValue"
            value={acquisitionValue}
            onChange={setAcquisitionValue}
            currency="BRL"
            placeholder="R$ 0,00"
          />
        </Field>
        <label>
          Data de aquisição
          <input
            name="acquisitionDate"
            type="date"
            defaultValue={vehicle?.acquisitionDate?.slice(0, 10) ?? ""}
          />
        </label>
        <label>
          Responsável
          <input name="responsible" defaultValue={vehicle?.responsible ?? ""} />
        </label>
        <label className={styles.formWide}>
          Observações
          <textarea name="notes" rows={3} defaultValue={vehicle?.notes ?? ""} />
        </label>
        <FormActions className={styles.formActions}>
          <button
            type="button"
            className={styles.secondaryButton}
            onClick={onCancel}
          >
            Cancelar
          </button>
          <button
            type="submit"
            className={styles.primaryButton}
            disabled={saving}
          >
            {saving ? "Salvando..." : "Salvar veículo"}
          </button>
        </FormActions>
      </form>
    </section>
  );
}

/**
 * Estado local de edição de uma peça.
 * Campos numéricos em texto evitam conversões durante a digitação.
 */
type MaintenancePartForm = {
  name: string;
  manufacturer: string;
  partNumber: string;
  supplier: string;
  quantity: string;
  unitCost: number | null;
  warrantyUntil: string;
  warrantyUntilOdometer: string;
  warrantyTerms: string;
  notes: string;
};

/** Estado local de um serviço e das peças associadas a ele. */
type MaintenanceItemForm = {
  id: string;
  maintenanceType: VehicleMaintenanceType;
  title: string;
  description: string;
  laborCost: number | null;
  nextMaintenanceDate: string;
  nextMaintenanceOdometer: string;
  laborWarrantyUntil: string;
  laborWarrantyUntilOdometer: string;
  laborWarrantyTerms: string;
  parts: MaintenancePartForm[];
};

function createMaintenanceItem(): MaintenanceItemForm {
  return {
    id: crypto.randomUUID(),
    maintenanceType: "MECHANICAL",
    title: "",
    description: "",
    laborCost: null,
    nextMaintenanceDate: "",
    nextMaintenanceOdometer: "",
    laborWarrantyUntil: "",
    laborWarrantyUntilOdometer: "",
    laborWarrantyTerms: "",
    parts: [],
  };
}

function createMaintenancePart(): MaintenancePartForm {
  return {
    name: "",
    manufacturer: "",
    partNumber: "",
    supplier: "",
    quantity: "1",
    unitCost: null,
    warrantyUntil: "",
    warrantyUntilOdometer: "",
    warrantyTerms: "",
    notes: "",
  };
}

function OperationForm({
  vehicles,
  maintenancePlans,
  accounts,
  categories,
  saving,
  onCancel,
  onSave,
}: {
  vehicles: Vehicle[];
  maintenancePlans: VehicleMaintenancePlan[];
  accounts: Array<{ id: string; name: string; archivedAt: string | null }>;
  categories: Array<{
    id: string;
    name: string;
    isVehicleCategory: boolean;
    domains?: Array<{ domain: string }>;
  }>;
  saving: boolean;
  onCancel: () => void;
  onSave: (data: CreateVehicleOperationInput) => Promise<void>;
}) {
  const [type, setType] = useState<VehicleOperationType>("FUELING");
  const [financialMode, setFinancialMode] = useState<
    "PAID" | "PENDING" | "NONE"
  >("PAID");
  const [selectedVehicleId, setSelectedVehicleId] = useState("");
  const [selectedMaintenancePlanId, setSelectedMaintenancePlanId] =
    useState("");
  // A criação de um novo planejamento exige confirmação explícita no formulário.
  const [createMaintenancePlan, setCreateMaintenancePlan] = useState(false);
  // Guarda somente os campos substituídos pelo plano para restaurá-los ao desvincular.
  const [maintenancePlanOriginalValues, setMaintenancePlanOriginalValues] =
    useState<Pick<
      MaintenanceItemForm,
      "maintenanceType" | "title" | "description"
    > | null>(null);
  const [fuelType, setFuelType] = useState<VehicleFuelType | "">("");

  const selectedVehicle =
    vehicles.find(
      (vehicle) => vehicle.id === selectedVehicleId && vehicle.active,
    ) ?? null;

  // O plano só pode ser utilizado no veículo ao qual pertence.
  const selectedMaintenancePlan =
    maintenancePlans.find(
      (plan) =>
        plan.id === selectedMaintenancePlanId &&
        plan.vehicleId === selectedVehicleId &&
        plan.active,
    ) ?? null;

  const availableFuelTypes = selectedVehicle
    ? fuelOptionsByVehicle[selectedVehicle.fuelType]
    : [];

  // Calcula o terceiro valor a partir dos outros dois, preservando o campo editado.
  const [liters, setLiters] = useState("");
  const [pricePerLiter, setPricePerLiter] = useState<number | null>(null);
  const [amount, setAmount] = useState<number | null>(null);
  const [maintenanceItems, setMaintenanceItems] = useState<
    MaintenanceItemForm[]
  >([]);

  // O total é sempre derivado dos serviços: mão de obra + quantidade x preço.
  // O arredondamento é feito em centavos para coincidir com o valor financeiro.
  const maintenanceTotal = Number(
    maintenanceItems
      .reduce((total, item) => {
        const labor = item.laborCost ?? 0;
        const parts = item.parts.reduce((sum, part) => {
          const quantity = Number(part.quantity.replace(",", ".")) || 0;
          return sum + quantity * (part.unitCost ?? 0);
        }, 0);

        return total + labor + parts;
      }, 0)
      .toFixed(2),
  );

  function updateMaintenanceItem(
    itemId: string,
    changes: Partial<MaintenanceItemForm>,
  ) {
    setMaintenanceItems((current) =>
      current.map((item) =>
        item.id === itemId ? { ...item, ...changes } : item,
      ),
    );
  }

  function handleMaintenancePlanChange(planId: string) {
    // Ao trocar o vínculo, exige uma nova decisão explícita sobre criar outro plano.
    setCreateMaintenancePlan(false);

    const plan = maintenancePlans.find(
      (item) =>
        item.id === planId &&
        item.vehicleId === selectedVehicleId &&
        item.active,
    );

    // Ao remover o vínculo, devolve apenas os campos que o plano substituiu.
    // Custos, peças, garantias e demais serviços permanecem intactos.
    if (!plan) {
      setSelectedMaintenancePlanId("");

      if (maintenancePlanOriginalValues) {
        setMaintenanceItems((current) =>
          current.length > 0
            ? [
                { ...current[0], ...maintenancePlanOriginalValues },
                ...current.slice(1),
              ]
            : current,
        );
        setMaintenancePlanOriginalValues(null);
      }
      return;
    }

    const firstItem = maintenanceItems[0] ?? createMaintenanceItem();
    const originalValues = maintenancePlanOriginalValues ?? {
      maintenanceType: firstItem.maintenanceType,
      title: firstItem.title,
      description: firstItem.description,
    };

    setMaintenancePlanOriginalValues(originalValues);
    setSelectedMaintenancePlanId(plan.id);

    // Trocar de plano reaplica seus dados sobre a mesma base original,
    // sem sobrescrever informações financeiras ou detalhes da execução.
    setMaintenanceItems((current) => {
      const currentFirstItem = current[0] ?? firstItem;
      const plannedItem: MaintenanceItemForm = {
        ...currentFirstItem,
        ...originalValues,
        maintenanceType: plan.maintenanceType ?? originalValues.maintenanceType,
        title: plan.title,
        description: plan.description ?? "",
      };

      return current.length > 0
        ? [plannedItem, ...current.slice(1)]
        : [plannedItem];
    });
  }

  function updateMaintenancePart(
    itemId: string,
    partIndex: number,
    changes: Partial<MaintenancePartForm>,
  ) {
    setMaintenanceItems((current) =>
      current.map((item) =>
        item.id === itemId
          ? {
              ...item,
              parts: item.parts.map((part, index) =>
                index === partIndex ? { ...part, ...changes } : part,
              ),
            }
          : item,
      ),
    );
  }

  function removeMaintenanceItem(itemId: string) {
    setMaintenanceItems((current) =>
      current.filter((item) => item.id !== itemId),
    );
  }

  // Mantém litros como entrada decimal e sincroniza os valores monetários numéricos.
  function handleLitersChange(value: string) {
    setLiters(value);
    const l = parseLocalizedNumber(value);
    const p = pricePerLiter ?? 0;
    const total = amount ?? 0;

    if (l > 0 && p > 0) setAmount(Number((l * p).toFixed(2)));
    else if (l > 0 && total > 0)
      setPricePerLiter(Number((total / l).toFixed(2)));
  }

  function handlePricePerLiterChange(value: number | null) {
    setPricePerLiter(value);
    const p = value ?? 0;
    const l = parseLocalizedNumber(liters);
    const total = amount ?? 0;

    if (p > 0 && l > 0) setAmount(Number((l * p).toFixed(2)));
    else if (p > 0 && total > 0)
      setLiters(formatCalculatedNumber(total / p, 3));
  }

  function handleAmountChange(value: number | null) {
    setAmount(value);
    const total = value ?? 0;
    const p = pricePerLiter ?? 0;
    const l = parseLocalizedNumber(liters);

    if (total > 0 && p > 0) setLiters(formatCalculatedNumber(total / p, 3));
    else if (total > 0 && l > 0)
      setPricePerLiter(Number((total / l).toFixed(2)));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    // Em manutenção, o total financeiro é derivado dos serviços detalhados.
    // Nas demais operações, permanece o valor informado no campo comum.
    const totalAmount = type === "MAINTENANCE" ? maintenanceTotal : amount;

    const hasFinancialValue =
      totalAmount !== undefined && totalAmount !== null && totalAmount > 0;

    const input: CreateVehicleOperationInput = {
      vehicleId: String(data.get("vehicleId")),
      type,
      title: String(data.get("title") ?? "").trim(),
      date: String(data.get("date")),
      status: "COMPLETED",
      odometer: Number(data.get("odometer")) || undefined,
      description: String(data.get("description") ?? "").trim() || undefined,
      amount: hasFinancialValue ? totalAmount : undefined,
    };

    if (type === "FUELING") {
      input.fuelType = fuelType || undefined;
      input.liters = parseLocalizedNumber(data.get("liters")) || undefined;
      input.pricePerLiter = pricePerLiter ?? undefined;
      input.fullTank = data.get("fullTank") === "on";
      input.station = String(data.get("station") ?? "").trim() || undefined;
    }

    if (type === "MAINTENANCE") {
      if (maintenanceItems.length === 0) {
        throw new Error("Adicione pelo menos um serviço de manutenção.");
      }

      if (maintenanceItems.some((item) => !item.title.trim())) {
        throw new Error("Preencha o nome de todos os serviços.");
      }

      if (
        maintenanceItems.some((item) =>
          item.parts.some((part) => !part.name.trim()),
        )
      ) {
        throw new Error("Preencha o nome de todas as peças adicionadas.");
      }

      input.workshop = String(data.get("workshop") ?? "").trim() || undefined;
      input.maintenancePlanId =
        String(data.get("maintenancePlanId") ?? "") || undefined;
      input.createMaintenancePlan =
        createMaintenancePlan && !input.maintenancePlanId;

      input.maintenanceItems = maintenanceItems.map((item) => ({
        maintenanceType: item.maintenanceType,
        title: item.title.trim(),
        description: item.description.trim() || undefined,
        laborCost: item.laborCost ?? undefined,
        nextMaintenanceDate: item.nextMaintenanceDate || undefined,
        nextMaintenanceOdometer:
          item.nextMaintenanceOdometer !== ""
            ? Number(item.nextMaintenanceOdometer)
            : undefined,
        laborWarrantyUntil: item.laborWarrantyUntil || undefined,
        laborWarrantyUntilOdometer:
          item.laborWarrantyUntilOdometer !== ""
            ? Number(item.laborWarrantyUntilOdometer)
            : undefined,
        laborWarrantyTerms: item.laborWarrantyTerms.trim() || undefined,
        parts: item.parts.map((part) => ({
          name: part.name.trim(),
          manufacturer: part.manufacturer.trim() || undefined,
          partNumber: part.partNumber.trim() || undefined,
          supplier: part.supplier.trim() || undefined,
          quantity: Number(part.quantity.replace(",", ".")) || 1,
          unitCost: part.unitCost ?? undefined,
          warrantyUntil: part.warrantyUntil || undefined,
          warrantyUntilOdometer:
            part.warrantyUntilOdometer !== ""
              ? Number(part.warrantyUntilOdometer)
              : undefined,
          warrantyTerms: part.warrantyTerms.trim() || undefined,
          notes: part.notes.trim() || undefined,
        })),
      }));
    }

    if (type === "EXPENSE") {
      input.expenseCategory = String(
        data.get("expenseCategory") || "OTHER",
      ) as CreateVehicleOperationInput["expenseCategory"];
    }

    if (hasFinancialValue && financialMode === "PAID") {
      input.categoryId = String(data.get("categoryId"));

      if (type === "MAINTENANCE") {
        const accountPart = Number((accountAmount ?? 0).toFixed(2));
        const cardPart = Number((maintenanceTotal - accountPart).toFixed(2));

        if (
          !Number.isFinite(accountPart) ||
          accountPart < 0 ||
          accountPart > maintenanceTotal
        ) {
          throw new Error(
            "A entrada pela conta deve estar entre zero e o total da manutenção.",
          );
        }

        // Enviar as duas parcelas ativa a validação de pagamento dividido no backend.
        input.accountAmount = accountPart;
        input.creditCardAmount = cardPart;

        if (accountPart > 0) {
          const accountId = String(data.get("accountId") ?? "");
          const selectedAccountMethod = String(
            data.get("accountPaymentMethod") ?? "",
          ) as NonNullable<CreateVehicleOperationInput["paymentMethod"]>;

          if (!accountId) {
            throw new Error("Selecione a conta de saída da entrada.");
          }

          if (
            !selectedAccountMethod ||
            selectedAccountMethod === "CREDIT_CARD"
          ) {
            throw new Error("Selecione uma forma válida para a entrada.");
          }

          input.accountId = accountId;
          input.paymentMethod = selectedAccountMethod;
        }

        if (cardPart > 0) {
          const creditCardId = String(data.get("creditCardId") ?? "");
          const installmentCount = Number(data.get("installmentCount") || 1);

          if (!creditCardId) {
            throw new Error("Selecione o cartão para parcelar o saldo.");
          }

          if (
            !Number.isInteger(installmentCount) ||
            installmentCount < 1 ||
            installmentCount > 48
          ) {
            throw new Error("Informe uma quantidade de parcelas entre 1 e 48.");
          }

          input.creditCardId = creditCardId;
          input.installmentCount = installmentCount;
        }
      } else {
        // Fluxo original mantido para abastecimento e demais operações.
        const selectedPaymentMethod = String(
          data.get("paymentMethod"),
        ) as NonNullable<CreateVehicleOperationInput["paymentMethod"]>;

        input.paymentMethod = selectedPaymentMethod;

        if (selectedPaymentMethod === "CREDIT_CARD") {
          const creditCardId = String(data.get("creditCardId") ?? "");

          if (!creditCardId) {
            throw new Error("Selecione o cartão de crédito.");
          }

          input.creditCardId = creditCardId;
          input.installmentCount = Number(data.get("installmentCount") || 1);
        } else {
          input.accountId = String(data.get("accountId"));
        }
      }
    } else if (hasFinancialValue && financialMode === "PENDING") {
      input.dueDate = String(data.get("dueDate") || input.date);
      input.categoryId = String(data.get("categoryId"));
    }

    await onSave(input);
  }

  const [paymentMethod, setPaymentMethod] =
    useState<NonNullable<CreateVehicleOperationInput["paymentMethod"]>>("PIX");

  // A entrada sai de uma conta; o restante da manutenção é direcionado ao cartão.
  const [accountAmount, setAccountAmount] = useState<number | null>(0);
  const [accountPaymentMethod, setAccountPaymentMethod] =
    useState<NonNullable<CreateVehicleOperationInput["paymentMethod"]>>("CASH");

  const { cards: creditCards } = useCreditCards();
  const activeCreditCards = creditCards.filter(
    (card) => card.status === "ACTIVE",
  );

  const activeAccounts = accounts.filter((account) => !account.archivedAt);

  // O saldo no cartão é sempre derivado do total detalhado menos a entrada.
  const maintenanceCreditCardAmount = Math.max(
    0,
    Number((maintenanceTotal - (accountAmount ?? 0)).toFixed(2)),
  );

  return (
    <section className={styles.formPanel}>
      <div className={styles.panelHeader}>
        <div>
          <h2>Registrar operação</h2>
          <p>O lançamento financeiro será integrado ao CCPF.</p>
        </div>
        <button type="button" className={styles.formClose} onClick={onCancel}>
          Fechar
        </button>
      </div>

      <form className={styles.dataForm} onSubmit={submit}>
        <div className={styles.formSectionHeading}>
          <span>01</span>
          <div>
            <h3>Identificação da operação</h3>
            <p>Selecione o veículo e informe os dados básicos do registro.</p>
          </div>
        </div>
        <label>
          Veículo
          <Select
            name="vehicleId"
            required
            value={selectedVehicleId}
            onChange={(event) => {
              const nextVehicleId = event.target.value;
              setSelectedVehicleId(nextVehicleId);
              setFuelType("");

              // Um plano pertence a um único veículo; a troca remove o vínculo
              // e restaura os campos do serviço antes de continuar o cadastro.
              setSelectedMaintenancePlanId("");
              if (maintenancePlanOriginalValues) {
                setMaintenanceItems((current) =>
                  current.length > 0
                    ? [
                        { ...current[0], ...maintenancePlanOriginalValues },
                        ...current.slice(1),
                      ]
                    : current,
                );
                setMaintenancePlanOriginalValues(null);
              }
            }}
          >
            <option value="" disabled>
              Selecione
            </option>
            {vehicles
              .filter((vehicle) => vehicle.active)
              .map((vehicle) => (
                <option key={vehicle.id} value={vehicle.id}>
                  {vehicle.name} · {vehicle.plate}
                </option>
              ))}
          </Select>
        </label>
        <label>
          Tipo de operação
          <Select
            value={type}
            onChange={(event) =>
              setType(event.target.value as VehicleOperationType)
            }
          >
            <option value="FUELING">Abastecimento</option>
            <option value="MAINTENANCE">Manutenção</option>
            <option value="EXPENSE">Despesa</option>
            <option value="OTHER">Outra</option>
          </Select>
        </label>
        <label className={styles.formWide}>
          Título
          <input
            name="title"
            required
            placeholder="Ex.: Abastecimento completo"
          />
        </label>
        <label>
          Data
          <input
            name="date"
            type="date"
            required
            defaultValue={localDateInput()}
          />
        </label>
        <label>
          Quilometragem
          <input name="odometer" type="number" min="0" />
        </label>

        <div className={styles.formSectionHeading}>
          <span>02</span>
          <div>
            <h3>Detalhamento da operação</h3>
            <p>
              {type === "FUELING"
                ? "Informe os dados do abastecimento."
                : type === "MAINTENANCE"
                  ? "Registre os serviços, peças e informações da manutenção."
                  : type === "EXPENSE"
                    ? "Informe os dados da despesa do veículo."
                    : "Descreva a operação realizada com o veículo."}
            </p>
          </div>
        </div>

        {type === "FUELING" ? (
          <>
            <label>
              Combustível utilizado
              <Select
                name="fuelType"
                required
                value={fuelType}
                disabled={!selectedVehicle}
                onChange={(event) =>
                  setFuelType(event.target.value as VehicleFuelType | "")
                }
              >
                <option value="" disabled>
                  {selectedVehicle
                    ? "Selecione o combustível"
                    : "Selecione primeiro o veículo"}
                </option>
                {availableFuelTypes.map((option) => (
                  <option key={option} value={option}>
                    {fuelTypeLabels[option]}
                  </option>
                ))}
              </Select>
            </label>
            <Field label="Litros" htmlFor="vehicle-operation-liters">
              <Input
                id="vehicle-operation-liters"
                name="liters"
                inputMode="decimal"
                placeholder="Ex.: 35,5"
                value={liters}
                onChange={(event) => handleLitersChange(event.target.value)}
              />
            </Field>
            <Field
              label="Preço por litro (R$)"
              htmlFor="vehicle-operation-price-per-liter"
            >
              <CurrencyInput
                id="vehicle-operation-price-per-liter"
                name="pricePerLiter"
                value={pricePerLiter}
                onChange={handlePricePerLiterChange}
                currency="BRL"
                placeholder="R$ 0,00"
              />
            </Field>
            <label>
              Posto
              <input name="station" />
            </label>
            <Switch
              name="fullTank"
              label="Tanque cheio"
              className={styles.fuelSwitch}
            />
          </>
        ) : null}

        {type === "MAINTENANCE" ? (
          <>
            <div className={styles.formSectionSubheading}>
              <h4>Planejamento e oficina</h4>
              <p>Vincule um plano existente ou registre os dados da oficina.</p>
            </div>
            <label className={styles.formWide}>
              Plano preventivo (opcional)
              <Select
                name="maintenancePlanId"
                value={selectedMaintenancePlan?.id ?? ""}
                onChange={(event) =>
                  handleMaintenancePlanChange(event.target.value)
                }
              >
                <option value="">Não vincular a um plano</option>
                {maintenancePlans
                  .filter(
                    (plan) =>
                      plan.vehicleId === selectedVehicleId && plan.active,
                  )
                  .map((plan) => (
                    <option key={plan.id} value={plan.id}>
                      {plan.title}
                    </option>
                  ))}
              </Select>
              <small>
                Ao registrar a manutenção concluída, o plano terá sua última
                execução atualizada.
              </small>
            </label>
            {!selectedMaintenancePlan ? (
              <Switch
                name="createMaintenancePlan"
                checked={createMaintenancePlan}
                onChange={(event) =>
                  setCreateMaintenancePlan(event.target.checked)
                }
                label="Criar planejamento preventivo com os dados desta manutenção"
                className={`${styles.formWide} ${styles.maintenancePlanSwitch}`}
              />
            ) : null}
            <label>
              Oficina
              <input name="workshop" placeholder="Nome da oficina" />
            </label>

            <div className={styles.formWide}>
              <div className={styles.panelHeader}>
                <div>
                  <h3>Serviços executados</h3>
                  <p>Cadastre cada serviço e as peças utilizadas.</p>
                </div>
                <button
                  type="button"
                  className={styles.secondaryButton}
                  onClick={() =>
                    setMaintenanceItems((current) => [
                      ...current,
                      createMaintenanceItem(),
                    ])
                  }
                >
                  <Plus size={16} /> Adicionar serviço
                </button>
              </div>

              {maintenanceItems.map((item, itemIndex) => (
                <section key={item.id} className={styles.maintenanceCard}>
                  <div className={styles.panelHeader}>
                    <strong>Serviço {itemIndex + 1}</strong>
                    <button
                      type="button"
                      className={styles.secondaryButton}
                      onClick={() => removeMaintenanceItem(item.id)}
                    >
                      Remover serviço
                    </button>
                  </div>

                  <Field label="Tipo de serviço">
                    {" "}
                    <Select
                      value={item.maintenanceType}
                      onChange={(event) =>
                        updateMaintenanceItem(item.id, {
                          maintenanceType: event.target
                            .value as VehicleMaintenanceType,
                        })
                      }
                    >
                      <option value="MECHANICAL">Mecânica</option>
                      <option value="ELECTRICAL">Elétrica</option>
                      <option value="TIRE_SHOP">Pneus</option>
                      <option value="BODYWORK_PAINT">
                        Funilaria e pintura
                      </option>
                      <option value="OIL_CHANGE">Troca de óleo</option>
                      <option value="ALIGNMENT_BALANCING">
                        Alinhamento e balanceamento
                      </option>
                      <option value="BRAKES">Freios</option>
                      <option value="SUSPENSION">Suspensão</option>
                      <option value="ENGINE">Motor</option>
                      <option value="AIR_CONDITIONING">Ar-condicionado</option>
                      <option value="PREVENTIVE_INSPECTION">
                        Revisão preventiva
                      </option>
                      <option value="GLASS_ACCESSORIES">
                        Vidros e acessórios
                      </option>
                      <option value="CLEANING">Limpeza</option>
                      <option value="DOCUMENTATION">Documentação</option>
                      <option value="OTHER">Outro</option>
                    </Select>
                  </Field>

                  <Field label="Nome do serviço">
                    {" "}
                    <Input
                      value={item.title}
                      onChange={(event) =>
                        updateMaintenanceItem(item.id, {
                          title: event.target.value,
                        })
                      }
                      placeholder="Ex.: Troca da correia dentada"
                      required
                    />
                  </Field>

                  <Field
                    label="Descrição do serviço"
                    className={styles.formWide}
                  >
                    {" "}
                    <Textarea
                      rows={2}
                      value={item.description}
                      onChange={(event) =>
                        updateMaintenanceItem(item.id, {
                          description: event.target.value,
                        })
                      }
                    />
                  </Field>

                  <Field label="Mão de obra (R$)">
                    <CurrencyInput
                      value={item.laborCost}
                      onChange={(value) =>
                        updateMaintenanceItem(item.id, { laborCost: value })
                      }
                      currency="BRL"
                      placeholder="R$ 0,00"
                    />
                  </Field>

                  {!selectedMaintenancePlan ? (
                    <>
                      <Field label="Próxima manutenção">
                        {" "}
                        <Input
                          type="date"
                          value={item.nextMaintenanceDate}
                          onChange={(event) =>
                            updateMaintenanceItem(item.id, {
                              nextMaintenanceDate: event.target.value,
                            })
                          }
                        />
                      </Field>

                      <Field label="Próxima manutenção (km)">
                        {" "}
                        <Input
                          type="number"
                          min="0"
                          value={item.nextMaintenanceOdometer}
                          onChange={(event) =>
                            updateMaintenanceItem(item.id, {
                              nextMaintenanceOdometer: event.target.value,
                            })
                          }
                        />
                      </Field>
                    </>
                  ) : null}

                  <Field label="Garantia da mão de obra até">
                    {" "}
                    <Input
                      type="date"
                      value={item.laborWarrantyUntil}
                      onChange={(event) =>
                        updateMaintenanceItem(item.id, {
                          laborWarrantyUntil: event.target.value,
                        })
                      }
                    />
                  </Field>

                  <Field label="Garantia da mão de obra (km)">
                    {" "}
                    <Input
                      type="number"
                      min="0"
                      value={item.laborWarrantyUntilOdometer}
                      onChange={(event) =>
                        updateMaintenanceItem(item.id, {
                          laborWarrantyUntilOdometer: event.target.value,
                        })
                      }
                    />
                  </Field>

                  <Field
                    label="Condições da garantia da mão de obra"
                    className={styles.formWide}
                  >
                    {" "}
                    <Textarea
                      rows={2}
                      value={item.laborWarrantyTerms}
                      onChange={(event) =>
                        updateMaintenanceItem(item.id, {
                          laborWarrantyTerms: event.target.value,
                        })
                      }
                    />
                  </Field>

                  <div className={styles.formWide}>
                    <div className={styles.panelHeader}>
                      <strong>Peças utilizadas</strong>
                      <button
                        type="button"
                        className={styles.secondaryButton}
                        onClick={() =>
                          updateMaintenanceItem(item.id, {
                            parts: [...item.parts, createMaintenancePart()],
                          })
                        }
                      >
                        <Plus size={15} /> Adicionar peça
                      </button>
                    </div>

                    {item.parts.map((part, partIndex) => (
                      <div
                        key={`${item.id}-part-${partIndex}`}
                        className={styles.maintenancePart}
                      >
                        <Field label="Nome da peça">
                          {" "}
                          <Input
                            value={part.name}
                            onChange={(event) =>
                              updateMaintenancePart(item.id, partIndex, {
                                name: event.target.value,
                              })
                            }
                            placeholder="Ex.: Filtro de óleo"
                          />
                        </Field>

                        <Field label="Fabricante">
                          {" "}
                          <Input
                            value={part.manufacturer}
                            onChange={(event) =>
                              updateMaintenancePart(item.id, partIndex, {
                                manufacturer: event.target.value,
                              })
                            }
                          />
                        </Field>

                        <Field label="Código da peça">
                          {" "}
                          <Input
                            value={part.partNumber}
                            onChange={(event) =>
                              updateMaintenancePart(item.id, partIndex, {
                                partNumber: event.target.value,
                              })
                            }
                          />
                        </Field>

                        <Field label="Fornecedor">
                          {" "}
                          <Input
                            value={part.supplier}
                            onChange={(event) =>
                              updateMaintenancePart(item.id, partIndex, {
                                supplier: event.target.value,
                              })
                            }
                          />
                        </Field>

                        <Field label="Quantidade">
                          {" "}
                          <Input
                            type="number"
                            min="0.001"
                            step="0.001"
                            value={part.quantity}
                            onChange={(event) =>
                              updateMaintenancePart(item.id, partIndex, {
                                quantity: event.target.value,
                              })
                            }
                          />
                        </Field>

                        <Field label="Valor unitário (R$)">
                          <CurrencyInput
                            value={part.unitCost}
                            onChange={(value) =>
                              updateMaintenancePart(item.id, partIndex, {
                                unitCost: value,
                              })
                            }
                            currency="BRL"
                            placeholder="R$ 0,00"
                          />
                        </Field>

                        <Field label="Garantia da peça até">
                          {" "}
                          <Input
                            type="date"
                            value={part.warrantyUntil}
                            onChange={(event) =>
                              updateMaintenancePart(item.id, partIndex, {
                                warrantyUntil: event.target.value,
                              })
                            }
                          />
                        </Field>

                        <Field label="Garantia da peça (km)">
                          {" "}
                          <Input
                            type="number"
                            min="0"
                            value={part.warrantyUntilOdometer}
                            onChange={(event) =>
                              updateMaintenancePart(item.id, partIndex, {
                                warrantyUntilOdometer: event.target.value,
                              })
                            }
                          />
                        </Field>

                        <Field
                          label="Condições da garantia"
                          className={styles.formWide}
                        >
                          {" "}
                          <Textarea
                            rows={2}
                            value={part.warrantyTerms}
                            onChange={(event) =>
                              updateMaintenancePart(item.id, partIndex, {
                                warrantyTerms: event.target.value,
                              })
                            }
                          />
                        </Field>

                        <Field label="Observações" className={styles.formWide}>
                          {" "}
                          <Textarea
                            rows={2}
                            value={part.notes}
                            onChange={(event) =>
                              updateMaintenancePart(item.id, partIndex, {
                                notes: event.target.value,
                              })
                            }
                          />
                        </Field>

                        <button
                          type="button"
                          className={styles.secondaryButton}
                          onClick={() =>
                            updateMaintenanceItem(item.id, {
                              parts: item.parts.filter(
                                (_, index) => index !== partIndex,
                              ),
                            })
                          }
                        >
                          Remover peça
                        </button>
                      </div>
                    ))}
                  </div>
                </section>
              ))}

              {maintenanceItems.length === 0 ? (
                <p>Adicione um serviço para começar o detalhamento.</p>
              ) : null}
            </div>
          </>
        ) : null}

        {type === "EXPENSE" ? (
          <label>
            Categoria da despesa
            <Select name="expenseCategory">
              <option value="IPVA">IPVA</option>
              <option value="LICENSING">Licenciamento</option>
              <option value="INSURANCE">Seguro</option>
              <option value="PARKING">Estacionamento</option>
              <option value="TOLL">Pedágio</option>
              <option value="WASHING">Lavagem</option>
              <option value="FINE">Multa</option>
              <option value="OTHER">Outra</option>
            </Select>
          </label>
        ) : null}

        <div className={styles.formSectionHeading}>
          <span>03</span>
          <div>
            <h3>Resumo e pagamento</h3>
            <p>
              Confira o valor da operação e defina como ela será registrada
              financeiramente.
            </p>
          </div>
        </div>
        <Field label="Valor total (R$)" htmlFor="vehicle-operation-amount">
          <CurrencyInput
            id="vehicle-operation-amount"
            name="amount"
            value={type === "MAINTENANCE" ? maintenanceTotal : amount}
            onChange={(value) => {
              if (type !== "MAINTENANCE") {
                handleAmountChange(value);
              }
            }}
            disabled={type === "MAINTENANCE"}
            currency="BRL"
            placeholder="R$ 0,00"
          />
        </Field>
        <label className={styles.formWide}>
          Descrição
          <textarea name="description" rows={2} />
        </label>

        <div className={styles.formWide}>
          <span className={styles.fieldHeading}>Situação financeira</span>
          <div className={styles.choiceRow}>
            <label>
              <input
                type="radio"
                checked={financialMode === "PAID"}
                onChange={() => setFinancialMode("PAID")}
              />{" "}
              Pago agora
            </label>
            <label>
              <input
                type="radio"
                checked={financialMode === "PENDING"}
                onChange={() => setFinancialMode("PENDING")}
              />{" "}
              Pendente
            </label>
            <label>
              <input
                type="radio"
                checked={financialMode === "NONE"}
                onChange={() => setFinancialMode("NONE")}
              />{" "}
              Sem lançamento
            </label>
          </div>
        </div>

        {financialMode !== "NONE" ? (
          <>
            <label>
              Categoria financeira
              <Select name="categoryId" required defaultValue="">
                <option value="" disabled>
                  Selecione a categoria
                </option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </Select>
            </label>
            {financialMode === "PAID" ? (
              type === "MAINTENANCE" ? (
                <>
                  <div className={styles.formWide}>
                    <span className={styles.fieldHeading}>
                      Pagamento da manutenção
                    </span>
                    <p>
                      Informe quanto será pago pela conta. O saldo restante será
                      lançado no cartão de crédito.
                    </p>
                  </div>

                  <label className={styles.formWide}>
                    Entrada pela conta
                    <CurrencyInput
                      value={accountAmount}
                      onChange={setAccountAmount}
                      currency="BRL"
                      placeholder="R$ 0,00"
                    />
                  </label>

                  {accountAmount !== null && accountAmount > 0 ? (
                    <>
                      <label>
                        Forma de pagamento da entrada
                        <Select
                          name="accountPaymentMethod"
                          required
                          value={accountPaymentMethod}
                          onChange={(event) =>
                            setAccountPaymentMethod(
                              event.target.value as NonNullable<
                                CreateVehicleOperationInput["paymentMethod"]
                              >,
                            )
                          }
                        >
                          <option value="CASH">Dinheiro</option>
                          <option value="PIX">PIX</option>
                          <option value="BANK_SLIP">Boleto</option>
                          <option value="DEBIT_CARD">Cartão de débito</option>
                        </Select>
                      </label>

                      <label>
                        Conta de saída
                        <Select name="accountId" required defaultValue="">
                          <option value="" disabled>
                            Selecione a conta
                          </option>
                          {activeAccounts.map((account) => (
                            <option key={account.id} value={account.id}>
                              {account.name}
                            </option>
                          ))}
                        </Select>
                      </label>
                    </>
                  ) : null}

                  {maintenanceCreditCardAmount > 0 ? (
                    <>
                      <label>
                        Cartão de crédito
                        <Select name="creditCardId" required defaultValue="">
                          <option value="" disabled>
                            Selecione o cartão
                          </option>
                          {activeCreditCards.map((card) => (
                            <option key={card.id} value={card.id}>
                              {card.name}
                              {card.lastFourDigits
                                ? ` ···· ${card.lastFourDigits}`
                                : ""}
                            </option>
                          ))}
                        </Select>
                      </label>

                      <label>
                        Quantidade de parcelas
                        <input
                          name="installmentCount"
                          type="number"
                          min={1}
                          max={48}
                          defaultValue={1}
                          required
                        />
                      </label>
                    </>
                  ) : null}

                  <div className={styles.formWide}>
                    <div className={styles.choiceRow}>
                      <span>
                        Total: <strong>{currency(maintenanceTotal)}</strong>
                      </span>
                      <span>
                        Pela conta:{" "}
                        <strong>{currency(accountAmount ?? 0)}</strong>
                      </span>
                      <span>
                        No cartão:{" "}
                        <strong>{currency(maintenanceCreditCardAmount)}</strong>
                      </span>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <label>
                    Forma de pagamento
                    <Select
                      name="paymentMethod"
                      required
                      value={paymentMethod}
                      onChange={(event) =>
                        setPaymentMethod(
                          event.target.value as NonNullable<
                            CreateVehicleOperationInput["paymentMethod"]
                          >,
                        )
                      }
                    >
                      <option value="PIX">PIX</option>
                      <option value="CASH">Dinheiro</option>
                      <option value="BANK_SLIP">Boleto</option>
                      <option value="DEBIT_CARD">Cartão de débito</option>
                      <option value="CREDIT_CARD">Cartão de crédito</option>
                    </Select>
                  </label>
                  {paymentMethod === "CREDIT_CARD" ? (
                    <>
                      <label>
                        Cartão de crédito
                        <Select name="creditCardId" required defaultValue="">
                          <option value="" disabled>
                            Selecione o cartão
                          </option>
                          {activeCreditCards.map((card) => (
                            <option key={card.id} value={card.id}>
                              {card.name}
                              {card.lastFourDigits
                                ? ` ···· ${card.lastFourDigits}`
                                : ""}
                            </option>
                          ))}
                        </Select>
                      </label>
                      <label>
                        Quantidade de parcelas
                        <input
                          name="installmentCount"
                          type="number"
                          min={1}
                          max={48}
                          defaultValue={1}
                          required
                        />
                      </label>
                    </>
                  ) : (
                    <label>
                      Conta de saída
                      <Select name="accountId" required>
                        <option value="" disabled>
                          Selecione a conta
                        </option>
                        {activeAccounts.map((account) => (
                          <option key={account.id} value={account.id}>
                            {account.name}
                          </option>
                        ))}
                      </Select>
                    </label>
                  )}
                </>
              )
            ) : (
              <label>
                Vencimento
                <input
                  name="dueDate"
                  type="date"
                  defaultValue={localDateInput()}
                />
              </label>
            )}
          </>
        ) : null}

        <FormActions className={styles.formActions}>
          <button
            type="button"
            className={styles.secondaryButton}
            onClick={onCancel}
          >
            Cancelar
          </button>
          <button
            type="submit"
            className={styles.primaryButton}
            disabled={
              saving ||
              vehicles.filter((vehicle) => vehicle.active).length === 0
            }
          >
            {saving ? "Registrando..." : "Registrar operação"}
          </button>
        </FormActions>
      </form>
    </section>
  );
}

function MaintenancePlansPanel({
  vehicles,
  plans,
  onRefresh,
  onNotice,
  onFailure,
}: {
  vehicles: Vehicle[];
  plans: VehicleMaintenancePlan[];
  onRefresh: () => Promise<void>;
  onNotice: (message: string) => void;
  onFailure: (message: string) => void;
}) {
  const [editing, setEditing] = useState<VehicleMaintenancePlan | null>(null);
  const [savingPlan, setSavingPlan] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const intervalKm = Number(data.get("intervalKm")) || undefined;
    const intervalMonths = Number(data.get("intervalMonths")) || undefined;

    if (!intervalKm && !intervalMonths) {
      onFailure("Informe um intervalo em quilômetros, meses ou ambos.");
      return;
    }

    const input: CreateVehicleMaintenancePlanInput = {
      vehicleId: editing?.vehicleId ?? String(data.get("vehicleId") ?? ""),
      title: String(data.get("title") ?? "").trim(),
      maintenanceType:
        (String(data.get("maintenanceType") ?? "") as VehicleMaintenanceType) ||
        undefined,
      description: String(data.get("description") ?? "").trim() || undefined,
      intervalKm,
      intervalMonths,
      lastPerformedAt: String(data.get("lastPerformedAt") ?? "") || undefined,
      lastPerformedOdometer:
        Number(data.get("lastPerformedOdometer")) || undefined,
    };

    if (!editing) {
      onFailure("Selecione um plano para editar.");
      return;
    }

    if (!input.vehicleId || !input.title) {
      onFailure("Informe o nome da manutenção.");
      return;
    }

    setSavingPlan(true);
    onFailure("");
    try {
      const { vehicleId: _vehicleId, ...update } = input;
      await vehiclesService.updateMaintenancePlan(editing.id, update);
      onNotice("Plano preventivo atualizado com sucesso.");
      setEditing(null);
      await onRefresh();
    } catch (error) {
      onFailure(errorMessage(error));
    } finally {
      setSavingPlan(false);
    }
  }

  async function archive(plan: VehicleMaintenancePlan) {
    if (!window.confirm(`Arquivar o plano "${plan.title}"?`)) return;
    onFailure("");
    try {
      await vehiclesService.archiveMaintenancePlan(plan.id);
      onNotice("Plano preventivo arquivado.");
      await onRefresh();
    } catch (error) {
      onFailure(errorMessage(error));
    }
  }

  const statusLabel: Record<VehicleMaintenancePlanStatus, string> = {
    ON_TRACK: "Em dia",
    UPCOMING: "Próximo do vencimento",
    OVERDUE: "Vencido",
  };

  // O backend é a fonte de verdade para os cálculos de vencimento.
  const activePlans = plans.filter((plan) => plan.active);
  const planMetrics = [
    {
      label: "Planos ativos",
      value: activePlans.length,
      description: "Manutenções monitoradas",
      icon: "P",
      iconClass: styles.maintenanceMetricIconTotal,
    },
    {
      label: "Em dia",
      value: activePlans.filter((plan) => plan.status === "ON_TRACK").length,
      description: "Dentro do intervalo previsto",
      icon: "✓",
      iconClass: styles.maintenanceMetricIconOnTrack,
    },
    {
      label: "Próximos do vencimento",
      value: activePlans.filter((plan) => plan.status === "UPCOMING").length,
      description: "Exigem atenção em breve",
      icon: "!",
      iconClass: styles.maintenanceMetricIconUpcoming,
    },
    {
      label: "Vencidos",
      value: activePlans.filter((plan) => plan.status === "OVERDUE").length,
      description: "Precisam de manutenção",
      icon: "×",
      iconClass: styles.maintenanceMetricIconOverdue,
    },
  ];

  return (
    <section className={styles.panel}>
      <div className={styles.panelHeader}>
        <div>
          <h2>Planejamento preventivo</h2>
          <p>Acompanhe os intervalos e a situação dos planos de manutenção.</p>
        </div>
        <span className={styles.countBadge}>
          {activePlans.length} planos ativos
        </span>
      </div>

      <div className={styles.maintenanceMetrics}>
        {planMetrics.map((metric) => (
          <article
            key={metric.label}
            className={`${styles.metricCard} ${styles.maintenanceMetricCard}`}
          >
            <span className={styles.metricLabel}>{metric.label}</span>
            <span className={`${styles.metricIcon} ${metric.iconClass}`}>
              {metric.icon}
            </span>
            <strong>{metric.value}</strong>
            <small>{metric.description}</small>
          </article>
        ))}
      </div>

      {editing ? (
        <div
          className={styles.vehicleDetailOverlay}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setEditing(null);
          }}
        >
          <section
            className={styles.vehicleDetailModal}
            role="dialog"
            aria-modal="true"
            aria-labelledby="maintenance-plan-form-title"
          >
            <header className={styles.vehicleDetailHeader}>
              <div>
                <span className={styles.vehicleDetailEyebrow}>
                  Planejamento preventivo
                </span>
                <h2 id="maintenance-plan-form-title">Editar plano</h2>
                <p>Atualize os intervalos e as informações da manutenção.</p>
              </div>
              <button
                type="button"
                className={styles.vehicleDetailClose}
                onClick={() => setEditing(null)}
                aria-label="Fechar edição"
              >
                ×
              </button>
            </header>

            <form
              key={editing.id}
              className={styles.dataForm}
              onSubmit={submit}
            >
              <label>
                Veículo
                <Select
                  name="vehicleId"
                  required
                  defaultValue={editing.vehicleId}
                  disabled
                >
                  <option value={editing.vehicleId}>
                    {vehicles.find(
                      (vehicle) => vehicle.id === editing.vehicleId,
                    )?.name ?? "Veículo"}
                  </option>
                </Select>
              </label>

              <label>
                Nome da manutenção
                <input
                  name="title"
                  required
                  defaultValue={editing.title}
                  placeholder="Ex.: Troca de óleo"
                />
              </label>

              <label>
                Tipo
                <Select
                  name="maintenanceType"
                  defaultValue={editing.maintenanceType ?? ""}
                >
                  <option value="">Não especificado</option>
                  {Object.entries(maintenanceTypeLabels).map(
                    ([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ),
                  )}
                </Select>
              </label>

              <label>
                Intervalo (quilômetros)
                <input
                  name="intervalKm"
                  type="number"
                  min="1"
                  step="1"
                  defaultValue={editing.intervalKm ?? ""}
                  placeholder="Ex.: 10000"
                />
              </label>

              <label>
                Intervalo (meses)
                <input
                  name="intervalMonths"
                  type="number"
                  min="1"
                  step="1"
                  defaultValue={editing.intervalMonths ?? ""}
                  placeholder="Ex.: 6"
                />
              </label>

              <label>
                Última execução
                <input
                  name="lastPerformedAt"
                  type="date"
                  defaultValue={
                    editing.lastPerformedAt
                      ? editing.lastPerformedAt.slice(0, 10)
                      : localDateInput()
                  }
                />
              </label>

              <label>
                Quilometragem da última execução
                <input
                  name="lastPerformedOdometer"
                  type="number"
                  min="0"
                  step="1"
                  defaultValue={editing.lastPerformedOdometer ?? ""}
                />
              </label>

              <label className={styles.formWide}>
                Observações
                <textarea
                  name="description"
                  rows={2}
                  defaultValue={editing.description ?? ""}
                  placeholder="Detalhes ou recomendações da manutenção"
                />
              </label>

              <FormActions>
                <button
                  type="button"
                  className={styles.secondaryButton}
                  onClick={() => setEditing(null)}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className={styles.primaryButton}
                  disabled={savingPlan}
                >
                  {savingPlan ? "Salvando..." : "Salvar alterações"}
                </button>
              </FormActions>
            </form>
          </section>
        </div>
      ) : null}

      <div className={styles.vehicleGrid}>
        {activePlans.map((plan) => {
          const vehicle = vehicles.find((item) => item.id === plan.vehicleId);
          return (
            <article
              key={plan.id}
              className={`${styles.vehicleCard} ${styles.maintenancePlanCard}`}
            >
              <div
                className={`${styles.panelHeader} ${styles.maintenancePlanHeader}`}
              >
                <div>
                  <h3>{plan.title}</h3>
                  <p>{vehicle?.name ?? "Veículo não encontrado"}</p>
                </div>
                <span
                  className={
                    plan.status === "ON_TRACK"
                      ? styles.statusActive
                      : plan.status === "OVERDUE"
                        ? styles.maintenanceStatusOverdue
                        : styles.statusWarning
                  }
                >
                  {statusLabel[plan.status]}
                </span>
              </div>

              <div className={styles.maintenancePlanDue}>
                {plan.remainingKm != null ? (
                  <span>
                    {plan.remainingKm > 0
                      ? `Faltam ${numberLabel(plan.remainingKm, 0)} km`
                      : "Limite de quilometragem atingido"}
                  </span>
                ) : null}
                {plan.daysRemaining != null ? (
                  <span>
                    {plan.daysRemaining > 0
                      ? `Faltam ${plan.daysRemaining} dias`
                      : plan.daysRemaining === 0
                        ? "Vence hoje"
                        : `${Math.abs(plan.daysRemaining)} dias de atraso`}
                  </span>
                ) : null}
              </div>

              <dl className={styles.maintenancePlanDetails}>
                <div>
                  <dt>Intervalo</dt>
                  <dd>
                    {plan.intervalKm
                      ? `${numberLabel(plan.intervalKm, 0)} km`
                      : ""}
                    {plan.intervalKm && plan.intervalMonths ? " ou " : ""}
                    {plan.intervalMonths ? `${plan.intervalMonths} meses` : ""}
                  </dd>
                </div>
                <div>
                  <dt>Próxima quilometragem</dt>
                  <dd>
                    {plan.nextDueOdometer != null
                      ? `${numberLabel(plan.nextDueOdometer, 0)} km`
                      : "—"}
                  </dd>
                </div>
                <div>
                  <dt>Próxima data</dt>
                  <dd>
                    {plan.nextDueDate ? dateLabel(plan.nextDueDate) : "—"}
                  </dd>
                </div>
                <div>
                  <dt>Última execução</dt>
                  <dd>
                    {dateLabel(plan.lastPerformedAt)} ·{" "}
                    {numberLabel(plan.lastPerformedOdometer, 0)} km
                  </dd>
                </div>
              </dl>

              <div
                className={`${styles.vehicleActions} ${styles.maintenancePlanActions}`}
              >
                <button
                  type="button"
                  className={styles.secondaryButton}
                  onClick={() => setEditing(plan)}
                >
                  Editar
                </button>
                <button
                  type="button"
                  className={styles.archiveButton}
                  onClick={() => archive(plan)}
                >
                  Arquivar
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {activePlans.length === 0 ? (
        <div className={styles.emptyState}>
          <p>Nenhum plano preventivo ativo para exibir.</p>
        </div>
      ) : null}
    </section>
  );
}

export function VehiclesWorkspace() {
  const [activeTab, setActiveTab] = useState<TabId>("overview");
  const [formMode, setFormMode] = useState<FormMode>(null);
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [failure, setFailure] = useState("");
  const [detailSelection, setDetailSelection] =
    useState<VehicleDetailSelection>(null);
  const [fuelingCorrectionOpen, setFuelingCorrectionOpen] = useState(false);
  const [fuelingCorrectionFullTank, setFuelingCorrectionFullTank] =
    useState(false);

  const {
    vehicles,
    dashboard,
    operations,
    maintenancePlans,
    refresh,
    loading,
    error,
    createVehicle,
    updateVehicle,
    archiveVehicle,
    createOperation,
    updateFueling,
  } = useVehicles();
  const { accounts } = useAccounts();
  const { categories } = useCategories("EXPENSE");

  const vehicleNames = useMemo(
    () => new Map(vehicles.map((vehicle) => [vehicle.id, vehicle.name])),
    [vehicles],
  );

  const expenseCategories = categories.filter(
    (category) =>
      category.isVehicleCategory ||
      category.domains?.some((domain) => domain.domain === "VEHICLES"),
  );

  // Fecha o detalhe e descarta qualquer edição não salva do abastecimento.
  function closeVehicleDetail() {
    setDetailSelection(null);
    setFuelingCorrectionOpen(false);
    setFuelingCorrectionFullTank(false);
  }

  async function saveFuelingCorrection() {
    const selection = detailSelection;

    if (
      selection?.kind !== "operation" ||
      selection.operation.type !== "FUELING"
    ) {
      return;
    }

    setSaving(true);
    setFailure("");

    try {
      const result = await updateFueling(selection.operation.id, {
        fullTank: fuelingCorrectionFullTank,
      });

      setDetailSelection({
        kind: "operation",
        operation: {
          ...selection.operation,
          fullTank: result.fullTank,
        },
      });
      setFuelingCorrectionOpen(false);
      setNotice("Abastecimento corrigido. Indicadores de consumo atualizados.");
    } catch (saveError) {
      setFailure(errorMessage(saveError));
    } finally {
      setSaving(false);
    }
  }

  async function saveVehicle(data: CreateVehicleInput) {
    setSaving(true);
    setFailure("");
    try {
      if (editingVehicle) {
        await updateVehicle(editingVehicle.id, data);
        setNotice("Veículo atualizado com sucesso.");
      } else {
        await createVehicle(data);
        setNotice("Veículo cadastrado com sucesso.");
      }
      setFormMode(null);
      setEditingVehicle(null);
    } catch (saveError) {
      setFailure(errorMessage(saveError));
    } finally {
      setSaving(false);
    }
  }

  async function saveOperation(data: CreateVehicleOperationInput) {
    setSaving(true);
    setFailure("");
    try {
      await createOperation(data);
      setNotice("Operação registrada com sucesso.");
      setFormMode(null);
    } catch (saveError) {
      setFailure(errorMessage(saveError));
    } finally {
      setSaving(false);
    }
  }

  async function handleArchive(vehicle: Vehicle) {
    if (
      !window.confirm(
        `Arquivar o veículo ${vehicle.name}? O histórico será preservado.`,
      )
    )
      return;
    setFailure("");
    try {
      await archiveVehicle(vehicle.id);
      setNotice("Veículo arquivado. O histórico foi preservado.");
    } catch (archiveError) {
      setFailure(errorMessage(archiveError));
    }
  }

  function openNewVehicle() {
    setEditingVehicle(null);
    setFormMode("vehicle");
    setNotice("");
    setFailure("");
  }

  function openEditVehicle(vehicle: Vehicle) {
    setEditingVehicle(vehicle);
    setFormMode("vehicle");
    setNotice("");
    setFailure("");
  }

  function openOperationForm() {
    setFormMode("operation");
    setNotice("");
    setFailure("");
  }

  const summary = dashboard?.summary;

  // Relaciona o consumo calculado pelo backend ao veículo correspondente.
  const fuelConsumptionByVehicle = new Map(
    (dashboard?.fuelConsumption ?? []).map((fuel) => [fuel.vehicleId, fuel]),
  );

  // Centraliza a validação da autonomia para impedir valores nulos, inválidos ou infinitos na interface.
  const getTheoreticalRangeLabel = (vehicleId: string): string => {
    const range =
      fuelConsumptionByVehicle.get(vehicleId)?.theoreticalFullTankRangeKm;

    return typeof range === "number" && Number.isFinite(range) && range > 0
      ? `${numberLabel(range, 0)} km`
      : "Aguardando histórico de consumo";
  };

  // Retorna todos os planejamentos ativos do veículo, priorizando os que exigem atenção.
  const getVehicleMaintenancePlans = (vehicleId: string) => {
    const statusPriority = {
      OVERDUE: 0,
      UPCOMING: 1,
      ON_TRACK: 2,
    } as const;

    return maintenancePlans
      .filter((plan) => plan.vehicleId === vehicleId && plan.active)
      .sort((a, b) => {
        const priorityDifference =
          statusPriority[a.status] - statusPriority[b.status];

        if (priorityDifference !== 0) return priorityDifference;

        if (a.nextDueDate && b.nextDueDate) {
          return (
            new Date(a.nextDueDate).getTime() -
            new Date(b.nextDueDate).getTime()
          );
        }

        if (a.nextDueDate) return -1;
        if (b.nextDueDate) return 1;

        if (a.nextDueOdometer != null && b.nextDueOdometer != null) {
          return a.nextDueOdometer - b.nextDueOdometer;
        }

        if (a.nextDueOdometer != null) return -1;
        if (b.nextDueOdometer != null) return 1;

        return 0;
      });
  };

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div className={styles.heading}>
          <div className={styles.titleLine}>
            <span className={styles.titleIcon}>
              <Car size={23} strokeWidth={1.8} aria-hidden="true" />
            </span>
            <div>
              <span className={styles.eyebrow}>DOMÍNIO · VEÍCULOS</span>
              <h1>Gestão de veículos</h1>
            </div>
          </div>
          <p>
            Acompanhe sua frota, controle despesas e mantenha tudo em movimento.
          </p>
        </div>
        <div className={styles.headerActions}>
          <button
            type="button"
            className={styles.secondaryButton}
            onClick={openOperationForm}
          >
            <Plus size={17} /> Nova operação
          </button>
          <button
            type="button"
            className={styles.primaryButton}
            onClick={openNewVehicle}
          >
            <Plus size={18} /> Novo veículo
          </button>
        </div>
      </header>

      {notice ? (
        <div className={styles.notice} role="status">
          {notice}
          <button type="button" onClick={() => setNotice("")}>
            Fechar
          </button>
        </div>
      ) : null}
      {failure ? (
        <div className={styles.errorNotice} role="alert">
          {failure}
        </div>
      ) : null}
      {error ? (
        <div className={styles.errorNotice} role="alert">
          Não foi possível carregar os dados dos veículos: {errorMessage(error)}
        </div>
      ) : null}

      {formMode === "vehicle" ? (
        <div
          className={styles.vehicleDetailOverlay}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setFormMode(null);
              setEditingVehicle(null);
            }
          }}
        >
          <section
            className={styles.vehicleDetailModal}
            role="dialog"
            aria-modal="true"
            aria-labelledby="vehicle-form-title"
          >
            <VehicleForm
              key={editingVehicle?.id ?? "new-vehicle"}
              vehicle={editingVehicle}
              saving={saving}
              onCancel={() => {
                setFormMode(null);
                setEditingVehicle(null);
              }}
              onSave={saveVehicle}
            />
          </section>
        </div>
      ) : null}

      {formMode === "operation" ? (
        <OperationForm
          vehicles={vehicles}
          maintenancePlans={maintenancePlans}
          accounts={accounts}
          categories={expenseCategories}
          saving={saving}
          onCancel={() => setFormMode(null)}
          onSave={saveOperation}
        />
      ) : null}

      <nav className={styles.tabs} aria-label="Seções de veículos">
        {tabs.map((tab) => (
          <button
            type="button"
            key={tab.id}
            className={activeTab === tab.id ? styles.activeTab : ""}
            aria-current={activeTab === tab.id ? "page" : undefined}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      {loading ? (
        <section className={styles.panel}>
          <p>Carregando informações do Espaço...</p>
        </section>
      ) : null}

      {!loading && activeTab === "maintenance" ? (
        <MaintenancePlansPanel
          vehicles={vehicles}
          plans={maintenancePlans}
          onRefresh={refresh}
          onNotice={setNotice}
          onFailure={setFailure}
        />
      ) : null}

      {!loading && activeTab === "overview" ? (
        <>
          <section className={styles.metrics} aria-label="Indicadores da frota">
            <article className={styles.metricCard}>
              <span className={styles.metricLabel}>Veículos ativos</span>
              <strong>{summary?.activeVehicles ?? 0}</strong>
              <small>{summary?.totalVehicles ?? 0} cadastrados</small>
              <span className={styles.metricIcon}>
                <Car size={19} />
              </span>
            </article>
            <article className={styles.metricCard}>
              <span className={styles.metricLabel}>Despesas pagas no mês</span>
              <strong>{currency(summary?.monthlyPaidTotal)}</strong>
              <small>Somente operações efetivamente pagas</small>
              <span className={styles.metricIcon}>R$</span>
            </article>
            <article className={styles.metricCard}>
              <span className={styles.metricLabel}>Abastecimentos no mês</span>
              <strong>{currency(summary?.monthlyFuelingTotal)}</strong>
              <small>
                {Number(summary?.monthlyFuelingLiters ?? 0).toLocaleString(
                  "pt-BR",
                )}{" "}
                litros registrados
              </small>
              <span className={styles.metricIcon}>⛽</span>
            </article>
            <article className={styles.metricCard}>
              <span className={styles.metricLabel}>Despesas pendentes</span>
              <strong>{currency(summary?.monthlyPendingAmount)}</strong>
              <small>
                {summary?.monthlyPaidOperationCount ?? 0} operações pagas no
                período
              </small>
              <span className={styles.metricIcon}>!</span>
            </article>
          </section>

          <section className={styles.overviewGrid}>
            <div className={styles.panel}>
              <div className={styles.panelHeader}>
                <div>
                  <h2>Minha frota</h2>
                  <p>Veículos cadastrados neste Espaço</p>
                </div>
                <button
                  type="button"
                  className={styles.textAction}
                  onClick={() => setActiveTab("vehicles")}
                >
                  Ver todos <ArrowRight size={15} />
                </button>
              </div>
              {vehicles.filter((vehicle) => vehicle.active).length === 0 ? (
                <p className={styles.emptyState}>
                  Nenhum veículo cadastrado. Use “Novo veículo” para começar.
                </p>
              ) : (
                <div className={styles.vehicleList}>
                  {vehicles
                    .filter((vehicle) => vehicle.active)
                    .slice(0, 5)
                    .map((vehicle) => (
                      <article className={styles.vehicleRow} key={vehicle.id}>
                        <div className={styles.vehicleAvatar}>
                          <Car size={23} />
                        </div>
                        <div className={styles.vehicleInfo}>
                          <strong>{vehicle.name}</strong>
                          <span>
                            {vehicle.brand} {vehicle.model}
                          </span>
                          <small>
                            {vehicle.plate} ·{" "}
                            {vehicle.currentOdometer.toLocaleString("pt-BR")} km
                          </small>
                        </div>
                        <div className={styles.vehicleMeta}>
                          <span className={styles.statusActive}>Ativo</span>
                          <small>
                            {vehicle.modelYear ??
                              vehicle.manufactureYear ??
                              "Ano não informado"}
                          </small>
                        </div>
                      </article>
                    ))}
                </div>
              )}
            </div>
            <div className={styles.panel}>
              <div className={styles.panelHeader}>
                <div>
                  <h2>Despesas por categoria</h2>
                  <p>Valores pagos no mês de referência</p>
                </div>
              </div>
              <div className={styles.expenseChartLayout}>
                <div className={styles.expenseChart}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={[
                          {
                            name: "Combustível",
                            value: Number(summary?.monthlyFuelingTotal ?? 0),
                            color: expenseChartColors.fueling,
                          },
                          {
                            name: "Manutenção",
                            value: Number(
                              summary?.monthlyMaintenanceTotal ?? 0,
                            ),
                            color: expenseChartColors.maintenance,
                          },
                          {
                            name: "Outras despesas",
                            value: Number(summary?.monthlyOtherTotal ?? 0),
                            color: expenseChartColors.other,
                          },
                        ].filter((item) => item.value > 0)}
                        dataKey="value"
                        nameKey="name"
                        innerRadius="67%"
                        outerRadius="94%"
                        paddingAngle={3}
                        stroke="none"
                      >
                        {[
                          expenseChartColors.fueling,
                          expenseChartColors.maintenance,
                          expenseChartColors.other,
                        ].map((color, index) => (
                          <Cell key={`${color}-${index}`} fill={color} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(value) => currency(Number(value ?? 0))}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className={styles.expenseChartCenter}>
                    <strong>{currency(summary?.monthlyPaidTotal)}</strong>
                    <span>Total pago</span>
                  </div>
                </div>

                <div className={styles.expenseChartLegend}>
                  {[
                    {
                      label: "Combustível",
                      value: summary?.monthlyFuelingTotal,
                      color: expenseChartColors.fueling,
                    },
                    {
                      label: "Manutenção",
                      value: summary?.monthlyMaintenanceTotal,
                      color: expenseChartColors.maintenance,
                    },
                    {
                      label: "Outras despesas",
                      value: summary?.monthlyOtherTotal,
                      color: expenseChartColors.other,
                    },
                  ].map((item) => (
                    <div
                      className={styles.expenseChartLegendItem}
                      key={item.label}
                    >
                      <span
                        className={styles.chartLegendDot}
                        style={{ backgroundColor: item.color }}
                      />
                      <span>{item.label}</span>
                      <strong>{currency(item.value)}</strong>
                    </div>
                  ))}
                </div>
              </div>
              <p className={styles.helperText}>
                A distribuição considera somente operações efetivamente pagas no
                período.
              </p>
            </div>
          </section>

          <section className={styles.fuelTypeSection}>
            <div className={styles.panel}>
              <div className={styles.panelHeader}>
                <div>
                  <h2>Abastecimentos por combustível</h2>
                  <p>Distribuição dos valores pagos no mês de referência</p>
                </div>
              </div>

              {(dashboard?.fuelByType ?? []).filter(
                (item) => Number(item.amount) > 0,
              ).length === 0 ? (
                <p className={styles.emptyState}>
                  Ainda não há abastecimentos pagos com combustível identificado
                  neste mês.
                </p>
              ) : (
                <div className={styles.fuelTypeChartLayout}>
                  <div className={styles.fuelTypeChart}>
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={(dashboard?.fuelByType ?? [])
                            .filter((item) => Number(item.amount) > 0)
                            .map((item) => ({
                              name: fuelTypeLabels[item.fuelType],
                              value: Number(item.amount),
                              fuelType: item.fuelType,
                            }))}
                          dataKey="value"
                          nameKey="name"
                          innerRadius="65%"
                          outerRadius="92%"
                          paddingAngle={3}
                          stroke="none"
                        >
                          {(dashboard?.fuelByType ?? [])
                            .filter((item) => Number(item.amount) > 0)
                            .map((item) => (
                              <Cell
                                key={item.fuelType}
                                fill={fuelChartColors[item.fuelType]}
                              />
                            ))}
                        </Pie>
                        <Tooltip
                          formatter={(value) => currency(Number(value ?? 0))}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className={styles.fuelTypeCenter}>
                      <strong>
                        {currency(
                          (dashboard?.fuelByType ?? []).reduce(
                            (total, item) => total + Number(item.amount),
                            0,
                          ),
                        )}
                      </strong>
                      <span>Total em combustível</span>
                    </div>
                  </div>

                  <div className={styles.fuelTypeLegend}>
                    {(dashboard?.fuelByType ?? [])
                      .filter((item) => Number(item.amount) > 0)
                      .map((item) => (
                        <div
                          className={styles.fuelTypeLegendItem}
                          key={item.fuelType}
                        >
                          <span
                            className={styles.fuelTypeDot}
                            style={{
                              backgroundColor: fuelChartColors[item.fuelType],
                            }}
                          />
                          <div className={styles.fuelTypeLegendInfo}>
                            <strong>{fuelTypeLabels[item.fuelType]}</strong>
                            <span>
                              {Number(item.liters).toLocaleString("pt-BR", {
                                maximumFractionDigits: 2,
                              })}{" "}
                              litros
                            </span>
                          </div>
                          <strong className={styles.fuelTypeAmount}>
                            {currency(item.amount)}
                          </strong>
                        </div>
                      ))}
                  </div>
                </div>
              )}
            </div>
          </section>

          <section className={styles.monthlyChartSection}>
            <div className={styles.panel}>
              <div className={styles.panelHeader}>
                <div>
                  <h2>Evolução das despesas</h2>
                  <p>Valores pagos por tipo nos últimos 12 meses</p>
                </div>
              </div>
              {(dashboard?.monthlyExpenses ?? []).some(
                (month) => Number(month.totalAmount) > 0,
              ) ? (
                <div className={styles.monthlyChart}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={(dashboard?.monthlyExpenses ?? []).map((month) => ({
                        ...month,
                        monthLabel: new Intl.DateTimeFormat("pt-BR", {
                          month: "short",
                          year: "2-digit",
                        }).format(
                          new Date(`${month.referenceMonth}-01T12:00:00`),
                        ),
                        fueling: Number(month.fuelingAmount),
                        maintenance: Number(month.maintenanceAmount),
                        other: Number(month.otherAmount),
                      }))}
                      margin={{ top: 8, right: 8, left: 4, bottom: 4 }}
                    >
                      <CartesianGrid
                        stroke="var(--border-secondary)"
                        strokeDasharray="3 3"
                        vertical={false}
                      />
                      <XAxis
                        dataKey="monthLabel"
                        tick={{ fill: "var(--text-secondary)", fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        tickFormatter={(value) =>
                          `R$${Number(value).toLocaleString("pt-BR")}`
                        }
                        tick={{ fill: "var(--text-secondary)", fontSize: 10 }}
                        axisLine={false}
                        tickLine={false}
                        width={74}
                      />
                      <Tooltip
                        formatter={(value) => currency(Number(value ?? 0))}
                      />
                      <Bar
                        dataKey="fueling"
                        name="Combustível"
                        stackId="expenses"
                        fill={expenseChartColors.fueling}
                      />
                      <Bar
                        dataKey="maintenance"
                        name="Manutenção"
                        stackId="expenses"
                        fill={expenseChartColors.maintenance}
                      />
                      <Bar
                        dataKey="other"
                        name="Outras despesas"
                        stackId="expenses"
                        fill={expenseChartColors.other}
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p className={styles.emptyState}>
                  Ainda não há despesas pagas suficientes para apresentar a
                  evolução mensal.
                </p>
              )}
              <div className={styles.monthlyChartLegend}>
                <span>
                  <i style={{ backgroundColor: expenseChartColors.fueling }} />
                  Combustível
                </span>
                <span>
                  <i
                    style={{ backgroundColor: expenseChartColors.maintenance }}
                  />
                  Manutenção
                </span>
                <span>
                  <i style={{ backgroundColor: expenseChartColors.other }} />
                  Outras despesas
                </span>
              </div>
            </div>
          </section>

          <section className={styles.fuelConsumptionSection}>
            <div className={styles.panelHeader}>
              <div>
                <h2>Consumo e previsão de abastecimento</h2>
                <p>
                  Comparação entre abastecimentos registrados com tanque cheio
                </p>
              </div>
            </div>

            {(dashboard?.fuelConsumption ?? []).some(
              (fuel) => fuel.averageConsumptionKmPerLiter !== null,
            ) ? (
              <div className={styles.vehicleConsumptionChartPanel}>
                <h3>Consumo médio por veículo</h3>
                <p>
                  Comparação baseada nos até três ciclos completos mais recentes
                </p>
                <div className={styles.vehicleConsumptionChart}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={(dashboard?.fuelConsumption ?? [])
                        .filter(
                          (fuel) => fuel.averageConsumptionKmPerLiter !== null,
                        )
                        .map((fuel) => ({
                          vehicle: fuel.vehicleName,
                          plate: fuel.plate,
                          consumption: Number(
                            fuel.averageConsumptionKmPerLiter,
                          ),
                        }))}
                      margin={{ top: 8, right: 12, left: 0, bottom: 8 }}
                    >
                      <CartesianGrid
                        stroke="var(--border-secondary)"
                        strokeDasharray="3 3"
                        vertical={false}
                      />
                      <XAxis
                        dataKey="vehicle"
                        tick={{ fill: "var(--text-secondary)", fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        tickFormatter={(value) => `${value} km/L`}
                        tick={{ fill: "var(--text-secondary)", fontSize: 10 }}
                        axisLine={false}
                        tickLine={false}
                        width={62}
                      />
                      <Tooltip
                        formatter={(value) => [
                          `${numberLabel(Number(value), 2)} km/L`,
                          "Consumo médio",
                        ]}
                        labelFormatter={(label, payload) =>
                          payload?.[0]?.payload?.plate
                            ? `${label} · ${payload[0].payload.plate}`
                            : label
                        }
                      />
                      <Bar
                        dataKey="consumption"
                        name="Consumo médio"
                        fill="#047857"
                        radius={[6, 6, 0, 0]}
                        maxBarSize={58}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            ) : null}

            {(dashboard?.fuelConsumption ?? []).length === 0 ? (
              <p className={styles.emptyState}>
                Cadastre um veículo ativo para acompanhar seu consumo.
              </p>
            ) : (
              <div className={styles.fuelVehicleGrid}>
                {(dashboard?.fuelConsumption ?? []).map((fuel) => (
                  <article
                    className={styles.fuelVehicleCard}
                    key={fuel.vehicleId}
                  >
                    <div className={styles.fuelVehicleHeader}>
                      <div>
                        <h3>{fuel.vehicleName}</h3>
                        <span>
                          {fuel.plate} · {numberLabel(fuel.currentOdometer, 0)}{" "}
                          km
                        </span>
                      </div>
                      <span className={styles.fuelCycleBadge}>
                        {fuel.completedCyclesCount}{" "}
                        {fuel.completedCyclesCount === 1 ? "ciclo" : "ciclos"}
                      </span>
                    </div>

                    <div className={styles.fuelMetricGrid}>
                      <div className={styles.fuelMetric}>
                        <span>Capacidade do tanque</span>
                        <strong>
                          {typeof fuel.tankCapacityLiters === "number" &&
                          Number.isFinite(fuel.tankCapacityLiters) &&
                          fuel.tankCapacityLiters > 0
                            ? `${numberLabel(fuel.tankCapacityLiters, 2)} L`
                            : "Não informada"}
                        </strong>
                        <small>
                          {typeof fuel.theoreticalFullTankRangeKm ===
                            "number" &&
                          Number.isFinite(fuel.theoreticalFullTankRangeKm) &&
                          fuel.theoreticalFullTankRangeKm > 0
                            ? `Autonomia teórica: ${numberLabel(fuel.theoreticalFullTankRangeKm, 0)} km com tanque cheio`
                            : "Informe a capacidade e aguarde o histórico de consumo para estimar a autonomia teórica."}
                        </small>
                      </div>

                      <div className={styles.fuelMetric}>
                        <span>Último consumo</span>
                        <strong>
                          {fuel.lastCycleConsumptionKmPerLiter !== null
                            ? `${numberLabel(fuel.lastCycleConsumptionKmPerLiter, 2)} km/L`
                            : "Aguardando ciclo"}
                        </strong>
                        <small>
                          {fuel.lastCycleDistanceKm !== null
                            ? `${numberLabel(fuel.lastCycleDistanceKm, 0)} km · ${numberLabel(fuel.lastCycleLiters, 1)} L`
                            : "Necessário registrar dois tanques cheios"}
                        </small>
                      </div>

                      <div className={styles.fuelMetric}>
                        <span>Média dos últimos ciclos</span>
                        <strong>
                          {fuel.averageConsumptionKmPerLiter !== null
                            ? `${numberLabel(fuel.averageConsumptionKmPerLiter, 2)} km/L`
                            : "Sem histórico"}
                        </strong>
                        <small>
                          Até os três ciclos completos mais recentes
                        </small>
                      </div>

                      <div className={styles.fuelMetric}>
                        <span>Desde o último tanque cheio</span>
                        <strong>
                          {fuel.distanceSinceLastFullTank !== null
                            ? `${numberLabel(fuel.distanceSinceLastFullTank, 0)} km`
                            : "—"}
                        </strong>
                        <small>
                          {fuel.lastFullTankDate
                            ? `Completo em ${dateLabel(fuel.lastFullTankDate)}`
                            : "Ainda não há referência completa"}
                        </small>
                      </div>

                      <div className={styles.fuelMetric}>
                        <span>Litros parciais acumulados</span>
                        <strong>
                          {fuel.partialLitersSinceLastFullTank !== null
                            ? `${numberLabel(fuel.partialLitersSinceLastFullTank, 2)} L`
                            : "—"}
                        </strong>
                        <small>
                          {fuel.estimatedBaseCycleDistanceKm !== null
                            ? `${numberLabel(fuel.estimatedBaseCycleDistanceKm, 0)} km de autonomia-base do último ciclo`
                            : "Aguardando dois tanques cheios para formar a referência"}
                        </small>
                      </div>
                    </div>

                    <div className={styles.fuelProjection}>
                      <div>
                        <span>Próximo abastecimento completo estimado</span>
                        <strong>
                          {fuel.estimatedNextFullTankOdometer !== null
                            ? `${numberLabel(fuel.estimatedNextFullTankOdometer, 0)} km`
                            : "Sem previsão disponível"}
                        </strong>
                      </div>
                      <div className={styles.fuelRemaining}>
                        <span>Distância restante estimada</span>
                        <strong>
                          {fuel.remainingKm !== null
                            ? `${numberLabel(fuel.remainingKm, 0)} km`
                            : "—"}
                        </strong>
                      </div>
                      <small>
                        {fuel.projectionConsumptionKmPerLiter !== null
                          ? `Projeção calculada com ${numberLabel(fuel.projectionConsumptionKmPerLiter, 2)} km/L. É uma estimativa baseada no histórico.`
                          : "Registre novos ciclos completos para habilitar a previsão."}
                      </small>
                    </div>

                    <div className={styles.fuelHistory}>
                      <h4>Últimos ciclos completos</h4>
                      {fuel.recentCycles.length > 0 ? (
                        <div className={styles.fuelCycleList}>
                          {fuel.recentCycles.map((cycle, index) => (
                            <div
                              className={styles.fuelCycleRow}
                              key={`${cycle.endDate}-${index}`}
                            >
                              <div>
                                <strong>
                                  {numberLabel(cycle.consumptionKmPerLiter, 2)}{" "}
                                  km/L
                                </strong>
                                <span>
                                  {numberLabel(cycle.distanceKm, 0)} km ·{" "}
                                  {numberLabel(cycle.liters, 2)} L
                                </span>
                              </div>
                              <div>
                                <strong>
                                  {currency(
                                    Number(cycle.totalAmount) / cycle.liters,
                                  )}{" "}
                                  / L
                                </strong>
                                <span>
                                  {currency(cycle.totalAmount)} no ciclo ·{" "}
                                  {currency(cycle.costPerKm)} / km
                                </span>
                                <span>
                                  {dateLabel(cycle.startDate)} até{" "}
                                  {dateLabel(cycle.endDate)}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className={styles.emptyState}>
                          O primeiro ciclo será calculado quando houver dois
                          abastecimentos completos.
                        </p>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          <section className={styles.panel}>
            <div className={styles.panelHeader}>
              <div>
                <h2>Movimentações recentes</h2>
                <p>Últimas operações registradas</p>
              </div>
              <button
                type="button"
                className={styles.textAction}
                onClick={() => setActiveTab("operations")}
              >
                Ver operações <ArrowRight size={15} />
              </button>
            </div>
            {dashboard?.recentOperations.length ? (
              <div className={styles.operationList}>
                {dashboard.recentOperations.slice(0, 5).map((operation) => (
                  <div className={styles.operationRow} key={operation.id}>
                    <div className={styles.operationIcon}>
                      <Car size={18} />
                    </div>
                    <div className={styles.operationInfo}>
                      <strong>{operation.title}</strong>
                      <span>
                        {operation.vehicle.name} · {dateLabel(operation.date)}
                      </span>
                    </div>
                    <div className={styles.operationRight}>
                      <strong className={styles.operationAmount}>
                        {currency(operation.amount)}
                      </strong>
                      <small>
                        {financialLabels[operation.financialStatus] ??
                          operation.financialStatus}
                      </small>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className={styles.emptyState}>
                Ainda não há movimentações registradas.
              </p>
            )}
          </section>
        </>
      ) : null}

      {!loading && activeTab === "vehicles" ? (
        <section className={styles.panel}>
          <div className={styles.panelHeader}>
            <div>
              <h2>Veículos cadastrados</h2>
              <p>Informações e situação de cada veículo</p>
            </div>
            <span className={styles.countBadge}>
              {vehicles.length} veículos
            </span>
          </div>
          {vehicles.length === 0 ? (
            <p className={styles.emptyState}>Nenhum veículo cadastrado.</p>
          ) : (
            <div className={styles.vehicleGrid}>
              {vehicles.map((vehicle) => (
                <article className={styles.vehicleCard} key={vehicle.id}>
                  <div className={styles.vehicleCardTop}>
                    <div className={styles.vehicleAvatarLarge}>
                      <Car size={30} />
                    </div>
                    <span
                      className={
                        vehicle.active
                          ? styles.statusActive
                          : styles.statusWarning
                      }
                    >
                      {vehicle.active ? "Ativo" : "Arquivado"}
                    </span>
                  </div>
                  <h3>{vehicle.name}</h3>
                  <p>
                    {vehicle.brand} {vehicle.model} ·{" "}
                    {vehicle.modelYear ??
                      vehicle.manufactureYear ??
                      "Ano não informado"}
                  </p>
                  <div className={styles.vehicleDetails}>
                    <span>
                      Placa <strong>{vehicle.plate}</strong>
                    </span>
                    <span>
                      Quilometragem{" "}
                      <strong>
                        {vehicle.currentOdometer.toLocaleString("pt-BR")} km
                      </strong>
                    </span>
                    <span>
                      Combustível{" "}
                      <strong>{fuelTypeLabels[vehicle.fuelType]}</strong>
                    </span>
                    <span>
                      Capacidade do tanque{" "}
                      <strong>
                        {vehicle.tankCapacity != null &&
                        Number.isFinite(Number(vehicle.tankCapacity)) &&
                        Number(vehicle.tankCapacity) > 0
                          ? `${numberLabel(Number(vehicle.tankCapacity), 2)} L`
                          : "Não informada"}
                      </strong>
                    </span>
                    <span>
                      Autonomia teórica{" "}
                      <strong>{getTheoreticalRangeLabel(vehicle.id)}</strong>
                    </span>
                  </div>

                  {(() => {
                    const plans = getVehicleMaintenancePlans(vehicle.id);

                    if (plans.length === 0) {
                      return (
                        <div className={styles.vehicleMaintenanceSummary}>
                          <div className={styles.vehicleMaintenanceHeader}>
                            <strong>Planejamentos de manutenção</strong>
                            <span className={styles.vehicleMaintenanceEmpty}>
                              Sem planejamento ativo
                            </span>
                          </div>
                          <p>
                            Cadastre um plano preventivo para acompanhar as
                            próximas manutenções deste veículo.
                          </p>
                        </div>
                      );
                    }

                    const statusLabel = {
                      ON_TRACK: "Em dia",
                      UPCOMING: "Próxima",
                      OVERDUE: "Vencida",
                    } as const;

                    const statusClass = {
                      ON_TRACK: styles.vehicleMaintenanceOnTrack,
                      UPCOMING: styles.vehicleMaintenanceUpcoming,
                      OVERDUE: styles.vehicleMaintenanceOverdue,
                    } as const;

                    return (
                      <div className={styles.vehicleMaintenanceSummary}>
                        <div className={styles.vehicleMaintenanceHeader}>
                          <strong>Planejamentos de manutenção</strong>
                          <span>
                            {plans.length}{" "}
                            {plans.length === 1
                              ? "plano ativo"
                              : "planos ativos"}
                          </span>
                        </div>

                        <div className={styles.vehicleMaintenanceList}>
                          {plans.map((plan) => (
                            <div
                              className={styles.vehicleMaintenanceItem}
                              key={plan.id}
                            >
                              <div className={styles.vehicleMaintenanceHeader}>
                                <strong>{plan.title}</strong>
                                <span className={statusClass[plan.status]}>
                                  {statusLabel[plan.status]}
                                </span>
                              </div>

                              <div className={styles.vehicleMaintenanceDetails}>
                                {plan.nextDueDate ? (
                                  <span>
                                    Próxima data
                                    <strong>
                                      {dateLabel(plan.nextDueDate)}
                                    </strong>
                                  </span>
                                ) : null}

                                {plan.nextDueOdometer != null ? (
                                  <span>
                                    Próxima quilometragem
                                    <strong>
                                      {numberLabel(plan.nextDueOdometer, 0)} km
                                    </strong>
                                  </span>
                                ) : null}

                                {plan.remainingKm != null ? (
                                  <span>
                                    {plan.remainingKm > 0
                                      ? "Quilômetros restantes"
                                      : "Limite de quilometragem"}
                                    <strong>
                                      {plan.remainingKm > 0
                                        ? `${numberLabel(plan.remainingKm, 0)} km`
                                        : "Atingido"}
                                    </strong>
                                  </span>
                                ) : null}

                                {plan.daysRemaining != null ? (
                                  <span>
                                    {plan.daysRemaining > 0
                                      ? "Dias restantes"
                                      : plan.daysRemaining === 0
                                        ? "Vencimento"
                                        : "Dias em atraso"}
                                    <strong>
                                      {plan.daysRemaining > 0
                                        ? `${numberLabel(plan.daysRemaining, 0)} dias`
                                        : plan.daysRemaining === 0
                                          ? "Hoje"
                                          : `${numberLabel(Math.abs(plan.daysRemaining), 0)} dias`}
                                    </strong>
                                  </span>
                                ) : null}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })()}

                  <div className={styles.vehicleActions}>
                    <button
                      type="button"
                      className={styles.secondaryButton}
                      onClick={() => openEditVehicle(vehicle)}
                    >
                      Editar
                    </button>
                    {vehicle.active ? (
                      <button
                        type="button"
                        className={styles.archiveButton}
                        onClick={() => void handleArchive(vehicle)}
                      >
                        Arquivar
                      </button>
                    ) : null}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      ) : null}

      {!loading && (activeTab === "operations" || activeTab === "history") ? (
        <section className={styles.panel}>
          <div className={styles.panelHeader}>
            <div>
              <h2>
                {activeTab === "history"
                  ? "Histórico de atividades"
                  : "Operações da frota"}
              </h2>
              <p>
                {activeTab === "history"
                  ? "Linha do tempo de todos os veículos"
                  : "Abastecimentos, manutenções e despesas"}
              </p>
            </div>
            <span className={styles.countBadge}>
              {operations.length} registros
            </span>
          </div>
          {operations.length === 0 ? (
            <p className={styles.emptyState}>
              Nenhuma operação registrada até o momento.
            </p>
          ) : (
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Operação</th>
                    <th>Veículo</th>
                    <th>Data</th>
                    <th>Valor</th>
                    <th>Situação financeira</th>
                  </tr>
                </thead>
                <tbody>
                  {operations.map((operation: VehicleOperation) => (
                    <tr
                      key={operation.id}
                      className={styles.operationDetailRow}
                      onClick={() =>
                        setDetailSelection({ kind: "operation", operation })
                      }
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          setDetailSelection({ kind: "operation", operation });
                        }
                      }}
                      role="button"
                      tabIndex={0}
                      aria-label={`Ver detalhes de ${operation.title}`}
                    >
                      <td>
                        <strong>{operation.title}</strong>
                        <small>
                          {operationLabels[operation.type]}
                          {operation.description
                            ? ` · ${operation.description}`
                            : ""}
                        </small>
                      </td>
                      <td>
                        {vehicleNames.get(operation.vehicleId) ?? "Veículo"}
                      </td>
                      <td>{dateLabel(operation.date)}</td>
                      <td className={styles.operationAmount}>
                        {currency(operation.amount)}
                      </td>
                      <td>
                        <span
                          className={
                            operation.financialStatus === "PAID"
                              ? styles.statusActive
                              : styles.statusWarning
                          }
                        >
                          {financialLabels[operation.financialStatus] ??
                            operation.financialStatus}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : null}

      {detailSelection ? (
        <div
          className={styles.vehicleDetailOverlay}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeVehicleDetail();
          }}
        >
          <section
            className={styles.vehicleDetailModal}
            role="dialog"
            aria-modal="true"
            aria-labelledby="vehicle-detail-title"
          >
            <header className={styles.vehicleDetailHeader}>
              <div>
                <span className={styles.vehicleDetailEyebrow}>
                  {detailSelection.kind === "part"
                    ? "Peça utilizada"
                    : detailSelection.kind === "maintenance"
                      ? "Serviço de manutenção"
                      : "Histórico do veículo"}
                </span>
                <h2 id="vehicle-detail-title">
                  {detailSelection.kind === "part"
                    ? detailSelection.part.name
                    : detailSelection.kind === "maintenance"
                      ? detailSelection.item.title
                      : detailSelection.operation.title}
                </h2>
                <p>
                  {vehicleNames.get(detailSelection.operation.vehicleId) ??
                    "Veículo"}
                  {" · "}
                  {dateLabel(detailSelection.operation.date)}
                </p>
              </div>
              <button
                type="button"
                className={styles.vehicleDetailClose}
                onClick={closeVehicleDetail}
                aria-label="Fechar detalhes"
              >
                ×
              </button>
            </header>

            {detailSelection.kind === "operation" ? (
              <>
                <div className={styles.vehicleDetailSection}>
                  <h3>Informações da operação</h3>
                  <dl className={styles.vehicleDetailGrid}>
                    <div>
                      <dt>Tipo</dt>
                      <dd>{operationLabels[detailSelection.operation.type]}</dd>
                    </div>
                    <div>
                      <dt>Situação</dt>
                      <dd>
                        {operationStatusLabels[
                          detailSelection.operation.status
                        ] ?? detailSelection.operation.status}
                      </dd>
                    </div>
                    <div>
                      <dt>Data</dt>
                      <dd>{dateLabel(detailSelection.operation.date)}</dd>
                    </div>
                    <div>
                      <dt>Vencimento</dt>
                      <dd>
                        {detailSelection.operation.dueDate
                          ? dateLabel(detailSelection.operation.dueDate)
                          : "Não informado"}
                      </dd>
                    </div>
                    <div>
                      <dt>Quilometragem</dt>
                      <dd>
                        {detailSelection.operation.odometer != null
                          ? `${detailSelection.operation.odometer.toLocaleString("pt-BR")} km`
                          : "Não informada"}
                      </dd>
                    </div>
                    <div>
                      <dt>Oficina / estabelecimento</dt>
                      <dd>
                        {detailSelection.operation.workshop ||
                          detailSelection.operation.station ||
                          "Não informado"}
                      </dd>
                    </div>
                    <div className={styles.vehicleDetailFull}>
                      <dt>Descrição</dt>
                      <dd>
                        {detailSelection.operation.description ||
                          "Não informada"}
                      </dd>
                    </div>
                  </dl>
                </div>

                {detailSelection.operation.type === "FUELING" ? (
                  <div className={styles.vehicleDetailSection}>
                    <h3>Abastecimento</h3>
                    <dl className={styles.vehicleDetailGrid}>
                      <div>
                        <dt>Combustível</dt>
                        <dd>
                          {detailSelection.operation.fuelType
                            ? fuelTypeLabels[detailSelection.operation.fuelType]
                            : "Não informado"}
                        </dd>
                      </div>
                      <div>
                        <dt>Litros</dt>
                        <dd>
                          {detailSelection.operation.liters != null
                            ? `${numberLabel(Number(detailSelection.operation.liters), 2)} L`
                            : "Não informado"}
                        </dd>
                      </div>
                      <div>
                        <dt>Preço por litro</dt>
                        <dd>
                          {detailSelection.operation.pricePerLiter != null
                            ? currency(detailSelection.operation.pricePerLiter)
                            : "Não informado"}
                        </dd>
                      </div>
                      <div>
                        <dt>Tanque cheio</dt>
                        <dd>
                          {detailSelection.operation.fullTank == null
                            ? "Não informado"
                            : detailSelection.operation.fullTank
                              ? "Sim"
                              : "Não"}
                        </dd>
                      </div>
                    </dl>
                  </div>
                ) : null}

                {detailSelection.operation.type === "FUELING" ? (
                  !fuelingCorrectionOpen ? (
                    <button
                      type="button"
                      className={styles.vehicleDetailBack}
                      onClick={() => {
                        setFuelingCorrectionFullTank(
                          detailSelection.operation.fullTank === true,
                        );
                        setFuelingCorrectionOpen(true);
                      }}
                    >
                      Corrigir informação do abastecimento
                    </button>
                  ) : (
                    <div className={styles.fuelingCorrectionPanel}>
                      <label className={styles.fuelingCorrectionCheck}>
                        <input
                          type="checkbox"
                          checked={fuelingCorrectionFullTank}
                          onChange={(event) =>
                            setFuelingCorrectionFullTank(event.target.checked)
                          }
                        />
                        <span>Este abastecimento completou o tanque</span>
                      </label>
                      <p>
                        A alteração recalcula os ciclos de consumo e autonomia.
                        O valor pago e os lançamentos financeiros não serão
                        modificados.
                      </p>
                      <div className={styles.fuelingCorrectionActions}>
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => setFuelingCorrectionOpen(false)}
                        >
                          Cancelar
                        </button>
                        <button
                          type="button"
                          className={styles.fuelingCorrectionSave}
                          disabled={saving}
                          onClick={() => void saveFuelingCorrection()}
                        >
                          {saving ? "Salvando..." : "Salvar correção"}
                        </button>
                      </div>
                    </div>
                  )
                ) : null}

                {detailSelection.operation.type === "MAINTENANCE" ? (
                  <>
                    <div className={styles.vehicleDetailSection}>
                      <h3>Resumo da manutenção</h3>
                      <dl className={styles.vehicleDetailGrid}>
                        <div>
                          <dt>Peças</dt>
                          <dd>
                            {currency(detailSelection.operation.partsCost)}
                          </dd>
                        </div>
                        <div>
                          <dt>Mão de obra</dt>
                          <dd>
                            {currency(detailSelection.operation.laborCost)}
                          </dd>
                        </div>
                        <div>
                          <dt>Total</dt>
                          <dd>{currency(detailSelection.operation.amount)}</dd>
                        </div>
                        <div>
                          <dt>Garantia geral</dt>
                          <dd>
                            {detailSelection.operation.warrantyUntil
                              ? dateLabel(
                                  detailSelection.operation.warrantyUntil,
                                )
                              : "Não informada"}
                          </dd>
                        </div>
                        <div>
                          <dt>Próxima manutenção</dt>
                          <dd>
                            {detailSelection.operation.nextMaintenanceDate
                              ? dateLabel(
                                  detailSelection.operation.nextMaintenanceDate,
                                )
                              : "Não informada"}
                          </dd>
                        </div>
                        <div>
                          <dt>Quilometragem prevista</dt>
                          <dd>
                            {detailSelection.operation
                              .nextMaintenanceOdometer != null
                              ? `${detailSelection.operation.nextMaintenanceOdometer.toLocaleString("pt-BR")} km`
                              : "Não informada"}
                          </dd>
                        </div>
                      </dl>
                    </div>
                    <div className={styles.vehicleDetailSection}>
                      <div className={styles.vehicleDetailSectionHeader}>
                        <h3>Serviços realizados</h3>
                        <span>
                          {detailSelection.operation.maintenanceItems?.length ??
                            0}{" "}
                          serviços
                        </span>
                      </div>
                      {detailSelection.operation.maintenanceItems?.length ? (
                        <div className={styles.vehicleDetailItems}>
                          {detailSelection.operation.maintenanceItems.map(
                            (item) => {
                              const partsTotal = (item.parts ?? []).reduce(
                                (total, part) =>
                                  total +
                                  Number(part.quantity) * Number(part.unitCost),
                                0,
                              );
                              return (
                                <button
                                  type="button"
                                  key={item.id}
                                  className={styles.vehicleDetailItem}
                                  onClick={() =>
                                    setDetailSelection({
                                      kind: "maintenance",
                                      operation: detailSelection.operation,
                                      item,
                                    })
                                  }
                                >
                                  <span>
                                    <strong>{item.title}</strong>
                                    <small>
                                      {maintenanceTypeLabels[
                                        item.maintenanceType
                                      ] ?? item.maintenanceType}
                                      {" · "}
                                      {item.parts?.length ?? 0} peças
                                    </small>
                                  </span>
                                  <span
                                    className={styles.vehicleDetailItemValue}
                                  >
                                    {currency(
                                      Number(item.laborCost) + partsTotal,
                                    )}
                                    <span>Ver detalhes →</span>
                                  </span>
                                </button>
                              );
                            },
                          )}
                        </div>
                      ) : (
                        <p className={styles.vehicleDetailMuted}>
                          Nenhum serviço detalhado registrado.
                        </p>
                      )}
                    </div>
                  </>
                ) : null}

                <div className={styles.vehicleDetailSection}>
                  <h3>Resumo financeiro</h3>
                  <dl className={styles.vehicleDetailGrid}>
                    <div>
                      <dt>Valor</dt>
                      <dd>{currency(detailSelection.operation.amount)}</dd>
                    </div>
                    <div>
                      <dt>Situação financeira</dt>
                      <dd>
                        {financialLabels[
                          detailSelection.operation.financialStatus
                        ] ?? detailSelection.operation.financialStatus}
                      </dd>
                    </div>
                    <div>
                      <dt>Forma de pagamento</dt>
                      <dd>
                        {detailSelection.operation.transaction?.paymentMethod
                          ? (paymentMethodLabels[
                              detailSelection.operation.transaction
                                .paymentMethod
                            ] ??
                            detailSelection.operation.transaction.paymentMethod)
                          : "Não informada"}
                      </dd>
                    </div>
                  </dl>
                </div>
              </>
            ) : null}

            {detailSelection.kind === "maintenance" ? (
              <>
                <button
                  type="button"
                  className={styles.vehicleDetailBack}
                  onClick={() =>
                    setDetailSelection({
                      kind: "operation",
                      operation: detailSelection.operation,
                    })
                  }
                >
                  ← Voltar para a operação
                </button>
                <div className={styles.vehicleDetailSection}>
                  <h3>Dados do serviço</h3>
                  <dl className={styles.vehicleDetailGrid}>
                    <div>
                      <dt>Tipo</dt>
                      <dd>
                        {maintenanceTypeLabels[
                          detailSelection.item.maintenanceType
                        ] ?? detailSelection.item.maintenanceType}
                      </dd>
                    </div>
                    <div>
                      <dt>Mão de obra</dt>
                      <dd>{currency(detailSelection.item.laborCost)}</dd>
                    </div>
                    <div className={styles.vehicleDetailFull}>
                      <dt>Descrição</dt>
                      <dd>
                        {detailSelection.item.description || "Não informada"}
                      </dd>
                    </div>
                  </dl>
                </div>
                <div className={styles.vehicleDetailSection}>
                  <h3>Próxima manutenção</h3>
                  <dl className={styles.vehicleDetailGrid}>
                    <div>
                      <dt>Data prevista</dt>
                      <dd>
                        {detailSelection.item.nextMaintenanceDate
                          ? dateLabel(detailSelection.item.nextMaintenanceDate)
                          : "Não informada"}
                      </dd>
                    </div>
                    <div>
                      <dt>Quilometragem prevista</dt>
                      <dd>
                        {detailSelection.item.nextMaintenanceOdometer != null
                          ? `${detailSelection.item.nextMaintenanceOdometer.toLocaleString("pt-BR")} km`
                          : "Não informada"}
                      </dd>
                    </div>
                  </dl>
                </div>
                <div className={styles.vehicleDetailSection}>
                  <h3>Garantia da mão de obra</h3>
                  <dl className={styles.vehicleDetailGrid}>
                    <div>
                      <dt>Válida até</dt>
                      <dd>
                        {detailSelection.item.laborWarrantyUntil
                          ? dateLabel(detailSelection.item.laborWarrantyUntil)
                          : "Não informada"}
                      </dd>
                    </div>
                    <div>
                      <dt>Limite de quilometragem</dt>
                      <dd>
                        {detailSelection.item.laborWarrantyUntilOdometer != null
                          ? `${detailSelection.item.laborWarrantyUntilOdometer.toLocaleString("pt-BR")} km`
                          : "Não informado"}
                      </dd>
                    </div>
                    <div className={styles.vehicleDetailFull}>
                      <dt>Condições</dt>
                      <dd>
                        {detailSelection.item.laborWarrantyTerms ||
                          "Não informadas"}
                      </dd>
                    </div>
                  </dl>
                </div>
                <div className={styles.vehicleDetailSection}>
                  <div className={styles.vehicleDetailSectionHeader}>
                    <h3>Peças utilizadas</h3>
                    <span>{detailSelection.item.parts?.length ?? 0} itens</span>
                  </div>
                  {detailSelection.item.parts?.length ? (
                    <div className={styles.vehicleDetailItems}>
                      {detailSelection.item.parts.map((part) => (
                        <button
                          type="button"
                          key={part.id}
                          className={styles.vehicleDetailItem}
                          onClick={() =>
                            setDetailSelection({
                              kind: "part",
                              operation: detailSelection.operation,
                              item: detailSelection.item,
                              part,
                            })
                          }
                        >
                          <span>
                            <strong>{part.name}</strong>
                            <small>
                              {part.manufacturer || "Fabricante não informado"}{" "}
                              · Qtd. {numberLabel(Number(part.quantity), 2)}
                            </small>
                          </span>
                          <span className={styles.vehicleDetailItemValue}>
                            {currency(
                              Number(part.quantity) * Number(part.unitCost),
                            )}
                            <span>Ver detalhes →</span>
                          </span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p className={styles.vehicleDetailMuted}>
                      Nenhuma peça vinculada a este serviço.
                    </p>
                  )}
                </div>
              </>
            ) : null}

            {detailSelection.kind === "part" ? (
              <>
                <button
                  type="button"
                  className={styles.vehicleDetailBack}
                  onClick={() =>
                    setDetailSelection({
                      kind: "maintenance",
                      operation: detailSelection.operation,
                      item: detailSelection.item,
                    })
                  }
                >
                  ← Voltar para {detailSelection.item.title}
                </button>
                <div className={styles.vehicleDetailSection}>
                  <h3>Identificação da peça</h3>
                  <dl className={styles.vehicleDetailGrid}>
                    <div>
                      <dt>Nome</dt>
                      <dd>{detailSelection.part.name}</dd>
                    </div>
                    <div>
                      <dt>Fabricante</dt>
                      <dd>
                        {detailSelection.part.manufacturer || "Não informado"}
                      </dd>
                    </div>
                    <div>
                      <dt>Código / referência</dt>
                      <dd>
                        {detailSelection.part.partNumber || "Não informado"}
                      </dd>
                    </div>
                    <div>
                      <dt>Fornecedor</dt>
                      <dd>
                        {detailSelection.part.supplier || "Não informado"}
                      </dd>
                    </div>
                    <div>
                      <dt>Quantidade</dt>
                      <dd>
                        {numberLabel(Number(detailSelection.part.quantity), 2)}
                      </dd>
                    </div>
                    <div>
                      <dt>Valor unitário</dt>
                      <dd>{currency(detailSelection.part.unitCost)}</dd>
                    </div>
                    <div>
                      <dt>Custo total</dt>
                      <dd>
                        {currency(
                          Number(detailSelection.part.quantity) *
                            Number(detailSelection.part.unitCost),
                        )}
                      </dd>
                    </div>
                  </dl>
                </div>
                <div className={styles.vehicleDetailSection}>
                  <h3>Garantia</h3>
                  <dl className={styles.vehicleDetailGrid}>
                    <div>
                      <dt>Válida até</dt>
                      <dd>
                        {detailSelection.part.warrantyUntil
                          ? dateLabel(detailSelection.part.warrantyUntil)
                          : "Não informada"}
                      </dd>
                    </div>
                    <div>
                      <dt>Limite de quilometragem</dt>
                      <dd>
                        {detailSelection.part.warrantyUntilOdometer != null
                          ? `${detailSelection.part.warrantyUntilOdometer.toLocaleString("pt-BR")} km`
                          : "Não informado"}
                      </dd>
                    </div>
                    <div className={styles.vehicleDetailFull}>
                      <dt>Condições</dt>
                      <dd>
                        {detailSelection.part.warrantyTerms || "Não informadas"}
                      </dd>
                    </div>
                  </dl>
                </div>
                <div className={styles.vehicleDetailSection}>
                  <h3>Observações</h3>
                  <p className={styles.vehicleDetailNotes}>
                    {detailSelection.part.notes ||
                      "Nenhuma observação registrada."}
                  </p>
                </div>
              </>
            ) : null}
          </section>
        </div>
      ) : null}

      <footer className={styles.footerNote}>
        <span>Dados carregados do domínio Veículos.</span>
        <span>Movimentações financeiras integradas ao CCPF.</span>
      </footer>
    </main>
  );
}
