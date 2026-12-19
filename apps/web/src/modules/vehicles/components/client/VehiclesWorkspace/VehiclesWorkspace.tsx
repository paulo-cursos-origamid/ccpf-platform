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
} from "@/components/ui/forms";

import { useAccounts } from "@/modules/accounts/hooks";
import { useCategories } from "@/modules/categories/hooks";
import { useCreditCards } from "@/modules/credit-cards/hooks/client/useCreditCards";

import { useVehicles } from "../../../hooks";
import type {
  CreateVehicleInput,
  CreateVehicleOperationInput,
  Vehicle,
  VehicleFuelType,
  VehicleOperation,
  VehicleOperationType,
} from "../../../types";

import styles from "../VehiclesPreview/VehiclesPreview.module.scss";

type TabId = "overview" | "vehicles" | "operations" | "history";
type FormMode = "vehicle" | "operation" | null;

const tabs: { id: TabId; label: string }[] = [
  { id: "overview", label: "Visão geral" },
  { id: "vehicles", label: "Gerenciamento" },
  { id: "operations", label: "Operações" },
  { id: "history", label: "Histórico" },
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
          <h2>{vehicle ? "Editar veículo" : "Cadastrar veículo"}</h2>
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

function OperationForm({
  vehicles,
  accounts,
  categories,
  saving,
  onCancel,
  onSave,
}: {
  vehicles: Vehicle[];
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
  const [fuelType, setFuelType] = useState<VehicleFuelType | "">("");

  const selectedVehicle =
    vehicles.find(
      (vehicle) => vehicle.id === selectedVehicleId && vehicle.active,
    ) ?? null;
  const availableFuelTypes = selectedVehicle
    ? fuelOptionsByVehicle[selectedVehicle.fuelType]
    : [];

  // Calcula o terceiro valor a partir dos outros dois, preservando o campo editado.
  const [liters, setLiters] = useState("");
  const [pricePerLiter, setPricePerLiter] = useState<number | null>(null);
  const [amount, setAmount] = useState<number | null>(null);
  const [partsCost, setPartsCost] = useState<number | null>(null);
  const [laborCost, setLaborCost] = useState<number | null>(null);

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
    // Mantém a prioridade do backend: valor total explícito prevalece;
    // na manutenção, quando ausente, utiliza a soma de peças e mão de obra.
    const totalAmount =
      amount ??
      (type === "MAINTENANCE" && (partsCost != null || laborCost != null)
        ? (partsCost ?? 0) + (laborCost ?? 0)
        : undefined);

    const hasFinancialValue = totalAmount !== undefined && totalAmount > 0;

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
      input.maintenanceType = String(
        data.get("maintenanceType") || "OTHER",
      ) as CreateVehicleOperationInput["maintenanceType"];
      input.workshop = String(data.get("workshop") ?? "").trim() || undefined;
      input.partsCost = partsCost ?? undefined;
      input.laborCost = laborCost ?? undefined;
    }

    if (type === "EXPENSE") {
      input.expenseCategory = String(
        data.get("expenseCategory") || "OTHER",
      ) as CreateVehicleOperationInput["expenseCategory"];
    }

    if (hasFinancialValue && financialMode === "PAID") {
      const selectedPaymentMethod = String(
        data.get("paymentMethod"),
      ) as NonNullable<CreateVehicleOperationInput["paymentMethod"]>;

      input.categoryId = String(data.get("categoryId"));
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
    } else if (hasFinancialValue && financialMode === "PENDING") {
      input.dueDate = String(data.get("dueDate") || input.date);
      input.categoryId = String(data.get("categoryId"));
    }

    await onSave(input);
  }

  const [paymentMethod, setPaymentMethod] =
    useState<NonNullable<CreateVehicleOperationInput["paymentMethod"]>>("PIX");
  const { cards: creditCards } = useCreditCards();
  const activeCreditCards = creditCards.filter(
    (card) => card.status === "ACTIVE",
  );

  const activeAccounts = accounts.filter((account) => !account.archivedAt);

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
        <label>
          Veículo
          <Select
            name="vehicleId"
            required
            value={selectedVehicleId}
            onChange={(event) => {
              setSelectedVehicleId(event.target.value);
              setFuelType("");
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
            <label>
              Tipo de manutenção
              <Select name="maintenanceType" required>
                <option value="OIL_CHANGE">Troca de óleo</option>
                <option value="MECHANICAL">Mecânica</option>
                <option value="ELECTRICAL">Elétrica</option>
                <option value="TIRE_SHOP">Pneus</option>
                <option value="BRAKES">Freios</option>
                <option value="PREVENTIVE_INSPECTION">
                  Revisão preventiva
                </option>
                <option value="OTHER">Outra</option>
              </Select>
            </label>
            <label>
              Oficina
              <input name="workshop" />
            </label>
            <Field
              label="Custo de peças (R$)"
              htmlFor="vehicle-operation-parts-cost"
            >
              <CurrencyInput
                id="vehicle-operation-parts-cost"
                name="partsCost"
                value={partsCost}
                onChange={setPartsCost}
                currency="BRL"
                placeholder="R$ 0,00"
              />
            </Field>
            <Field
              label="Mão de obra (R$)"
              htmlFor="vehicle-operation-labor-cost"
            >
              <CurrencyInput
                id="vehicle-operation-labor-cost"
                name="laborCost"
                value={laborCost}
                onChange={setLaborCost}
                currency="BRL"
                placeholder="R$ 0,00"
              />
            </Field>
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

        <Field label="Valor total (R$)" htmlFor="vehicle-operation-amount">
          <CurrencyInput
            id="vehicle-operation-amount"
            name="amount"
            value={amount}
            onChange={handleAmountChange}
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

export function VehiclesWorkspace() {
  const [activeTab, setActiveTab] = useState<TabId>("overview");
  const [formMode, setFormMode] = useState<FormMode>(null);
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [failure, setFailure] = useState("");

  const {
    vehicles,
    dashboard,
    operations,
    loading,
    error,
    createVehicle,
    updateVehicle,
    archiveVehicle,
    createOperation,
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
      ) : null}

      {formMode === "operation" ? (
        <OperationForm
          vehicles={vehicles}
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
                    <tr key={operation.id}>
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

      <footer className={styles.footerNote}>
        <span>Dados carregados do domínio Veículos.</span>
        <span>Movimentações financeiras integradas ao CCPF.</span>
      </footer>
    </main>
  );
}
