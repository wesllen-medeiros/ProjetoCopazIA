import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RECURSOS_KEY } from '../decorators/require-recursos.decorator';
import type { JwtUser } from '../types/jwt-user';
import { isAdminRole } from '../utils/is-admin-role';

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<string[]>(RECURSOS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!required?.length) {
      return true;
    }
    const req = context.switchToHttp().getRequest();
    const user = req.user as (JwtUser & { legacyJwt?: boolean }) | undefined;
    if (!user) {
      return false;
    }
    if (isAdminRole(user.funcao)) {
      return true;
    }
    if (user.legacyJwt) {
      return true;
    }
    const have = Array.isArray(user.recursos) ? user.recursos : [];
    return required.some((r) => have.includes(r));
  }
}
