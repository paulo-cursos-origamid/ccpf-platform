/**
 * Responsabilidade deste módulo: organiza o componente e a interface desta área.
 */
"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Menu, UserRound, X } from "@/components/icons";

import { BrandIcon } from "@/components/shared/BrandIcon";
import { ThemeSwitch } from "@/components/ui/ThemeSwitch";

import styles from "./LandingHeader.module.scss";

/**
 * Cabeçalho público da Landing Page.
 *
 * Mantém a navegação exposta no desktop e recolhida em telas menores.
 * As ações de tema, login e cadastro permanecem disponíveis em todos
 * os tamanhos de tela.
 */
export function LandingHeader() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  /** Fecha o menu móvel depois que o usuário escolhe uma navegação. */
  function closeMenu() {
    setIsMenuOpen(false);
  }

  return (
    <header className={styles.header}>
      <div className={styles.container}>
        <Link href="/" className={styles.logo} onClick={closeMenu}>
          <BrandIcon className={styles.logoMark} size={34} aria-hidden="true" />
          <span>CCPF</span>
        </Link>

        <nav
          id="landing-navigation"
          className={`${styles.navigation} ${isMenuOpen ? styles.navigationOpen : ""}`}
          aria-label="Navegação principal"
        >
          <a href="#recursos" onClick={closeMenu}>Recursos</a>
          <a href="#espacos" onClick={closeMenu}>Espaços</a>
          <a href="#como-funciona" onClick={closeMenu}>Como funciona</a>
          <a href="#planos" onClick={closeMenu}>Planos</a>
        </nav>

        <div className={styles.actions}>
          <ThemeSwitch />

          <Link href="/login" className={styles.login} onClick={closeMenu}>
            <UserRound className={styles.actionIcon} size={17} aria-hidden="true" />
            <span>Entrar</span>
          </Link>

          <Link href="/register" className={styles.register} onClick={closeMenu}>
            <span>Começar agora</span>
            <ArrowRight className={styles.actionIcon} size={17} aria-hidden="true" />
          </Link>
        </div>

        <button
          type="button"
          className={styles.menuButton}
          onClick={() => setIsMenuOpen((isOpen) => !isOpen)}
          aria-label={isMenuOpen ? "Fechar menu de navegação" : "Abrir menu de navegação"}
          aria-expanded={isMenuOpen}
          aria-controls="landing-navigation"
        >
          {isMenuOpen ? (
            <X size={22} aria-hidden="true" />
          ) : (
            <Menu size={22} aria-hidden="true" />
          )}
        </button>
      </div>
    </header>
  );
}
