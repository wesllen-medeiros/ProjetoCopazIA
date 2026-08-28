import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CopaziaSessaoModule } from '../../common/sessao/copazia-sessao.module';
import { Faturamento } from '../faturamento/entities/faturamento.entity';
import { Vendedora } from '../vendedoras/entities/vendedora.entity';
import { MetaVendedora } from '../vendedoras/entities/meta-vendedora.entity';
import { GeracaoComissao } from './entities/geracao-comissao.entity';
import { ComissaoVendedora } from './entities/comissao-vendedora.entity';
import { ComissoesService } from './comissoes.service';
import { ComissoesController } from './comissoes.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([GeracaoComissao, ComissaoVendedora, Faturamento, Vendedora, MetaVendedora]),
    CopaziaSessaoModule,
  ],
  controllers: [ComissoesController],
  providers: [ComissoesService],
})
export class ComissoesModule {}
