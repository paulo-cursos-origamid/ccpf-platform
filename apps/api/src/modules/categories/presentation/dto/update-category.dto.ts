import { PartialType } from '@nestjs/swagger';
import { CreateCategoryDto } from './create-category.dto';

/** Encapsula a responsabilidade de Update Category Dto dentro da aplicação. */
export class UpdateCategoryDto extends PartialType(CreateCategoryDto) {}
