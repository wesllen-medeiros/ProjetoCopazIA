import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { CommonModule } from './common/common.module';
import { User } from './modules/users/entities/user.entity';
import { AgentConfig } from './modules/agent-config/entities/agent-config.entity';
import { CompanyProfile } from './modules/company/entities/company-profile.entity';
import { Perfil } from './modules/perfis/entities/perfil.entity';
import { PerfilRecurso } from './modules/perfis/entities/perfil-recurso.entity';
import { ConfiguracaoPlataforma } from './modules/configuracoes-plataforma/entities/configuracao-plataforma.entity';
import { TokenRedefinicaoSenha } from './modules/auth/entities/token-redefinicao-senha.entity';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { AgentConfigModule } from './modules/agent-config/agent-config.module';
import { CompanyModule } from './modules/company/company.module';
import { PerfisModule } from './modules/perfis/perfis.module';
import { ConfiguracoesPlataformaModule } from './modules/configuracoes-plataforma/configuracoes-plataforma.module';
import { ensurePostgresSchema } from './database/ensure-schema';

const BACKEND_TABLES = [
  'usuarios',
  'tokens_redefinicao_senha',
  'perfis',
  'perfil_recursos',
  'perfis_empresa',
  'configuracoes_plataforma',
  'configuracoes_agente',
];

@Module({
  imports: [
    CommonModule,
    ConfigModule.forRoot({ isGlobal: true }),
    ThrottlerModule.forRoot([
      {
        name: 'default',
        ttl: 60_000,
        limit: 120,
      },
    ]),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: async () => {
        const schema = process.env.DB_SCHEMA?.trim() || 'core';
        const options = {
          type: 'postgres' as const,
          host: process.env.DB_HOST,
          port: parseInt(process.env.DB_PORT, 10),
          username: process.env.DB_USERNAME,
          password: process.env.DB_PASSWORD,
          database: process.env.DB_NAME,
          schema,
          entities: [
            User,
            AgentConfig,
            CompanyProfile,
            Perfil,
            PerfilRecurso,
            ConfiguracaoPlataforma,
            TokenRedefinicaoSenha,
          ],
          synchronize:
            process.env.TYPEORM_SYNC === 'true' ||
            process.env.NODE_ENV !== 'production',
        };
        await ensurePostgresSchema({
          host: options.host,
          port: options.port,
          username: options.username,
          password: options.password,
          database: options.database,
          schema,
          moveFromPublic: BACKEND_TABLES,
        });
        return options;
      },
    }),
    AuthModule,
    UsersModule,
    AgentConfigModule,
    CompanyModule,
    PerfisModule,
    ConfiguracoesPlataformaModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    { provide: APP_GUARD, useClass: ThrottlerGuard },
  ],
})
export class AppModule {}
