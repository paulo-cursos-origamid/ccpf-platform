"use client";

/**
 * Carrega os dados operacionais do domínio Veículos.
 *
 * A consulta das operações é feita por veículo porque a API disponibiliza
 * histórico individual. A verificação do tenant evita que respostas de um
 * Espaço anterior sobrescrevam os dados após uma troca de contexto.
 */
import { useCallback, useEffect, useState } from "react";

import { useTenantStore } from "@/modules/tenant/stores";

import { vehiclesService } from "../../services/vehicles.service";
import type {
  CreateVehicleInput,
  CreateVehicleOperationInput,
  UpdateVehicleInput,
  Vehicle,
  VehicleDashboard,
  VehicleOperation,
  VehicleMaintenancePlan,
} from "../../types/vehicle";

interface VehiclesState {
  vehicles: Vehicle[];
  dashboard: VehicleDashboard | null;
  operations: VehicleOperation[];
  maintenancePlans: VehicleMaintenancePlan[];
  loading: boolean;
  error: unknown;
}

const initialState: VehiclesState = {
  vehicles: [],
  dashboard: null,
  operations: [],
  maintenancePlans: [],
  loading: true,
  error: null,
};

export function useVehicles() {
  const activeTenantId = useTenantStore((state) => state.activeTenantId);
  const [state, setState] = useState<VehiclesState>(initialState);

  const load = useCallback(async () => {
    if (!activeTenantId) {
      setState({ ...initialState, loading: false });
      return;
    }

    const requestedTenantId = activeTenantId;

    setState((current) => ({
      ...current,
      loading: true,
      error: null,
    }));

    try {
      const [vehicles, dashboard, maintenancePlans] = await Promise.all([
        vehiclesService.list(),
        vehiclesService.dashboard(),
        vehiclesService.listMaintenancePlans(),
      ]);

      // Não mistura respostas caso o usuário tenha trocado de Espaço durante a consulta.
      if (useTenantStore.getState().activeTenantId !== requestedTenantId)
        return;

      const operationGroups = await Promise.all(
        vehicles.map((vehicle) => vehiclesService.listOperations(vehicle.id)),
      );

      if (useTenantStore.getState().activeTenantId !== requestedTenantId)
        return;

      setState({
        vehicles,
        dashboard,
        operations: operationGroups
          .flat()
          .sort(
            (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
          ),
        maintenancePlans,
        loading: false,
        error: null,
      });
    } catch (error) {
      if (useTenantStore.getState().activeTenantId !== requestedTenantId)
        return;

      setState((current) => ({
        ...current,
        loading: false,
        error,
      }));
    }
  }, [activeTenantId]);

  useEffect(() => {
    void load();
  }, [load]);

  const createVehicle = useCallback(
    async (data: CreateVehicleInput) => {
      const result = await vehiclesService.create(data);
      await load();
      return result;
    },
    [load],
  );

  const updateVehicle = useCallback(
    async (id: string, data: UpdateVehicleInput) => {
      const result = await vehiclesService.update(id, data);
      await load();
      return result;
    },
    [load],
  );

  const archiveVehicle = useCallback(
    async (id: string) => {
      const result = await vehiclesService.archive(id);
      await load();
      return result;
    },
    [load],
  );

  const createOperation = useCallback(
    async (data: CreateVehicleOperationInput) => {
      const result = await vehiclesService.createOperation(data);
      await load();
      return result;
    },
    [load],
  );

  const updateFueling = useCallback(
    async (id: string, data: { fullTank: boolean }) => {
      const result = await vehiclesService.updateFueling(id, data);
      // Recarrega operações e dashboard para recalcular os ciclos de consumo.
      await load();
      return result;
    },
    [load],
  );

  return {
    vehicles: state.vehicles,
    dashboard: state.dashboard,
    operations: state.operations,
    maintenancePlans: state.maintenancePlans,
    loading: state.loading,
    error: state.error,
    refresh: load,
    createVehicle,
    updateVehicle,
    archiveVehicle,
    createOperation,
    updateFueling,
  };
}
