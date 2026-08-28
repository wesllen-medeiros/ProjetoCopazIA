import { Body, Controller, Get, Param, ParseIntPipe, Post, Query, UseGuards } from '@nestjs/common';
import { SessaoCopaziaGuard } from '../../common/sessao/sessao-copazia.guard';
import { RecursosGuard } from '../../common/guards/recursos.guard';
import { RequireRecursos } from '../../common/decorators/require-recursos.decorator';
import { UsuarioAtual } from '../../common/decorators/usuario-atual.decorator';
import type { UtilizadorCopazia } from '../../common/types/sessao-copazia';
import { ComissoesService } from './comissoes.service';
import { GerarComissaoDto } from './dto/gerar-comissao.dto';

@Controller('comissoes')
@UseGuards(SessaoCopaziaGuard, RecursosGuard)
@RequireRecursos('comercial')
export class ComissoesController {
  constructor(private readonly comissoes: ComissoesService) {}

  @Get()
  listar() {
    return this.comissoes.listar();
  }

  @Get('por-competencia')
  porCompetencia(@Query() query: GerarComissaoDto) {
    return this.comissoes.porCompetencia(query);
  }

  @Get(':id')
  obter(@Param('id', ParseIntPipe) id: number) {
    return this.comissoes.obter(id);
  }

  @Post('gerar')
  gerar(@Body() body: GerarComissaoDto, @UsuarioAtual() user: UtilizadorCopazia) {
    return this.comissoes.gerar(body, user);
  }
}
