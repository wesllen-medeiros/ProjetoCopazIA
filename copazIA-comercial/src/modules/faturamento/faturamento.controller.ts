import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { SessaoCopaziaGuard } from '../../common/sessao/sessao-copazia.guard';
import { RecursosGuard } from '../../common/guards/recursos.guard';
import { RequireRecursos } from '../../common/decorators/require-recursos.decorator';
import { UsuarioAtual } from '../../common/decorators/usuario-atual.decorator';
import type { UtilizadorCopazia } from '../../common/types/sessao-copazia';
import { FaturamentoService } from './faturamento.service';
import { ImportarFaturamentoDto } from './dto/importar-faturamento.dto';
import { ListarFaturamentoDto } from './dto/listar-faturamento.dto';

@Controller()
@UseGuards(SessaoCopaziaGuard, RecursosGuard)
@RequireRecursos('comercial')
export class FaturamentoController {
  constructor(private readonly faturamento: FaturamentoService) {}

  @Post('faturamento/importar')
  @UseInterceptors(
    FileInterceptor('arquivo', {
      storage: memoryStorage(),
      limits: { fileSize: 10 * 1024 * 1024 },
    }),
  )
  importar(
    @UploadedFile() arquivo: Express.Multer.File,
    @Body() periodo: ImportarFaturamentoDto,
    @UsuarioAtual() user: UtilizadorCopazia,
  ) {
    if (arquivo && !/\.xlsx$/i.test(arquivo.originalname || '')) {
      throw new BadRequestException('Envie um arquivo .xlsx no modelo de faturamento.');
    }
    return this.faturamento.importar(arquivo, periodo, user);
  }

  @Post('faturamento/prever-importacao')
  @UseInterceptors(
    FileInterceptor('arquivo', {
      storage: memoryStorage(),
      limits: { fileSize: 10 * 1024 * 1024 },
    }),
  )
  preverImportacao(
    @UploadedFile() arquivo: Express.Multer.File,
    @Body() periodo: ImportarFaturamentoDto,
  ) {
    if (arquivo && !/\.xlsx$/i.test(arquivo.originalname || '')) {
      throw new BadRequestException('Envie um arquivo .xlsx no modelo de faturamento.');
    }
    return this.faturamento.preverImportacao(arquivo, periodo);
  }

  @Get('faturamento')
  listar(@Query() query: ListarFaturamentoDto) {
    return this.faturamento.listar(query);
  }

  @Get('faturamento/importacoes')
  importacoes() {
    return this.faturamento.listarImportacoes();
  }

  @Delete('faturamento/importacoes/:id')
  excluirImportacao(@Param('id', ParseIntPipe) id: number) {
    return this.faturamento.excluirImportacao(id);
  }

  @Get('faturamento/competencias')
  competencias() {
    return this.faturamento.competencias();
  }
}
