import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Perfil } from './entities/perfil.entity';
import { PerfilRecurso } from './entities/perfil-recurso.entity';
import { User } from '../users/entities/user.entity';
import { PerfisService } from './perfis.service';
import { PerfisController } from './perfis.controller';
import { PerfisSessaoController } from './perfis-sessao.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Perfil, PerfilRecurso, User])],
  controllers: [PerfisSessaoController, PerfisController],
  providers: [PerfisService],
  exports: [PerfisService],
})
export class PerfisModule {}
