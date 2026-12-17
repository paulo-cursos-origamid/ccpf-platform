"use client";

import { cn } from "@/lib/utils";

import type { FormSectionProps } from "./FormSection.types";

import styles from "./FormSection.module.scss";

/**
 * Agrupa campos relacionados em uma seção consistente.
 *
 * O componente cuida apenas da apresentação. Validações, estados e
 * submissão permanecem sob responsabilidade do formulário consumidor.
 */
export function FormSection({
  title,
  description,
  number,
  children,
  className,
}: FormSectionProps) {
  return (
    <section className={cn(styles.section, className)}>
      <header className={styles.header}>
        {number !== undefined && (
          <span className={styles.number} aria-hidden="true">
            {number}
          </span>
        )}

        <div className={styles.heading}>
          <h3 className={styles.title}>{title}</h3>

          {description && (
            <p className={styles.description}>{description}</p>
          )}
        </div>
      </header>

      <div className={styles.content}>{children}</div>
    </section>
  );
}
