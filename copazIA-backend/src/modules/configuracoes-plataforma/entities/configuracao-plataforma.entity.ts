import { Column, Entity, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { ASSUNTO_EMAIL_PADRAO } from '../constants/email-redefinicao.padrao';

@Entity('configuracoes_plataforma')
export class ConfiguracaoPlataforma {
  @PrimaryGeneratedColumn({ name: 'id' })
  id: number;

  @Column({ name: 'smtp_host', default: '' })
  smtpHost: string;

  @Column({ name: 'smtp_porta', type: 'int', default: 587 })
  smtpPorta: number;

  @Column({ name: 'smtp_seguro', default: false })
  smtpSeguro: boolean;

  @Column({ name: 'smtp_usuario', default: '' })
  smtpUsuario: string;

  @Column({ name: 'smtp_senha', default: '', select: false })
  smtpSenha: string;

  @Column({ name: 'email_remetente', default: '' })
  emailRemetente: string;

  @Column({ name: 'nome_remetente', default: 'CopazIA' })
  nomeRemetente: string;

  @Column({ name: 'url_base_frontend', default: '' })
  urlBaseFrontend: string;

  @Column({ name: 'validade_minutos', type: 'int', default: 60 })
  validadeMinutos: number;

  @Column({ name: 'assunto_email', default: ASSUNTO_EMAIL_PADRAO })
  assuntoEmail: string;

  @Column({ name: 'corpo_html_email', type: 'text', default: '' })
  corpoHtmlEmail: string;

  @Column({ name: 'recuperacao_ativa', default: false })
  recuperacaoAtiva: boolean;

  @UpdateDateColumn({ name: 'atualizado_em' })
  atualizadoEm: Date;
}
