/**
 * Responsabilidade deste módulo: organiza o componente e a interface desta área.
 */
import type { ReactNode } from "react";

/** Define o contrato de dados usado por `ModalProps`. */
export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  className?: string;
  closeOnOverlayClick?: boolean;
}
