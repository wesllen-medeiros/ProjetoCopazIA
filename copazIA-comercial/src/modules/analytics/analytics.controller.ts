import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { SessaoCopaziaGuard } from '../../common/sessao/sessao-copazia.guard';
import { RecursosGuard } from '../../common/guards/recursos.guard';
import { RequireRecursos } from '../../common/decorators/require-recursos.decorator';
import { PeriodoDto } from '../../common/dto/periodo.dto';
import { AnalyticsService } from './analytics.service';

@Controller('analytics')
@UseGuards(SessaoCopaziaGuard, RecursosGuard)
@RequireRecursos('analytics', 'comercial')
export class AnalyticsController {
  constructor(private readonly analytics: AnalyticsService) {}

  @Get('visao-geral')
  visaoGeral(@Query() query: PeriodoDto) {
    return this.analytics.visaoGeral(query);
  }

  @Get('vendedores')
  vendedores(@Query() query: PeriodoDto) {
    return this.analytics.vendedores(query);
  }

  @Get('mix')
  mix(@Query() query: PeriodoDto) {
    return this.analytics.mix(query);
  }

  @Get('pedidos')
  pedidos(@Query() query: PeriodoDto) {
    return this.analytics.pedidos(query);
  }
}
