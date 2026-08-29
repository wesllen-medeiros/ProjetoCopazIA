import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, ILike, Repository } from 'typeorm';
import {
  intervaloImportacao,
  intervaloPeriodo,
  montarCompetencia,
  montarCompetenciaImportacao,
  periodoDaData,
  rotuloCompetencia,
  rotuloIntervaloImportacao,
} from '../../common/periodo';
import { arredondar, paraNumero } from '../../common/numeros';
import {
  contarVinculos,
  emLotes,
  hashCampos,
  hashPlanilhaComPeriodo,
  violacaoUnica,
} from '../../common/hash-importacao';
import type { UtilizadorCopazia } from '../../common/types/sessao-copazia';
import { Pedido } from './entities/pedido.entity';
import { ImportacaoPedido } from './entities/importacao-pedido.entity';
import { parsearPlanilhaPedidos, type LinhaPedidoParseada } from './pedidos.parser';
import type { ImportarPedidoDto } from './dto/importar-pedido.dto';
import type { ListarPedidosDto } from './dto/listar-pedidos.dto';

const TAMANHO_MAX = 10 * 1024 * 1024;

const COLUNAS_UPSERT = [
  'tipoPeriodo',
  'ano',
  'mes',
  'competencia',
  'codigoCliente',
  'razaoSocial',
  'uf',
  'embarque',
  'statusFaturamento',
  'situacao',
  'dataEmissao',
  'valorProdutos',
  'valorPedido',
  'tipoFrete',
  'codigoVendedor',
  'nomeVendedor',
  'documento',
  'metragemTotal',
  'importacaoId',
  'conteudoHash',
] as const;

export type PeriodoImportacaoResposta = {
  tipoPeriodo: ImportarPedidoDto['tipoPeriodo'];
  ano: number;
  mes: number | null;
  dia: number | null;
  competencia: string;
  dataInicio: string;
  dataFim: string;
  rotulo: string;
};

export type PrevisaoImportacaoPedido = {
  periodo: PeriodoImportacaoResposta;
  registrosAtuais: number;
  linhasPlanilha: number;
  linhasForaPeriodo: number;
  erros: number;
  planilhaJaImportada: boolean;
};

@Injectable()
export class PedidosService {
  constructor(
    @InjectRepository(Pedido)
    private readonly pedidos: Repository<Pedido>,
    @InjectRepository(ImportacaoPedido)
    private readonly importacoes: Repository<ImportacaoPedido>,
  ) {}

  async preverImportacao(
    arquivo: Express.Multer.File | undefined,
    periodo: ImportarPedidoDto,
  ): Promise<PrevisaoImportacaoPedido> {
    const { linhas, erros } = await this.lerPlanilha(arquivo);
    const periodoResposta = montarPeriodoResposta(periodo);
    const planilhaHash = calcularPlanilhaHash(linhas, periodo);
    const { inicio, fim } = intervaloImportacao(periodo);

    const [registrosAtuais, loteExistente] = await Promise.all([
      contarPorIntervalo(this.pedidos, inicio, fim),
      planilhaHash
        ? this.importacoes.findOne({ where: { planilhaHash } })
        : Promise.resolve(null),
    ]);

    return {
      periodo: periodoResposta,
      registrosAtuais,
      linhasPlanilha: linhas.length,
      linhasForaPeriodo: contarLinhasForaPeriodo(linhas, inicio, fim),
      erros: erros.length,
      planilhaJaImportada: Boolean(loteExistente),
    };
  }

