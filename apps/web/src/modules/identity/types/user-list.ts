/** Define os valores categóricos relacionados a `UserRole`. */
/**
 * Responsabilidade deste módulo: define os tipos compartilhados desta área.
 */
export enum UserRole {
  USER = "USER",
  ADMIN = "ADMIN",
  MANAGER = "MANAGER",
  SUPPORT = "SUPPORT",
}
/** Define o contrato de dados usado por `UserListItem`. */
export interface UserListItem {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  emailVerified: boolean;
  createdAt: string;
  updatedAt: string;
  lastLoginAt: string | null;
}

/** Define o contrato de dados usado por `ListUsersQuery`. */
export interface ListUsersQuery {
  page?: number;
  limit?: number;
  search?: string;
}

/** Define o contrato de dados usado por `ListUsersPagination`. */
export interface ListUsersPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

/** Define o contrato de dados usado por `ListUsersResponse`. */
export interface ListUsersResponse {
  users: UserListItem[];
  pagination: ListUsersPagination;
}
