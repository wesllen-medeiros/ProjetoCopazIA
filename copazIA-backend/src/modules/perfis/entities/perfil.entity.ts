import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { PerfilRecurso } from './perfil-recurso.entity';

@Entity('perfis')
export class Perfil {
  @PrimaryGeneratedColumn({ name: 'id' })
  id: number;

  @Column({ name: 'nome', length: 120 })
  nome: string;

  @Column({ name: 'descricao', type: 'text', nullable: true })
  descricao: string | null;

  @OneToMany(() => PerfilRecurso, (r) => r.perfil, { cascade: true })
  recursos: PerfilRecurso[];

  @CreateDateColumn({ name: 'criado_em' })
  criadoEm: Date;

  @UpdateDateColumn({ name: 'atualizado_em' })
  atualizadoEm: Date;
}