  async importar(
    arquivo: Express.Multer.File | undefined,
    periodo: ImportarPedidoDto,
    user: UtilizadorCopazia,
  ) {
    const nome = arquivo?.originalname || 'pedidos.xlsx';
    const { linhas, erros } = await this.lerPlanilha(arquivo);
    const planilhaHash = calcularPlanilhaHash(linhas, periodo);
    const periodoResposta = montarPeriodoResposta(periodo);
    const { inicio, fim } = intervaloImportacao(periodo);

    return this.pedidos.manager.transaction(async (em) => {
      const pedRepo = em.getRepository(Pedido);
      const impRepo = em.getRepository(ImportacaoPedido);

      if (planilhaHash) {
        const existente = await impRepo.findOne({ where: { planilhaHash } });
        if (existente) {
          const totais = await contarVinculos(pedRepo, [existente.id]);
          return serializarImportacao(
            existente,
            true,
            totais.get(existente.id) ?? 0,
            periodoResposta,
          );
        }
      }

      await pedRepo
        .createQueryBuilder()
        .delete()
        .from(Pedido)
        .where(`"dataEmissao" BETWEEN :inicio AND :fim`, { inicio, fim })
        .execute();

      const metadados = {
        nomeArquivo: nome,
        tipoPeriodo: periodo.tipoPeriodo,
        ano: periodoResposta.ano,
        mes: periodoResposta.mes,
        competencia: periodoResposta.competencia,
        dataInicio: inicio,
        dataFim: fim,
        erros: erros.length,
        errosDetalhe: erros,
        planilhaHash,
      };

      let importacao: ImportacaoPedido;
      try {
        importacao = await impRepo.save(
          impRepo.create({
            ...metadados,
            novos: 0,
            atualizados: 0,
            inalterados: 0,
            criadoPorUserId: user.id,
            criadoPorNome: user.nomeUsuario ?? '',
          }),
        );
      } catch (error) {
        if (planilhaHash && violacaoUnica(error)) {
          const existente = await impRepo.findOne({ where: { planilhaHash } });
          if (existente) {
            const totais = await contarVinculos(pedRepo, [existente.id]);
            return serializarImportacao(
              existente,
              true,
              totais.get(existente.id) ?? 0,
              periodoResposta,
            );
          }
        }
        throw error;
      }

      const porChave = new Map<string, ReturnType<typeof camposDaLinha> & { conteudoHash: string }>();
      let duplicadosNaPlanilha = 0;

      for (const linha of linhas) {
        const campos = camposDaLinha(linha, importacao.id);
        if (porChave.has(campos.codigoPedido)) {
          duplicadosNaPlanilha += 1;
          continue;
        }
        porChave.set(campos.codigoPedido, { ...campos, conteudoHash: hashConteudoLinha(linha) });
      }

      const gravados = porChave.size;
      await upsertPedidos(pedRepo, [...porChave.values()]);
      importacao.novos = gravados;
      importacao.atualizados = 0;
      importacao.inalterados = duplicadosNaPlanilha;
      importacao.erros = erros.length;
      await impRepo.save(importacao);

      return serializarImportacao(importacao, false, gravados, periodoResposta);
    });
  }

  async listarImportacoes() {
    const itens = await this.importacoes.find({ order: { criadoEm: 'DESC' }, take: 50 });
    const totais = await contarVinculos(this.pedidos, itens.map((item) => item.id));
    return itens.map((item) => serializarImportacao(item, false, totais.get(item.id) ?? 0));
  }

  async excluirImportacao(id: number) {
    return this.pedidos.manager.transaction(async (em) => {
      const impRepo = em.getRepository(ImportacaoPedido);
      const pedRepo = em.getRepository(Pedido);
      const importacao = await impRepo.findOne({ where: { id } });
      if (!importacao) {
        throw new NotFoundException('Importação não encontrada.');
      }
      const apagados = await pedRepo.delete({ importacaoId: id });
      await impRepo.remove(importacao);
      return {
        id,
        nomeArquivo: importacao.nomeArquivo,
        registrosExcluidos: apagados.affected ?? 0,
      };
    });
  }

  async listar(dto: ListarPedidosDto) {
    const { inicio, fim } = intervaloPeriodo(dto.tipoPeriodo, dto.ano, dto.mes);
    const where: Record<string, unknown> = {
      dataEmissao: Between(inicio, fim),
    };
    if (dto.codigoVendedor?.trim()) where.codigoVendedor = dto.codigoVendedor.trim();

    const termo = dto.q?.trim();
    const itens = termo
      ? await this.pedidos.find({
          where: [
            { ...where, razaoSocial: ILike(`%${termo}%`) },
            { ...where, codigoCliente: ILike(`%${termo}%`) },
            { ...where, codigoPedido: ILike(`%${termo}%`) },
          ],
          order: { dataEmissao: 'DESC', codigoPedido: 'DESC' },
        })
      : await this.pedidos.find({ where, order: { dataEmissao: 'DESC', codigoPedido: 'DESC' } });

    return {
      competencia: montarRotuloLista(dto),
      rotulo: rotuloCompetencia(dto.tipoPeriodo, dto.ano, dto.mes),
      inicio,
      fim,
      total: itens.length,
      itens: itens.map(serializarPedido),
    };
  }

