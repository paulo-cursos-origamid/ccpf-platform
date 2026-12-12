import type { MetadataRoute } from "next";

// Define como o CCPF será identificado e aberto quando instalado no dispositivo.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "CCPF — Centro de Controle Financeiro Pessoal",
    short_name: "CCPF",
    description: "Seu centro de controle financeiro pessoal.",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    background_color: "#0D1B32",
    theme_color: "#0D1B32",
    icons: [
      { src: "/icons/ccpf-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/ccpf-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/ccpf-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" }
    ]
  };
}
