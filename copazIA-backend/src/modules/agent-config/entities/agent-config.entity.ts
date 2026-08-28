import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, ManyToOne, JoinColumn, DeleteDateColumn } from 'typeorm';
import { User } from '../../users/entities/user.entity';

@Entity('configuracoes_agente')
export class AgentConfig {
  @PrimaryGeneratedColumn({ name: 'id' })
  id: number;

  @Column({ name: 'tipo' })
  tipo: string;

  @Column({ name: 'nome' })
  nome: string;

  @Column({ name: 'instrucao_sistema' })
  instrucaoSistema: string;

  @Column({ name: 'objetivos_estrategicos', type: 'simple-array', nullable: true })
  objetivosEstrategicos: string[];

  @Column({ name: 'tonalidade', nullable: true })
  tonalidade: string;

  @Column({ name: 'proatividade', nullable: true })
  proatividade: string;

  @Column({ name: 'inovacao', nullable: true })
  inovacao: string;

  @Column({ name: 'versao', default: 1 })
  versao: number;

  @Column({ name: 'e_atual', default: false })
  eAtual: boolean;

  @Column({ name: 'criado_por_id' })
  criadoPorId: number;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'id_usuario_criador' })
  usuarioCriador: User;

  @CreateDateColumn({ name: 'criado_em' })
  criadoEm: Date;

  @DeleteDateColumn({ name: 'excluido_em' })
  excluidoEm: Date;
}
