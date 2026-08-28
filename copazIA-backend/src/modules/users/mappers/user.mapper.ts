import { Injectable } from '@nestjs/common';
import { User } from '../entities/user.entity';
import { UsuariosStorageService } from '../storage/usuarios-storage.service';

export type UsuarioResposta = Omit<User, 'senha'> & { fotoUrl: string | null };

@Injectable()
export class UserMapper {
  constructor(private readonly storage: UsuariosStorageService) {}

  private removerSenha<T extends User>(usuario: T): Omit<T, 'senha'> {
    const { senha: _senha, ...resto } = usuario as T & { senha?: string };
    return resto;
  }

  async paraResposta(usuario: User): Promise<UsuarioResposta> {
    const semSenha = this.removerSenha(usuario);
    return this.storage.enriquecerComFotoUrl(semSenha);
  }

  async paraRespostaLista(usuarios: User[]): Promise<UsuarioResposta[]> {
    const semSenha = usuarios.map((u) => this.removerSenha(u));
    return this.storage.enriquecerListaComFotoUrl(semSenha);
  }
}
