import { Controller, Get } from "@nestjs/common";

/** Expõe os endpoints HTTP relacionados a Health e adapta requisições para os casos de uso. */
@Controller("api/health")
export class HealthController {
  /** Executa a operação check sobre o contexto informado. */
  @Get()
  check() {
    return { status: "ok" };
  }
}
