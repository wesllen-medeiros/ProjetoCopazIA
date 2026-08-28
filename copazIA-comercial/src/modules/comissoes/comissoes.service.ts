import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, Repository } from 'typeorm';
import { intervaloPeriodo, montarCompetencia, rotuloCompetencia } from '../../common/periodo';
import { arredondar, paraNumero } from '../../common/numeros';
import type { UtilizadorCopazia } from '../../common/types/sessao-copazia';
import { Faturamento } from '../faturamento/entities/faturamento.entity';
import { Vendedora } from '../vendedoras/entities/vendedora.entity';
import { MetaVendedora } from '../vendedoras/entities/meta-vendedora.entity';
import { GeracaoComissao } from './entities/geracao-comissao.entity';
import { ComissaoVendedora } from './entities/comissao-vendedora.entity';
import type { GerarComissaoDto } from './dto/gerar-comissao.dto';

@Injectable()
export class ComissoesService {
  constructor(
    @InjectRepository(GeracaoComissao)
    private readonly geracoes: Repository<GeracaoComissao>,
    @InjectRepository(ComissaoVendedora)
    private readonly linhas: Repository<ComissaoVendedora>,
    @InjectRepository(Faturamento)
    private readonly faturamentos: Repository<Faturamento>,
    @InjectRepository(Vendedora)
    private readonly vendedoras: Repository<Vendedora>,
    @InjectRepository(MetaVendedora)
    private readonly metas: Repository<MetaVendedora>,
  ) {}

  listar() {
    return this.geracoes.find({ order: { criadoEm: 'DESC' }, take: 40 }).then((itens) => itens.map(serializarGeracao));
  }

  async obter(id: number) {
    const geracao = await this.geracoes.findOne({
      where: { id },
      relations: ['linhas'],
    });
    if (!geracao) throw new NotFoundException('Geração de comissão não encontrada.');
    geracao.linhas.sort((a, b) => a.nomeVendedora.localeCompare(b.nomeVendedora, 'pt-BR'));
    return serializarGeracaoCompleta(geracao);
  }

  async porCompetencia(dto: GerarComissaoDto) {
    const competencia = montarCompetencia(dto.tipoPeriodo, dto.ano, dto.mes);
    const geracao = await this.geracoes.findOne({
      where: { competencia },
      relations: ['linhas'],
    });
    if (!geracao) return null;
    geracao.linhas.sort((a, b) => a.nomeVendedora.localeCompare(b.nomeVendedora, 'pt-BR'));
    return serializarGeracaoCompleta(geracao);
  }

