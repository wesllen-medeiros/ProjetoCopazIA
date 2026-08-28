import { Entity, Column, PrimaryGeneratedColumn, UpdateDateColumn, DeleteDateColumn } from 'typeorm';

@Entity('perfis_empresa')
export class CompanyProfile {
  @PrimaryGeneratedColumn({ name: 'id' })
  id: number;

  @Column({ nullable: true, name: 'nome_empresa' })
  nomeEmpresa: string;

  @Column({ nullable: true, name: 'setor' })
  setor: string;

  @Column({ type: 'text', nullable: true, name: 'missao' })
  missao: string;

  @Column({ type: 'text', nullable: true, name: 'visao' })
  visao: string;

  @Column({ type: 'simple-array', nullable: true, name: 'valores' })
  valores: string[];

  @Column({ type: 'simple-array', nullable: true, name: 'stack_tecnologica' })
  stackTecnologica: string[];

  @Column({ type: 'jsonb', nullable: true, name: 'objetivos_estrategicos' })
  objetivosEstrategicos: any[];

  @Column({ type: 'jsonb', nullable: true, name: 'gargalos_conhecidos' })
  gargalosConhecidos: any[];

  @UpdateDateColumn({ name: 'atualizado_em' })
  atualizadoEm: Date;

  @DeleteDateColumn({ name: 'excluido_em' })
  excluidoEm: Date;
}
