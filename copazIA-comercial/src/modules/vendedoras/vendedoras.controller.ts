import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { SessaoCopaziaGuard } from '../../common/sessao/sessao-copazia.guard';
import { RecursosGuard } from '../../common/guards/recursos.guard';
import { RequireRecursos } from '../../common/decorators/require-recursos.decorator';
import { UsuarioAtual } from '../../common/decorators/usuario-atual.decorator';
import type { UtilizadorCopazia } from '../../common/types/sessao-copazia';
import { PeriodoDto } from '../../common/dto/periodo.dto';
import { VendedorasService } from './vendedoras.service';
import { AtualizarVendedoraDto, CriarVendedoraDto } from './dto/vendedora.dto';
import { SalvarMetasDto } from './dto/salvar-metas.dto';
import { AnoMetaFaturamentoDto, SalvarMetasFaturamentoMensaisDto } from './dto/meta-faturamento.dto';

@Controller()
@UseGuards(SessaoCopaziaGuard, RecursosGuard)
@RequireRecursos('comercial')
export class VendedorasController {
  constructor(private readonly vendedoras: VendedorasService) {}

  @Get('vendedoras')
  listar() {
    return this.vendedoras.listar();
  }

  @Get('vendedoras/:id')
  obter(@Param('id', ParseIntPipe) id: number) {
    return this.vendedoras.obter(id);
  }

  @Post('vendedoras')
  criar(@Body() body: CriarVendedoraDto, @UsuarioAtual() user: UtilizadorCopazia) {
    return this.vendedoras.criar(body, user.id);
  }

  @Patch('vendedoras/:id')
  atualizar(@Param('id', ParseIntPipe) id: number, @Body() body: AtualizarVendedoraDto) {
    return this.vendedoras.atualizar(id, body);
  }

  @Delete('vendedoras/:id')
  remover(@Param('id', ParseIntPipe) id: number) {
    return this.vendedoras.remover(id);
  }

  @Get('metas')
  listarMetas(@Query() query: PeriodoDto) {
    return this.vendedoras.listarMetas(query);
  }

  @Put('metas')
  salvarMetas(@Body() body: SalvarMetasDto) {
    return this.vendedoras.salvarMetas(body);
  }

  @Get('metas-faturamento')
  listarMetaFaturamento(@Query() query: AnoMetaFaturamentoDto) {
    return this.vendedoras.listarMetasFaturamentoMensais(query.ano);
  }

  @Put('metas-faturamento')
  salvarMetaFaturamento(@Body() body: SalvarMetasFaturamentoMensaisDto) {
    return this.vendedoras.salvarMetasFaturamentoMensais(body);
  }
}
