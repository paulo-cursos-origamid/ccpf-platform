/**
 * Responsabilidade deste módulo: mantém a implementação deste módulo.
 */
import { NextResponse } from "next/server";
// import type { NextRequest } from "next/server";
// export function middleware(_request: NextRequest)

/** Implementa o comportamento exportado `middleware` neste módulo. */
export function middleware() {
  return NextResponse.next();
}

/** Implementa o comportamento exportado `config` neste módulo. */
export const config = {
  matcher: [],
};
