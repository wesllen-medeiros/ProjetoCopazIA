import { Injectable } from '@nestjs/common';
import { DataSource, Repository } from 'typeorm';
import { User } from './entities/user.entity';

@Injectable()
export class UsersRepository extends Repository<User> {
  constructor(private dataSource: DataSource) {
    super(User, dataSource.createEntityManager());
  }

  async buscarPorUsuario(nomeUsuario: string): Promise<User | undefined> {
    return this.findOne({
      where: { nomeUsuario },
      select: ['id', 'nomeUsuario', 'senha', 'funcao', 'perfilId'],
    });
  }

  async buscarPorEmail(email: string): Promise<User | undefined> {
    return this.findOne({
      where: { email },
      select: ['id', 'nomeUsuario', 'email', 'senha', 'funcao', 'perfilId', 'estaAtivo'],
    });
  }

  async buscarPorId(id: number): Promise<User | undefined> {
    return this.findOne({ where: { id } });
  }

  async obterTodos(): Promise<User[]> {
    return this.find();
  }

  async atualizar(id: number, dados: Partial<User>): Promise<User | undefined> {
    await this.update(id, dados);
    return this.buscarPorId(id);
  }

  async excluir(id: number): Promise<void> {
    await this.softDelete(id);
  }

  async removerPermanente(id: number): Promise<void> {
    await this.delete(id);
  }
}
