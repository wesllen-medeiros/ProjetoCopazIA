import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { User } from './entities/user.entity';
import { UsersRepository } from './users.repository';
import * as bcrypt from 'bcrypt';
import type { JwtUser } from '../../common/types/jwt-user';
import type { UpdateUserDto } from './dto/update-user.dto';
import { PerfisService } from '../perfis/perfis.service';
import {
  UsuariosStorageService,
  type ArquivoUpload,
} from './storage/usuarios-storage.service';
import { UserMapper, type UsuarioResposta } from './mappers/user.mapper';

const FOTO_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);

@Injectable()
export class UsersService {
  constructor(
    private readonly usuariosRepositorio: UsersRepository,
    private readonly perfisServico: PerfisService,
    private readonly storage: UsuariosStorageService,
    private readonly userMapper: UserMapper,
  ) {}

  async buscarPorUsuario(username: string): Promise<User | undefined> {
    return this.usuariosRepositorio.buscarPorUsuario(username);
  }

  async buscarPorEmail(email: string): Promise<User | undefined> {
    return this.usuariosRepositorio.buscarPorEmail(email);
  }

  async buscarPorId(id: number): Promise<User | undefined> {
    return this.usuariosRepositorio.buscarPorId(id);
  }

  private validarPoliticaFoto(actor: JwtUser, id: number): void {
    if (actor.funcao !== 'admin' && actor.id !== id) {
      throw new ForbiddenException(
        'Sem permissão para alterar a foto deste utilizador.',
      );
    }
  }

  async obterTodos(): Promise<UsuarioResposta[]> {
    const usuarios = await this.usuariosRepositorio.obterTodos();
    return this.userMapper.paraRespostaLista(usuarios);
  }

  async buscarPorIdResposta(id: number): Promise<UsuarioResposta | undefined> {
    const usuario = await this.buscarPorId(id);
    if (!usuario) return undefined;
    return this.userMapper.paraResposta(usuario);
  }

  async atualizar(id: number, dados: Partial<User>): Promise<User | undefined> {
    if (dados.senha) {
      dados.senha = await bcrypt.hash(dados.senha as string, 10);
    }
    return this.usuariosRepositorio.atualizar(id, dados);
  }

  async atualizarComPolitica(
    actor: JwtUser,
    id: number,
    dto: UpdateUserDto,
  ): Promise<UsuarioResposta | undefined> {
    if (actor.funcao !== 'admin' && actor.id !== id) {
      throw new ForbiddenException(
        'Sem permissão para alterar este utilizador.',
      );
    }
    const payload: Partial<User> = { ...dto };
    if (actor.funcao !== 'admin') {
      delete (payload as { funcao?: string }).funcao;
      delete (payload as { estaAtivo?: boolean }).estaAtivo;
      delete (payload as { perfilId?: number | null }).perfilId;
    }
    const usuario = await this.atualizar(id, payload);
    if (!usuario) return undefined;
    return this.buscarPorIdResposta(id);
  }

  async criar(dadosUsuario: Partial<User>): Promise<UsuarioResposta> {
    const dados = { ...dadosUsuario };
    if (dados.senha) {
      dados.senha = await bcrypt.hash(dados.senha, 10);
    }
    if (dados.perfilId == null) {
      const op = await this.perfisServico.obterIdPerfilOperador();
      if (op != null) {
        dados.perfilId = op;
      }
    }
    const usuario = this.usuariosRepositorio.create({
      ...dados,
      funcao: dados.funcao || 'user',
    });
    const salvo = await this.usuariosRepositorio.save(usuario);
    const resposta = await this.buscarPorIdResposta(salvo.id);
    if (!resposta) {
      throw new NotFoundException('Utilizador não encontrado.');
    }
    return resposta;
  }

  async uploadFotoComPolitica(
    actor: JwtUser,
    id: number,
    arquivo: ArquivoUpload,
  ): Promise<{ fotoGcsKey: string; fotoUrl: string }> {
    this.validarPoliticaFoto(actor, id);

    if (!arquivo?.buffer?.length) {
      throw new BadRequestException('Arquivo de foto é obrigatório');
    }
    if (!FOTO_MIMES.has(arquivo.mimetype)) {
      throw new BadRequestException(
        'Formato de imagem inválido. Use JPEG, PNG ou WebP.',
      );
    }
    if (!this.storage.estaDisponivel()) {
      throw new BadRequestException('Armazenamento de fotos não configurado.');
    }

    const usuario = await this.buscarPorId(id);
    if (!usuario) {
      throw new NotFoundException('Utilizador não encontrado.');
    }

    const anterior = usuario.fotoGcsKey;
    const { key, url } = await this.storage.uploadFile(
      arquivo,
      `usuarios-fotos/${id}`,
    );
    await this.usuariosRepositorio.atualizar(id, { fotoGcsKey: key });

    if (anterior && anterior !== key) {
      await this.storage.deletarArquivo(anterior);
    }

    return { fotoGcsKey: key, fotoUrl: url };
  }

  async removerFotoComPolitica(
    actor: JwtUser,
    id: number,
  ): Promise<{ ok: true }> {
    this.validarPoliticaFoto(actor, id);

    const usuario = await this.buscarPorId(id);
    if (!usuario) {
      throw new NotFoundException('Utilizador não encontrado.');
    }

    if (usuario.fotoGcsKey) {
      await this.storage.deletarArquivo(usuario.fotoGcsKey);
      await this.usuariosRepositorio.atualizar(id, { fotoGcsKey: null });
    }

    return { ok: true };
  }

  async excluir(id: number): Promise<void> {
    const usuario = await this.buscarPorId(id);
    if (usuario?.fotoGcsKey) {
      await this.storage.deletarArquivo(usuario.fotoGcsKey);
    }
    await this.usuariosRepositorio.excluir(id);
  }
}
