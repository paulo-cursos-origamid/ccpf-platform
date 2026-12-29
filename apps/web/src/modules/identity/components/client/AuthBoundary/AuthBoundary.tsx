/**
 * Responsabilidade: proteger as rotas privadas e aguardar a inicialização
 * da sessão antes de apresentar o conteúdo financeiro da aplicação.
 */
"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { Loading } from "@/components/ui/layout";
import { useIdentityStore } from "../../../stores/identity.store";

interface AuthBoundaryProps {
  children: React.ReactNode;
}

export function AuthBoundary({ children }: AuthBoundaryProps) {
  const router = useRouter();

  const loading = useIdentityStore((state) => state.loading);
  const initialized = useIdentityStore((state) => state.initialized);
  const isAuthenticated = useIdentityStore(
    (state) => state.isAuthenticated,
  );

  useEffect(() => {
    if (initialized && !loading && !isAuthenticated) {
      router.replace("/login");
    }
  }, [initialized, loading, isAuthenticated, router]);

  // Mantém a mesma animação global enquanto a API valida a sessão.
  if (!initialized || loading) {
    return <Loading />;
  }

  if (!isAuthenticated) {
    return null;
  }

  return <>{children}</>;
}
