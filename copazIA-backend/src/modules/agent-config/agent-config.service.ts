import { Injectable, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { AgentConfig } from './entities/agent-config.entity';
import { AgentConfigRepository } from './agent-config.repository';

@Injectable()
export class AgentConfigService {
  constructor(
    private readonly agentConfigRepositorio: AgentConfigRepository,
    private readonly dataSource: DataSource,
  ) {}

  async buscarConfiguracaoAtual(tipo: string): Promise<AgentConfig | any> {
    const config = await this.agentConfigRepositorio.buscarAtualPorTipo(tipo);
    if (!config) {
      return {};
    }
    return config;
  }

  async buscarVersoesConfiguracao(tipo: string): Promise<AgentConfig[]> {
    return this.agentConfigRepositorio.buscarVersoesPorTipo(tipo);
  }

  async criarConfiguracao(dados: Partial<AgentConfig>): Promise<AgentConfig> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const ultima = await this.agentConfigRepositorio.buscarUltimaVersao(dados.tipo);
      const versao = ultima ? ultima.versao + 1 : 1;

      if (dados.eAtual) {
        await queryRunner.manager.update(AgentConfig, { tipo: dados.tipo }, { eAtual: false });
      }

      const config = this.agentConfigRepositorio.create({
        ...dados,
        versao: versao,
      });

      const salva = await queryRunner.manager.save(config);
      await queryRunner.commitTransaction();
      return salva;
    } catch (err) {
      await queryRunner.rollbackTransaction();
      throw err;
    } finally {
      await queryRunner.release();
    }
  }

  async ativarConfiguracao(id: number): Promise<AgentConfig> {
    const config = await this.agentConfigRepositorio.findOne({ where: { id } });
    if (!config) throw new NotFoundException('Configuração não encontrada');

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      await queryRunner.manager.update(AgentConfig, { tipo: config.tipo }, { eAtual: false });
      config.eAtual = true;
      const salva = await queryRunner.manager.save(config);
      await queryRunner.commitTransaction();
      return salva;
    } catch (err) {
      await queryRunner.rollbackTransaction();
      throw err;
    } finally {
      await queryRunner.release();
    }
  }

  async excluir(id: number): Promise<void> {
    await this.agentConfigRepositorio.excluir(id);
  }
}
