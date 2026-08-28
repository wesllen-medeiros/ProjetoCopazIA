import { Controller, Get, NotFoundException, Query, Res } from '@nestjs/common';
import type { Response } from 'express';
import { UsuariosStorageService } from './usuarios-storage.service';

/** Dev local: fotos servidas sem JWT — <img> e proxy do frontend não enviam Authorization. */
@Controller('storage')
export class UsuariosStorageController {
  constructor(private readonly storage: UsuariosStorageService) {}

  @Get('local')
  servirLocal(@Query('key') chave: string, @Res() res: Response) {
    if (process.env.NODE_ENV === 'production' || process.env.COPAZIA_STORAGE_LOCAL !== 'true') {
      throw new NotFoundException();
    }
    const rel = String(chave ?? '').trim();
    if (!rel) throw new NotFoundException();
    this.storage.servirArquivoLocal(rel, res);
  }
}
