import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { AppController } from './app.controller';
import { CopaziaSessaoModule } from './common/sessao/copazia-sessao.module';
import { Vendedora } from './modules/vendedoras/entities/vendedora.entity';
import { MetaVendedora } from './modules/vendedoras/entities/meta-vendedora.entity';
import { MetaFaturamento } from './modules/vendedoras/entities/meta-faturamento.entity';
import { Faturamento } from './modules/faturamento/entities/faturamento.entity';
import { ImportacaoFaturamento } from './modules/faturamento/entities/importacao-faturamento.entity';
import { Pedido } from './modules/pedidos/entities/pedido.entity';
import { ImportacaoPedido } from './modules/pedidos/entities/importacao-pedido.entity';
import { GeracaoComissao } from './modules/comissoes/entities/geracao-comissao.entity';
import { ComissaoVendedora } from './modules/comissoes/entities/comissao-vendedora.entity';
import { VendedorasModule } from './modules/vendedoras/vendedoras.module';
import { FaturamentoModule } from './modules/faturamento/faturamento.module';
import { PedidosModule } from './modules/pedidos/pedidos.module';
import { ComissoesModule } from './modules/comissoes/comissoes.module';
import { AnalyticsModule } from './modules/analytics/analytics.module';
import { ensurePostgresSchema } from './database/ensure-schema';
import { garantirIntegridadeImportacao } from './database/garantir-integridade-importacao';

const COMERCIAL_TABLES = [
  'vendedoras',
  'metas_vendedora',
  'metas_faturamento',
  'faturamentos',
  'importacoes_faturamento',
  'pedidos',
  'importacoes_pedido',
  'geracoes_comissao',
  'comissoes_vendedora',
];

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 120 }]),
    TypeOrmModule.forRootAsync({
      useFactory: async () => {
        const schema = process.env.DB_SCHEMA?.trim() || 'comercial';
        const options = {
          type: 'postgres' as const,
          host: process.env.DB_HOST,
          port: parseInt(process.env.DB_PORT ?? '5432', 10),
          username: process.env.DB_USERNAME,
          password: process.env.DB_PASSWORD,
          database: process.env.DB_NAME,
          schema,
          entities: [
            Vendedora,
            MetaVendedora,
            MetaFaturamento,
            Faturamento,
            ImportacaoFaturamento,
            Pedido,
            ImportacaoPedido,
            GeracaoComissao,
            ComissaoVendedora,
          ],
          synchronize: process.env.TYPEORM_SYNC !== 'false',
        };
        await ensurePostgresSchema({
          host: options.host,
          port: options.port,
          username: options.username,
          password: options.password,
          database: options.database,
          schema,
          moveFromPublic: COMERCIAL_TABLES,
        });
        return options;
      },
      dataSourceFactory: async (options) => {
        if (!options) {
          throw new Error('Opções TypeORM em falta.');
        }
        const dataSource = new DataSource(options);
        await dataSource.initialize();
        await garantirIntegridadeImportacao(dataSource);
        return dataSource;
      },
    }),
    CopaziaSessaoModule,
    VendedorasModule,
    FaturamentoModule,
    PedidosModule,
    ComissoesModule,
    AnalyticsModule,
  ],
  controllers: [AppController],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}


