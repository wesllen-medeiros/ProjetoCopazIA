import { Module } from '@nestjs/common';
import { CopaziaSessaoService } from './copazia-sessao.service';
import { SessaoCopaziaGuard } from './sessao-copazia.guard';
import { RecursosGuard } from '../guards/recursos.guard';

@Module({
  providers: [CopaziaSessaoService, SessaoCopaziaGuard, RecursosGuard],
  exports: [CopaziaSessaoService, SessaoCopaziaGuard, RecursosGuard],
})
export class CopaziaSessaoModule {}
