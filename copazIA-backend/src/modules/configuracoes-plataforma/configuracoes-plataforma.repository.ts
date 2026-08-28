import { Injectable } from '@nestjs/common';
import { DataSource, Repository } from 'typeorm';
import { ConfiguracaoPlataforma } from './entities/configuracao-plataforma.entity';

@Injectable()
export class ConfiguracoesPlataformaRepository extends Repository<ConfiguracaoPlataforma> {
  constructor(private dataSource: DataSource) {
    super(ConfiguracaoPlataforma, dataSource.createEntityManager());
  }

  async buscarUnica(): Promise<ConfiguracaoPlataforma | null> {
    const lista = await this.find({ order: { id: 'ASC' }, take: 1 });
    return lista[0] ?? null;
  }

  async buscarUnicaComSenha(): Promise<ConfiguracaoPlataforma | null> {
    return this.createQueryBuilder('c')
      .addSelect('c.smtpSenha')
      .orderBy('c.id', 'ASC')
      .getOne();
  }
}
