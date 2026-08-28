import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import type { SignOptions } from 'jsonwebtoken';
import { PassportModule } from '@nestjs/passport';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { UsersModule } from '../users/users.module';
import { JwtStrategy } from './strategies/jwt.strategy';
import { PerfisModule } from '../perfis/perfis.module';
import { ConfiguracoesPlataformaModule } from '../configuracoes-plataforma/configuracoes-plataforma.module';
import { TokenRedefinicaoSenha } from './entities/token-redefinicao-senha.entity';
import { TokenRedefinicaoSenhaRepository } from './token-redefinicao-senha.repository';

@Module({
  imports: [
    UsersModule,
    PerfisModule,
    ConfiguracoesPlataformaModule,
    TypeOrmModule.forFeature([TokenRedefinicaoSenha]),
    PassportModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret: configService.getOrThrow<string>('JWT_SECRET'),
        signOptions: {
          expiresIn: (process.env.JWT_EXPIRES_IN || '30d') as SignOptions['expiresIn'],
        },
      }),
    }),
  ],
  providers: [AuthService, JwtStrategy, TokenRedefinicaoSenhaRepository],
  controllers: [AuthController],
  exports: [AuthService, JwtModule],
})
export class AuthModule {}
