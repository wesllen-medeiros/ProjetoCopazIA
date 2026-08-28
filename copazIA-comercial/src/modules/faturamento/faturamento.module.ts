import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CopaziaSessaoModule } from '../../common/sessao/copazia-sessao.module';
import { Faturamento } from './entities/faturamento.entity';
import { ImportacaoFaturamento } from './entities/importacao-faturamento.entity';
import { FaturamentoService } from './faturamento.service';
import { FaturamentoController } from './faturamento.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Faturamento, ImportacaoFaturamento]), CopaziaSessaoModule],
  controllers: [FaturamentoController],
  providers: [FaturamentoService],
  exports: [FaturamentoService, TypeOrmModule],
})
export class FaturamentoModule {}
