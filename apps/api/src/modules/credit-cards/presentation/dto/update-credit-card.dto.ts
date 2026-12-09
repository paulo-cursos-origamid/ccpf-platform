import { PartialType } from '@nestjs/swagger';
import { CreateCreditCardDto } from './create-credit-card.dto';

/** Encapsula a responsabilidade de Update Credit Card Dto dentro da aplicação. */
export class UpdateCreditCardDto extends PartialType(CreateCreditCardDto) {}
