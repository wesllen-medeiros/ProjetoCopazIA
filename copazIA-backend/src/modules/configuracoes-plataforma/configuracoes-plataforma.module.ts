import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsersModule } from '../users/users.module';
import { ConfiguracoesPlataformaController } from './configuracoes-plataforma.controller';
import { ConfiguracoesPlataformaRepository } from './configuracoes-plataforma.repository';
import { ConfiguracoesPlataformaService } from './configuracoes-plataforma.service';
import { ConfiguracaoPlataforma } from './entities/configuracao-plataforma.entity';
import { ConfiguracoesPlataformaMapper } from './mappers/configuracoes-plataforma.mapper';

@Module({
  imports: [TypeOrmModule.forFeature([ConfiguracaoPlataforma]), UsersModule],
  controllers: [ConfiguracoesPlataformaController],
  providers: [
    ConfiguracoesPlataformaService,
    ConfiguracoesPlataformaRepository,
    ConfiguracoesPlataformaMapper,
  ],
  exports: [ConfiguracoesPlataformaService],
})
export class ConfiguracoesPlataformaModule {}
