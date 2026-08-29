import { createHash } from 'crypto';
import { In, QueryFailedError, Repository } from 'typeorm';

export function hashCampos(partes: Array<string | number>): string {
  return createHash('sha256').update(partes.map(String).join('\u001f'), 'utf8').digest('hex');
}

/** Hash canônico do conteúdo de negócio da planilha (independe de metadados do Excel). */
export function hashPlanilha(hashesLinhas: string[]): string {
  return createHash('sha256').update([...hashesLinhas].sort().join('\n'), 'utf8').digest('hex');
}

/** Hash canônico do conteúdo de negócio da planilha + período escolhido na importação. */
export function hashPlanilhaComPeriodo(hashesLinhas: string[], chavePeriodo: string): string {
  const conteudo = hashPlanilha(hashesLinhas);
  return hashCampos([conteudo, chavePeriodo]);
}

export function emLotes<T>(itens: T[], tamanho = 500): T[][] {
  const lotes: T[][] = [];
  for (let i = 0; i < itens.length; i += tamanho) {
    lotes.push(itens.slice(i, i + tamanho));
  }
  return lotes;
}

export async function carregarPorChaves<T extends object>(
  repo: Repository<T>,
  campo: keyof T & string,
  chaves: string[],
): Promise<T[]> {
  if (!chaves.length) return [];
  const encontrados: T[] = [];
  for (const lote of emLotes([...new Set(chaves)])) {
    encontrados.push(
      ...(await repo.find({ where: { [campo]: In(lote) } as never })),
    );
  }
  return encontrados;
}

export function violacaoUnica(error: unknown): boolean {
  if (!(error instanceof QueryFailedError)) return false;
  const driver = error.driverError as { code?: string } | undefined;
  return driver?.code === '23505';
}

type EntidadeComChave = { id?: number };

export async function salvarSemDuplicar<T extends EntidadeComChave>(
  repo: Repository<T>,
  itens: T[],
  campoChave: keyof T & string,
): Promise<void> {
  if (!itens.length) return;
  try {
    await repo.save(itens, { chunk: 200 });
  } catch (error) {
    if (!violacaoUnica(error)) throw error;
    for (const item of itens) {
      try {
        await repo.save(item);
      } catch (inner) {
        if (!violacaoUnica(inner)) throw inner;
        const chave = (item as Record<string, unknown>)[campoChave];
        const existente = await repo.findOne({ where: { [campoChave]: chave } as never });
        if (!existente) throw inner;
        Object.assign(existente, item, { id: existente.id });
        await repo.save(existente);
      }
    }
  }
}

export async function contarVinculos<T extends object>(
  repo: Repository<T>,
  ids: number[],
): Promise<Map<number, number>> {
  const mapa = new Map<number, number>();
  if (!ids.length) return mapa;
  const linhas = await repo
    .createQueryBuilder('r')
    .select('r.importacaoId', 'importacaoId')
    .addSelect('COUNT(*)', 'total')
    .where('r.importacaoId IN (:...ids)', { ids })
    .groupBy('r.importacaoId')
    .getRawMany<{ importacaoId: number | string; total: string }>();
  for (const linha of linhas) {
    mapa.set(Number(linha.importacaoId), Number(linha.total));
  }
  return mapa;
}
