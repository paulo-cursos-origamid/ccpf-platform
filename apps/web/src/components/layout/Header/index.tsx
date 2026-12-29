"use client";

import { useRouter } from "next/navigation";

import { NotificationBell } from "@/modules/notifications/components";
import { Menu, User, X, LogOut } from "@/components/icons";
import { ThemeSwitch } from "@/components/ui/ThemeSwitch";
import { useIdentityStore } from "@/modules/identity/stores/identity.store";
import { TenantSelector } from "@/modules/tenant";

import { BrandIcon } from "@/components/shared/BrandIcon";
import styles from "./Header.module.scss";
import { InstallAppButton } from "@/components/ui/layout/InstallAppButton/InstallAppButton";

interface HeaderProps {
  onMenuClick: () => void;
  isMenuOpen: boolean;
}

// Cabeçalho global: identidade, tenant, notificações, tema e ações da sessão.
export function Header({ onMenuClick, isMenuOpen }: HeaderProps) {
  const router = useRouter();

  const logout = useIdentityStore((state) => state.logout);
  const user = useIdentityStore((state) => state.user);

  // Encerra a sessão e retorna o usuário para a tela de login.
  async function handleLogout() {
    await logout();
    router.replace("/login");
  }

  return (
    <header className={styles.header}>
      <div className={styles.left}>
        <button
          type="button"
          className={styles.menuButton}
          onClick={onMenuClick}
          aria-label={isMenuOpen ? "Fechar menu de navegação" : "Abrir menu de navegação"}
          aria-expanded={isMenuOpen}
          aria-controls="app-sidebar"
        >
          {isMenuOpen ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
        </button>

        <span className={styles.logo}>
          <BrandIcon size={30} aria-hidden="true" />
          <span>CCPF</span>
        </span>

        <TenantSelector />
      </div>

      <div className={styles.right}>
        <ThemeSwitch />
        <NotificationBell />
        <InstallAppButton />

        <div className={styles.user}>
          <button
            type="button"
            className={styles.userProfile}
            onClick={() => router.push("/profile")}
            aria-label="Abrir meu perfil"
          >
            <User />
            <span className={styles.userName}>{user?.name}</span>
          </button>

          <button
            type="button"
            className={styles.logout}
            onClick={handleLogout}
          >
            <LogOut size={16} aria-hidden="true" />
            <span>Sair</span>
          </button>
        </div>
      </div>
    </header>
  );
}
