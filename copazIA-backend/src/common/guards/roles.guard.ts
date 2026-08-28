import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../decorators/roles.decorator';
import { isAdminRole } from '../utils/is-admin-role';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!required?.length) {
      return true;
    }
    const req = context.switchToHttp().getRequest();
    const user = req.user as { funcao?: string } | undefined;
    if (!user?.funcao) {
      return false;
    }
    if (isAdminRole(user.funcao)) {
      return true;
    }
    return required.includes(user.funcao);
  }
}
