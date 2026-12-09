import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/** Encapsula a responsabilidade de Admin Dashboard Users Dto dentro da aplicação. */
class AdminDashboardUsersDto {
  @ApiProperty({ example: 125 })
  total!: number;

  @ApiProperty({ example: 118 })
  active!: number;

  @ApiProperty({ example: 7 })
  inactive!: number;
}

/** Encapsula a responsabilidade de Admin Dashboard Tenants Dto dentro da aplicação. */
class AdminDashboardTenantsDto {
  @ApiProperty({ example: 32 })
  total!: number;

  @ApiProperty({ example: 28 })
  active!: number;

  @ApiProperty({ example: 2 })
  suspended!: number;

  @ApiProperty({ example: 2 })
  cancelled!: number;
}

/** Encapsula a responsabilidade de Admin Dashboard Subscriptions Dto dentro da aplicação. */
class AdminDashboardSubscriptionsDto {
  @ApiProperty({ example: 32 })
  total!: number;

  @ApiProperty({ example: 1 })
  pending!: number;

  @ApiProperty({ example: 4 })
  trialing!: number;

  @ApiProperty({ example: 23 })
  active!: number;

  @ApiProperty({ example: 2 })
  pastDue!: number;

  @ApiProperty({ example: 1 })
  suspended!: number;

  @ApiProperty({ example: 1 })
  cancelled!: number;

  @ApiProperty({ example: 0 })
  expired!: number;
}

/** Encapsula a responsabilidade de Admin Dashboard Billing Metric Dto dentro da aplicação. */
class AdminDashboardBillingMetricDto {
  @ApiProperty({ example: 18 })
  count!: number;

  @ApiProperty({ example: 14990.5 })
  amount!: number;
}

/** Encapsula a responsabilidade de Admin Dashboard Billing Dto dentro da aplicação. */
class AdminDashboardBillingDto {
  @ApiProperty({
    type: AdminDashboardBillingMetricDto,
  })
  paid!: AdminDashboardBillingMetricDto;

  @ApiProperty({
    type: AdminDashboardBillingMetricDto,
  })
  received!: AdminDashboardBillingMetricDto;

  @ApiProperty({
    type: AdminDashboardBillingMetricDto,
  })
  pending!: AdminDashboardBillingMetricDto;

  @ApiProperty({
    type: AdminDashboardBillingMetricDto,
  })
  overdue!: AdminDashboardBillingMetricDto;
}

/** Encapsula a responsabilidade de Admin Dashboard Monthly Count Dto dentro da aplicação. */
class AdminDashboardMonthlyCountDto {
  @ApiProperty({ example: 18 })
  current!: number;

  @ApiProperty({ example: 14 })
  previous!: number;
}

/** Encapsula a responsabilidade de Admin Dashboard Monthly Received Dto dentro da aplicação. */
class AdminDashboardMonthlyReceivedDto {
  @ApiProperty({ type: AdminDashboardBillingMetricDto })
  current!: AdminDashboardBillingMetricDto;

  @ApiProperty({ type: AdminDashboardBillingMetricDto })
  previous!: AdminDashboardBillingMetricDto;
}

/** Encapsula a responsabilidade de Admin Dashboard Monthly Comparison Dto dentro da aplicação. */
class AdminDashboardMonthlyComparisonDto {
  @ApiPropertyOptional({ type: AdminDashboardMonthlyCountDto })
  users?: AdminDashboardMonthlyCountDto;

  @ApiPropertyOptional({ type: AdminDashboardMonthlyCountDto })
  tenants?: AdminDashboardMonthlyCountDto;

  @ApiPropertyOptional({ type: AdminDashboardMonthlyCountDto })
  subscriptions?: AdminDashboardMonthlyCountDto;

  @ApiPropertyOptional({ type: AdminDashboardMonthlyReceivedDto })
  received?: AdminDashboardMonthlyReceivedDto;
}

/** Encapsula a responsabilidade de Admin Dashboard Summary Dto dentro da aplicação. */
export class AdminDashboardSummaryDto {
  @ApiPropertyOptional({
    type: AdminDashboardUsersDto,
  })
  users?: AdminDashboardUsersDto;

  @ApiPropertyOptional({
    type: AdminDashboardTenantsDto,
  })
  tenants?: AdminDashboardTenantsDto;

  @ApiPropertyOptional({
    type: AdminDashboardSubscriptionsDto,
  })
  subscriptions?: AdminDashboardSubscriptionsDto;

  @ApiPropertyOptional({
    type: AdminDashboardBillingDto,
  })
  billing?: AdminDashboardBillingDto;

  @ApiPropertyOptional({
    type: AdminDashboardMonthlyComparisonDto,
  })
  monthOverMonth?: AdminDashboardMonthlyComparisonDto;
}
