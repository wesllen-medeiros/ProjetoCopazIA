import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { UtilizadorCopazia } from '../types/sessao-copazia';

export const UsuarioAtual = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): UtilizadorCopazia => {
    return ctx.switchToHttp().getRequest().user;
  },
);
