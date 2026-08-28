import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import * as nodemailer from 'nodemailer';
import {
  ASSUNTO_EMAIL_PADRAO,
  CORPO_HTML_EMAIL_PADRAO,
} from './constants/email-redefinicao.padrao';
import { ConfiguracoesPlataformaRepository } from './configuracoes-plataforma.repository';
import type { AtualizarConfiguracaoPlataformaDto } from './dtos/atualizar-configuracao-plataforma.dto';
import { ConfiguracaoPlataforma } from './entities/configuracao-plataforma.entity';
import {
  ConfiguracoesPlataformaMapper,
  type ConfiguracaoPlataformaResposta,
} from './mappers/configuracoes-plataforma.mapper';

function escaparHtml(valor: string): string {
  return valor
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function substituirPlaceholders(texto: string, dados: Record<string, string>): string {
  let saida = texto;
  for (const [chave, valor] of Object.entries(dados)) {
    saida = saida.split(`{{${chave}}}`).join(valor);
  }
  return saida;
}

@Injectable()
export class ConfiguracoesPlataformaService {
  private readonly logger = new Logger(ConfiguracoesPlataformaService.name);

  constructor(
    private readonly repositorio: ConfiguracoesPlataformaRepository,
    private readonly mapper: ConfiguracoesPlataformaMapper,
  ) {}

  async buscar(): Promise<ConfiguracaoPlataformaResposta> {
    const entidade = await this.garantirRegistro();
    const comSenha = await this.repositorio.buscarUnicaComSenha();
    return this.mapper.paraResposta(entidade, this.temSenha(comSenha?.smtpSenha));
  }

  async atualizar(dto: AtualizarConfiguracaoPlataformaDto): Promise<ConfiguracaoPlataformaResposta> {
    const entidade = await this.garantirRegistro();
    const payload: Partial<ConfiguracaoPlataforma> = {};

    if (dto.smtpHost !== undefined) payload.smtpHost = dto.smtpHost.trim();
    if (dto.smtpPorta !== undefined) payload.smtpPorta = dto.smtpPorta;
    if (dto.smtpSeguro !== undefined) payload.smtpSeguro = dto.smtpSeguro;
    if (dto.smtpUsuario !== undefined) payload.smtpUsuario = dto.smtpUsuario.trim();
    if (dto.smtpSenha !== undefined && dto.smtpSenha.length > 0) {
      payload.smtpSenha = dto.smtpSenha;
    }
    if (dto.emailRemetente !== undefined) payload.emailRemetente = dto.emailRemetente.trim();
    if (dto.nomeRemetente !== undefined) payload.nomeRemetente = dto.nomeRemetente.trim();
    if (dto.urlBaseFrontend !== undefined) {
      payload.urlBaseFrontend = dto.urlBaseFrontend.trim().replace(/\/$/, '');
    }
    if (dto.validadeMinutos !== undefined) payload.validadeMinutos = dto.validadeMinutos;
    if (dto.assuntoEmail !== undefined) payload.assuntoEmail = dto.assuntoEmail.trim();
    if (dto.corpoHtmlEmail !== undefined) payload.corpoHtmlEmail = dto.corpoHtmlEmail;
    if (dto.recuperacaoAtiva !== undefined) payload.recuperacaoAtiva = dto.recuperacaoAtiva;

    await this.repositorio.update(entidade.id, payload);
    return this.buscar();
  }

  async estaRecuperacaoPronta(): Promise<boolean> {
    const config = await this.repositorio.buscarUnicaComSenha();
    if (!config?.recuperacaoAtiva) return false;
    return this.envioEstaCompleto(config);
  }

  async buscarConfiguracaoParaEnvio(): Promise<ConfiguracaoPlataforma | null> {
    return this.repositorio.buscarUnicaComSenha();
  }

  montarLinkRedefinicao(urlBase: string, token: string): string {
    const base = urlBase.replace(/\/$/, '');
    return `${base}/redefinir-senha?token=${encodeURIComponent(token)}`;
  }

  resolverUrlBase(config: ConfiguracaoPlataforma, origemRequisicao?: string): string | null {
    const configurada = config.urlBaseFrontend?.trim().replace(/\/$/, '');
    if (configurada) return configurada;

    const origem = origemRequisicao?.trim().replace(/\/$/, '');
    if (origem && this.origemEhPermitida(config, origem)) return origem;

    const envUrl = process.env.FRONTEND_URL?.trim().replace(/\/$/, '');
    return envUrl || null;
  }

  async enviarEmailRedefinicao(opcoes: {
    para: string;
    nomeUsuario: string;
    link: string;
    validadeMinutos: number;
  }): Promise<void> {
    const config = await this.repositorio.buscarUnicaComSenha();
    if (!config || !this.envioEstaCompleto(config)) {
      throw new ServiceUnavailableException('Envio de e-mail não configurado.');
    }
    const dados = {
      nomeUsuario: escaparHtml(opcoes.nomeUsuario),
      link: opcoes.link,
      validadeMinutos: String(opcoes.validadeMinutos),
    };
    const assunto = substituirPlaceholders(config.assuntoEmail, {
      nomeUsuario: opcoes.nomeUsuario,
      link: opcoes.link,
      validadeMinutos: String(opcoes.validadeMinutos),
    });
    const html = substituirPlaceholders(config.corpoHtmlEmail, dados);
    await this.enviar(config, opcoes.para, assunto, html);
  }

  async enviarEmailTeste(para: string, nomeUsuario: string, origemRequisicao?: string): Promise<void> {
    const config = await this.repositorio.buscarUnicaComSenha();
    if (!config || !this.envioEstaCompleto(config)) {
      throw new ServiceUnavailableException(
        'Preencha SMTP e o e-mail remetente antes de enviar um teste.',
      );
    }
    const urlBase = this.resolverUrlBase(config, origemRequisicao);
    if (!urlBase) {
      throw new ServiceUnavailableException(
        'Não foi possível montar o link. Acesse pelo endereço do sistema ou preencha a URL base.',
      );
    }
    const linkExemplo = this.montarLinkRedefinicao(urlBase, 'token-de-exemplo');
    await this.enviarEmailRedefinicao({
      para,
      nomeUsuario,
      link: linkExemplo,
      validadeMinutos: config.validadeMinutos,
    });
  }

  private async garantirRegistro(): Promise<ConfiguracaoPlataforma> {
    const existente = await this.repositorio.buscarUnica();
    if (existente) return existente;
    const criada = this.repositorio.create({
      smtpHost: '',
      smtpPorta: 587,
      smtpSeguro: false,
      smtpUsuario: '',
      smtpSenha: '',
      emailRemetente: '',
      nomeRemetente: 'CopazIA',
      urlBaseFrontend: '',
      validadeMinutos: 60,
      assuntoEmail: ASSUNTO_EMAIL_PADRAO,
      corpoHtmlEmail: CORPO_HTML_EMAIL_PADRAO,
      recuperacaoAtiva: false,
    });
    return this.repositorio.save(criada);
  }

  private temSenha(senha?: string | null): boolean {
    return !!senha && senha.length > 0;
  }

  private envioEstaCompleto(config: ConfiguracaoPlataforma): boolean {
    const host = config.smtpHost?.trim();
    const remetente = config.emailRemetente?.trim();
    return !!host && !!remetente && remetente.includes('@');
  }

  private origemEhPermitida(config: ConfiguracaoPlataforma, origem: string): boolean {
    const permitidas = new Set<string>();
    const incluir = (raw?: string) => {
      const valor = raw?.trim().replace(/\/$/, '');
      if (!valor) return;
      try {
        permitidas.add(new URL(valor).origin);
      } catch {
        permitidas.add(valor);
      }
    };
    incluir(config.urlBaseFrontend);
    incluir(process.env.FRONTEND_URL);
    for (const item of (process.env.CORS_ORIGINS || '').split(',')) {
      incluir(item);
    }
    if (permitidas.has(origem)) return true;
    if (process.env.NODE_ENV === 'production') return false;
    try {
      const host = new URL(origem).hostname;
      return host === 'localhost' || host === '127.0.0.1';
    } catch {
      return false;
    }
  }

  private montarFrom(config: ConfiguracaoPlataforma): string {
    const email = config.emailRemetente?.trim();
    if (!email || !email.includes('@')) {
      throw new ServiceUnavailableException(
        'Informe um e-mail remetente válido (ex.: noreply@seudominio.com). O usuário SMTP "apikey" não serve como remetente.',
      );
    }
    const nome = config.nomeRemetente?.trim();
    if (nome) return `"${nome.replace(/"/g, '')}" <${email}>`;
    return email;
  }

  private montarDocumentoEmail(assunto: string, corpo: string): string {
    return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta http-equiv="X-UA-Compatible" content="IE=edge">
<meta name="color-scheme" content="light dark">
<meta name="supported-color-schemes" content="light dark">
<title>${escaparHtml(assunto)}</title>
<style>
  :root { color-scheme: light dark; supported-color-schemes: light dark; }
  body { margin: 0; padding: 0; background: #f4f5f7; }
  @media (prefers-color-scheme: dark) {
    .email-bg { background: #f4f5f7 !important; }
    .email-card { background: #ffffff !important; }
    .email-header { background: #0f172a !important; }
    .email-title { color: #0f172a !important; }
    .email-text { color: #334155 !important; }
    .email-hint { color: #94a3b8 !important; }
    .email-footer { background: #f8fafc !important; }
    .email-footer-text { color: #94a3b8 !important; }
    .email-btn-cell { background: #0f172a !important; }
    .email-btn { color: #ffffff !important; }
  }
  [data-ogsc] .email-bg, [data-ogsb] .email-bg { background-color: #f4f5f7 !important; }
  [data-ogsc] .email-card, [data-ogsb] .email-card { background-color: #ffffff !important; }
  [data-ogsc] .email-header, [data-ogsb] .email-header { background-color: #0f172a !important; }
  [data-ogsc] .email-title { color: #0f172a !important; }
  [data-ogsc] .email-text { color: #334155 !important; }
  [data-ogsc] .email-hint { color: #94a3b8 !important; }
  [data-ogsc] .email-footer, [data-ogsb] .email-footer { background-color: #f8fafc !important; }
  [data-ogsc] .email-footer-text { color: #94a3b8 !important; }
  [data-ogsc] .email-btn-cell, [data-ogsb] .email-btn-cell { background-color: #0f172a !important; }
  [data-ogsc] .email-btn { color: #ffffff !important; }
</style>
</head>
<body class="email-bg" style="margin:0;padding:0;background:#f4f5f7;">
${corpo}
</body>
</html>`;
  }

  private opcoesTransporte(config: ConfiguracaoPlataforma) {
    const porta = config.smtpPorta || 587;
    const secure = porta === 465 ? true : porta === 587 ? false : !!config.smtpSeguro;
    const user = config.smtpUsuario?.trim();
    return {
      host: config.smtpHost.trim(),
      port: porta,
      secure,
      requireTLS: porta === 587,
      connectionTimeout: 15_000,
      greetingTimeout: 15_000,
      tls: { minVersion: 'TLSv1.2' },
      auth: user ? { user, pass: config.smtpSenha || '' } : undefined,
    };
  }

  private mensagemErroSmtp(erro: unknown): string {
    const bruto = erro && typeof erro === 'object' ? (erro as Record<string, unknown>) : {};
    const codigo = String(bruto.code || '');
    const resposta = String(bruto.response || bruto.message || '');
    if (codigo === 'EAUTH' || resposta.includes('535') || /auth/i.test(resposta)) {
      return 'SMTP recusou usuário ou senha. No SendGrid o usuário deve ser "apikey" e a senha a chave SG.…';
    }
    if (codigo === 'ESOCKET' || codigo === 'ECONNECTION' || codigo === 'ETIMEDOUT' || codigo === 'EDNS') {
      return 'Não conectou no servidor SMTP. Use a porta de saída 465 (SSL) ou 587 (TLS) — 993 é só entrada (POP/IMAP).';
    }
    if (resposta.includes('550') || /sender|from address|verified/i.test(resposta)) {
      return 'O e-mail remetente não está autorizado neste SMTP. No SendGrid, verifique o remetente (Single Sender ou domínio).';
    }
    if (/certificate|ssl|tls/i.test(resposta) || codigo === 'ERR_TLS') {
      return 'Falha de TLS/SSL. Porta 465 exige conexão segura; porta 587 não marca SSL nativo (usa STARTTLS).';
    }
    return 'Falha ao enviar pelo SMTP. Confira host, porta, TLS, usuário e remetente.';
  }

  private async enviar(
    config: ConfiguracaoPlataforma,
    para: string,
    assunto: string,
    html: string,
  ): Promise<void> {
    const transport = nodemailer.createTransport(this.opcoesTransporte(config));
    try {
      await transport.sendMail({
        from: this.montarFrom(config),
        to: para,
        subject: assunto,
        html: this.montarDocumentoEmail(assunto, html),
      });
    } catch (erro) {
      const stack = erro instanceof Error ? erro.stack : undefined;
      this.logger.error('Falha SMTP ao enviar e-mail.', stack);
      throw new ServiceUnavailableException(this.mensagemErroSmtp(erro));
    }
    this.logger.log('E-mail de redefinição enviado.');
  }
}
