/**
 * Responsabilidade deste módulo: organiza o componente e a interface desta área.
 */
import styles from "./Container.module.scss";

/** Define o contrato de dados usado por `ContainerProps`. */
interface ContainerProps {
  children: React.ReactNode;
}

/** Componente React `Container` que renderiza a interface responsável por esta parte da tela. */
export function Container({ children }: ContainerProps) {
  return (
    <main className={styles.container}>
      {children}
    </main>
  );
}