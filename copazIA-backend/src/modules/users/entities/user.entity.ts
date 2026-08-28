import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  DeleteDateColumn,
} from 'typeorm';

@Entity('usuarios')
export class User {
  @PrimaryGeneratedColumn({ name: 'id' })
  id: number;

  @Column({ unique: true, name: 'nome_usuario' })
  nomeUsuario: string;

  @Column({ unique: true, name: 'email' })
  email: string;

  @Column({ select: false, name: 'senha' })
  senha: string;

  @Column({ default: 'user', name: 'funcao' })
  funcao: string;

  @Column({ default: '', name: 'cargo' })
  cargo: string;

  @Column({ default: '', name: 'descricao_cargo' })
  descricaoCargo: string;

  @Column({ nullable: true, name: 'id_perfil' })
  perfilId: number | null;

  @Column({ default: true, name: 'esta_ativo' })
  estaAtivo: boolean;

  @Column({ nullable: true, name: 'foto_gcs_key', length: 512 })
  fotoGcsKey: string | null;

  @CreateDateColumn({ name: 'criado_em' })
  criadoEm: Date;

  @DeleteDateColumn({ name: 'excluido_em' })
  excluidoEm: Date;
}
