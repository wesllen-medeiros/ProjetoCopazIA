import {
  CanActivate,
  ExecutionContext,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { CopaziaSessaoService } from './copazia-sessao.service';

@Injectable()
export class SessaoCopaziaGuard implements CanActivate {
  constructor(private readonly sessao: CopaziaSessaoService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest();
    const authorization = String(req.headers.authorization ?? '');
    if (!authorization.toLowerCase().startsWith('bearer ')) {
      throw new UnauthorizedException('Token ausente.');
    }
    try {
      req.user = await this.sessao.obterSessao(authorization);
      return true;
    } catch (erro) {
      const status = (erro as { status?: number }).status;
      if (status === 401 || status === 403) {
        throw new UnauthorizedException('Sessão inválida ou expirada.');
      }
      if (status === 429) {
        throw new ServiceUnavailableException(
          'O copazIA-backend recusou a validação da sessão por excesso de pedidos. Tente de novo em instantes.',
        );
      }
      throw new ServiceUnavailableException(
        'Não foi possível validar a sessão no copazIA-backend.',
      );
    }
  }
}
