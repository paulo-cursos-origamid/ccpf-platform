/**
 * Responsabilidade deste módulo: organiza o componente e a interface desta área.
 */
import type { ButtonHTMLAttributes, ReactNode } from "react";

/** Define o tipo de dados usado por `ButtonProps`. */
export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  children: ReactNode;

  variant?: "primary" | "secondary" | "outline" | "ghost" | "danger";

  fullWidth?: boolean;

  loading?: boolean;
};

// import type { ButtonHTMLAttributes, ReactNode } from "react";

// export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
//   children: ReactNode;

//   variant?: "primary" | "secondary" | "outline" | "ghost" | "danger";

//   fullWidth?: boolean;

//   loading?: boolean;
// }
