import {
  BadRequestException,
  Controller,
  Get,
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
import { PedidosService } from './pedidos.service';
import { ListarPedidosDto } from './dto/listar-pedidos.dto';

@Controller()
@UseGuards(SessaoCopaziaGuard, RecursosGuard)
@RequireRecursos('comercial')
export class PedidosController {
  constructor(private readonly pedidos: PedidosService) {}

  @Post('pedidos/importar')
  @UseInterceptors(
    FileInterceptor('arquivo', {
      storage: memoryStorage(),
      limits: { fileSize: 10 * 1024 * 1024 },
    }),
  )
  importar(
    @UploadedFile() arquivo: Express.Multer.File,
    @UsuarioAtual() user: UtilizadorCopazia,
  ) {
    if (arquivo && !/\.xlsx$/i.test(arquivo.originalname || '')) {
      throw new BadRequestException('Envie um arquivo .xlsx no modelo de pedidos.');
    }
    return this.pedidos.importar(arquivo, user);
  }

  @Get('pedidos')
  listar(@Query() query: ListarPedidosDto) {
    return this.pedidos.listar(query);
  }

  @Get('pedidos/importacoes')
  importacoes() {
    return this.pedidos.listarImportacoes();
  }

  @Get('pedidos/competencias')
  competencias() {
    return this.pedidos.competencias();
  }
}
