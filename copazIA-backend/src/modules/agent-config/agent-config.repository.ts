import { Injectable } from '@nestjs/common';
import { DataSource, Repository } from 'typeorm';
import { AgentConfig } from './entities/agent-config.entity';

@Injectable()
export class AgentConfigRepository extends Repository<AgentConfig> {
  constructor(private dataSource: DataSource) {
    super(AgentConfig, dataSource.createEntityManager());
  }

  async buscarAtualPorTipo(tipo: string): Promise<AgentConfig | undefined> {
    return this.findOne({
      where: { tipo, eAtual: true },
    });
  }

  async buscarVersoesPorTipo(tipo: string): Promise<AgentConfig[]> {
    return this.find({
      where: { tipo },
      order: { versao: 'DESC' },
    });
  }

  async buscarUltimaVersao(tipo: string): Promise<AgentConfig | undefined> {
    return this.findOne({
      where: { tipo },
      order: { versao: 'DESC' },
    });
  }

  async excluir(id: number): Promise<void> {
    await this.softDelete(id);
  }
}
