"use client";

import { useEffect, useState } from "react";

import { Header } from "./Header";
import { Sidebar } from "./Sidebar";
import { Container } from "./Container";
import { Breadcrumbs } from "./Breadcrumbs";

import styles from "./AppLayout.module.scss";

interface Props {
  children: React.ReactNode;
}

/**
 * Coordena a estrutura principal e o estado da navegação mobile.
 * O drawer é sobreposto ao conteúdo para preservar a largura da página.
 */
export function AppLayout({ children }: Props) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!isMobileMenuOpen) return;

    // Preserva o scroll anterior e impede rolagem do conteúdo sob o drawer.
    const previousOverflow = document.body.style.overflow;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsMobileMenuOpen(false);
      }
    }

    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isMobileMenuOpen]);

  function closeMobileMenu() {
    setIsMobileMenuOpen(false);
  }

  return (
    <div className={styles.layout}>
      <Header
        isMenuOpen={isMobileMenuOpen}
        onMenuClick={() => setIsMobileMenuOpen((current) => !current)}
      />

      <div className={styles.body}>
        {isMobileMenuOpen && (
          <button
            type="button"
            className={styles.overlay}
            aria-label="Fechar menu lateral"
            onClick={closeMobileMenu}
          />
        )}

        <Sidebar
          isMobileOpen={isMobileMenuOpen}
          onNavigate={closeMobileMenu}
        />

        <Container>
          <Breadcrumbs />
          {children}
        </Container>
      </div>
    </div>
  );
}
