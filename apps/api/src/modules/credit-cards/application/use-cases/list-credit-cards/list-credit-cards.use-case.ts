import { Injectable } from '@nestjs/common';

import { TenantMemberRepository } from '../../../../tenant/domain/repositories/tenant-member.repository';
import { CreditCardRepository } from '../../../domain/repositories/credit-card.repository';
import {
  CreditCardOutput,
  toCreditCardOutput,
} from '../../dto/credit-card.output';
import { ensureActiveTenantMember } from '../../policies/credit-card-access.policy';

/** Dados recebidos pela operação List Credit Cards. */
export interface ListCreditCardsInput {
  userId: string;
  tenantId: string;
}

/** Implementa o caso de uso List Credit Cards, aplicando as regras da operação e coordenando os componentes necessários. */
@Injectable()
export class ListCreditCardsUseCase {
  constructor(
    private readonly creditCardRepository: CreditCardRepository,
    private readonly tenantMemberRepository: TenantMemberRepository,
  ) {}

  /** Executa o caso de uso com os dados recebidos e aplica as regras da operação. */
  async execute(input: ListCreditCardsInput): Promise<CreditCardOutput[]> {
    await ensureActiveTenantMember(
      this.tenantMemberRepository,
      input.tenantId,
      input.userId,
    );

    const cards = await this.creditCardRepository.findMany(input.tenantId);

    return cards.map(toCreditCardOutput);
  }
}
