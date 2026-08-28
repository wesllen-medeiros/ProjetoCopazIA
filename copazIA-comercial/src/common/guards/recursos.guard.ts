import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RECURSOS_KEY } from '../decorators/require-recursos.decorator';
import type { UtilizadorCopazia } from '../types/sessao-copazia';
import { isAdminRole } from '../utils/is-admin-role';

@Injectable()
export class RecursosGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<string[]>(RECURSOS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!required?.length) return true;
    const user = context.switchToHttp().getRequest().user as UtilizadorCopazia | undefined;
    if (!user) return false;
    if (isAdminRole(user.funcao)) return true;
    const have = Array.isArray(user.recursos) ? user.recursos : [];
    return required.some((codigo) => have.includes(codigo));
  }
}
