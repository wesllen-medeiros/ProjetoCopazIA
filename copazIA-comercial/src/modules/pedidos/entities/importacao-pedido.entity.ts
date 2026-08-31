import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';
import type { TipoPeriodoImportacao } from '../../../common/periodo';

export type ErroImportacaoPedidoLinha = {
  linha: number;
  mensagem: string;
};

@Entity('importacoes_pedido')
export class ImportacaoPedido {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 255 })
  nomeArquivo: string;

  @Column({ length: 16 })
  tipoPeriodo: TipoPeriodoImportacao;

  @Column()
  ano: number;

  @Column({ type: 'int', nullable: true })
  mes: number | null;

  @Index()
  @Column({ length: 32 })
  competencia: string;

  @Column({ type: 'date', nullable: true })
  dataInicio: string | null;

  @Column({ type: 'date', nullable: true })
  dataFim: string | null;

  @Column({ default: 0 })
  novos: number;

  @Column({ default: 0 })
  atualizados: number;

  @Column({ default: 0 })
  inalterados: number;

  @Column({ default: 0 })
  erros: number;

  /** SHA-256 canônico das linhas de negócio; impede reimportar o mesmo conteúdo. */
  @Column({ length: 64, default: '' })
  planilhaHash: string;

  @Column({ type: 'jsonb', default: [] })
  errosDetalhe: ErroImportacaoPedidoLinha[];

  @Column()
  criadoPorUserId: number;

  @Column({ length: 120, default: '' })
  criadoPorNome: string;

  @CreateDateColumn({ type: 'timestamptz' })
  criadoEm: Date;
}
