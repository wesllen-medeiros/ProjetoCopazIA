import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { MetaVendedora } from './meta-vendedora.entity';

@Entity('vendedoras')
export class Vendedora {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true, length: 32 })
  codigoVendedor: string;

  @Column({ length: 160 })
  nome: string;

  @Column({ type: 'numeric', precision: 8, scale: 4, default: 0 })
  percentualComissao: string;

  @Column({ default: true })
  ativa: boolean;

  @Column()
  criadoPorUserId: number;

  @OneToMany(() => MetaVendedora, (meta) => meta.vendedora)
  metas: MetaVendedora[];

  @CreateDateColumn({ type: 'timestamptz' })
  criadoEm: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  atualizadoEm: Date;
}
