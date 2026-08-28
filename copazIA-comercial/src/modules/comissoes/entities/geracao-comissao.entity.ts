import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import type { TipoPeriodo } from '../../../common/periodo';
import { ComissaoVendedora } from './comissao-vendedora.entity';

@Entity('geracoes_comissao')
@Unique(['competencia'])
export class GeracaoComissao {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 8 })
  tipoPeriodo: TipoPeriodo;

  @Column()
  ano: number;

  @Column({ type: 'int', nullable: true })
  mes: number | null;

  @Column({ length: 16 })
  competencia: string;

  @Column({ type: 'numeric', precision: 16, scale: 2, default: 0 })
  totalFaturamento: string;

  @Column({ type: 'numeric', precision: 16, scale: 2, default: 0 })
  totalComissao: string;

  @Column({ type: 'numeric', precision: 14, scale: 3, default: 0 })
  totalCaixas: string;

  @Column({ default: 0 })
  totalClientes: number;

  @Column({ default: 0 })
  pendencias: number;

  @Column()
  criadoPorUserId: number;

  @Column({ length: 120, default: '' })
  criadoPorNome: string;

  @OneToMany(() => ComissaoVendedora, (linha) => linha.geracao)
  linhas: ComissaoVendedora[];

  @CreateDateColumn({ type: 'timestamptz' })
  criadoEm: Date;
}
