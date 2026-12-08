/**
 * Responsabilidade deste módulo: organiza o componente e a interface desta área.
 */
import { BrandIcon } from "@/components/shared/BrandIcon";
import styles from "./AuthHeader.module.scss";

/** Define o contrato de dados usado por `AuthHeaderProps`. */
interface AuthHeaderProps {
  title: string;
  subtitle: string;
}

/** Componente React `AuthHeader` que renderiza a interface responsável por esta parte da tela. */
export function AuthHeader({ title, subtitle }: AuthHeaderProps) {
  return (
    <header className={styles.header}>
      <div className={styles.logo}>
      <BrandIcon size={32} aria-hidden="true" />
      <span>CCPF</span>
    </div>

      <h1 className={styles.title}>{title}</h1>

      <p className={styles.subtitle}>{subtitle}</p>
    </header>
  );
}
