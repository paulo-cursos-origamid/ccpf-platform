/**
 * Responsabilidade deste módulo: organiza o componente e a interface desta área.
 */
import styles from "./Pagination.module.scss";

/** Define o contrato de dados usado por `PaginationProps`. */
interface PaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  disabled?: boolean;
}

/**
 * Navegação compartilhada entre páginas de listagens.
 * Recebe a página atual e a quantidade total de páginas,
 * deixando o controle dos dados sob responsabilidade do componente consumidor.
 */
export function Pagination({
  page,
  totalPages,
  onPageChange,
  disabled = false,
}: PaginationProps) {
  if (totalPages <= 1) return null;

  return (
    <nav className={styles.pagination} aria-label="Navegação entre páginas">
      <span className={styles.info}>
        Página {page} de {totalPages}
      </span>

      <div className={styles.actions}>
        <button
          type="button"
          className={styles.button}
          onClick={() => onPageChange(Math.max(1, page - 1))}
          disabled={disabled || page <= 1}
          aria-label="Página anterior"
        >
          Anterior
        </button>

        <button
          type="button"
          className={styles.button}
          onClick={() => onPageChange(Math.min(totalPages, page + 1))}
          disabled={disabled || page >= totalPages}
          aria-label="Próxima página"
        >
          Próxima
        </button>
      </div>
    </nav>
  );
}
