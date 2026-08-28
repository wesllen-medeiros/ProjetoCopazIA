import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, Unique } from 'typeorm';
import { Perfil } from './perfil.entity';

@Entity('perfil_recursos')
@Unique('UQ_perfil_recurso_codigo', ['perfilId', 'codigoRecurso'])
export class PerfilRecurso {
  @PrimaryGeneratedColumn({ name: 'id' })
  id: number;

  @Column({ name: 'id_perfil' })
  perfilId: number;

  @ManyToOne(() => Perfil, (p) => p.recursos, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'id_perfil' })
  perfil: Perfil;

  @Column({ name: 'codigo_recurso', length: 80 })
  codigoRecurso: string;
}
