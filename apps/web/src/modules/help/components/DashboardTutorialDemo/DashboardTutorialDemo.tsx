/**
 * Responsabilidade deste módulo: organiza o componente e a interface desta área.
 */
"use client";

import { useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import type { DashboardFinancial } from "@/modules/dashboard/components/TenantDashboard/dashboard.types";
import { FinancialSummary } from "@/modules/dashboard/components/FinancialSummary/FinancialSummary";
import { CashFlowChart } from "@/modules/dashboard/components/CashFlowChart/CashFlowChart";
import { ExpensesByCategory } from "@/modules/dashboard/components/ExpensesByCategory/ExpensesByCategory";
import dashboardStyles from "@/modules/dashboard/components/TenantDashboard/TenantDashboard.module.scss";
import styles from "./DashboardTutorialDemo.module.scss";

const categoryColors = ["#047857", "#fbb755", "#6366f1", "#0ea5e9", "#ec4899"];

const categoryExpenses = [
  { name: "Moradia", value: 1250 },
  { name: "Alimentação", value: 680 },
  { name: "Transporte", value: 320 },
  { name: "Saúde", value: 180 },
  { name: "Lazer", value: 150 },
];

const cardExpenses = [
  { month: "Jul", total: 820 },
  { month: "Ago", total: 1140 },
  { month: "Set", total: 960 },
  { month: "Out", total: 1380 },
  { month: "Nov", total: 1120 },
  { month: "Dez", total: 1540 },
];

/** Implementa o comportamento exportado `currentMonth` neste módulo. */
function currentMonth(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(new Date());

  const year = parts.find((part) => part.type === "year")?.value ?? "2026";
  const month = parts.find((part) => part.type === "month")?.value ?? "12";

  return `${year}-${month}`;
}

/** Implementa o comportamento exportado `shiftMonth` neste módulo. */
function shiftMonth(month: string, offset: number): string {
  const [year, monthNumber] = month.split("-").map(Number);
  const date = new Date(Date.UTC(year, monthNumber - 1 + offset, 1));

  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

/** Implementa o comportamento exportado `monthLabel` neste módulo. */
function monthLabel(month: string): string {
  const [year, monthNumber] = month.split("-").map(Number);

  return new Intl.DateTimeFormat("pt-BR", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, monthNumber - 1, 1)));
}

/** Implementa o comportamento exportado `buildFinancialData` neste módulo. */
function buildFinancialData(selectedMonth: string): DashboardFinancial {
  const monthNumber = Number(selectedMonth.slice(5, 7));
  const variation = 0.92 + (monthNumber % 5) * 0.04;
  const income = Math.round(5800 * variation);
  const expense = Math.round(2350 * variation);

  const chart = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(
      Date.UTC(
        Number(selectedMonth.slice(0, 4)),
        monthNumber - 1 - (5 - index),
        1,
      ),
    );

    return {
      month: new Intl.DateTimeFormat("pt-BR", {
        month: "short",
        timeZone: "UTC",
      }).format(date),
      receitas: Math.round((4700 + index * 210) * variation),
      despesas: Math.round((2100 + index * 85) * variation),
    };
  });

  return {
    income,
    expense,
    previousIncome: Math.round(income * 0.9),
    previousExpense: Math.round(expense * 1.08),
    chart,
    recent: [],
  };
}

/** Implementa o comportamento exportado `formatCurrency` neste módulo. */
function formatCurrency(value: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);
}

/**
 * Demonstra a composição real do Dashboard com dados locais fictícios.
 * Os componentes financeiros originais são reutilizados sem acessar a API.
 */
