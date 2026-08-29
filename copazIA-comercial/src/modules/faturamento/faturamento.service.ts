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
import { Faturamento } from './entities/faturamento.entity';
import { ImportacaoFaturamento } from './entities/importacao-faturamento.entity';
import { parsearPlanilhaFaturamento, type LinhaFaturamentoParseada } from './faturamento.parser';
import type { ImportarFaturamentoDto } from './dto/importar-faturamento.dto';
import type { ListarFaturamentoDto } from './dto/listar-faturamento.dto';

const TAMANHO_MAX = 10 * 1024 * 1024;

const COLUNAS_UPSERT = [
  'tipoPeriodo',
  'ano',
  'mes',
  'razaoSocial',
  'uf',
  'codigoCidade',
  'cidade',
  'quantidade',
  'pesoLiquido',
  'valorNota',
  'dataUltimaCompra',
  'codigoRamoAtividade',
  'ramoAtividade',
  'codigoVendedor',
  'nomeVendedor',
  'valorMaiorCompra',
  'dataCadastroCliente',
  'importacaoId',
  'conteudoHash',
] as const;

export type PeriodoImportacaoResposta = {
  tipoPeriodo: ImportarFaturamentoDto['tipoPeriodo'];
  ano: number;
  mes: number | null;
  dia: number | null;
  competencia: string;
  dataInicio: string;
  dataFim: string;
  rotulo: string;
};

export type PrevisaoImportacaoFaturamento = {
  periodo: PeriodoImportacaoResposta;
  registrosAtuais: number;
  linhasPlanilha: number;
  linhasForaPeriodo: number;
  erros: number;
  planilhaJaImportada: boolean;
};

@Injectable()
export class FaturamentoService {
  constructor(
    @InjectRepository(Faturamento)
    private readonly faturamentos: Repository<Faturamento>,
    @InjectRepository(ImportacaoFaturamento)
    private readonly importacoes: Repository<ImportacaoFaturamento>,
  ) {}

