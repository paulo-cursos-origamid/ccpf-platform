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
  variant = "default",
  headerClassName,
  numberClassName,
  headingClassName,
  titleClassName,
  descriptionClassName,
  contentClassName,
}: FormSectionProps) {
  return (
    <section className={cn(styles.section, variant === "plain" && styles.plain, className)}>
      <header className={cn(styles.header, headerClassName)}>
        {number !== undefined && (
          <span className={cn(styles.number, numberClassName)} aria-hidden="true">
            {number}
          </span>
        )}

        <div className={cn(styles.heading, headingClassName)}>
          <h3 className={cn(styles.title, titleClassName)}>{title}</h3>

          {description && (
            <p className={cn(styles.description, descriptionClassName)}>{description}</p>
          )}
        </div>
      </header>

      <div className={cn(styles.content, contentClassName)}>{children}</div>
    </section>
  );
}
