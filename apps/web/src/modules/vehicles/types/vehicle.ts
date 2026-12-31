/**
 * Contratos do domínio Veículos.
 *
 * Os enums espelham o Prisma para manter os valores enviados à API consistentes.
 * Valores monetários e decimais aceitam string porque o Prisma serializa Decimal
 * como texto nas respostas JSON.
 */

export type VehicleType =
  "CAR" | "MOTORCYCLE" | "UTILITY" | "TRUCK" | "BUS" | "OTHER";

export type VehicleFuelType =
  | "GASOLINE"
  | "ETHANOL"
  | "FLEX"
  | "DIESEL"
  | "GNV"
  | "ELECTRIC"
  | "HYBRID"
  | "OTHER";

export type VehicleTransmission =
  "MANUAL" | "AUTOMATIC" | "CVT" | "SEMI_AUTOMATIC" | "OTHER";

export type VehicleOperationType =
  "FUELING" | "MAINTENANCE" | "EXPENSE" | "OTHER";

export type VehicleMaintenanceType =
  | "MECHANICAL"
  | "ELECTRICAL"
  | "TIRE_SHOP"
  | "BODYWORK_PAINT"
  | "OIL_CHANGE"
  | "ALIGNMENT_BALANCING"
  | "BRAKES"
  | "SUSPENSION"
  | "ENGINE"
  | "AIR_CONDITIONING"
  | "PREVENTIVE_INSPECTION"
  | "GLASS_ACCESSORIES"
  | "CLEANING"
  | "DOCUMENTATION"
  | "OTHER";

export type VehicleExpenseCategory =
  | "IPVA"
  | "LICENSING"
  | "INSURANCE"
  | "PARKING"
  | "TOLL"
  | "WASHING"
  | "FINE"
  | "OTHER";

export type VehicleOperationStatus =
  "SCHEDULED" | "IN_PROGRESS" | "COMPLETED" | "CANCELED";

export type VehicleFinancialStatus =
  "NOT_APPLICABLE" | "PENDING" | "PAID" | "REVERSED";

export type VehicleMaintenancePlanStatus = "ON_TRACK" | "UPCOMING" | "OVERDUE";

/** Resultado do cálculo de vencimento feito pelo backend para o Espaço ativo. */
export interface VehicleMaintenancePlan {
  id: string;
  tenantId: string;
  vehicleId: string;
  title: string;
  maintenanceType: VehicleMaintenanceType | null;
  description: string | null;
  intervalKm: number | null;
  intervalMonths: number | null;
  lastPerformedAt: string;
  lastPerformedOdometer: number;
  active: boolean;
  createdAt: string;
  updatedAt: string;
  nextDueDate: string | null;
  nextDueOdometer: number | null;
  remainingKm: number | null;
  daysRemaining: number | null;
  status: VehicleMaintenancePlanStatus;
  vehicle: { currentOdometer: number };
}

export interface CreateVehicleMaintenancePlanInput {
  vehicleId: string;
  title: string;
  maintenanceType?: VehicleMaintenanceType;
  description?: string;
  intervalKm?: number;
  intervalMonths?: number;
  lastPerformedAt?: string;
  lastPerformedOdometer?: number;
}

export type UpdateVehicleMaintenancePlanInput = Partial<
  Omit<CreateVehicleMaintenancePlanInput, "vehicleId">
>;

export type DecimalValue = string | number;