  async preverImportacao(
    arquivo: Express.Multer.File | undefined,
    periodo: ImportarFaturamentoDto,
  ): Promise<PrevisaoImportacaoFaturamento> {
    const { linhas, erros } = await this.lerPlanilha(arquivo);
    const periodoResposta = montarPeriodoResposta(periodo);
    const planilhaHash = calcularPlanilhaHash(linhas, periodo);
    const { inicio, fim } = intervaloImportacao(periodo);

    const [registrosAtuais, loteExistente] = await Promise.all([
      contarPorIntervalo(this.faturamentos, inicio, fim),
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
    periodo: ImportarFaturamentoDto,
    user: UtilizadorCopazia,
  ) {
    const nome = arquivo?.originalname || 'faturamento.xlsx';
    const { linhas, erros } = await this.lerPlanilha(arquivo);
    const planilhaHash = calcularPlanilhaHash(linhas, periodo);
    const periodoResposta = montarPeriodoResposta(periodo);
    const { inicio, fim } = intervaloImportacao(periodo);

    return this.faturamentos.manager.transaction(async (em) => {
      const fatRepo = em.getRepository(Faturamento);
      const impRepo = em.getRepository(ImportacaoFaturamento);

      if (planilhaHash) {
        const existente = await impRepo.findOne({ where: { planilhaHash } });
        if (existente) {
          const totais = await contarVinculos(fatRepo, [existente.id]);
          return serializarImportacao(
            existente,
            true,
            totais.get(existente.id) ?? 0,
            periodoResposta,
          );
        }
      }

      await fatRepo
        .createQueryBuilder()
        .delete()
        .from(Faturamento)
        .where(`"dataUltimaCompra" BETWEEN :inicio AND :fim`, { inicio, fim })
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

      let importacao: ImportacaoFaturamento;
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
            const totais = await contarVinculos(fatRepo, [existente.id]);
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
        const chave = `${campos.codigoCliente}|${campos.competencia}`;
        if (porChave.has(chave)) {
          duplicadosNaPlanilha += 1;
          continue;
        }
        porChave.set(chave, { ...campos, conteudoHash: hashConteudoLinha(linha) });
      }

      const gravados = porChave.size;
      await upsertFaturamentos(fatRepo, [...porChave.values()]);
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
    const totais = await contarVinculos(this.faturamentos, itens.map((item) => item.id));
    return itens.map((item) => serializarImportacao(item, false, totais.get(item.id) ?? 0));
  }

  async excluirImportacao(id: number) {
    return this.faturamentos.manager.transaction(async (em) => {
      const impRepo = em.getRepository(ImportacaoFaturamento);
      const fatRepo = em.getRepository(Faturamento);
      const importacao = await impRepo.findOne({ where: { id } });
      if (!importacao) {
        throw new NotFoundException('Importação não encontrada.');
      }
      const apagados = await fatRepo.delete({ importacaoId: id });
      await impRepo.remove(importacao);
      return {
        id,
        nomeArquivo: importacao.nomeArquivo,
        registrosExcluidos: apagados.affected ?? 0,
      };
    });
  }

  async listar(dto: ListarFaturamentoDto) {
    const { inicio, fim } = intervaloPeriodo(dto.tipoPeriodo, dto.ano, dto.mes, dto.dia);
    const where: Record<string, unknown> = {
      dataUltimaCompra: Between(inicio, fim),
    };
    if (dto.codigoVendedor?.trim()) where.codigoVendedor = dto.codigoVendedor.trim();

    const termo = dto.q?.trim();
    const itens = termo
      ? await this.faturamentos.find({
          where: [
            { ...where, razaoSocial: ILike(`%${termo}%`) },
            { ...where, codigoCliente: ILike(`%${termo}%`) },
          ],
          order: { razaoSocial: 'ASC' },
        })
      : await this.faturamentos.find({ where, order: { razaoSocial: 'ASC' } });

    return {
      competencia: montarRotuloLista(dto),
      rotulo: rotuloImportacao({
        tipoPeriodo: dto.tipoPeriodo,
        ano: dto.ano,
        mes: dto.mes ?? null,
        dataInicio: dto.tipoPeriodo === 'intervalo'
          ? inicio
          : dto.tipoPeriodo === 'dia'
            ? montarCompetencia('dia', dto.ano, dto.mes, dto.dia)
            : null,
        dataFim: dto.tipoPeriodo === 'intervalo' ? fim : null,
      }),
      inicio,
      fim,
      total: itens.length,
      itens: itens.map(serializarFaturamento),
    };
  }

  async competencias() {
    const linhas = await this.faturamentos
      .createQueryBuilder('f')
      .select(`to_char(f.dataUltimaCompra, 'YYYY-MM')`, 'competencia')
      .addSelect(`CAST(EXTRACT(YEAR FROM f.dataUltimaCompra) AS int)`, 'ano')
      .addSelect(`CAST(EXTRACT(MONTH FROM f.dataUltimaCompra) AS int)`, 'mes')
      .addSelect('COUNT(*)', 'total')
      .where('f.dataUltimaCompra IS NOT NULL')
      .groupBy(`to_char(f.dataUltimaCompra, 'YYYY-MM')`)
      .addGroupBy(`EXTRACT(YEAR FROM f.dataUltimaCompra)`)
      .addGroupBy(`EXTRACT(MONTH FROM f.dataUltimaCompra)`)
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
      throw new BadRequestException('Anexe a planilha de faturamento (.xlsx).');
    }
    if (arquivo.size > TAMANHO_MAX) {
      throw new BadRequestException('O arquivo ultrapassa 10 MB.');
    }
    const nome = arquivo.originalname || 'faturamento.xlsx';
    if (!/\.xlsx$/i.test(nome)) {
      throw new BadRequestException('Envie um arquivo .xlsx no modelo de faturamento.');
    }

    const { linhas, erros } = await parsearPlanilhaFaturamento(arquivo.buffer);
    return { linhas, erros };
  }
}

function montarRotuloLista(dto: ListarFaturamentoDto): string {
  if (dto.tipoPeriodo === 'ano') return String(dto.ano);
  if (dto.tipoPeriodo === 'dia') {
    return montarCompetencia('dia', dto.ano, dto.mes, dto.dia);
  }
  return `${dto.ano}-${String(dto.mes).padStart(2, '0')}`;
}

function chavePeriodoImportacao(periodo: ImportarFaturamentoDto): string {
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

function calcularPlanilhaHash(linhas: LinhaFaturamentoParseada[], periodo: ImportarFaturamentoDto): string {
  if (!linhas.length) return '';
  return hashPlanilhaComPeriodo(linhas.map(hashConteudoLinha), chavePeriodoImportacao(periodo));
}

function montarPeriodoResposta(periodo: ImportarFaturamentoDto): PeriodoImportacaoResposta {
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
  item: Pick<ImportacaoFaturamento, 'tipoPeriodo' | 'ano' | 'mes' | 'dataInicio' | 'dataFim'>,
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
  linhas: LinhaFaturamentoParseada[],
  inicio: string,
  fim: string,
): number {
  return linhas.filter(
    (linha) => linha.dataUltimaCompra && (linha.dataUltimaCompra < inicio || linha.dataUltimaCompra > fim),
  ).length;
}

/** Hash canônico dos campos de negócio (SHA-256 hex). */
export function hashConteudoLinha(linha: LinhaFaturamentoParseada): string {
  return hashCampos([
    linha.codigoCliente,
    linha.razaoSocial,
    linha.uf,
    linha.codigoCidade,
    linha.cidade,
    arredondar(linha.quantidade, 3),
    arredondar(linha.pesoLiquido, 4),
    arredondar(linha.valorNota, 2),
    linha.dataUltimaCompra ?? '',
    linha.codigoRamoAtividade,
    linha.ramoAtividade,
    linha.codigoVendedor,
    linha.nomeVendedor,
    arredondar(linha.valorMaiorCompra, 2),
    linha.dataCadastroCliente ?? '',
  ]);
}

async function contarPorIntervalo(
  repo: Repository<Faturamento>,
  inicio: string,
  fim: string,
): Promise<number> {
  return repo
    .createQueryBuilder('f')
    .where(`f."dataUltimaCompra" BETWEEN :inicio AND :fim`, { inicio, fim })
    .getCount();
}

async function upsertFaturamentos(
  repo: Repository<Faturamento>,
  itens: Array<ReturnType<typeof camposDaLinha> & { conteudoHash: string }>,
) {
  if (!itens.length) return;
  for (const lote of emLotes(itens, 100)) {
    await repo
      .createQueryBuilder()
      .insert()
      .into(Faturamento)
      .values(lote)
      .orUpdate([...COLUNAS_UPSERT], ['codigoCliente', 'competencia'])
      .execute();
  }
}

function camposDaLinha(linha: LinhaFaturamentoParseada, importacaoId: number) {
  const periodo = periodoDaData(linha.dataUltimaCompra as string);
  return {
    tipoPeriodo: periodo.tipoPeriodo,
    ano: periodo.ano,
    mes: periodo.mes,
    competencia: periodo.competencia,
    codigoCliente: linha.codigoCliente,
    razaoSocial: linha.razaoSocial,
    uf: linha.uf,
    codigoCidade: linha.codigoCidade,
    cidade: linha.cidade,
    quantidade: String(linha.quantidade),
    pesoLiquido: String(linha.pesoLiquido),
    valorNota: String(linha.valorNota),
    dataUltimaCompra: linha.dataUltimaCompra,
    codigoRamoAtividade: linha.codigoRamoAtividade,
    ramoAtividade: linha.ramoAtividade,
    codigoVendedor: linha.codigoVendedor,
    nomeVendedor: linha.nomeVendedor,
    valorMaiorCompra: String(linha.valorMaiorCompra),
    dataCadastroCliente: linha.dataCadastroCliente,
    importacaoId,
  };
}

function serializarImportacao(
  item: ImportacaoFaturamento,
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

export function serializarFaturamento(item: Faturamento) {
  return {
    id: item.id,
    competencia: item.competencia,
    codigoCliente: item.codigoCliente,
    razaoSocial: item.razaoSocial,
    uf: item.uf,
    codigoCidade: item.codigoCidade,
    cidade: item.cidade,
    quantidade: paraNumero(item.quantidade, 3),
    pesoLiquido: paraNumero(item.pesoLiquido, 4),
    valorNota: paraNumero(item.valorNota, 2),
    dataUltimaCompra: item.dataUltimaCompra,
    codigoRamoAtividade: item.codigoRamoAtividade,
    ramoAtividade: item.ramoAtividade,
    codigoVendedor: item.codigoVendedor,
    nomeVendedor: item.nomeVendedor,
    valorMaiorCompra: paraNumero(item.valorMaiorCompra, 2),
    dataCadastroCliente: item.dataCadastroCliente,
  };
}
