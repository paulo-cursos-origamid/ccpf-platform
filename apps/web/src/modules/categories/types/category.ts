/** Define o tipo de dados usado por `CategoryType`. */
/**
 * Responsabilidade deste módulo: define os tipos compartilhados desta área.
 */
export type CategoryType = "INCOME" | "EXPENSE";

/** Define o tipo de dados usado por `CategoryDomain`. */
export type CategoryDomain =
  | "DOMESTIC"
  | "HEALTH"
  | "TRANSPORT"
  | "VEHICLES"
  | "INVESTMENTS"
  | "OTHER";

/** Define o contrato de dados usado por `CategoryDomainLink`. */
export interface CategoryDomainLink {
  categoryId: string;
  domain: CategoryDomain;
}

/** Define o contrato de dados usado por `Category`. */
export interface Category {
  id: string;
  tenantId: string;
  name: string;
  slug: string;
  type: CategoryType;
  description?: string | null;
  color?: string | null;
  icon?: string | null;
  isVehicleCategory: boolean;
  isDomesticCategory: boolean;
  isHealthCategory: boolean;
  isTransportCategory: boolean;
  isInvestmentCategory: boolean;
  isOtherCategory: boolean;
  domains?: CategoryDomainLink[];
  parentId?: string | null;
  children?: Category[];
  subCategories?: SubCategory[];
  createdAt?: string;
  updatedAt?: string;
}

/** Define o contrato de dados usado por `SubCategory`. */
export interface SubCategory {
  id: string;
  categoryId: string;
  name: string;
  slug: string;
  description?: string | null;
  color?: string | null;
  icon?: string | null;
}

/** Define o contrato de dados usado por `SaveCategoryInput`. */
export interface SaveCategoryInput {
  name: string;
  type: CategoryType;
  description?: string;
  color?: string;
  icon?: string;
  isVehicleCategory?: boolean;
  isDomesticCategory?: boolean;
  isHealthCategory?: boolean;
  isTransportCategory?: boolean;
  isInvestmentCategory?: boolean;
  isOtherCategory?: boolean;
  domains?: CategoryDomain[];
  parentId?: string | null;
}

/** Define o contrato de dados usado por `SaveSubCategoryInput`. */
export interface SaveSubCategoryInput {
  name: string;
  description?: string;
  color?: string;
  icon?: string;
}
