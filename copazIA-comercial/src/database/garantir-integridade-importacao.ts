import { DataSource, EntityMetadata, EntityTarget, ObjectLiteral } from 'typeorm';
import { Faturamento } from '../modules/faturamento/entities/faturamento.entity';
import { ImportacaoFaturamento } from '../modules/faturamento/entities/importacao-faturamento.entity';
import { Pedido } from '../modules/pedidos/entities/pedido.entity';
import { ImportacaoPedido } from '../modules/pedidos/entities/importacao-pedido.entity';

function q(ident: string): string {
  return `"${ident.replace(/"/g, '""')}"`;
}

function tabela(meta: EntityMetadata): string {
  return meta.schema ? `${q(meta.schema)}.${q(meta.tableName)}` : q(meta.tableName);
}

function col(meta: EntityMetadata, property: string): string {
  const column = meta.columns.find((c) => c.propertyName === property);
  if (!column) {
    throw new Error(`Coluna ${property} não encontrada em ${meta.tableName}`);
  }
  return q(column.databaseName);
}

/**
 * Pedidos: unique por código. Faturamento: unique (cliente, competência);
 * a importação substitui o(s) ano(s) da planilha. Hash da planilha impede lote fantasma.
 */
export async function garantirIntegridadeImportacao(dataSource: DataSource): Promise<void> {
  await alargarTipoPeriodoImportacao(dataSource, ImportacaoFaturamento);
  await alargarTipoPeriodoImportacao(dataSource, ImportacaoPedido);
  await normalizarEDeduplicar(dataSource, Pedido, 'codigoPedido');
  await indiceFaturamentoPorClienteCompetencia(dataSource);
  await indiceHashPlanilha(dataSource, ImportacaoPedido);
  await indiceHashPlanilha(dataSource, ImportacaoFaturamento);
}

/** `intervalo` tem 9 caracteres; a coluna antiga era varchar(8) e estourava no INSERT. */
async function alargarTipoPeriodoImportacao(
  dataSource: DataSource,
  entity: EntityTarget<ObjectLiteral>,
): Promise<void> {
  const meta = dataSource.getMetadata(entity);
  const column = meta.columns.find((c) => c.propertyName === 'tipoPeriodo');
  if (!column) return;
  await dataSource.query(
    `ALTER TABLE ${tabela(meta)} ALTER COLUMN ${q(column.databaseName)} TYPE character varying(16)`,
  );
}

async function normalizarEDeduplicar(
  dataSource: DataSource,
  entity: EntityTarget<ObjectLiteral>,
  chave: string,
): Promise<void> {
  const meta = dataSource.getMetadata(entity);
  const t = tabela(meta);
  const c = col(meta, chave);
  const id = col(meta, 'id');

  await dataSource.query(`
    UPDATE ${t}
    SET ${c} = TRIM(BOTH FROM ${c})
    WHERE ${c} IS DISTINCT FROM TRIM(BOTH FROM ${c})
  `);

  await dataSource.query(`
    UPDATE ${t}
    SET ${c} = regexp_replace(${c}, '\\.0+$', '')
    WHERE ${c} ~ '\\.0+$'
  `);

  await dataSource.query(`
    DELETE FROM ${t} a
    USING ${t} b
    WHERE a.${c} = b.${c}
      AND a.${id} < b.${id}
  `);

  await dataSource.query(`
    CREATE UNIQUE INDEX IF NOT EXISTS ${q(`uq_${meta.tableName}_${chave}`)}
    ON ${t} (${c})
  `);
}

async function indiceFaturamentoPorClienteCompetencia(dataSource: DataSource): Promise<void> {
  const meta = dataSource.getMetadata(Faturamento);
  const t = tabela(meta);
  const cliente = col(meta, 'codigoCliente');
  const competencia = col(meta, 'competencia');
  const id = col(meta, 'id');

  await dataSource.query(`DROP INDEX IF EXISTS ${q('uq_faturamentos_codigoCliente')}`);

  await dataSource.query(`
    DELETE FROM ${t} a
    USING ${t} b
    WHERE a.${cliente} = b.${cliente}
      AND a.${competencia} = b.${competencia}
      AND a.${id} < b.${id}
  `);

  await dataSource.query(`
    CREATE UNIQUE INDEX IF NOT EXISTS ${q('uq_faturamentos_codigoCliente_competencia')}
    ON ${t} (${cliente}, ${competencia})
  `);
}

async function indiceHashPlanilha(
  dataSource: DataSource,
  entity: EntityTarget<ObjectLiteral>,
): Promise<void> {
  const meta = dataSource.getMetadata(entity);
  const hashCol = meta.columns.find((c) => c.propertyName === 'planilhaHash');
  if (!hashCol) return;

  const t = tabela(meta);
  const h = q(hashCol.databaseName);
  const idCol = meta.columns.find((c) => c.propertyName === 'id');
  if (idCol) {
    const id = q(idCol.databaseName);
    await dataSource.query(`
      DELETE FROM ${t} a
      USING ${t} b
      WHERE a.${h} = b.${h}
        AND a.${h} <> ''
        AND a.${id} < b.${id}
    `);
  }

  await dataSource.query(`
    CREATE UNIQUE INDEX IF NOT EXISTS ${q(`uq_${meta.tableName}_planilhaHash`)}
    ON ${t} (${h})
    WHERE ${h} <> ''
  `);
}
