"use client";

/**
 * Prévia visual do domínio Veículos.
 *
 * Os dados desta tela são demonstrativos. Nenhuma ação persiste informações
 * ou consome a API; a implementação funcional será conectada posteriormente.
 */
import { useState } from "react";
import { ArrowRight, ArrowUpRight, Car, Plus } from "@/components/icons";

import styles from "./VehiclesPreview.module.scss";

type TabId = "overview" | "vehicles" | "operations" | "history";

const tabs: { id: TabId; label: string }[] = [
  { id: "overview", label: "Visão geral" },
  { id: "vehicles", label: "Gerenciamento" },
  { id: "operations", label: "Operações" },
  { id: "history", label: "Histórico" },
];

const vehicles = [
  {
    id: "1",
    name: "Corolla XEi",
    brand: "Toyota",
    year: "2022/2023",
    plate: "ABC1D23",
    mileage: "42.850 km",
    fuel: "Flex",
    status: "Em uso",
    statusType: "active",
    nextMaintenance: "Próxima revisão em 2.150 km",
    initials: "TC",
  },
  {
    id: "2",
    name: "Onix LT",
    brand: "Chevrolet",
    year: "2021/2022",
    plate: "DEF4G56",
    mileage: "68.320 km",
    fuel: "Flex",
    status: "Em uso",
    statusType: "active",
    nextMaintenance: "Troca de óleo em 680 km",
    initials: "CO",
  },
  {
    id: "3",
    name: "Nivus Highline",
    brand: "Volkswagen",
    year: "2024/2024",
    plate: "GHI7J89",
    mileage: "12.400 km",
    fuel: "Flex",
    status: "Atenção",
    statusType: "warning",
    nextMaintenance: "Revisão programada",
    initials: "VN",
  },
];

const operations = [
  {
    id: "1",
    title: "Abastecimento",
    vehicle: "Corolla XEi",
    date: "08 dez. 2026",
    detail: "Gasolina · 42 litros",
    amount: 252.0,
    status: "Pago",
  },
  {
    id: "2",
    title: "Troca de óleo",
    vehicle: "Onix LT",
    date: "06 dez. 2026",
    detail: "Manutenção preventiva",
    amount: 389.9,
    status: "Pago",
  },
  {
    id: "3",
    title: "Abastecimento",
    vehicle: "Nivus Highline",
    date: "04 dez. 2026",
    detail: "Etanol · 35 litros",
    amount: 139.65,
    status: "Pago",
  },
  {
    id: "4",
    title: "Seguro veicular",
    vehicle: "Corolla XEi",
    date: "02 dez. 2026",
    detail: "Despesa programada",
    amount: 215.0,
    status: "Pendente",
  },
];

const monthlyExpenses = [
  { label: "Combustível", amount: "R$ 1.245,80", percentage: 76 },
  { label: "Manutenção", amount: "R$ 680,00", percentage: 42 },
  { label: "Seguros", amount: "R$ 430,00", percentage: 27 },
  { label: "Outras despesas", amount: "R$ 215,00", percentage: 14 },
];

const history = [
  {
    date: "08 DEZ",
    title: "Abastecimento realizado",
    description: "Corolla XEi · 42 litros de gasolina",
    amount: "R$ 252,00",
  },
  {
    date: "06 DEZ",
    title: "Manutenção registrada",
    description: "Onix LT · Troca de óleo e filtros",
    amount: "R$ 389,90",
  },
  {
    date: "04 DEZ",
    title: "Abastecimento realizado",
    description: "Nivus Highline · 35 litros de etanol",
    amount: "R$ 139,65",
  },
  {
    date: "02 DEZ",
    title: "Despesa programada",
    description: "Corolla XEi · Seguro veicular",
    amount: "R$ 215,00",
  },
];

function formatCurrency(value: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);
}

