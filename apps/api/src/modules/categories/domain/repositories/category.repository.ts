import {
  Category,
  CategoryDomain,
  CategoryType,
  Prisma,
  SubCategory,
} from '@prisma/client';

/** Define o tipo usado por category With Relations na aplicação. */
export type CategoryWithRelations = Prisma.CategoryGetPayload<{
  include: {
    children: true;
    subCategories: true;
    domains: true;
  };
}>;

/** Estrutura tipada usada pela aplicação para category Data. */
export interface CategoryData {
  name: string;
  slug: string;
  type: CategoryType;
  description?: string | null;
  color?: string | null;
  icon?: string | null;
  isVehicleCategory?: boolean;
  isDomesticCategory?: boolean;
  isHealthCategory?: boolean;
  isTransportCategory?: boolean;
  isInvestmentCategory?: boolean;
  isOtherCategory?: boolean;
  parentId?: string | null;
  domains?: CategoryDomain[];
}

/** Estrutura tipada usada pela aplicação para sub Category Data. */
export interface SubCategoryData {
  name: string;
  slug: string;
  description?: string | null;
  color?: string | null;
  icon?: string | null;
}

/** Implementa o acesso persistente relacionado a Category, encapsulando consultas e comandos. */
export abstract class CategoryRepository {
  /** Executa a operação list sobre o contexto informado. */
  abstract list(
    tenantId: string,
    type?: CategoryType,
    domain?: CategoryDomain,
  ): Promise<CategoryWithRelations[]>;

  /** Executa a operação find By Id sobre o contexto informado. */
  abstract findById(
    tenantId: string,
    id: string,
  ): Promise<CategoryWithRelations | null>;

  /** Cria a ocorrência a partir dos dados fornecidos e devolve a entidade resultante. */
  abstract create(tenantId: string, data: CategoryData): Promise<Category>;

  /** Atualiza a ocorrência existente conforme os dados fornecidos. */
  abstract update(
    tenantId: string,
    id: string,
    data: Partial<CategoryData>,
  ): Promise<CategoryWithRelations>;

  /** Executa a operação soft Delete sobre o contexto informado. */
  abstract softDelete(tenantId: string, id: string): Promise<void>;

  /** Lista sub Categories aplicando os filtros e critérios definidos. */
  abstract listSubCategories(
    tenantId: string,
    categoryId: string,
  ): Promise<SubCategory[]>;

  /** Executa a operação find Sub Category sobre o contexto informado. */
  abstract findSubCategory(
    tenantId: string,
    categoryId: string,
    subCategoryId: string,
  ): Promise<SubCategory | null>;

  /** Cria sub Category após validar os dados recebidos. */
  abstract createSubCategory(
    tenantId: string,
    categoryId: string,
    data: SubCategoryData,
  ): Promise<SubCategory>;

  /** Atualiza sub Category preservando as regras da entidade. */
  abstract updateSubCategory(
    tenantId: string,
    categoryId: string,
    subCategoryId: string,
    data: Partial<SubCategoryData>,
  ): Promise<SubCategory>;

  /** Executa a operação soft Delete Sub Category sobre o contexto informado. */
  abstract softDeleteSubCategory(
    tenantId: string,
    categoryId: string,
    subCategoryId: string,
  ): Promise<void>;
}
