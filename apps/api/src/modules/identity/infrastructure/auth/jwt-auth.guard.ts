import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

/** Protege requisições e decide se o contexto atual pode acessar o recurso solicitado. */
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {}
