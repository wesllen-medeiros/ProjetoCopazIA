import {
  Injectable,
  Logger,
  NotFoundException,
  OnModuleInit,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Perfil } from './entities/perfil.entity';
import { PerfilRecurso } from './entities/perfil-recurso.entity';
import { User } from '../users/entities/user.entity';
import {
  CODIGOS_RECURSO_PERFIL_OPERADOR_PADRAO,
  RECURSOS_CATALOGO,
  TODOS_CODIGOS_RECURSOS,
} from '../../common/constants/recursos';
import { isAdminRole } from '../../common/utils/is-admin-role';

const NOME_ADMIN = 'Administrador';
const NOME_OPERADOR = 'Operador';

@Injectable()
export class PerfisService implements OnModuleInit {
  private readonly logger = new Logger(PerfisService.name);

  constructor(
    @InjectRepository(Perfil)
    private readonly perfilRepo: Repository<Perfil>,
    @InjectRepository(PerfilRecurso)
    private readonly perfilRecursoRepo: Repository<PerfilRecurso>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
  ) {}

  async onModuleInit() {
    await this.garantirSeedsEAtribuicoes();
  }

  async garantirSeedsEAtribuicoes(): Promise<void> {
    let admin = await this.perfilRepo.findOne({ where: { nome: NOME_ADMIN } });
    if (!admin) {
      admin = this.perfilRepo.create({
        nome: NOME_ADMIN,
        descricao: 'Acesso total à aplicação.',
      });
      await this.perfilRepo.save(admin);
      await this.substituirRecursos(admin.id, [...TODOS_CODIGOS_RECURSOS]);
      this.logger.log(`Perfil «${NOME_ADMIN}» criado (id=${admin.id}).`);
    } else {
      const codigosAtuais = await this.listarCodigosPorPerfilId(admin.id);
      const faltam = TODOS_CODIGOS_RECURSOS.filter((c) => !codigosAtuais.includes(c));
      if (codigosAtuais.length === 0 || faltam.length > 0) {
        await this.substituirRecursos(admin.id, [...TODOS_CODIGOS_RECURSOS]);
        this.logger.log(
          `Perfil «${NOME_ADMIN}»: recursos atualizados (${faltam.join(', ') || 'catálogo completo'}).`,
        );
      }
    }

    let operador = await this.perfilRepo.findOne({ where: { nome: NOME_OPERADOR } });
    if (!operador) {
      operador = this.perfilRepo.create({
        nome: NOME_OPERADOR,
        descricao: 'Acesso operacional sem menus de administração.',
      });
      await this.perfilRepo.save(operador);
      await this.substituirRecursos(operador.id, [...CODIGOS_RECURSO_PERFIL_OPERADOR_PADRAO]);
      this.logger.log(`Perfil «${NOME_OPERADOR}» criado (id=${operador.id}).`);
    } else {
      const codigosAtuais = await this.listarCodigosPorPerfilId(operador.id);
      const faltam = CODIGOS_RECURSO_PERFIL_OPERADOR_PADRAO.filter(
        (c) => !codigosAtuais.includes(c),
      );
      if (codigosAtuais.length === 0) {
        await this.substituirRecursos(operador.id, [...CODIGOS_RECURSO_PERFIL_OPERADOR_PADRAO]);
        this.logger.log(`Perfil «${NOME_OPERADOR}» sem recursos — preenchido.`);
      } else if (faltam.length > 0) {
        await this.substituirRecursos(operador.id, [
          ...new Set([...codigosAtuais, ...faltam]),
        ]);
        this.logger.log(
          `Perfil «${NOME_OPERADOR}»: adicionados recursos CopazIA em falta: ${faltam.join(', ')}.`,
        );
      }
    }

    const rAdmin = await this.userRepo
      .createQueryBuilder()
      .update(User)
      .set({ perfilId: admin.id })
      .where('funcao = :f', { f: 'admin' })
      .andWhere('id_perfil IS NULL')
      .execute();

    const rOp = await this.userRepo
      .createQueryBuilder()
      .update(User)
      .set({ perfilId: operador.id })
      .where('id_perfil IS NULL')
      .execute();

    if (rAdmin.affected || rOp.affected) {
      this.logger.log(
        `Atribuição de perfis por defeito: admins atualizados=${rAdmin.affected ?? 0}, restantes=${rOp.affected ?? 0}.`,
      );
    }
  }

  listarCatalogo() {
    return RECURSOS_CATALOGO.map((r) => ({ ...r }));
  }

