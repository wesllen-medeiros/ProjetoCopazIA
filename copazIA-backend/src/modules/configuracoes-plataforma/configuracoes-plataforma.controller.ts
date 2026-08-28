import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Put,
  Request,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { RequireRecursos } from '../../common/decorators/require-recursos.decorator';
import type { JwtUser } from '../../common/types/jwt-user';
import { UsersService } from '../users/users.service';
import { ConfiguracoesPlataformaService } from './configuracoes-plataforma.service';
import { AtualizarConfiguracaoPlataformaDto } from './dtos/atualizar-configuracao-plataforma.dto';
import { TestarEmailDto } from './dtos/testar-email.dto';
import { extrairOrigemRequisicao } from './utils/origem-requisicao';

@Controller('configuracoes-plataforma')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@RequireRecursos('admin-config')
export class ConfiguracoesPlataformaController {
  constructor(
    private readonly configuracoesServico: ConfiguracoesPlataformaService,
    private readonly usuariosServico: UsersService,
  ) {}

  @Get()
  buscar() {
    return this.configuracoesServico.buscar();
  }

  @Put()
  atualizar(@Body() body: AtualizarConfiguracaoPlataformaDto) {
    return this.configuracoesServico.atualizar(body);
  }

  @Post('testar-email')
  @HttpCode(200)
  async testarEmail(
    @Body() body: TestarEmailDto,
    @Request() req: { user: JwtUser; headers: { origin?: string; referer?: string } },
  ) {
    const usuario = await this.usuariosServico.buscarPorId(req.user.id);
    const para = body.email?.trim() || usuario?.email?.trim();
    if (!para) {
      throw new BadRequestException('Informe um e-mail de destino ou cadastre um e-mail no usuário logado.');
    }
    await this.configuracoesServico.enviarEmailTeste(
      para,
      usuario?.nomeUsuario ?? 'Usuário de teste',
      extrairOrigemRequisicao(req.headers),
    );
    return { ok: true, mensagem: `E-mail de teste enviado para ${para}.` };
  }
}