export function DashboardTutorialDemo() {
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const financial = buildFinancialData(selectedMonth);
  const closingBalance = 8450 + financial.income - financial.expense;

  return (
    <section
      className={styles.demo}
      aria-label="Demonstração interativa do Dashboard financeiro"
    >
      <header className={styles.demoHeader}>
        <div>
          <span className={styles.eyebrow}>DEMONSTRAÇÃO INTERATIVA</span>
          <h3>Dashboard financeiro</h3>
          <p>Explore os indicadores e gráficos com valores de exemplo.</p>
        </div>
        <span className={styles.demoBadge}>Dados fictícios</span>
      </header>

      <section
        className={dashboardStyles.monthSelector}
        aria-label="Competência do dashboard demonstrativo"
      >
        <div>
          <span className={dashboardStyles.monthSelectorLabel}>
            Competência
          </span>
          <strong>{monthLabel(selectedMonth)}</strong>
        </div>

        <div className={dashboardStyles.monthSelectorControls}>
          <button
            type="button"
            aria-label="Mês anterior"
            onClick={() => setSelectedMonth((month) => shiftMonth(month, -1))}
          >
            ‹
          </button>
          <input
            type="month"
            aria-label="Selecionar competência"
            value={selectedMonth}
            onChange={(event) => {
              if (event.target.value) setSelectedMonth(event.target.value);
            }}
          />
          <button
            type="button"
            aria-label="Próximo mês"
            onClick={() => setSelectedMonth((month) => shiftMonth(month, 1))}
          >
            ›
          </button>
        </div>
      </section>

      <FinancialSummary
        closingBalance={closingBalance}
        closingBalanceLoading={false}
        closingBalanceError={false}
        previousClosingBalance={0}
        previousClosingBalanceLoading={false}
        previousClosingBalanceError={false}
        transactionsLoading={false}
        transactionsError={false}
        paymentMethodsLoading={false}
        paymentMethodsError={false}
        previousTransactionsLoading={false}
        previousTransactionsError={false}
        previousPaymentMethodsLoading={false}
        previousPaymentMethodsError={false}
        financial={financial}
      />

      <section
        className={`${dashboardStyles.dashboardPanel} ${dashboardStyles.creditCardOverview}`}
        aria-label="Resumo demonstrativo dos cartões de crédito"
      >
        <div className={dashboardStyles.dashboardPanelHeading}>
          <div>
            <h2>Cartões de crédito</h2>
            <p>Limites disponíveis e faturas em aberto</p>
          </div>
          <span className={styles.panelLink}>Ver cartões</span>
        </div>

        <div className={dashboardStyles.creditCardChartSection}>
          <div className={dashboardStyles.creditCardChartHeading}>
            <h3>Gastos dos últimos 6 meses</h3>
            <span>Despesas lançadas nas faturas</span>
          </div>

          <div className={dashboardStyles.creditCardChart}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={cardExpenses}
                margin={{ top: 12, right: 12, left: 4, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="month" />
                <YAxis
                  tickFormatter={(value: number) =>
                    value.toLocaleString("pt-BR", {
                      notation: "compact",
                      maximumFractionDigits: 1,
                    })
                  }
                />
                <Tooltip
                  formatter={(value) => [
                    formatCurrency(Number(value)),
                    "Despesas",
                  ]}
                />
                <Bar
                  dataKey="total"
                  name="Despesas"
                  fill="var(--accent-primary)"
                  radius={[5, 5, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className={dashboardStyles.creditCardMetrics}>
          <article className={dashboardStyles.creditCardMetric}>
            <span>Limite total</span>
            <strong>{formatCurrency(12000)}</strong>
          </article>
          <article className={dashboardStyles.creditCardMetric}>
            <span>Limite comprometido</span>
            <strong>{formatCurrency(3850)}</strong>
          </article>
          <article className={dashboardStyles.creditCardMetric}>
            <span>Limite disponível</span>
            <strong>{formatCurrency(8150)}</strong>
          </article>
          <article className={dashboardStyles.creditCardMetric}>
            <span>Faturas em aberto</span>
            <strong>{formatCurrency(1540)}</strong>
            <small>2 faturas</small>
          </article>
        </div>
      </section>

      <section
        className={dashboardStyles.dashboardFinancialGrid}
        aria-label="Análises financeiras demonstrativas"
      >
        <CashFlowChart
          loading={false}
          hasErrors={false}
          financial={financial}
        />

        <ExpensesByCategory
          financialLoading={false}
          transactionsError={false}
          categoryExpenses={categoryExpenses}
          categoryColors={categoryColors}
        />
      </section>

      <footer className={styles.demoNotice}>
        <span aria-hidden="true">ⓘ</span>
        Os valores desta demonstração são fictícios. Navegar pelas competências
        altera apenas os dados de exemplo e não modifica sua conta.
      </footer>
    </section>
  );
}
