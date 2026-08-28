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
import { Pedido } from './entities/pedido.entity';
import { ImportacaoPedido } from './entities/importacao-pedido.entity';
import { parsearPlanilhaPedidos, type LinhaPedidoParseada } from './pedidos.parser';
import type { ListarPedidosDto } from './dto/listar-pedidos.dto';

const TAMANHO_MAX = 10 * 1024 * 1024;

@Injectable()
export class PedidosService {
  constructor(
    @InjectRepository(Pedido)
    private readonly pedidos: Repository<Pedido>,
    @InjectRepository(ImportacaoPedido)
    private readonly importacoes: Repository<ImportacaoPedido>,
  ) {}

  async importar(arquivo: Express.Multer.File | undefined, user: UtilizadorCopazia) {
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
    const resumo = resumoDatas(linhas.map((linha) => linha.dataEmissao).filter((d): d is string => !!d));

    const codigos = [...new Set(linhas.map((linha) => linha.codigoPedido))];
    const existentes = codigos.length
      ? await this.pedidos.find({ where: { codigoPedido: In(codigos) } })
      : [];
    const porPedido = new Map<string, Pedido>();
    const extras: Pedido[] = [];
    for (const item of existentes) {
      const atual = porPedido.get(item.codigoPedido);
      if (!atual || item.id > atual.id) {
        if (atual) extras.push(atual);
        porPedido.set(item.codigoPedido, item);
      } else {
        extras.push(item);
      }
    }
    if (extras.length) await this.pedidos.remove(extras);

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
      const atual = porPedido.get(linha.codigoPedido);

      if (!atual) {
        const criado = await this.pedidos.save(
          this.pedidos.create({ ...campos, conteudoHash: hash }),
        );
        porPedido.set(linha.codigoPedido, criado);
        novos += 1;
        continue;
      }

      if (atual.conteudoHash === hash) {
        atual.importacaoId = importacao.id;
        await this.pedidos.save(atual);
        inalterados += 1;
        continue;
      }

      Object.assign(atual, { ...campos, conteudoHash: hash });
      await this.pedidos.save(atual);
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
}

function montarRotuloLista(dto: ListarPedidosDto): string {
  return dto.tipoPeriodo === 'ano'
    ? String(dto.ano)
    : `${dto.ano}-${String(dto.mes).padStart(2, '0')}`;
}

/** Hash canônico dos campos de negócio (SHA-256 hex). */
export function hashConteudoLinha(linha: LinhaPedidoParseada): string {
  const payload = [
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
  ].join('\u001f');
  return createHash('sha256').update(payload, 'utf8').digest('hex');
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

function serializarImportacao(item: ImportacaoPedido) {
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
