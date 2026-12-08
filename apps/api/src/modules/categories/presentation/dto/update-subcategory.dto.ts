import { PartialType } from '@nestjs/swagger';
import { CreateSubCategoryDto } from './create-subcategory.dto';

/** Encapsula a responsabilidade de Update Sub Category Dto dentro da aplicação. */
export class UpdateSubCategoryDto extends PartialType(CreateSubCategoryDto) {}
