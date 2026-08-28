import { BadRequestException, Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { createHash, randomBytes } from 'crypto';
import { UsersService } from '../users/users.service';
import { PerfisService } from '../perfis/perfis.service';
import { ConfiguracoesPlataformaService } from '../configuracoes-plataforma/configuracoes-plataforma.service';
import { TokenRedefinicaoSenhaRepository } from './token-redefinicao-senha.repository';

const MENSAGEM_ESQUECI_SENHA =
  'Se o e-mail estiver cadastrado, você receberá um link para redefinir a senha.';

export type RespostaSessaoAuth = {
  access_token: string;
  user: {
    id: number;
    nomeUsuario: string;
    email?: string;
    funcao: string;
    perfilId: number | null;
    recursos: string[];
    recursosPerfil: string[];
  };
};

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly usuariosServico: UsersService,
    private readonly jwtServico: JwtService,
    private readonly perfisServico: PerfisService,
    private readonly configuracoesPlataformaServico: ConfiguracoesPlataformaService,
    private readonly tokensRedefinicaoRepositorio: TokenRedefinicaoSenhaRepository,
  ) {}

  async registrar(dados: { username: string; email: string; password: string }) {
    const usuario = await this.usuariosServico.criar({
      nomeUsuario: dados.username,
      email: dados.email,
      senha: dados.password,
      funcao: 'user',
    });
    return this.entrar(usuario);
  }

  async validarUsuario(email: string, pass: string): Promise<any> {
    const usuario = await this.usuariosServico.buscarPorEmail(email);
    if (usuario && (await bcrypt.compare(pass, usuario.senha))) {
      const { senha, ...result } = usuario;
      return result;
    }
    return null;
  }

  async entrar(usuario: any): Promise<RespostaSessaoAuth> {
    return this.montarRespostaSessao(usuario);
  }

  async atualizarSessao(idUsuario: number): Promise<RespostaSessaoAuth> {
    const usuario = await this.usuariosServico.buscarPorId(idUsuario);
    if (!usuario) {
      throw new UnauthorizedException('Sessão inválida');
    }
    return this.montarRespostaSessao({
      id: usuario.id,
      nomeUsuario: usuario.nomeUsuario,
      email: usuario.email,
      funcao: usuario.funcao,
      perfilId: usuario.perfilId ?? null,
    });
  }

  private async montarRespostaSessao(usuario: {
    id: number;
    nomeUsuario: string;
    email?: string;
    funcao: string;
    perfilId?: number | null;
  }): Promise<RespostaSessaoAuth> {
    const { perfilId, recursos } = await this.perfisServico.obterCodigosParaJwt({
      funcao: usuario.funcao,
      perfilId: usuario.perfilId ?? null,
    });
    const recursosPerfil = await this.perfisServico.listarCodigosLiteraisDoPerfil(
      usuario.perfilId ?? null,
    );
    const payload = {
      nomeUsuario: usuario.nomeUsuario,
      sub: usuario.id,
      funcao: usuario.funcao,
      perfilId,
      recursos,
    };
    return {
      access_token: this.jwtServico.sign(payload),
      user: {
        id: usuario.id,
        nomeUsuario: usuario.nomeUsuario,
        email: usuario.email,
        funcao: usuario.funcao,
        perfilId,
        recursos,
        recursosPerfil,
      },
    };
  }

  async recuperacaoDisponivel(): Promise<{ ativo: boolean }> {
    const ativo = await this.configuracoesPlataformaServico.estaRecuperacaoPronta();
    return { ativo };
  }

  async solicitarRedefinicao(email: string, origemRequisicao?: string): Promise<{ mensagem: string }> {
    const resposta = { mensagem: MENSAGEM_ESQUECI_SENHA };
    try {
      const pronta = await this.configuracoesPlataformaServico.estaRecuperacaoPronta();
      if (!pronta) {
        return resposta;
      }

      const usuario = await this.usuariosServico.buscarPorEmail(email.trim());
      if (!usuario || usuario.estaAtivo === false) {
        return resposta;
      }

      const config = await this.configuracoesPlataformaServico.buscarConfiguracaoParaEnvio();
      if (!config) {
        return resposta;
      }

      const urlBase = this.configuracoesPlataformaServico.resolverUrlBase(config, origemRequisicao);
      if (!urlBase) {
        this.logger.warn('Recuperação de senha sem URL base para montar o link.');
        return resposta;
      }

      const token = randomBytes(32).toString('hex');
      const tokenHash = this.hashToken(token);
      const expiraEm = new Date(Date.now() + config.validadeMinutos * 60_000);

      await this.tokensRedefinicaoRepositorio.invalidarNaoUsadosDoUsuario(usuario.id);
      const registro = this.tokensRedefinicaoRepositorio.create({
        usuarioId: usuario.id,
        tokenHash,
        expiraEm,
        usadoEm: null,
      });
      await this.tokensRedefinicaoRepositorio.save(registro);

      const link = this.configuracoesPlataformaServico.montarLinkRedefinicao(urlBase, token);
      await this.configuracoesPlataformaServico.enviarEmailRedefinicao({
        para: usuario.email,
        nomeUsuario: usuario.nomeUsuario,
        link,
        validadeMinutos: config.validadeMinutos,
      });
    } catch (erro) {
      const stack = erro instanceof Error ? erro.stack : undefined;
      this.logger.error('Falha ao processar pedido de redefinição de senha.', stack);
    }
    return resposta;
  }

  async redefinirSenha(token: string, senha: string): Promise<{ mensagem: string }> {
    const tokenHash = this.hashToken(token.trim());
    const registro = await this.tokensRedefinicaoRepositorio.buscarValidoPorHash(tokenHash);
    if (!registro) {
      throw new BadRequestException('Link inválido ou expirado.');
    }

    await this.usuariosServico.atualizar(registro.usuarioId, { senha });
    await this.tokensRedefinicaoRepositorio.marcarComoUsado(registro.id);
    await this.tokensRedefinicaoRepositorio.invalidarNaoUsadosDoUsuario(registro.usuarioId);

    return { mensagem: 'Senha redefinida com sucesso.' };
  }

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }
}