export interface Vehicle {
  id: string;
  tenantId: string;
  name: string;
  plate: string;
  brand: string;
  model: string;
  version: string | null;
  manufactureYear: number | null;
  modelYear: number | null;
  color: string | null;
  type: VehicleType;
  fuelType: VehicleFuelType;
  transmission: VehicleTransmission | null;
  renavam: string | null;
  chassis: string | null;
  currentOdometer: number;
  tankCapacity: DecimalValue | null;
  acquisitionDate: string | null;
  acquisitionValue: DecimalValue | null;
  ipvaDueDate: string | null;
  licensingDueDate: string | null;
  insuranceDueDate: string | null;
  responsible: string | null;
  notes: string | null;
  active: boolean;
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

/**
 * Peça utilizada em um serviço de manutenção.
 * Os valores decimais podem chegar da API como string.
 */
export interface VehicleMaintenancePart {
  id: string;
  tenantId: string;
  maintenanceItemId: string;
  name: string;
  manufacturer: string | null;
  partNumber: string | null;
  supplier: string | null;
  quantity: DecimalValue;
  unitCost: DecimalValue;
  warrantyUntil: string | null;
  warrantyUntilOdometer: number | null;
  warrantyTerms: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Serviço executado dentro de uma operação de manutenção. */
export interface VehicleMaintenanceItem {
  id: string;
  tenantId: string;
  vehicleOperationId: string;
  maintenanceType: VehicleMaintenanceType;
  title: string;
  description: string | null;
  laborCost: DecimalValue;
  nextMaintenanceDate: string | null;
  nextMaintenanceOdometer: number | null;
  laborWarrantyUntil: string | null;
  laborWarrantyUntilOdometer: number | null;
  laborWarrantyTerms: string | null;
  parts: VehicleMaintenancePart[];
  createdAt: string;
  updatedAt: string;
}

/** Contrato de criação de uma peça de manutenção. */
export interface CreateVehicleMaintenancePartInput {
  name: string;
  manufacturer?: string;
  partNumber?: string;
  supplier?: string;
  quantity?: number;
  unitCost?: number;
  warrantyUntil?: string;
  warrantyUntilOdometer?: number;
  warrantyTerms?: string;
  notes?: string;
}

/** Contrato de criação de um serviço e de suas respectivas peças. */
export interface CreateVehicleMaintenanceItemInput {
  maintenanceType: VehicleMaintenanceType;
  title: string;
  description?: string;
  laborCost?: number;
  nextMaintenanceDate?: string;
  nextMaintenanceOdometer?: number;
  laborWarrantyUntil?: string;
  laborWarrantyUntilOdometer?: number;
  laborWarrantyTerms?: string;
  parts?: CreateVehicleMaintenancePartInput[];
}

export interface VehicleOperation {
  id: string;
  tenantId: string;
  vehicleId: string;
  userId: string;
  type: VehicleOperationType;
  fuelType?: VehicleFuelType | null;
  status: VehicleOperationStatus;
  financialStatus: VehicleFinancialStatus;
  date: string;
  dueDate?: string | null;
  odometer: number | null;
  title: string;
  description: string | null;
  amount: DecimalValue | null;
  liters: DecimalValue | null;
  pricePerLiter: DecimalValue | null;
  fullTank: boolean | null;
  station: string | null;
  maintenanceType: VehicleMaintenanceType | null;
  maintenanceItems?: VehicleMaintenanceItem[];
  workshop: string | null;
  partsCost: DecimalValue | null;
  laborCost: DecimalValue | null;
  nextMaintenanceDate: string | null;
  nextMaintenanceOdometer: number | null;
  warrantyUntil: string | null;
  expenseCategory: VehicleExpenseCategory | null;
  transactionId: string | null;
  transaction?: {
    id: string;
    accountId: string | null;
    categoryId: string | null;
    amount: DecimalValue;
    paymentMethod: string;
    date: string;
  } | null;
  createdAt: string;
  updatedAt: string;
}

export interface VehicleWithOperations extends Vehicle {
  operations: VehicleOperation[];
}

export interface VehicleFuelCycle {
  startDate: string;
  endDate: string;
  startOdometer: number;
  endOdometer: number;
  distanceKm: number;
  liters: number;
  totalAmount: DecimalValue;
  consumptionKmPerLiter: number;
  costPerKm: DecimalValue | null;
}

export interface VehicleFuelConsumption {
  vehicleId: string;
  vehicleName: string;
  plate: string;
  currentOdometer: number;
  tankCapacityLiters: number | null;
  theoreticalFullTankRangeKm: number | null;
  lastFullTankDate: string | null;
  lastFullTankOdometer: number | null;
  lastFullTankLiters: number | null;
  distanceSinceLastFullTank: number | null;
  partialLitersSinceLastFullTank: number | null;
  estimatedBaseCycleDistanceKm: number | null;
  lastCycleDistanceKm: number | null;
  lastCycleLiters: number | null;
  lastCycleConsumptionKmPerLiter: number | null;
  averageConsumptionKmPerLiter: number | null;
  projectionConsumptionKmPerLiter: number | null;
  estimatedRangeKm: number | null;
  estimatedNextFullTankOdometer: number | null;
  remainingKm: number | null;
  completedCyclesCount: number;
  recentCycles: VehicleFuelCycle[];
}

export interface VehicleDashboard {
  referenceMonth: string;
  summary: {
    activeVehicles: number;
    totalVehicles: number;
    monthlyPaidTotal: DecimalValue;
    monthlyFuelingTotal: DecimalValue;
    monthlyMaintenanceTotal: DecimalValue;
    monthlyOtherTotal: DecimalValue;
    monthlyPendingAmount: DecimalValue;
    monthlyPaidOperationCount: number;
    monthlyFuelingLiters: DecimalValue;
    averageConsumption: DecimalValue | null;
  };
  monthlyExpenses: Array<{
    referenceMonth: string;
    totalAmount: DecimalValue;
    fuelingAmount: DecimalValue;
    maintenanceAmount: DecimalValue;
    otherAmount: DecimalValue;
  }>;
  fuelConsumption: VehicleFuelConsumption[];
  fuelByType: Array<{
    fuelType: VehicleFuelType;
    amount: DecimalValue;
    liters: DecimalValue;
  }>;
  recentOperations: Array<{
    id: string;
    vehicle: { id: string; name: string; plate: string };
    type: VehicleOperationType;
    status: VehicleOperationStatus;
    financialStatus: VehicleFinancialStatus;
    date: string;
    title: string;
    amount: DecimalValue | null;
  }>;
}

export interface CreateVehicleInput {
  name: string;
  plate: string;
  brand: string;
  model: string;
  version?: string;
  manufactureYear?: number;
  modelYear?: number;
  color?: string;
  type?: VehicleType;
  fuelType?: VehicleFuelType;
  transmission?: VehicleTransmission;
  renavam?: string;
  chassis?: string;
  currentOdometer?: number;
  tankCapacity?: number | null;
  acquisitionValue?: number;
  acquisitionDate?: string;
  responsible?: string;
  notes?: string;
}

export type UpdateVehicleInput = Partial<CreateVehicleInput>;

export interface CreateVehicleOperationInput {
  vehicleId: string;
  type: VehicleOperationType;
  title: string;
  date: string;
  dueDate?: string;
  status?: VehicleOperationStatus;
  odometer?: number;
  description?: string;
  amount?: number;
  fuelType?: VehicleFuelType;
  liters?: number;
  pricePerLiter?: number;
  fullTank?: boolean;
  station?: string;
  maintenanceType?: VehicleMaintenanceType;
  maintenancePlanId?: string;
  createMaintenancePlan?: boolean;
  maintenanceItems?: CreateVehicleMaintenanceItemInput[];
  workshop?: string;
  partsCost?: number;
  laborCost?: number;
  nextMaintenanceDate?: string;
  nextMaintenanceOdometer?: number;
  warrantyUntil?: string;
  expenseCategory?: VehicleExpenseCategory;
  /** Valores separados para pagamento dividido de uma manutenção. */
  accountAmount?: number;
  creditCardAmount?: number;
  accountId?: string;
  categoryId?: string;
  subCategoryId?: string;
  paymentMethod?: "CASH" | "PIX" | "BANK_SLIP" | "DEBIT_CARD" | "CREDIT_CARD";
  creditCardId?: string;
  installmentCount?: number;
}