export function VehiclesPreview() {
  const [activeTab, setActiveTab] = useState<TabId>("overview");
  const [notice, setNotice] = useState("");

  function handleNewVehicle() {
    setNotice(
      "Esta é uma prévia visual. O cadastro de veículos será habilitado na implementação funcional.",
    );
  }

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
          <span className={styles.demoBadge}>Prévia demonstrativa</span>
          <button
            type="button"
            className={styles.primaryButton}
            onClick={handleNewVehicle}
          >
            <Plus size={18} aria-hidden="true" />
            Novo veículo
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

      {activeTab === "overview" ? (
        <>
          <section className={styles.metrics} aria-label="Indicadores da frota">
            <article className={styles.metricCard}>
              <span className={styles.metricLabel}>Veículos cadastrados</span>
              <strong>03</strong>
              <small>Todos os veículos do Espaço</small>
              <span className={styles.metricIcon}><Car size={19} /></span>
            </article>

            <article className={styles.metricCard}>
              <span className={styles.metricLabel}>Despesas no mês</span>
              <strong>R$ 2.570,80</strong>
              <small className={styles.metricPositive}>
                <ArrowUpRight size={14} /> 8,4% em relação ao mês anterior
              </small>
              <span className={styles.metricIcon}>R$</span>
            </article>

            <article className={styles.metricCard}>
              <span className={styles.metricLabel}>Abastecimentos</span>
              <strong>R$ 1.245,80</strong>
              <small>12 abastecimentos registrados</small>
              <span className={styles.metricIcon}>⛽</span>
            </article>

            <article className={styles.metricCard}>
              <span className={styles.metricLabel}>Manutenções</span>
              <strong>02</strong>
              <small>1 revisão próxima do vencimento</small>
              <span className={styles.metricIcon}>⚙</span>
            </article>
          </section>

          <section className={styles.overviewGrid}>
            <div className={styles.panel}>
              <div className={styles.panelHeader}>
                <div>
                  <h2>Minha frota</h2>
                  <p>Resumo dos veículos cadastrados</p>
                </div>
                <button
                  type="button"
                  className={styles.textAction}
                  onClick={() => setActiveTab("vehicles")}
                >
                  Ver todos <ArrowRight size={15} />
                </button>
              </div>

              <div className={styles.vehicleList}>
                {vehicles.map((vehicle) => (
                  <article className={styles.vehicleRow} key={vehicle.id}>
                    <div className={styles.vehicleAvatar}>
                      <Car size={23} aria-hidden="true" />
                    </div>
                    <div className={styles.vehicleInfo}>
                      <strong>{vehicle.name}</strong>
                      <span>{vehicle.brand} · {vehicle.year}</span>
                      <small>{vehicle.plate} · {vehicle.mileage}</small>
                    </div>
                    <div className={styles.vehicleMeta}>
                      <span className={vehicle.statusType === "active" ? styles.statusActive : styles.statusWarning}>
                        {vehicle.status}
                      </span>
                      <small>{vehicle.nextMaintenance}</small>
                    </div>
                  </article>
                ))}
              </div>
            </div>

            <div className={styles.panel}>
              <div className={styles.panelHeader}>
                <div>
                  <h2>Despesas por categoria</h2>
                  <p>Distribuição dos custos em dezembro</p>
                </div>
              </div>

              <div className={styles.expenseTotal}>
                <strong>R$ 2.570,80</strong>
                <span>Total no período</span>
              </div>

              <div className={styles.expenseList}>
                {monthlyExpenses.map((expense) => (
                  <div className={styles.expenseItem} key={expense.label}>
                    <div className={styles.expenseItemHeader}>
                      <span>{expense.label}</span>
                      <strong>{expense.amount}</strong>
                    </div>
                    <div className={styles.progressTrack}>
                      <span style={{ width: `${expense.percentage}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className={styles.panel}>
            <div className={styles.panelHeader}>
              <div>
                <h2>Movimentações recentes</h2>
                <p>Últimos registros da frota</p>
              </div>
              <button
                type="button"
                className={styles.textAction}
                onClick={() => setActiveTab("operations")}
              >
                Ver operações <ArrowRight size={15} />
              </button>
            </div>
            <div className={styles.operationList}>
              {operations.slice(0, 3).map((operation) => (
                <div className={styles.operationRow} key={operation.id}>
                  <div className={styles.operationIcon}><Car size={18} /></div>
                  <div className={styles.operationInfo}>
                    <strong>{operation.title}</strong>
                    <span>{operation.vehicle} · {operation.date}</span>
                  </div>
                  <strong className={styles.operationAmount}>
                    {formatCurrency(operation.amount)}
                  </strong>
                </div>
              ))}
            </div>
          </section>
        </>
      ) : null}

      {activeTab === "vehicles" ? (
        <section className={styles.panel}>
          <div className={styles.panelHeader}>
            <div>
              <h2>Veículos cadastrados</h2>
              <p>Informações e situação de cada veículo</p>
            </div>
            <span className={styles.countBadge}>03 veículos</span>
          </div>
          <div className={styles.vehicleGrid}>
            {vehicles.map((vehicle) => (
              <article className={styles.vehicleCard} key={vehicle.id}>
                <div className={styles.vehicleCardTop}>
                  <div className={styles.vehicleAvatarLarge}><Car size={30} /></div>
                  <span className={vehicle.statusType === "active" ? styles.statusActive : styles.statusWarning}>
                    {vehicle.status}
                  </span>
                </div>
                <h3>{vehicle.name}</h3>
                <p>{vehicle.brand} · {vehicle.year}</p>
                <div className={styles.vehicleDetails}>
                  <span>Placa <strong>{vehicle.plate}</strong></span>
                  <span>Quilometragem <strong>{vehicle.mileage}</strong></span>
                  <span>Combustível <strong>{vehicle.fuel}</strong></span>
                </div>
                <div className={styles.maintenanceNotice}>{vehicle.nextMaintenance}</div>
              </article>
            ))}
          </div>
        </section>
      ) : null}

      {activeTab === "operations" ? (
        <section className={styles.panel}>
          <div className={styles.panelHeader}>
            <div>
              <h2>Operações da frota</h2>
              <p>Abastecimentos, manutenções e despesas registradas</p>
            </div>
            <span className={styles.countBadge}>Dezembro de 2026</span>
          </div>
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Operação</th>
                  <th>Veículo</th>
                  <th>Data</th>
                  <th>Valor</th>
                  <th>Situação</th>
                </tr>
              </thead>
              <tbody>
                {operations.map((operation) => (
                  <tr key={operation.id}>
                    <td>
                      <strong>{operation.title}</strong>
                      <small>{operation.detail}</small>
                    </td>
                    <td>{operation.vehicle}</td>
                    <td>{operation.date}</td>
                    <td className={styles.operationAmount}>{formatCurrency(operation.amount)}</td>
                    <td>
                      <span className={operation.status === "Pago" ? styles.statusActive : styles.statusWarning}>
                        {operation.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      {activeTab === "history" ? (
        <section className={styles.panel}>
          <div className={styles.panelHeader}>
            <div>
              <h2>Histórico de atividades</h2>
              <p>Linha do tempo das movimentações dos veículos</p>
            </div>
            <span className={styles.countBadge}>Últimos registros</span>
          </div>
          <div className={styles.timeline}>
            {history.map((item, index) => (
              <article className={styles.timelineItem} key={`${item.date}-${index}`}>
                <time>{item.date}</time>
                <span className={styles.timelineMarker} />
                <div className={styles.timelineContent}>
                  <div>
                    <strong>{item.title}</strong>
                    <p>{item.description}</p>
                  </div>
                  <strong>{item.amount}</strong>
                </div>
              </article>
            ))}
          </div>
        </section>
      ) : null}

      <footer className={styles.footerNote}>
        <span>Dados ilustrativos para demonstração da interface.</span>
        <span>Os lançamentos reais serão integrados ao financeiro do CCPF.</span>
      </footer>
    </main>
  );
}
