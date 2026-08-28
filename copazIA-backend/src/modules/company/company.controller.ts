import {
  Controller,
  ForbiddenException,
  Get,
  Put,
  Body,
  UseGuards,
  Delete,
  Param,
  ParseIntPipe,
  Request,
} from '@nestjs/common';
import { CompanyService } from './company.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { RequireRecursos } from '../../common/decorators/require-recursos.decorator';
import { podeLerPerfilEmpresaParaSessao } from '../../common/utils/copazia-agent-access';
import type { JwtUser } from '../../common/types/jwt-user';
import { UpdateCompanyDto } from './dto/update-company.dto';

@Controller('company')
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
export class CompanyController {
  constructor(private readonly empresaServico: CompanyService) {}

  @Get('profile')
  buscarPerfil(@Request() req: { user: JwtUser }) {
    if (!podeLerPerfilEmpresaParaSessao(req.user.recursos, req.user.funcao)) {
      throw new ForbiddenException(
        'Sem permissão para contexto da empresa na sessão CopazIA.',
      );
    }
    return this.empresaServico.buscarPerfil();
  }

  @Put()
  @Roles('admin')
  @RequireRecursos('company')
  async atualizar(@Body() body: UpdateCompanyDto) {
    const perfil = await this.empresaServico.buscarPerfil();
    return this.empresaServico.atualizar(perfil.id, body);
  }

  @Delete(':id')
  @Roles('admin')
  @RequireRecursos('company')
  excluir(@Param('id', ParseIntPipe) id: number) {
    return this.empresaServico.excluir(id);
  }
}
