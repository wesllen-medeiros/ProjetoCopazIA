import { Injectable } from '@nestjs/common';
import { DataSource, IsNull, MoreThan, Repository } from 'typeorm';
import { TokenRedefinicaoSenha } from './entities/token-redefinicao-senha.entity';

@Injectable()
export class TokenRedefinicaoSenhaRepository extends Repository<TokenRedefinicaoSenha> {
  constructor(private dataSource: DataSource) {
    super(TokenRedefinicaoSenha, dataSource.createEntityManager());
  }

  async invalidarNaoUsadosDoUsuario(usuarioId: number): Promise<void> {
    await this.update({ usuarioId, usadoEm: IsNull() }, { usadoEm: new Date() });
  }

  async buscarValidoPorHash(tokenHash: string): Promise<TokenRedefinicaoSenha | null> {
    return this.findOne({
      where: {
        tokenHash,
        usadoEm: IsNull(),
        expiraEm: MoreThan(new Date()),
      },
    });
  }

  async marcarComoUsado(id: number): Promise<void> {
    await this.update(id, { usadoEm: new Date() });
  }
}
