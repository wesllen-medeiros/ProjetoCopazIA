import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from 'typeorm';
import type { TipoPeriodo } from '../../../common/periodo';

@Entity('pedidos')
@Unique(['codigoPedido'])
export class Pedido {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 8 })
  tipoPeriodo: TipoPeriodo;

  @Column()
  ano: number;

  @Column({ type: 'int', nullable: true })
  mes: number | null;

  @Index()
  @Column({ length: 16 })
  competencia: string;

  @Column({ length: 40 })
  codigoPedido: string;

  @Column({ length: 40, default: '' })
  codigoCliente: string;

  @Column({ length: 220, default: '' })
  razaoSocial: string;

  @Column({ length: 8, default: '' })
  uf: string;

  @Column({ length: 40, default: '' })
  embarque: string;

  @Column({ length: 40, default: '' })
  statusFaturamento: string;

  @Column({ length: 40, default: '' })
  situacao: string;

  @Index()
  @Column({ type: 'date', nullable: true })
  dataEmissao: string | null;

  @Column({ type: 'numeric', precision: 16, scale: 2, default: 0 })
  valorProdutos: string;

  @Column({ type: 'numeric', precision: 16, scale: 2, default: 0 })
  valorPedido: string;

  @Column({ length: 40, default: '' })
  tipoFrete: string;

  @Index()
  @Column({ length: 32, default: '' })
  codigoVendedor: string;

  @Column({ length: 160, default: '' })
  nomeVendedor: string;

  @Column({ length: 40, default: '' })
  documento: string;

  @Column({ type: 'numeric', precision: 16, scale: 4, default: 0 })
  metragemTotal: string;

  @Column({ nullable: true })
  importacaoId: number | null;

  /** SHA-256 dos campos de negócio; usado no upsert da importação. */
  @Column({ length: 64, default: '' })
  conteudoHash: string;

  @CreateDateColumn({ type: 'timestamptz' })
  criadoEm: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  atualizadoEm: Date;
}
