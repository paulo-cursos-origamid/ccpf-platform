/**
 * Centraliza as chamadas HTTP do domínio Veículos.
 *
 * O cliente compartilhado injeta o tenant ativo no header X-Tenant-Id,
 * mantendo o mesmo isolamento utilizado pelo restante do CCPF.
 */
import { api } from "@/lib/api/client";

import type {
  CreateVehicleInput,
  CreateVehicleOperationInput,
  UpdateVehicleInput,
  Vehicle,
  VehicleDashboard,
  VehicleOperation,
  VehicleWithOperations,
  VehicleMaintenancePlan,
  CreateVehicleMaintenancePlanInput,
  UpdateVehicleMaintenancePlanInput,
} from "../types/vehicle";

class VehiclesService {
  list() {
    return api.get<Vehicle[]>("/vehicles");
  }

  get(id: string) {
    return api.get<VehicleWithOperations>(`/vehicles/${id}`);
  }

  create(data: CreateVehicleInput) {
    return api.post<Vehicle>("/vehicles", data);
  }

  update(id: string, data: UpdateVehicleInput) {
    return api.patch<Vehicle>(`/vehicles/${id}`, data);
  }

  archive(id: string) {
    return api.post<{ id: string; archived: boolean }>(
      `/vehicles/${id}/archive`,
    );
  }

  dashboard() {
    return api.get<VehicleDashboard>("/vehicles/dashboard");
  }

  createOperation(data: CreateVehicleOperationInput) {
    return api.post<VehicleOperation>("/vehicles/operations", data);
  }

  updateFueling(id: string, data: { fullTank: boolean }) {
    return api.patch<{ id: string; fullTank: boolean | null }>(
      `/vehicles/operations/${id}/fueling`,
      data,
    );
  }

  listOperations(vehicleId: string) {
    return api.get<VehicleOperation[]>(`/vehicles/${vehicleId}/operations`);
  }

  listMaintenancePlans(vehicleId?: string) {
    const query = vehicleId
      ? `?vehicleId=${encodeURIComponent(vehicleId)}`
      : "";
    return api.get<VehicleMaintenancePlan[]>(
      `/vehicles/maintenance-plans${query}`,
    );
  }

  createMaintenancePlan(data: CreateVehicleMaintenancePlanInput) {
    return api.post<VehicleMaintenancePlan>(
      "/vehicles/maintenance-plans",
      data,
    );
  }

  updateMaintenancePlan(id: string, data: UpdateVehicleMaintenancePlanInput) {
    return api.patch<VehicleMaintenancePlan>(
      `/vehicles/maintenance-plans/${id}`,
      data,
    );
  }

  archiveMaintenancePlan(id: string) {
    return api.post<{ id: string; active: boolean }>(
      `/vehicles/maintenance-plans/${id}/archive`,
    );
  }
}

export const vehiclesService = new VehiclesService();
