import { createHash } from 'crypto';
import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, ILike, In, Repository } from 'typeorm';
import {
  intervaloPeriodo,
  periodoDaData,
  resumoDatas,
  rotuloCompetencia,
} from '../../common/periodo';
import { arredondar, paraNumero } from '../../common/numeros';
import type { UtilizadorCopazia } from '../../common/types/sessao-copazia';
import { Faturamento } from './entities/faturamento.entity';
import { ImportacaoFaturamento } from './entities/importacao-faturamento.entity';
import { parsearPlanilhaFaturamento, type LinhaFaturamentoParseada } from './faturamento.parser';
import type { ListarFaturamentoDto } from './dto/listar-faturamento.dto';

const TAMANHO_MAX = 10 * 1024 * 1024;

@Injectable()
export class FaturamentoService {
  constructor(
    @InjectRepository(Faturamento)
    private readonly faturamentos: Repository<Faturamento>,
    @InjectRepository(ImportacaoFaturamento)
    private readonly importacoes: Repository<ImportacaoFaturamento>,
  ) {}

  async importar(arquivo: Express.Multer.File | undefined, user: UtilizadorCopazia) {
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
    const resumo = resumoDatas(linhas.map((linha) => linha.dataUltimaCompra).filter((d): d is string => !!d));

    const codigos = [...new Set(linhas.map((linha) => linha.codigoCliente))];
    const existentes = codigos.length
      ? await this.faturamentos.find({ where: { codigoCliente: In(codigos) } })
      : [];
    const porCliente = new Map<string, Faturamento>();
    const extras: Faturamento[] = [];
    for (const item of existentes) {
      const atual = porCliente.get(item.codigoCliente);
      if (!atual || item.id > atual.id) {
        if (atual) extras.push(atual);
        porCliente.set(item.codigoCliente, item);
      } else {
        extras.push(item);
      }
    }
    if (extras.length) await this.faturamentos.remove(extras);

    let novos = 0;
    let atualizados = 0;
    let inalterados = 0;

    const importacao = await this.importacoes.save(
      this.importacoes.create({
        nomeArquivo: nome,
        tipoPeriodo: resumo.tipoPeriodo,
        ano: resumo.ano,
        mes: resumo.mes,
        competencia: resumo.competencia,
        dataInicio: resumo.dataInicio,
        dataFim: resumo.dataFim,
        novos: 0,
        atualizados: 0,
        inalterados: 0,
        erros: erros.length,
        errosDetalhe: erros,
        criadoPorUserId: user.id,
        criadoPorNome: user.nomeUsuario ?? '',
      }),
    );

    for (const linha of linhas) {
      const campos = camposDaLinha(linha, importacao.id);
      const hash = hashConteudoLinha(linha);
      const atual = porCliente.get(linha.codigoCliente);

      if (!atual) {
        const criado = await this.faturamentos.save(
          this.faturamentos.create({ ...campos, conteudoHash: hash }),
        );
        porCliente.set(linha.codigoCliente, criado);
        novos += 1;
        continue;
      }

      if (atual.conteudoHash === hash) {
        atual.importacaoId = importacao.id;
        await this.faturamentos.save(atual);
        inalterados += 1;
        continue;
      }

      Object.assign(atual, { ...campos, conteudoHash: hash });
      await this.faturamentos.save(atual);
      atualizados += 1;
    }

    importacao.novos = novos;
    importacao.atualizados = atualizados;
    importacao.inalterados = inalterados;
    importacao.erros = erros.length;
    await this.importacoes.save(importacao);

    return serializarImportacao(importacao);
  }

  listarImportacoes() {
    return this.importacoes.find({ order: { criadoEm: 'DESC' }, take: 50 }).then((itens) => itens.map(serializarImportacao));
  }

  async listar(dto: ListarFaturamentoDto) {
    const { inicio, fim } = intervaloPeriodo(dto.tipoPeriodo, dto.ano, dto.mes);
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
      rotulo: rotuloCompetencia(dto.tipoPeriodo, dto.ano, dto.mes),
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
}

function montarRotuloLista(dto: ListarFaturamentoDto): string {
  return dto.tipoPeriodo === 'ano'
    ? String(dto.ano)
    : `${dto.ano}-${String(dto.mes).padStart(2, '0')}`;
}

/** Hash canônico dos campos de negócio (SHA-256 hex). */
export function hashConteudoLinha(linha: LinhaFaturamentoParseada): string {
  const payload = [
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
  ].join('\u001f');
  return createHash('sha256').update(payload, 'utf8').digest('hex');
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

function serializarImportacao(item: ImportacaoFaturamento) {
  const resumo = resumoDatas(
    [item.dataInicio, item.dataFim].filter((d): d is string => !!d),
  );
  return {
    id: item.id,
    nomeArquivo: item.nomeArquivo,
    tipoPeriodo: item.tipoPeriodo,
    ano: item.ano,
    mes: item.mes,
    competencia: item.competencia,
    dataInicio: item.dataInicio,
    dataFim: item.dataFim,
    rotulo: resumo.rotulo === 'Sem data de última compra'
      ? rotuloCompetencia(item.tipoPeriodo, item.ano, item.mes)
      : resumo.rotulo,
    novos: item.novos,
    atualizados: item.atualizados,
    inalterados: item.inalterados,
    erros: item.erros,
    errosDetalhe: item.errosDetalhe ?? [],
    criadoPorNome: item.criadoPorNome,
    criadoEm: item.criadoEm,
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