  async competencias() {
    const linhas = await this.pedidos
      .createQueryBuilder('p')
      .select(`to_char(p.dataEmissao, 'YYYY-MM')`, 'competencia')
      .addSelect(`CAST(EXTRACT(YEAR FROM p.dataEmissao) AS int)`, 'ano')
      .addSelect(`CAST(EXTRACT(MONTH FROM p.dataEmissao) AS int)`, 'mes')
      .addSelect('COUNT(*)', 'total')
      .where('p.dataEmissao IS NOT NULL')
      .groupBy(`to_char(p.dataEmissao, 'YYYY-MM')`)
      .addGroupBy(`EXTRACT(YEAR FROM p.dataEmissao)`)
      .addGroupBy(`EXTRACT(MONTH FROM p.dataEmissao)`)
      .orderBy('ano', 'DESC')
      .addOrderBy('mes', 'DESC')
      .getRawMany<{ competencia: string; ano: string; mes: string; total: string }>();

    return linhas.map((linha) => ({
      competencia: linha.competencia,
      tipoPeriodo: 'mes' as const,
      ano: Number(linha.ano),
      mes: Number(linha.mes),
      total: Number(linha.total),
      rotulo: rotuloCompetencia('mes', Number(linha.ano), Number(linha.mes)),
    }));
  }

  private async lerPlanilha(arquivo: Express.Multer.File | undefined) {
    if (!arquivo?.buffer?.length) {
      throw new BadRequestException('Anexe a planilha de pedidos (.xlsx).');
    }
    if (arquivo.size > TAMANHO_MAX) {
      throw new BadRequestException('O arquivo ultrapassa 10 MB.');
    }
    const nome = arquivo.originalname || 'pedidos.xlsx';
    if (!/\.xlsx$/i.test(nome)) {
      throw new BadRequestException('Envie um arquivo .xlsx no modelo de pedidos.');
    }

    const { linhas, erros } = await parsearPlanilhaPedidos(arquivo.buffer);
    return { linhas, erros };
  }
}

function montarRotuloLista(dto: ListarPedidosDto): string {
  return dto.tipoPeriodo === 'ano'
    ? String(dto.ano)
    : `${dto.ano}-${String(dto.mes).padStart(2, '0')}`;
}

function chavePeriodoImportacao(periodo: ImportarPedidoDto): string {
  if (periodo.tipoPeriodo === 'intervalo') {
    return hashCampos([periodo.tipoPeriodo, periodo.dataInicio ?? '', periodo.dataFim ?? '']);
  }
  return hashCampos([
    periodo.tipoPeriodo,
    periodo.ano,
    periodo.tipoPeriodo !== 'ano' ? (periodo.mes ?? '') : '',
    periodo.tipoPeriodo === 'dia' ? (periodo.dia ?? '') : '',
  ]);
}

function calcularPlanilhaHash(linhas: LinhaPedidoParseada[], periodo: ImportarPedidoDto): string {
  if (!linhas.length) return '';
  return hashPlanilhaComPeriodo(linhas.map(hashConteudoLinha), chavePeriodoImportacao(periodo));
}

function montarPeriodoResposta(periodo: ImportarPedidoDto): PeriodoImportacaoResposta {
  const { inicio, fim } = intervaloImportacao(periodo);
  const competencia = montarCompetenciaImportacao(periodo, { inicio, fim });
  const anoReferencia =
    periodo.tipoPeriodo === 'intervalo'
      ? Number(fim.slice(0, 4))
      : periodo.ano!;
  return {
    tipoPeriodo: periodo.tipoPeriodo,
    ano: anoReferencia,
    mes: periodo.tipoPeriodo === 'intervalo' || periodo.tipoPeriodo === 'ano' ? null : (periodo.mes ?? null),
    dia: periodo.tipoPeriodo === 'dia' ? (periodo.dia ?? null) : null,
    competencia,
    dataInicio: inicio,
    dataFim: fim,
    rotulo: rotuloImportacao({
      tipoPeriodo: periodo.tipoPeriodo,
      ano: anoReferencia,
      mes: periodo.mes ?? null,
      dataInicio: inicio,
      dataFim: fim,
    }),
  };
}

function rotuloImportacao(
  item: Pick<ImportacaoPedido, 'tipoPeriodo' | 'ano' | 'mes' | 'dataInicio' | 'dataFim'>,
): string {
  if (item.tipoPeriodo === 'intervalo' && item.dataInicio && item.dataFim) {
    return rotuloIntervaloImportacao(item.dataInicio, item.dataFim);
  }
  if (item.tipoPeriodo === 'dia' && item.dataInicio) {
    const dia = Number(item.dataInicio.slice(8, 10));
    const mes = Number(item.dataInicio.slice(5, 7));
    return rotuloCompetencia('dia', item.ano, mes, dia);
  }
  return rotuloCompetencia(item.tipoPeriodo, item.ano, item.mes);
}

