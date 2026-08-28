import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Req,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { SkipThrottle, Throttle, ThrottlerGuard } from '@nestjs/throttler';
import type { Request } from 'express';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { EsqueciSenhaDto } from './dto/esqueci-senha.dto';
import { RedefinirSenhaDto } from './dto/redefinir-senha.dto';
import { PublicRegisterGuard } from '../../common/guards/public-register.guard';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import type { JwtUser } from '../../common/types/jwt-user';
import { extrairOrigemRequisicao } from '../configuracoes-plataforma/utils/origem-requisicao';

@Controller('auth')
@UseGuards(ThrottlerGuard)
@Throttle({ default: { limit: 40, ttl: 60_000 } })
export class AuthController {
  constructor(private readonly autenticacaoServico: AuthService) {}

  @Post('register')
  @UseGuards(PublicRegisterGuard)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  async registrar(@Body() body: RegisterDto) {
    return this.autenticacaoServico.registrar(body);
  }

  @Post('login')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  async entrar(@Body() body: LoginDto) {
    const usuario = await this.autenticacaoServico.validarUsuario(body.email, body.password);
    if (!usuario) {
      throw new UnauthorizedException('Credenciais inválidas');
    }
    return this.autenticacaoServico.entrar(usuario);
  }

  @Get('me')
  @SkipThrottle()
  @UseGuards(JwtAuthGuard)
  async buscarSessao(@Req() req: { user: JwtUser }) {
    return this.autenticacaoServico.atualizarSessao(req.user.id);
  }

  @Get('recuperacao-disponivel')
  async recuperacaoDisponivel() {
    return this.autenticacaoServico.recuperacaoDisponivel();
  }

  @Post('esqueci-senha')
  @HttpCode(200)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  async esqueciSenha(@Body() body: EsqueciSenhaDto, @Req() req: Request) {
    return this.autenticacaoServico.solicitarRedefinicao(
      body.email,
      extrairOrigemRequisicao(req.headers),
    );
  }

  @Post('redefinir-senha')
  @HttpCode(200)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  async redefinirSenha(@Body() body: RedefinirSenhaDto) {
    return this.autenticacaoServico.redefinirSenha(body.token, body.senha);
  }
}
