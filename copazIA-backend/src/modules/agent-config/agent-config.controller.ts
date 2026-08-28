import {
  Controller,
  ForbiddenException,
  Get,
  Post,
  Body,
  Put,
  Param,
  UseGuards,
  Delete,
  ParseIntPipe,
  Request,
} from '@nestjs/common';
import { AgentConfigService } from './agent-config.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { RequireRecursos } from '../../common/decorators/require-recursos.decorator';
import { podeLerConfigAgenteParaSessao } from '../../common/utils/copazia-agent-access';
import type { JwtUser } from '../../common/types/jwt-user';
import { CreateAgentConfigDto } from './dto/create-agent-config.dto';

@Controller('agent-config')
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
export class AgentConfigController {
  constructor(private readonly agentConfigServico: AgentConfigService) {}

  @Get(':tipo/versoes')
  @RequireRecursos('agent-config')
  buscarVersoes(@Param('tipo') tipo: string) {
    return this.agentConfigServico.buscarVersoesConfiguracao(tipo);
  }

  @Get(':tipo')
  buscarConfiguracaoAtual(
    @Param('tipo') tipo: string,
    @Request() req: { user: JwtUser },
  ) {
    if (!podeLerConfigAgenteParaSessao(tipo, req.user.recursos, req.user.funcao)) {
      throw new ForbiddenException(
        'Sem permissão para este agente. Atribua copazia ou agent-config no perfil.',
      );
    }
    return this.agentConfigServico.buscarConfiguracaoAtual(tipo);
  }

  @Post()
  @Roles('admin')
  @RequireRecursos('agent-config')
  criarConfiguracao(
    @Body() body: CreateAgentConfigDto,
    @Request() req: { user: JwtUser },
  ) {
    return this.agentConfigServico.criarConfiguracao({
      ...body,
      criadoPorId: req.user.id,
    });
  }

  @Put(':id/activate')
  @Roles('admin')
  @RequireRecursos('agent-config')
  ativarConfiguracao(@Param('id', ParseIntPipe) id: number) {
    return this.agentConfigServico.ativarConfiguracao(id);
  }

  @Delete(':id')
  @Roles('admin')
  @RequireRecursos('agent-config')
  excluir(@Param('id', ParseIntPipe) id: number) {
    return this.agentConfigServico.excluir(id);
  }
}
