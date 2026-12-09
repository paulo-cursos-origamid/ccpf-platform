import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Request } from 'express';
import { ExtractJwt, Strategy } from 'passport-jwt';

import { JwtPayload } from './jwt-payload.interface';
import { AuthenticatedUser } from './authenticated-user.interface';

/** Estrutura dos dados transportados pela operação Authenticated Request. */
interface AuthenticatedRequest extends Request {
  cookies: {
    access_token?: string;
  };
}

/** Encapsula a responsabilidade de Jwt Strategy dentro da aplicação. */
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor() {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        (request: AuthenticatedRequest): string | null => {
          const token = request.cookies.access_token;

          return typeof token === 'string' ? token : null;
        },
      ]),

      ignoreExpiration: false,

      secretOrKey: process.env.JWT_SECRET!,
    });
  }

  /** Executa a operação validate sobre o contexto informado. */
  validate(payload: JwtPayload): AuthenticatedUser {
    if (payload.type !== 'access') {
      throw new UnauthorizedException('Invalid token type');
    }

    return {
      sub: payload.sub,
      email: payload.email,
      role: payload.role,
    };
  }
}
