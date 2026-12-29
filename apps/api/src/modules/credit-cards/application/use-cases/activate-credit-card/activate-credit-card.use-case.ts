import { Injectable, NotFoundException } from '@nestjs/common';

import { TenantMemberRepository } from '../../../../tenant/domain/repositories/tenant-member.repository';
import { CreditCardRepository } from '../../../domain/repositories/credit-card.repository';
import {
  CreditCardOutput,
  toCreditCardOutput,
} from '../../dto/credit-card.output';
import { ensureTenantCardManager } from '../../policies/credit-card-access.policy';

/** Dados necessários para ativar um cartão dentro do Espaço ativo. */
export interface ActivateCreditCardInput {
  userId: string;
  tenantId: string;
  cardId: string;
}

/** Coordena autorização, transição de domínio e persistência do estado do cartão. */
@Injectable()
export class ActivateCreditCardUseCase {
  constructor(
    private readonly creditCardRepository: CreditCardRepository,
    private readonly tenantMemberRepository: TenantMemberRepository,
  ) {}

  async execute(input: ActivateCreditCardInput): Promise<CreditCardOutput> {
    await ensureTenantCardManager(
      this.tenantMemberRepository,
      input.tenantId,
      input.userId,
    );

    const card = await this.creditCardRepository.findById(
      input.cardId,
      input.tenantId,
    );

    if (!card) {
      throw new NotFoundException('Credit card not found');
    }

    card.activate();

    const updated = await this.creditCardRepository.update(
      card,
      input.tenantId,
    );

    return toCreditCardOutput(updated);
  }
}