  async gerar(dto: GerarComissaoDto, user: UtilizadorCopazia) {
    const competencia = montarCompetencia(dto.tipoPeriodo, dto.ano, dto.mes);
    const mes = dto.tipoPeriodo === 'mes' ? dto.mes ?? null : null;
    const { inicio, fim } = intervaloPeriodo(dto.tipoPeriodo, dto.ano, dto.mes);
    const registros = await this.faturamentos.find({
      where: { dataUltimaCompra: Between(inicio, fim) },
    });
    if (!registros.length) {
      throw new BadRequestException(
        'Não há faturamento com data de última compra neste período. Importe a planilha e escolha o período correspondente.',
      );
    }

    const vendedoras = await this.vendedoras.find();
    const porCodigo = new Map(vendedoras.map((item) => [item.codigoVendedor, item]));
    const metas = await this.metas.find({ where: { competencia } });
    const metaPorVendedora = new Map(metas.map((item) => [item.vendedoraId, item]));

    type Agregado = {
      codigoVendedor: string;
      nomePlanilha: string;
      clientes: number;
      caixas: number;
      peso: number;
      faturamento: number;
    };

    const agregados = new Map<string, Agregado>();
    for (const registro of registros) {
      const codigo = registro.codigoVendedor;
      const atual = agregados.get(codigo) ?? {
        codigoVendedor: codigo,
        nomePlanilha: registro.nomeVendedor,
        clientes: 0,
        caixas: 0,
        peso: 0,
        faturamento: 0,
      };
      atual.clientes += 1;
      atual.caixas += paraNumero(registro.quantidade, 3);
      atual.peso += paraNumero(registro.pesoLiquido, 4);
      atual.faturamento += paraNumero(registro.valorNota, 2);
      if (!atual.nomePlanilha) atual.nomePlanilha = registro.nomeVendedor;
      agregados.set(codigo, atual);
    }

    for (const vendedora of vendedoras.filter((item) => item.ativa)) {
      if (!agregados.has(vendedora.codigoVendedor)) {
        agregados.set(vendedora.codigoVendedor, {
          codigoVendedor: vendedora.codigoVendedor,
          nomePlanilha: vendedora.nome,
          clientes: 0,
          caixas: 0,
          peso: 0,
          faturamento: 0,
        });
      }
    }

    const anterior = await this.geracoes.findOne({ where: { competencia } });
    if (anterior) await this.geracoes.remove(anterior);

    const geracao = await this.geracoes.save(
      this.geracoes.create({
        tipoPeriodo: dto.tipoPeriodo,
        ano: dto.ano,
        mes,
        competencia,
        totalFaturamento: '0',
        totalComissao: '0',
        totalCaixas: '0',
        totalClientes: 0,
        pendencias: 0,
        criadoPorUserId: user.id,
        criadoPorNome: user.nomeUsuario ?? '',
      }),
    );

    let totalFaturamento = 0;
    let totalComissao = 0;
    let totalCaixas = 0;
    let totalClientes = 0;
    let pendencias = 0;

    for (const agregado of agregados.values()) {
      const vendedora = agregado.codigoVendedor ? porCodigo.get(agregado.codigoVendedor) : undefined;
      const pendente = !vendedora;
      if (pendente) pendencias += 1;
      const percentual = vendedora ? paraNumero(vendedora.percentualComissao, 4) : 0;
      const valorComissao = pendente ? 0 : arredondar((agregado.faturamento * percentual) / 100, 2);
      const meta = vendedora ? metaPorVendedora.get(vendedora.id) : undefined;
      const metaCaixas = meta ? paraNumero(meta.metaCaixas, 2) : null;
      const metaReais = meta ? paraNumero(meta.metaReais, 2) : null;

      await this.linhas.save(
        this.linhas.create({
          geracaoId: geracao.id,
          vendedoraId: vendedora?.id ?? null,
          codigoVendedor: agregado.codigoVendedor,
          nomeVendedora: vendedora?.nome || agregado.nomePlanilha || agregado.codigoVendedor,
          clientes: agregado.clientes,
          caixas: String(arredondar(agregado.caixas, 3)),
          peso: String(arredondar(agregado.peso, 4)),
          faturamento: String(arredondar(agregado.faturamento, 2)),
          percentualComissao: String(percentual),
          valorComissao: String(valorComissao),
          metaCaixas: metaCaixas == null ? null : String(metaCaixas),
          metaReais: metaReais == null ? null : String(metaReais),
          percentualMetaCaixas: percentualMeta(agregado.caixas, metaCaixas),
          percentualMetaReais: percentualMeta(agregado.faturamento, metaReais),
          pendente,
        }),
      );

      totalFaturamento += agregado.faturamento;
      totalComissao += valorComissao;
      totalCaixas += agregado.caixas;
      totalClientes += agregado.clientes;
    }

    geracao.totalFaturamento = String(arredondar(totalFaturamento, 2));
    geracao.totalComissao = String(arredondar(totalComissao, 2));
    geracao.totalCaixas = String(arredondar(totalCaixas, 3));
    geracao.totalClientes = totalClientes;
    geracao.pendencias = pendencias;
    await this.geracoes.save(geracao);

    return this.obter(geracao.id);
  }
}

function percentualMeta(realizado: number, meta: number | null): string | null {
  if (meta == null || meta <= 0) return null;
  return String(arredondar(realizado / meta, 4));
}

function serializarGeracao(item: GeracaoComissao) {
  return {
    id: item.id,
    tipoPeriodo: item.tipoPeriodo,
    ano: item.ano,
    mes: item.mes,
    competencia: item.competencia,
    rotulo: rotuloCompetencia(item.tipoPeriodo, item.ano, item.mes),
    totalFaturamento: paraNumero(item.totalFaturamento, 2),
    totalComissao: paraNumero(item.totalComissao, 2),
    totalCaixas: paraNumero(item.totalCaixas, 3),
    totalClientes: item.totalClientes,
    pendencias: item.pendencias,
    criadoPorNome: item.criadoPorNome,
    criadoEm: item.criadoEm,
  };
}

function serializarGeracaoCompleta(item: GeracaoComissao) {
  return {
    ...serializarGeracao(item),
    linhas: (item.linhas ?? []).map((linha) => ({
      id: linha.id,
      vendedoraId: linha.vendedoraId,
      codigoVendedor: linha.codigoVendedor,
      nomeVendedora: linha.nomeVendedora,
      clientes: linha.clientes,
      caixas: paraNumero(linha.caixas, 3),
      peso: paraNumero(linha.peso, 4),
      faturamento: paraNumero(linha.faturamento, 2),
      percentualComissao: paraNumero(linha.percentualComissao, 4),
      valorComissao: paraNumero(linha.valorComissao, 2),
      metaCaixas: linha.metaCaixas == null ? null : paraNumero(linha.metaCaixas, 2),
      metaReais: linha.metaReais == null ? null : paraNumero(linha.metaReais, 2),
      percentualMetaCaixas: linha.percentualMetaCaixas == null ? null : paraNumero(linha.percentualMetaCaixas, 4),
      percentualMetaReais: linha.percentualMetaReais == null ? null : paraNumero(linha.percentualMetaReais, 4),
      pendente: linha.pendente,
    })),
  };
}
