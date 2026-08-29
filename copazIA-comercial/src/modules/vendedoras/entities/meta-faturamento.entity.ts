import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from 'typeorm';

@Entity('metas_faturamento')
@Unique(['competencia'])
export class MetaFaturamento {
  @PrimaryGeneratedColumn()
  id: number;

  @Index()
  @Column({ length: 16 })
  competencia: string;

  @Column()
  ano: number;

  @Column()
  mes: number;

  @Column({ type: 'numeric', precision: 14, scale: 2, default: 0 })
  metaReais: string;

  @CreateDateColumn({ type: 'timestamptz' })
  criadoEm: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  atualizadoEm: Date;
}
