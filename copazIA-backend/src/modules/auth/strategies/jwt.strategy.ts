import { ExtractJwt, Strategy } from 'passport-jwt';
import { PassportStrategy } from '@nestjs/passport';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { isAdminRole } from '../../../common/utils/is-admin-role';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private configService: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.getOrThrow<string>('JWT_SECRET'),
    });
  }

  async validate(payload: Record<string, unknown>) {
    const legacyJwt = !('recursos' in payload);
    const recursos = Array.isArray(payload.recursos)
      ? (payload.recursos as unknown[]).map((x) => String(x))
      : [];
    const perfilRaw = payload.perfilId;
    const perfilId =
      perfilRaw === null || perfilRaw === undefined ? null : Number(perfilRaw);
    const rawFuncao = String(payload.funcao ?? 'user').trim();
    const funcao = isAdminRole(rawFuncao) ? 'admin' : rawFuncao || 'user';
    return {
      id: Number(payload.sub),
      nomeUsuario: String(payload.nomeUsuario ?? ''),
      funcao,
      perfilId: Number.isFinite(perfilId) ? perfilId : null,
      recursos,
      legacyJwt,
    };
  }
}
