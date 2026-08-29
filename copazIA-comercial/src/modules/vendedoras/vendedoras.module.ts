import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CopaziaSessaoModule } from '../../common/sessao/copazia-sessao.module';
import { Vendedora } from './entities/vendedora.entity';
import { MetaVendedora } from './entities/meta-vendedora.entity';
import { MetaFaturamento } from './entities/meta-faturamento.entity';
import { VendedorasService } from './vendedoras.service';
import { VendedorasController } from './vendedoras.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Vendedora, MetaVendedora, MetaFaturamento]), CopaziaSessaoModule],
  controllers: [VendedorasController],
  providers: [VendedorasService],
  exports: [VendedorasService, TypeOrmModule],
})
export class VendedorasModule {}
