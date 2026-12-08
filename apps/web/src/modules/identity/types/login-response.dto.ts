/**
 * Responsabilidade deste módulo: define os tipos compartilhados desta área.
 */
import type { User } from "./user";

/** Define o contrato de dados usado por `LoginResponseDto`. */
export interface LoginResponseDto {
  accessToken: string;
  user: User;
}