  async listarTodos(): Promise<Perfil[]> {
    return this.perfilRepo.find({ order: { nome: 'ASC' } });
  }

  async obterPorId(id: number): Promise<Perfil & { codigosRecursos: string[] }> {
    const p = await this.perfilRepo.findOne({ where: { id } });
    if (!p) throw new NotFoundException('Perfil não encontrado.');
    const codigos = await this.listarCodigosPorPerfilId(id);
    return Object.assign(p, { codigosRecursos: codigos });
  }

  async criar(nome: string, descricao?: string | null): Promise<Perfil> {
    const nomeTrim = nome.trim();
    if (!nomeTrim) throw new BadRequestException('Nome do perfil é obrigatório.');
    const p = this.perfilRepo.create({ nome: nomeTrim, descricao: descricao?.trim() || null });
    return this.perfilRepo.save(p);
  }

  async atualizarMetadados(id: number, nome?: string, descricao?: string | null): Promise<Perfil> {
    const p = await this.perfilRepo.findOne({ where: { id } });
    if (!p) throw new NotFoundException('Perfil não encontrado.');
    if (nome !== undefined) {
      const t = nome.trim();
      if (!t) throw new BadRequestException('Nome inválido.');
      p.nome = t;
    }
    if (descricao !== undefined) p.descricao = descricao?.trim() || null;
    return this.perfilRepo.save(p);
  }

  async excluir(id: number): Promise<void> {
    const p = await this.perfilRepo.findOne({ where: { id } });
    if (!p) throw new NotFoundException('Perfil não encontrado.');
    const nomeNorm = p.nome.trim().toLowerCase();
    if (nomeNorm === NOME_ADMIN.toLowerCase() || nomeNorm === NOME_OPERADOR.toLowerCase()) {
      throw new BadRequestException('Os perfis predefinidos Administrador e Operador não podem ser excluídos.');
    }
    const n = await this.userRepo.count({ where: { perfilId: id } });
    if (n > 0) {
      throw new ConflictException(
        `Existem ${n} utilizador(es) com este perfil. Atribua outro perfil a estes utilizadores antes de excluir.`,
      );
    }
    await this.perfilRecursoRepo.delete({ perfilId: id });
    await this.perfilRepo.delete({ id });
  }

  async substituirRecursos(perfilId: number, codigos: string[]): Promise<void> {
    const p = await this.perfilRepo.findOne({ where: { id: perfilId } });
    if (!p) throw new NotFoundException('Perfil não encontrado.');
    const validos = new Set(TODOS_CODIGOS_RECURSOS);
    const limpos = [...new Set(codigos.map((c) => String(c).trim()).filter(Boolean))];
    for (const c of limpos) {
      if (!validos.has(c)) {
        throw new BadRequestException(`Código de recurso inválido: ${c}`);
      }
    }
    await this.perfilRecursoRepo.delete({ perfilId });
    if (limpos.length) {
      await this.perfilRecursoRepo.insert(limpos.map((codigoRecurso) => ({ perfilId, codigoRecurso })));
    }
  }

  async listarCodigosPorPerfilId(perfilId: number): Promise<string[]> {
    const rows = await this.perfilRecursoRepo.find({
      where: { perfilId },
      select: ['codigoRecurso'],
      order: { codigoRecurso: 'ASC' },
    });
    return rows.map((r) => r.codigoRecurso);
  }

  async listarCodigosLiteraisDoPerfil(
    perfilId: number | null | undefined,
  ): Promise<string[]> {
    if (perfilId == null) {
      return [];
    }
    return this.listarCodigosPorPerfilId(perfilId);
  }

  async obterCodigosParaJwt(usuario: {
    funcao: string;
    perfilId?: number | null;
  }): Promise<{ perfilId: number | null; recursos: string[] }> {
    if (isAdminRole(usuario.funcao)) {
      return { perfilId: usuario.perfilId ?? null, recursos: [...TODOS_CODIGOS_RECURSOS] };
    }
    if (usuario.perfilId == null) {
      return { perfilId: null, recursos: [...TODOS_CODIGOS_RECURSOS] };
    }
    const codigos = await this.listarCodigosPorPerfilId(usuario.perfilId);
    return { perfilId: usuario.perfilId, recursos: codigos };
  }

  async obterIdPerfilOperador(): Promise<number | null> {
    const p = await this.perfilRepo.findOne({ where: { nome: NOME_OPERADOR } });
    return p?.id ?? null;
  }
}
