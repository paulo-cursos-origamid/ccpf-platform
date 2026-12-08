/**
 * Responsabilidade deste módulo: organiza o componente e a interface desta área.
 */
import { BrandIcon } from "@/components/shared/BrandIcon";
import styles from "./Logo.module.scss";

/** Componente React `Logo` que renderiza a interface responsável por esta parte da tela. */
export function Logo() {
  return (
    <div className={styles.logo}>
      <BrandIcon size={32} />
      <span>CCPF</span>
    </div>
  );
}
