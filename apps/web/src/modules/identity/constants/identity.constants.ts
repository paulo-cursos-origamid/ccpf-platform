/**
 * Responsabilidade deste módulo: mantém a implementação deste módulo.
 */
// src/modules/identity/constants/identity.constants.ts

/** Implementa o comportamento exportado `IDENTITY_ENDPOINTS` neste módulo. */
export const IDENTITY_ENDPOINTS = {
  LOGIN: "/identity/login",
  LOGOUT: "/identity/logout",

  ME: "/identity/me",

  REFRESH: "/identity/refresh",

  USERS: "/identity/users",
} as const;

/** Implementa o comportamento exportado `AUTH_STORAGE_KEYS` neste módulo. */
export const AUTH_STORAGE_KEYS = {
  ACCESS_TOKEN: "ccpf.access-token",
} as const;