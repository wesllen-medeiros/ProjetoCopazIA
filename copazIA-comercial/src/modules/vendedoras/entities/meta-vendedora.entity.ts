import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from 'typeorm';
import type { TipoPeriodo } from '../../../common/periodo';
import { Vendedora } from './vendedora.entity';

@Entity('metas_vendedora')
@Unique(['vendedoraId', 'competencia'])
export class MetaVendedora {
  @PrimaryGeneratedColumn()
  id: number;

  @Index()
  @Column()
  vendedoraId: number;

  @ManyToOne(() => Vendedora, (vendedora) => vendedora.metas, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'vendedoraId' })
  vendedora: Vendedora;

  @Column({ length: 8 })
  tipoPeriodo: TipoPeriodo;

  @Column()
  ano: number;

  @Column({ type: 'int', nullable: true })
  mes: number | null;

  @Index()
  @Column({ length: 16 })
  competencia: string;

  @Column({ type: 'numeric', precision: 14, scale: 2, default: 0 })
  metaCaixas: string;

  @Column({ type: 'numeric', precision: 14, scale: 2, default: 0 })
  metaReais: string;

  @CreateDateColumn({ type: 'timestamptz' })
  criadoEm: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  atualizadoEm: Date;
}
