import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { RequireRecursos } from '../../common/decorators/require-recursos.decorator';
import { PerfisService } from './perfis.service';
import { AtualizarPerfilDto, CriarPerfilDto, RecursosPerfilDto } from './dto/perfis.dto';

@Controller('perfis')
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
@Roles('admin')
@RequireRecursos('admin-perfis')
export class PerfisController {
  constructor(private readonly perfis: PerfisService) {}

  @Get('catalogo-recursos')
  catalogo() {
    return this.perfis.listarCatalogo();
  }

  @Get()
  listar() {
    return this.perfis.listarTodos();
  }

  @Get(':id')
  obter(@Param('id', ParseIntPipe) id: number) {
    return this.perfis.obterPorId(id);
  }

  @Post()
  criar(@Body() body: CriarPerfilDto) {
    return this.perfis.criar(body.nome, body.descricao);
  }

  @Put(':id')
  atualizar(@Param('id', ParseIntPipe) id: number, @Body() body: AtualizarPerfilDto) {
    return this.perfis.atualizarMetadados(id, body.nome, body.descricao);
  }

  @Put(':id/recursos')
  async recursos(@Param('id', ParseIntPipe) id: number, @Body() body: RecursosPerfilDto) {
    await this.perfis.substituirRecursos(id, body.codigos ?? []);
    return this.perfis.obterPorId(id);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async excluir(@Param('id', ParseIntPipe) id: number) {
    await this.perfis.excluir(id);
  }
}
