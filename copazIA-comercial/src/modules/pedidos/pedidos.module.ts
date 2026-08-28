import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CopaziaSessaoModule } from '../../common/sessao/copazia-sessao.module';
import { Pedido } from './entities/pedido.entity';
import { ImportacaoPedido } from './entities/importacao-pedido.entity';
import { PedidosService } from './pedidos.service';
import { PedidosController } from './pedidos.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Pedido, ImportacaoPedido]), CopaziaSessaoModule],
  controllers: [PedidosController],
  providers: [PedidosService],
  exports: [PedidosService, TypeOrmModule],
})
export class PedidosModule {}
