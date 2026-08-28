import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { GeracaoComissao } from './geracao-comissao.entity';

@Entity('comissoes_vendedora')
export class ComissaoVendedora {
  @PrimaryGeneratedColumn()
  id: number;

  @Index()
  @Column()
  geracaoId: number;

  @ManyToOne(() => GeracaoComissao, (geracao) => geracao.linhas, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'geracaoId' })
  geracao: GeracaoComissao;

  @Column({ type: 'int', nullable: true })
  vendedoraId: number | null;

  @Column({ length: 32 })
  codigoVendedor: string;

  @Column({ length: 160 })
  nomeVendedora: string;

  @Column({ default: 0 })
  clientes: number;

  @Column({ type: 'numeric', precision: 14, scale: 3, default: 0 })
  caixas: string;

  @Column({ type: 'numeric', precision: 16, scale: 4, default: 0 })
  peso: string;

  @Column({ type: 'numeric', precision: 16, scale: 2, default: 0 })
  faturamento: string;

  @Column({ type: 'numeric', precision: 8, scale: 4, default: 0 })
  percentualComissao: string;

  @Column({ type: 'numeric', precision: 16, scale: 2, default: 0 })
  valorComissao: string;

  @Column({ type: 'numeric', precision: 14, scale: 2, nullable: true })
  metaCaixas: string | null;

  @Column({ type: 'numeric', precision: 14, scale: 2, nullable: true })
  metaReais: string | null;

  @Column({ type: 'numeric', precision: 10, scale: 4, nullable: true })
  percentualMetaCaixas: string | null;

  @Column({ type: 'numeric', precision: 10, scale: 4, nullable: true })
  percentualMetaReais: string | null;

  @Column({ default: false })
  pendente: boolean;
}