function contarLinhasForaPeriodo(
  linhas: LinhaPedidoParseada[],
  inicio: string,
  fim: string,
): number {
  return linhas.filter(
    (linha) => linha.dataEmissao && (linha.dataEmissao < inicio || linha.dataEmissao > fim),
  ).length;
}

/** Hash canônico dos campos de negócio (SHA-256 hex). */
export function hashConteudoLinha(linha: LinhaPedidoParseada): string {
  return hashCampos([
    linha.embarque,
    linha.statusFaturamento,
    linha.situacao,
    linha.codigoPedido,
    linha.dataEmissao ?? '',
    linha.codigoCliente,
    linha.razaoSocial,
    linha.uf,
    arredondar(linha.valorProdutos, 2),
    arredondar(linha.valorPedido, 2),
    linha.tipoFrete,
    linha.codigoVendedor,
    linha.nomeVendedor,
    linha.documento,
    arredondar(linha.metragemTotal, 4),
  ]);
}

async function contarPorIntervalo(
  repo: Repository<Pedido>,
  inicio: string,
  fim: string,
): Promise<number> {
  return repo
    .createQueryBuilder('p')
    .where(`p."dataEmissao" BETWEEN :inicio AND :fim`, { inicio, fim })
    .getCount();
}

async function upsertPedidos(
  repo: Repository<Pedido>,
  itens: Array<ReturnType<typeof camposDaLinha> & { conteudoHash: string }>,
) {
  if (!itens.length) return;
  for (const lote of emLotes(itens, 100)) {
    await repo
      .createQueryBuilder()
      .insert()
      .into(Pedido)
      .values(lote)
      .orUpdate([...COLUNAS_UPSERT], ['codigoPedido'])
      .execute();
  }
}

function camposDaLinha(linha: LinhaPedidoParseada, importacaoId: number) {
  const periodo = periodoDaData(linha.dataEmissao as string);
  return {
    tipoPeriodo: periodo.tipoPeriodo,
    ano: periodo.ano,
    mes: periodo.mes,
    competencia: periodo.competencia,
    codigoPedido: linha.codigoPedido,
    codigoCliente: linha.codigoCliente,
    razaoSocial: linha.razaoSocial,
    uf: linha.uf,
    embarque: linha.embarque,
    statusFaturamento: linha.statusFaturamento,
    situacao: linha.situacao,
    dataEmissao: linha.dataEmissao,
    valorProdutos: String(linha.valorProdutos),
    valorPedido: String(linha.valorPedido),
    tipoFrete: linha.tipoFrete,
    codigoVendedor: linha.codigoVendedor,
    nomeVendedor: linha.nomeVendedor,
    documento: linha.documento,
    metragemTotal: String(linha.metragemTotal),
    importacaoId,
  };
}

function serializarImportacao(
  item: ImportacaoPedido,
  planilhaJaImportada = false,
  registrosVinculados = 0,
  periodoSubstituido?: PeriodoImportacaoResposta,
) {
  return {
    id: item.id,
    nomeArquivo: item.nomeArquivo,
    tipoPeriodo: item.tipoPeriodo,
    ano: item.ano,
    mes: item.mes,
    competencia: item.competencia,
    dataInicio: item.dataInicio,
    dataFim: item.dataFim,
    rotulo: rotuloImportacao(item),
    novos: item.novos,
    atualizados: item.atualizados,
    inalterados: item.inalterados,
    erros: item.erros,
    errosDetalhe: item.errosDetalhe ?? [],
    criadoPorNome: item.criadoPorNome,
    criadoEm: item.criadoEm,
    planilhaJaImportada,
    registrosVinculados,
    periodoSubstituido,
  };
}

export function serializarPedido(item: Pedido) {
  return {
    id: item.id,
    competencia: item.competencia,
    codigoPedido: item.codigoPedido,
    codigoCliente: item.codigoCliente,
    razaoSocial: item.razaoSocial,
    uf: item.uf,
    embarque: item.embarque,
    statusFaturamento: item.statusFaturamento,
    situacao: item.situacao,
    dataEmissao: item.dataEmissao,
    valorProdutos: paraNumero(item.valorProdutos, 2),
    valorPedido: paraNumero(item.valorPedido, 2),
    tipoFrete: item.tipoFrete,
    codigoVendedor: item.codigoVendedor,
    nomeVendedor: item.nomeVendedor,
    documento: item.documento,
    metragemTotal: paraNumero(item.metragemTotal, 4),
  };
}
