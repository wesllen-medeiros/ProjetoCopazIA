import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CopaziaSessaoModule } from '../../common/sessao/copazia-sessao.module';
import { Faturamento } from '../faturamento/entities/faturamento.entity';
import { Pedido } from '../pedidos/entities/pedido.entity';
import { Vendedora } from '../vendedoras/entities/vendedora.entity';
import { MetaVendedora } from '../vendedoras/entities/meta-vendedora.entity';
import { MetaFaturamento } from '../vendedoras/entities/meta-faturamento.entity';
import { AnalyticsService } from './analytics.service';
import { AnalyticsController } from './analytics.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([Faturamento, Pedido, Vendedora, MetaVendedora, MetaFaturamento]),
    CopaziaSessaoModule,
  ],
  controllers: [AnalyticsController],
  providers: [AnalyticsService],
})
export class AnalyticsModule {}
