/**
 * Responsabilidade deste módulo: organiza o componente e a interface desta área.
 */
import styles from "./LoginCard.module.scss";

/** Define o contrato de dados usado por `LoginCardProps`. */
interface LoginCardProps {
  children: React.ReactNode;
}

/** Componente React `LoginCard` que renderiza a interface responsável por esta parte da tela. */
export function LoginCard({ children }: LoginCardProps) {
  return (
    <section className={styles.wrapper}>
      <div className={styles.card}>{children}</div>
    </section>
  );
}
