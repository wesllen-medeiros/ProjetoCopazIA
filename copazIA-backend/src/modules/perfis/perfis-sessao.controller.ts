import { Controller, Get, Request, UseGuards } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { User } from '../users/entities/user.entity';
import { PerfisService } from './perfis.service';
import type { JwtUser } from '../../common/types/jwt-user';

@Controller('perfis')
@UseGuards(JwtAuthGuard)
export class PerfisSessaoController {
  constructor(
    private readonly perfis: PerfisService,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
  ) {}

  @Get('meu-perfil')
  async meuPerfil(@Request() req: { user: JwtUser }) {
    const row = await this.userRepo.findOne({
      where: { id: req.user.id },
      select: ['id', 'funcao', 'perfilId'],
    });
    const { perfilId, recursos } = await this.perfis.obterCodigosParaJwt({
      funcao: row?.funcao ?? req.user.funcao,
      perfilId: row?.perfilId ?? req.user.perfilId ?? null,
    });
    return { perfilId, codigosRecursos: recursos };
  }
}
