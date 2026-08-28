import { Injectable } from '@nestjs/common';
import { ConfiguracaoPlataforma } from '../entities/configuracao-plataforma.entity';

export type ConfiguracaoPlataformaResposta = {
  id: number;
  smtpHost: string;
  smtpPorta: number;
  smtpSeguro: boolean;
  smtpUsuario: string;
  senhaConfigurada: boolean;
  emailRemetente: string;
  nomeRemetente: string;
  urlBaseFrontend: string;
  validadeMinutos: number;
  assuntoEmail: string;
  corpoHtmlEmail: string;
  recuperacaoAtiva: boolean;
  atualizadoEm: Date;
};

@Injectable()
export class ConfiguracoesPlataformaMapper {
  paraResposta(
    entidade: ConfiguracaoPlataforma,
    senhaConfigurada: boolean,
  ): ConfiguracaoPlataformaResposta {
    return {
      id: entidade.id,
      smtpHost: entidade.smtpHost,
      smtpPorta: entidade.smtpPorta,
      smtpSeguro: entidade.smtpSeguro,
      smtpUsuario: entidade.smtpUsuario,
      senhaConfigurada,
      emailRemetente: entidade.emailRemetente,
      nomeRemetente: entidade.nomeRemetente,
      urlBaseFrontend: entidade.urlBaseFrontend,
      validadeMinutos: entidade.validadeMinutos,
      assuntoEmail: entidade.assuntoEmail,
      corpoHtmlEmail: entidade.corpoHtmlEmail,
      recuperacaoAtiva: entidade.recuperacaoAtiva,
      atualizadoEm: entidade.atualizadoEm,
    };
  }
}
