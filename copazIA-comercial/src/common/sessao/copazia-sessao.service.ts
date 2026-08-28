import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { RespostaSessaoCopazia, UtilizadorCopazia } from '../types/sessao-copazia';

@Injectable()
export class CopaziaSessaoService {
  constructor(private readonly config: ConfigService) {}

  urlBase() {
    return this.config.get<string>('COPAZIA_API_URL', 'http://localhost:3001').replace(/\/$/, '');
  }

  async ping(): Promise<'ok' | 'indisponivel'> {
    try {
      const res = await fetch(`${this.urlBase()}/`, {
        signal: AbortSignal.timeout(4000),
      });
      return res.ok ? 'ok' : 'indisponivel';
    } catch {
      return 'indisponivel';
    }
  }

  async obterSessao(authorization: string): Promise<UtilizadorCopazia> {
    return this.obterSessaoComRetry(authorization, 1);
  }

  private async obterSessaoComRetry(
    authorization: string,
    tentativasRestantes: number,
  ): Promise<UtilizadorCopazia> {
    const res = await fetch(`${this.urlBase()}/auth/me`, {
      headers: { Authorization: authorization },
      signal: AbortSignal.timeout(8000),
    });
    if (res.status === 429 && tentativasRestantes > 0) {
      await new Promise((resolver) => setTimeout(resolver, 800));
      return this.obterSessaoComRetry(authorization, tentativasRestantes - 1);
    }
    if (!res.ok) {
      throw Object.assign(new Error('Sessão recusada pelo copazIA-backend'), { status: res.status });
    }
    const corpo = (await res.json()) as RespostaSessaoCopazia;
    if (!corpo?.user?.id) {
      throw Object.assign(new Error('Sessão inválida'), { status: 401 });
    }
    return corpo.user;
  }
}
