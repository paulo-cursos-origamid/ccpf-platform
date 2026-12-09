import { SubscriptionPlanChangeType } from '../enums/subscription-plan-change-type.enum';
import { SubscriptionStatus } from '../enums/subscription-status.enum';

/** Representa Subscription no domínio e concentra suas validações e alterações de estado. */
export class SubscriptionEntity {
  constructor(
    public readonly id: string,
    public readonly tenantId: string,
    public planId: string,
    public planPriceId: string | null,
    public status: SubscriptionStatus,
    public readonly startedAt: Date,
    public currentPeriodStart: Date,
    public currentPeriodEnd: Date,
    public billingDay: number | null,
    public nextBillingDate: Date | null,
    public trialEndsAt: Date | null,
    public cancelledAt: Date | null,
    public readonly createdAt: Date,
    public updatedAt: Date,
    public pendingPlanId: string | null = null,
    public pendingPlanPriceId: string | null = null,
    public pendingPlanChangeType: SubscriptionPlanChangeType | null = null,
    public pendingPlanEffectiveAt: Date | null = null,
    public pendingPlanInvoiceId: string | null = null,
    public pendingBillingDay: number | null = null,
  ) {}

  get isTrial(): boolean {
    return this.status === SubscriptionStatus.TRIALING;
  }

  get isActive(): boolean {
    return this.status === SubscriptionStatus.ACTIVE;
  }

  get isPending(): boolean {
    return this.status === SubscriptionStatus.PENDING;
  }

  get hasPendingPlanChange(): boolean {
    return this.pendingPlanId !== null;
  }

  get isLifetime(): boolean {
    return this.planPriceId === null
      ? false
      : this.nextBillingDate === null && this.billingDay === null;
  }

  /** Avalia a condição relacionada a trial Expired. */
  hasTrialExpired(referenceDate: Date = new Date()): boolean {
    return (
      this.isTrial &&
      this.trialEndsAt !== null &&
      this.trialEndsAt.getTime() <= referenceDate.getTime()
    );
  }

  get hasCommercialAccess(): boolean {
    if (this.isActive) return true;
    if (this.isTrial) return !this.hasTrialExpired();
    return false;
  }

  get isInactive(): boolean {
    return [
      SubscriptionStatus.CANCELLED,
      SubscriptionStatus.EXPIRED,
      SubscriptionStatus.SUSPENDED,
    ].includes(this.status);
  }

  /** Executa a operação change Plan sobre o contexto informado. */
  changePlan(
    planId: string,
    planPriceId: string | null,
    updatedAt: Date = new Date(),
  ): void {
    this.planId = planId;
    this.planPriceId = planPriceId;
    this.updatedAt = updatedAt;
  }

  /** Executa a operação schedule Upgrade sobre o contexto informado. */
  scheduleUpgrade(
    planId: string,
    planPriceId: string | null,
    invoiceId: string,
    pendingBillingDay: number | null,
    effectiveAt: Date = new Date(),
    updatedAt: Date = new Date(),
  ): void {
    this.pendingPlanId = planId;
    this.pendingPlanPriceId = planPriceId;
    this.pendingPlanChangeType = SubscriptionPlanChangeType.UPGRADE;
    this.pendingPlanEffectiveAt = effectiveAt;
    this.pendingPlanInvoiceId = invoiceId;
    this.pendingBillingDay = pendingBillingDay;
    this.updatedAt = updatedAt;
  }

  /** Executa a operação schedule Downgrade sobre o contexto informado. */
  scheduleDowngrade(
    planId: string,
    planPriceId: string | null,
    pendingBillingDay: number | null,
    effectiveAt: Date,
    updatedAt: Date = new Date(),
  ): void {
    this.pendingPlanId = planId;
    this.pendingPlanPriceId = planPriceId;
    this.pendingPlanChangeType = SubscriptionPlanChangeType.DOWNGRADE;
    this.pendingPlanEffectiveAt = effectiveAt;
    this.pendingPlanInvoiceId = null;
    this.pendingBillingDay = pendingBillingDay;
    this.updatedAt = updatedAt;
  }

  /** Executa a operação apply Pending Plan sobre o contexto informado. */
  applyPendingPlan(
    billingDay: number | null,
    nextBillingDate: Date | null,
    currentPeriodStart: Date,
    currentPeriodEnd: Date,
    updatedAt: Date = new Date(),
  ): void {
    if (this.pendingPlanId === null) {
      return;
    }

    this.planId = this.pendingPlanId;
    this.planPriceId = this.pendingPlanPriceId;
    this.billingDay = billingDay;
    this.nextBillingDate = nextBillingDate;
    this.currentPeriodStart = currentPeriodStart;
    this.currentPeriodEnd = currentPeriodEnd;
    this.clearPendingPlanChange(updatedAt);
  }

  /** Executa a operação clear Pending Plan Change sobre o contexto informado. */
  clearPendingPlanChange(updatedAt: Date = new Date()): void {
    this.pendingPlanId = null;
    this.pendingPlanPriceId = null;
    this.pendingPlanChangeType = null;
    this.pendingPlanEffectiveAt = null;
    this.pendingPlanInvoiceId = null;
    this.pendingBillingDay = null;
    this.updatedAt = updatedAt;
  }

  /** Executa a operação mark As Pending sobre o contexto informado. */
  markAsPending(updatedAt: Date = new Date()): void {
    this.status = SubscriptionStatus.PENDING;
    this.cancelledAt = null;
    this.trialEndsAt = null;
    this.updatedAt = updatedAt;
  }

  /** Cancela a ocorrência, respeitando as regras de estado vigentes. */
  cancel(cancelledAt: Date = new Date()): void {
    this.status = SubscriptionStatus.CANCELLED;
    this.cancelledAt = cancelledAt;
    this.updatedAt = cancelledAt;
  }

  /** Ativa a ocorrência e aplica as regras necessárias à transição. */
  activate(updatedAt: Date = new Date()): void {
    this.status = SubscriptionStatus.ACTIVE;
    this.cancelledAt = null;
    this.updatedAt = updatedAt;
  }

  /** Executa a operação mark As Past Due sobre o contexto informado. */
  markAsPastDue(updatedAt: Date = new Date()): void {
    this.status = SubscriptionStatus.PAST_DUE;
    this.updatedAt = updatedAt;
  }

  /** Executa a operação suspend sobre o contexto informado. */
  suspend(updatedAt: Date = new Date()): void {
    this.status = SubscriptionStatus.SUSPENDED;
    this.updatedAt = updatedAt;
  }

  /** Executa a operação expire sobre o contexto informado. */
  expire(updatedAt: Date = new Date()): void {
    this.status = SubscriptionStatus.EXPIRED;
    this.updatedAt = updatedAt;
  }
}
