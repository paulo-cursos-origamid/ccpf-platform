/**
 * Responsabilidade deste módulo: mantém a implementação deste módulo.
 */
import { ThemeProvider } from "@/components/providers/ThemeProvider";
import { IdentityProvider } from "@/modules/identity/providers/IdentityProvider";
// import "@/styles/globals.scss";
import "@/styles/globals.scss";

/** Implementa o comportamento exportado `metadata` neste módulo. */
export const metadata = {
  title: "CCPF - Centro de Controle Pessoal Financeiro",
  description: "Centro de Controle Pessoal Financeiro",
};

/** Componente React `RootLayout` que renderiza a interface responsável por esta parte da tela. */
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body>
        <ThemeProvider>
          <IdentityProvider>{children}</IdentityProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
