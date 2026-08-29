import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import type { TipoPeriodo } from '../../../common/periodo';

@Entity('faturamentos')
export class Faturamento {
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

  /** Único junto com competencia: o mesmo cliente pode existir em anos/meses diferentes. */
  @Column({ length: 40 })
  codigoCliente: string;

  @Column({ length: 220, default: '' })
  razaoSocial: string;

  @Column({ length: 8, default: '' })
  uf: string;

  @Column({ length: 20, default: '' })
  codigoCidade: string;

  @Column({ length: 120, default: '' })
  cidade: string;

  @Column({ type: 'numeric', precision: 14, scale: 3, default: 0 })
  quantidade: string;

  @Column({ type: 'numeric', precision: 16, scale: 4, default: 0 })
  pesoLiquido: string;

  @Column({ type: 'numeric', precision: 16, scale: 2, default: 0 })
  valorNota: string;

  @Index()
  @Column({ type: 'date', nullable: true })
  dataUltimaCompra: string | null;

  @Column({ length: 20, default: '' })
  codigoRamoAtividade: string;

  @Column({ length: 160, default: '' })
  ramoAtividade: string;

  @Index()
  @Column({ length: 32, default: '' })
  codigoVendedor: string;

  @Column({ length: 160, default: '' })
  nomeVendedor: string;

  @Column({ type: 'numeric', precision: 16, scale: 2, default: 0 })
  valorMaiorCompra: string;

  @Column({ type: 'date', nullable: true })
  dataCadastroCliente: string | null;

  @Index()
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
