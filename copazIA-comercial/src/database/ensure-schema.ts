import { DataSource } from 'typeorm';

const SCHEMA_NAME_RE = /^[A-Za-z_][A-Za-z0-9_]*$/;

function quoteIdent(ident: string): string {
  return `"${ident.replace(/"/g, '""')}"`;
}

export type PostgresSchemaOptions = {
  host: string;
  port: number;
  username: string;
  password: string;
  database: string;
  schema: string;
  moveFromPublic?: string[];
};

async function sleep(ms: number): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

export async function ensurePostgresSchema(
  options: PostgresSchemaOptions,
  retries = 20,
): Promise<void> {
  const schema = options.schema;
  if (!SCHEMA_NAME_RE.test(schema)) {
    throw new Error(`DB_SCHEMA inválido: ${schema}`);
  }

  let lastError: unknown;
  for (let attempt = 1; attempt <= retries; attempt += 1) {
    const bootstrap = new DataSource({
      type: 'postgres',
      host: options.host,
      port: options.port,
      username: options.username,
      password: options.password,
      database: options.database,
      synchronize: false,
    });

    try {
      await bootstrap.initialize();
      await bootstrap.query(`CREATE SCHEMA IF NOT EXISTS ${quoteIdent(schema)}`);

      if (schema !== 'public' && options.moveFromPublic?.length) {
        for (const table of options.moveFromPublic) {
          if (!SCHEMA_NAME_RE.test(table)) {
            continue;
          }
          await bootstrap.query(
            `
            DO $$
            BEGIN
              IF EXISTS (
                SELECT 1 FROM information_schema.tables
                WHERE table_schema = 'public' AND table_name = '${table}'
              ) AND NOT EXISTS (
                SELECT 1 FROM information_schema.tables
                WHERE table_schema = '${schema}' AND table_name = '${table}'
              ) THEN
                ALTER TABLE public.${quoteIdent(table)} SET SCHEMA ${quoteIdent(schema)};
              END IF;
            END $$;
            `,
          );
        }
      }

      await bootstrap.destroy();
      return;
    } catch (error) {
      lastError = error;
      if (bootstrap.isInitialized) {
        await bootstrap.destroy().catch(() => undefined);
      }
      if (attempt < retries) {
        await sleep(2000);
      }
    }
  }

  throw lastError;
}
