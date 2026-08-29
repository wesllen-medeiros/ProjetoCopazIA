import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  intervaloPeriodo,
  mesesDaSerie,
  montarCompetencia,
  periodoAnterior,
  rotuloCompetencia,
} from '../../common/periodo';
import { arredondar, paraNumero, variacaoPercentual } from '../../common/numeros';
import type { PeriodoDto } from '../../common/dto/periodo.dto';
import { Faturamento } from '../faturamento/entities/faturamento.entity';
import { Pedido } from '../pedidos/entities/pedido.entity';
import { Vendedora } from '../vendedoras/entities/vendedora.entity';
import { MetaVendedora } from '../vendedoras/entities/meta-vendedora.entity';
import { MetaFaturamento } from '../vendedoras/entities/meta-faturamento.entity';

type AgregadoPeriodo = {
  faturamento: number;
  caixas: number;
  peso: number;
  clientes: number;
  novos: number;
  registros: number;
};

type LinhaMensal = {
  competencia: string;
  faturamento: number;
  caixas: number;
  peso: number;
  clientes: number;
};

type AgregadoPedidosPeriodo = {
  valorPedido: number;
  valorProdutos: number;
  metragem: number;
  pedidos: number;
  clientes: number;
  bloqueados: number;
  aguardandoFaturamento: number;
};

type LinhaMensalPedido = {
  competencia: string;
  valorPedido: number;
  pedidos: number;
  metragem: number;
  clientes: number;
};

type MixPedido = {
  chave: string;
  rotulo: string;
  valorPedido: number;
  pedidos: number;
  clientes: number;
};

@Injectable()
export class AnalyticsService {
  constructor(
    @InjectRepository(Faturamento)
    private readonly faturamentos: Repository<Faturamento>,
    @InjectRepository(Pedido)
    private readonly pedidosRepo: Repository<Pedido>,
    @InjectRepository(Vendedora)
    private readonly vendedoras: Repository<Vendedora>,
    @InjectRepository(MetaVendedora)
    private readonly metas: Repository<MetaVendedora>,
    @InjectRepository(MetaFaturamento)
    private readonly metasFaturamento: Repository<MetaFaturamento>,
  ) {}

  async visaoGeral(dto: PeriodoDto) {
    const { inicio, fim } = intervaloPeriodo(dto.tipoPeriodo, dto.ano, dto.mes);
    const anterior = periodoAnterior(dto.tipoPeriodo, dto.ano, dto.mes);
    const intervaloAnterior = intervaloPeriodo(anterior.tipoPeriodo, anterior.ano, anterior.mes);
    const serie = mesesDaSerie(dto.tipoPeriodo, dto.ano, dto.mes);
    const serieAnterior =
      dto.tipoPeriodo === 'ano' ? mesesDaSerie('ano', dto.ano - 1) : [];

    const [atual, previo, mensal, mensalAnterior, metasPorCompetencia] = await Promise.all([
      this.agregarPeriodo(inicio, fim),
      this.agregarPeriodo(intervaloAnterior.inicio, intervaloAnterior.fim),
      this.agregarPorMes(serie[0].competencia + '-01', fim),
      serieAnterior.length
        ? this.agregarPorMes(`${dto.ano - 1}-01-01`, `${dto.ano - 1}-12-31`)
        : Promise.resolve([] as LinhaMensal[]),
      this.metasFaturamentoPorCompetencias(serie.map((item) => item.competencia)),
    ]);

    const metaPeriodo = dto.tipoPeriodo === 'ano'
      ? [...metasPorCompetencia.values()].reduce((acc, valor) => acc + valor, 0)
      : metasPorCompetencia.get(montarCompetencia(dto.tipoPeriodo, dto.ano, dto.mes)) ?? 0;
    const percentualMetaPeriodo =
      metaPeriodo > 0 ? arredondar(atual.faturamento / metaPeriodo, 4) : null;

    return {
      periodo: {
        tipoPeriodo: dto.tipoPeriodo,
        competencia: montarCompetencia(dto.tipoPeriodo, dto.ano, dto.mes),
        rotulo: rotuloCompetencia(dto.tipoPeriodo, dto.ano, dto.mes),
        inicio,
        fim,
      },
      comparativo: {
        competencia: montarCompetencia(anterior.tipoPeriodo, anterior.ano, anterior.mes),
        rotulo: rotuloCompetencia(anterior.tipoPeriodo, anterior.ano, anterior.mes),
      },
      kpis: {
        faturamento: kpi(atual.faturamento, previo.faturamento, 2),
        caixas: kpi(atual.caixas, previo.caixas, 0),
        peso: kpi(atual.peso, previo.peso, 1),
        clientes: kpi(atual.clientes, previo.clientes, 0),
        novos: kpi(atual.novos, previo.novos, 0),
        ticketMedio: kpi(
          atual.clientes ? atual.faturamento / atual.clientes : 0,
          previo.clientes ? previo.faturamento / previo.clientes : 0,
          2,
        ),
        caixasPorCliente: kpi(
          atual.clientes ? atual.caixas / atual.clientes : 0,
          previo.clientes ? previo.caixas / previo.clientes : 0,
          1,
        ),
        metaFaturamento: {
          valor: arredondar(metaPeriodo, 2),
          percentual: percentualMetaPeriodo,
        },
      },
      evolucao: serie.map((mes) => {
        const linha = mensal.find((item) => item.competencia === mes.competencia);
        const linhaAnterior = mensalAnterior.find(
          (item) => item.competencia.slice(5) === mes.competencia.slice(5),
        );
        const metaReais = metasPorCompetencia.get(mes.competencia) ?? 0;
        const faturamento = linha?.faturamento ?? 0;
        return {
          competencia: mes.competencia,
          rotulo: mes.rotulo,
          faturamento,
          caixas: linha?.caixas ?? 0,
          peso: linha?.peso ?? 0,
          clientes: linha?.clientes ?? 0,
          faturamentoAnterior: linhaAnterior?.faturamento ?? null,
          metaReais,
          percentualMeta: metaReais > 0 ? arredondar(faturamento / metaReais, 4) : null,
        };
      }),
    };
  }

  async vendedores(dto: PeriodoDto) {
    const { inicio, fim } = intervaloPeriodo(dto.tipoPeriodo, dto.ano, dto.mes);
    const anterior = periodoAnterior(dto.tipoPeriodo, dto.ano, dto.mes);
    const intervaloAnterior = intervaloPeriodo(anterior.tipoPeriodo, anterior.ano, anterior.mes);
    const serie = mesesDaSerie(dto.tipoPeriodo, dto.ano, dto.mes);

    const [atual, previo, cadastro, metas, evolucaoBruta] = await Promise.all([
      this.agregarVendedores(inicio, fim),
      this.agregarVendedores(intervaloAnterior.inicio, intervaloAnterior.fim),
      this.vendedoras.find({ order: { nome: 'ASC' } }),
      this.metasDoPeriodo(dto),
      this.agregarVendedoresPorMes(serie[0].competencia + '-01', fim),
    ]);

    const porCodigo = new Map(cadastro.map((item) => [item.codigoVendedor, item]));
    const previoPorCodigo = new Map(previo.map((item) => [item.codigoVendedor, item]));
    const codigos = new Set([
      ...atual.map((item) => item.codigoVendedor),
      ...cadastro.map((item) => item.codigoVendedor),
    ]);

    const totalFaturamento = atual.reduce((acc, item) => acc + item.faturamento, 0);
    const ranking = [...codigos]
      .map((codigo) => {
        const linha = atual.find((item) => item.codigoVendedor === codigo);
        const cad = porCodigo.get(codigo);
        const anteriorLinha = previoPorCodigo.get(codigo);
        const meta = cad ? metas.get(cad.id) : undefined;
        const faturamento = linha?.faturamento ?? 0;
        const caixas = linha?.caixas ?? 0;
        const metaReais = meta?.metaReais ?? 0;
        const metaCaixas = meta?.metaCaixas ?? 0;
        return {
          codigoVendedor: codigo,
          nome: cad?.nome || linha?.nome || codigo || 'Sem vendedora',
          cadastrada: Boolean(cad),
          ativa: cad?.ativa ?? false,
          faturamento,
          caixas,
          peso: linha?.peso ?? 0,
          clientes: linha?.clientes ?? 0,
          ticketMedio: linha?.clientes ? arredondar(faturamento / linha.clientes, 2) : 0,
          participacao: totalFaturamento ? arredondar(faturamento / totalFaturamento, 4) : 0,
          metaReais,
          metaCaixas,
          percentualMetaReais: metaReais > 0 ? arredondar(faturamento / metaReais, 4) : null,
          percentualMetaCaixas: metaCaixas > 0 ? arredondar(caixas / metaCaixas, 4) : null,
          variacaoFaturamento: variacaoPercentual(faturamento, anteriorLinha?.faturamento ?? 0),
        };
      })
      .filter((item) => item.faturamento > 0 || (item.cadastrada && item.ativa))
      .sort((a, b) => b.faturamento - a.faturamento);

    const comVenda = ranking.filter((item) => item.faturamento > 0);
    const lider = comVenda[0] ?? null;
    const metasReais = ranking.filter((item) => item.metaReais > 0);
    const atingiramMeta = metasReais.filter((item) => (item.percentualMetaReais ?? 0) >= 1);

    const topSeries = ranking.slice(0, 6).map((item) => item.codigoVendedor);
    const evolucao = serie.map((mes) => {
      const linhasMes = evolucaoBruta.filter((item) => item.competencia === mes.competencia);
      const valores: Record<string, number> = {};
      let outros = 0;
      for (const linha of linhasMes) {
        if (topSeries.includes(linha.codigoVendedor)) {
          valores[linha.codigoVendedor] = linha.faturamento;
        } else {
          outros += linha.faturamento;
        }
      }
      return {
        competencia: mes.competencia,
        rotulo: mes.rotulo,
        valores,
        outros,
      };
    });

    return {
      periodo: {
        tipoPeriodo: dto.tipoPeriodo,
        competencia: montarCompetencia(dto.tipoPeriodo, dto.ano, dto.mes),
        rotulo: rotuloCompetencia(dto.tipoPeriodo, dto.ano, dto.mes),
      },
      comparativo: {
        rotulo: rotuloCompetencia(anterior.tipoPeriodo, anterior.ano, anterior.mes),
      },
      kpis: {
        vendedorasComVenda: kpi(comVenda.length, previo.filter((item) => item.faturamento > 0).length, 0),
        faturamento: kpi(totalFaturamento, previo.reduce((acc, item) => acc + item.faturamento, 0), 2),
        ticketMedioEquipe: kpi(
          comVenda.length ? totalFaturamento / comVenda.length : 0,
          (() => {
            const prevComVenda = previo.filter((item) => item.faturamento > 0);
            const totalPrev = previo.reduce((acc, item) => acc + item.faturamento, 0);
            return prevComVenda.length ? totalPrev / prevComVenda.length : 0;
          })(),
          2,
        ),
        coberturaMeta: kpi(
          metasReais.length ? atingiramMeta.length / metasReais.length : 0,
          0,
          4,
        ),
      },
      lider: lider
        ? {
            codigoVendedor: lider.codigoVendedor,
            nome: lider.nome,
            faturamento: lider.faturamento,
            participacao: lider.participacao,
          }
        : null,
      ranking,
      evolucao: {
        series: ranking.slice(0, 6).map((item) => ({
          codigoVendedor: item.codigoVendedor,
          nome: item.nome,
        })),
        meses: evolucao,
      },
    };
  }

  async mix(dto: PeriodoDto) {
    const { inicio, fim } = intervaloPeriodo(dto.tipoPeriodo, dto.ano, dto.mes);
    const [totais, clientes, ufs, ramos, cidades] = await Promise.all([
      this.agregarPeriodo(inicio, fim),
      this.agregarPorCampo(inicio, fim, 'codigoCliente', 'razaoSocial', 20),
      this.agregarPorCampo(inicio, fim, 'uf', 'uf', 30),
      this.agregarPorCampo(inicio, fim, 'ramoAtividade', 'ramoAtividade', 12),
      this.agregarPorCampo(inicio, fim, 'cidade', 'cidade', 12),
    ]);

    const somaTop = (n: number) => clientes.slice(0, n).reduce((acc, item) => acc + item.faturamento, 0);

    return {
      periodo: {
        tipoPeriodo: dto.tipoPeriodo,
        competencia: montarCompetencia(dto.tipoPeriodo, dto.ano, dto.mes),
        rotulo: rotuloCompetencia(dto.tipoPeriodo, dto.ano, dto.mes),
      },
      concentracao: {
        top5: totais.faturamento ? arredondar(somaTop(5) / totais.faturamento, 4) : 0,
        top10: totais.faturamento ? arredondar(somaTop(10) / totais.faturamento, 4) : 0,
        top20: totais.faturamento ? arredondar(somaTop(20) / totais.faturamento, 4) : 0,
        clientes: totais.clientes,
        faturamento: totais.faturamento,
      },
      topClientes: clientes,
      porUf: ufs
        .map((item) => ({
          ...item,
          rotulo: item.rotulo || 'Sem UF',
        }))
        .sort((a, b) => b.faturamento - a.faturamento),
      porRamo: ramos.map((item) => ({
        ...item,
        rotulo: item.rotulo || 'Sem ramo',
      })),
      porCidade: cidades.map((item) => ({
        ...item,
        rotulo: item.rotulo || 'Sem cidade',
      })),
    };
  }

  async pedidos(dto: PeriodoDto) {
    const { inicio, fim } = intervaloPeriodo(dto.tipoPeriodo, dto.ano, dto.mes);
    const anterior = periodoAnterior(dto.tipoPeriodo, dto.ano, dto.mes);
    const intervaloAnterior = intervaloPeriodo(anterior.tipoPeriodo, anterior.ano, anterior.mes);
    const serie = mesesDaSerie(dto.tipoPeriodo, dto.ano, dto.mes);
    const serieAnterior = dto.tipoPeriodo === 'ano' ? mesesDaSerie('ano', dto.ano - 1) : [];

    const [atual, previo, mensal, mensalAnterior, vendedoras, ufs, clientes, situacoes, status, embarques] =
      await Promise.all([
        this.agregarPedidosPeriodo(inicio, fim),
        this.agregarPedidosPeriodo(intervaloAnterior.inicio, intervaloAnterior.fim),
        this.agregarPedidosPorMes(serie[0].competencia + '-01', fim),
        serieAnterior.length
          ? this.agregarPedidosPorMes(`${dto.ano - 1}-01-01`, `${dto.ano - 1}-12-31`)
          : Promise.resolve([] as LinhaMensalPedido[]),
        this.agregarPedidosPorCampo(inicio, fim, 'codigoVendedor', 'nomeVendedor', 12),
        this.agregarPedidosPorCampo(inicio, fim, 'uf', 'uf', 20),
        this.agregarPedidosPorCampo(inicio, fim, 'codigoCliente', 'razaoSocial', 12),
        this.agregarPedidosPorCampo(inicio, fim, 'situacao', 'situacao', 10),
        this.agregarPedidosPorCampo(inicio, fim, 'statusFaturamento', 'statusFaturamento', 10),
        this.agregarPedidosPorCampo(inicio, fim, 'embarque', 'embarque', 10),
      ]);

    const percentual = (parte: number, total: number) => (total ? parte / total : 0);

    return {
      periodo: {
        tipoPeriodo: dto.tipoPeriodo,
        competencia: montarCompetencia(dto.tipoPeriodo, dto.ano, dto.mes),
        rotulo: rotuloCompetencia(dto.tipoPeriodo, dto.ano, dto.mes),
        inicio,
        fim,
      },
      comparativo: {
        competencia: montarCompetencia(anterior.tipoPeriodo, anterior.ano, anterior.mes),
        rotulo: rotuloCompetencia(anterior.tipoPeriodo, anterior.ano, anterior.mes),
      },
      kpis: {
        valorPedido: kpi(atual.valorPedido, previo.valorPedido, 2),
        pedidos: kpi(atual.pedidos, previo.pedidos, 0),
        clientes: kpi(atual.clientes, previo.clientes, 0),
        metragem: kpi(atual.metragem, previo.metragem, 0),
        ticketMedio: kpi(
          atual.pedidos ? atual.valorPedido / atual.pedidos : 0,
          previo.pedidos ? previo.valorPedido / previo.pedidos : 0,
          2,
        ),
        valorProdutos: kpi(atual.valorProdutos, previo.valorProdutos, 2),
        bloqueados: kpi(
          percentual(atual.bloqueados, atual.pedidos),
          percentual(previo.bloqueados, previo.pedidos),
          4,
        ),
        aguardandoFaturamento: kpi(
          percentual(atual.aguardandoFaturamento, atual.pedidos),
          percentual(previo.aguardandoFaturamento, previo.pedidos),
          4,
        ),
      },
      evolucao: serie.map((mes) => {
        const linha = mensal.find((item) => item.competencia === mes.competencia);
        const linhaAnterior = mensalAnterior.find(
          (item) => item.competencia.slice(5) === mes.competencia.slice(5),
        );
        return {
          competencia: mes.competencia,
          rotulo: mes.rotulo,
          valorPedido: linha?.valorPedido ?? 0,
          pedidos: linha?.pedidos ?? 0,
          metragem: linha?.metragem ?? 0,
          clientes: linha?.clientes ?? 0,
          valorPedidoAnterior: linhaAnterior?.valorPedido ?? null,
        };
      }),
      porVendedora: vendedoras.map((item) => ({
        ...item,
        rotulo: item.rotulo || item.chave || 'Sem vendedora',
      })),
      porUf: ufs.map((item) => ({
        ...item,
        rotulo: item.rotulo || 'Sem UF',
      })),
      topClientes: clientes,
      porSituacao: situacoes.map((item) => ({
        ...item,
        rotulo: item.rotulo || 'Sem situação',
      })),
      porStatusFaturamento: status.map((item) => ({
        ...item,
        rotulo: item.rotulo || 'Sem status',
      })),
      porEmbarque: embarques.map((item) => ({
        ...item,
        rotulo: item.rotulo || 'Sem embarque',
      })),
    };
  }

  private async agregarPeriodo(inicio: string, fim: string): Promise<AgregadoPeriodo> {
    const linha = await this.faturamentos
      .createQueryBuilder('f')
      .select('COALESCE(SUM(CAST(f.valorNota AS numeric)), 0)', 'faturamento')
      .addSelect('COALESCE(SUM(CAST(f.quantidade AS numeric)), 0)', 'caixas')
      .addSelect('COALESCE(SUM(CAST(f.pesoLiquido AS numeric)), 0)', 'peso')
      .addSelect('COUNT(DISTINCT f.codigoCliente)', 'clientes')
      .addSelect('COUNT(*)', 'registros')
      .addSelect(
        `COUNT(DISTINCT CASE WHEN f.dataCadastroCliente BETWEEN :inicio AND :fim THEN f.codigoCliente END)`,
        'novos',
      )
      .where('f.dataUltimaCompra BETWEEN :inicio AND :fim', { inicio, fim })
      .getRawOne<{
        faturamento: string;
        caixas: string;
        peso: string;
        clientes: string;
        registros: string;
        novos: string;
      }>();

    return {
      faturamento: paraNumero(linha?.faturamento, 2),
      caixas: paraNumero(linha?.caixas, 3),
      peso: paraNumero(linha?.peso, 4),
      clientes: paraNumero(linha?.clientes, 0),
      novos: paraNumero(linha?.novos, 0),
      registros: paraNumero(linha?.registros, 0),
    };
  }

  private async agregarPorMes(inicio: string, fim: string): Promise<LinhaMensal[]> {
    const linhas = await this.faturamentos
      .createQueryBuilder('f')
      .select(`to_char(f.dataUltimaCompra, 'YYYY-MM')`, 'competencia')
      .addSelect('COALESCE(SUM(CAST(f.valorNota AS numeric)), 0)', 'faturamento')
      .addSelect('COALESCE(SUM(CAST(f.quantidade AS numeric)), 0)', 'caixas')
      .addSelect('COALESCE(SUM(CAST(f.pesoLiquido AS numeric)), 0)', 'peso')
      .addSelect('COUNT(DISTINCT f.codigoCliente)', 'clientes')
      .where('f.dataUltimaCompra BETWEEN :inicio AND :fim', { inicio, fim })
      .groupBy(`to_char(f.dataUltimaCompra, 'YYYY-MM')`)
      .orderBy('competencia', 'ASC')
      .getRawMany<{
        competencia: string;
        faturamento: string;
        caixas: string;
        peso: string;
        clientes: string;
      }>();

    return linhas.map((linha) => ({
      competencia: linha.competencia,
      faturamento: paraNumero(linha.faturamento, 2),
      caixas: paraNumero(linha.caixas, 3),
      peso: paraNumero(linha.peso, 4),
      clientes: paraNumero(linha.clientes, 0),
    }));
  }

  private async agregarVendedores(inicio: string, fim: string) {
    const linhas = await this.faturamentos
      .createQueryBuilder('f')
      .select('f.codigoVendedor', 'codigoVendedor')
      .addSelect('MAX(f.nomeVendedor)', 'nome')
      .addSelect('COALESCE(SUM(CAST(f.valorNota AS numeric)), 0)', 'faturamento')
      .addSelect('COALESCE(SUM(CAST(f.quantidade AS numeric)), 0)', 'caixas')
      .addSelect('COALESCE(SUM(CAST(f.pesoLiquido AS numeric)), 0)', 'peso')
      .addSelect('COUNT(DISTINCT f.codigoCliente)', 'clientes')
      .where('f.dataUltimaCompra BETWEEN :inicio AND :fim', { inicio, fim })
      .groupBy('f.codigoVendedor')
      .getRawMany<{
        codigoVendedor: string;
        nome: string;
        faturamento: string;
        caixas: string;
        peso: string;
        clientes: string;
      }>();

    return linhas.map((linha) => ({
      codigoVendedor: linha.codigoVendedor || '',
      nome: linha.nome || linha.codigoVendedor || 'Sem vendedora',
      faturamento: paraNumero(linha.faturamento, 2),
      caixas: paraNumero(linha.caixas, 3),
      peso: paraNumero(linha.peso, 4),
      clientes: paraNumero(linha.clientes, 0),
    }));
  }

  private async agregarVendedoresPorMes(inicio: string, fim: string) {
    const linhas = await this.faturamentos
      .createQueryBuilder('f')
      .select(`to_char(f.dataUltimaCompra, 'YYYY-MM')`, 'competencia')
      .addSelect('f.codigoVendedor', 'codigoVendedor')
      .addSelect('COALESCE(SUM(CAST(f.valorNota AS numeric)), 0)', 'faturamento')
      .where('f.dataUltimaCompra BETWEEN :inicio AND :fim', { inicio, fim })
      .groupBy(`to_char(f.dataUltimaCompra, 'YYYY-MM')`)
      .addGroupBy('f.codigoVendedor')
      .getRawMany<{ competencia: string; codigoVendedor: string; faturamento: string }>();

    return linhas.map((linha) => ({
      competencia: linha.competencia,
      codigoVendedor: linha.codigoVendedor || '',
      faturamento: paraNumero(linha.faturamento, 2),
    }));
  }

  private async agregarPorCampo(
    inicio: string,
    fim: string,
    campoGrupo: 'codigoCliente' | 'uf' | 'ramoAtividade' | 'cidade',
    campoRotulo: 'razaoSocial' | 'uf' | 'ramoAtividade' | 'cidade',
    limite: number,
  ) {
    const linhas = await this.faturamentos
      .createQueryBuilder('f')
      .select(`f.${campoGrupo}`, 'chave')
      .addSelect(`MAX(f.${campoRotulo})`, 'rotulo')
      .addSelect('COALESCE(SUM(CAST(f.valorNota AS numeric)), 0)', 'faturamento')
      .addSelect('COALESCE(SUM(CAST(f.quantidade AS numeric)), 0)', 'caixas')
      .addSelect('COUNT(DISTINCT f.codigoCliente)', 'clientes')
      .where('f.dataUltimaCompra BETWEEN :inicio AND :fim', { inicio, fim })
      .groupBy(`f.${campoGrupo}`)
      .orderBy('SUM(CAST(f.valorNota AS numeric))', 'DESC')
      .limit(limite)
      .getRawMany<{
        chave: string;
        rotulo: string;
        faturamento: string;
        caixas: string;
        clientes: string;
      }>();

    return linhas.map((linha) => ({
      chave: linha.chave || '',
      rotulo: linha.rotulo || linha.chave || '—',
      faturamento: paraNumero(linha.faturamento, 2),
      caixas: paraNumero(linha.caixas, 3),
      clientes: paraNumero(linha.clientes, 0),
    }));
  }

  private async agregarPedidosPeriodo(inicio: string, fim: string): Promise<AgregadoPedidosPeriodo> {
    const linha = await this.pedidosRepo
      .createQueryBuilder('p')
      .select('COALESCE(SUM(CAST(p.valorPedido AS numeric)), 0)', 'valorPedido')
      .addSelect('COALESCE(SUM(CAST(p.valorProdutos AS numeric)), 0)', 'valorProdutos')
      .addSelect('COALESCE(SUM(CAST(p.metragemTotal AS numeric)), 0)', 'metragem')
      .addSelect('COUNT(*)', 'pedidos')
      .addSelect('COUNT(DISTINCT p.codigoCliente)', 'clientes')
      .addSelect(`COUNT(*) FILTER (WHERE UPPER(p.situacao) = 'BLOQUEADO')`, 'bloqueados')
      .addSelect(
        `COUNT(*) FILTER (WHERE UPPER(p.statusFaturamento) = 'AGUARDANDO')`,
        'aguardandoFaturamento',
      )
      .where('p.dataEmissao BETWEEN :inicio AND :fim', { inicio, fim })
      .getRawOne<{
        valorPedido: string;
        valorProdutos: string;
        metragem: string;
        pedidos: string;
        clientes: string;
        bloqueados: string;
        aguardandoFaturamento: string;
      }>();

    return {
      valorPedido: paraNumero(linha?.valorPedido, 2),
      valorProdutos: paraNumero(linha?.valorProdutos, 2),
      metragem: paraNumero(linha?.metragem, 4),
      pedidos: paraNumero(linha?.pedidos, 0),
      clientes: paraNumero(linha?.clientes, 0),
      bloqueados: paraNumero(linha?.bloqueados, 0),
      aguardandoFaturamento: paraNumero(linha?.aguardandoFaturamento, 0),
    };
  }

  private async agregarPedidosPorMes(inicio: string, fim: string): Promise<LinhaMensalPedido[]> {
    const linhas = await this.pedidosRepo
      .createQueryBuilder('p')
      .select(`to_char(p.dataEmissao, 'YYYY-MM')`, 'competencia')
      .addSelect('COALESCE(SUM(CAST(p.valorPedido AS numeric)), 0)', 'valorPedido')
      .addSelect('COUNT(*)', 'pedidos')
      .addSelect('COALESCE(SUM(CAST(p.metragemTotal AS numeric)), 0)', 'metragem')
      .addSelect('COUNT(DISTINCT p.codigoCliente)', 'clientes')
      .where('p.dataEmissao BETWEEN :inicio AND :fim', { inicio, fim })
      .groupBy(`to_char(p.dataEmissao, 'YYYY-MM')`)
      .orderBy('competencia', 'ASC')
      .getRawMany<{
        competencia: string;
        valorPedido: string;
        pedidos: string;
        metragem: string;
        clientes: string;
      }>();

    return linhas.map((linha) => ({
      competencia: linha.competencia,
      valorPedido: paraNumero(linha.valorPedido, 2),
      pedidos: paraNumero(linha.pedidos, 0),
      metragem: paraNumero(linha.metragem, 4),
      clientes: paraNumero(linha.clientes, 0),
    }));
  }

  private async agregarPedidosPorCampo(
    inicio: string,
    fim: string,
    campoGrupo:
      | 'codigoVendedor'
      | 'uf'
      | 'codigoCliente'
      | 'situacao'
      | 'statusFaturamento'
      | 'embarque',
    campoRotulo:
      | 'nomeVendedor'
      | 'uf'
      | 'razaoSocial'
      | 'situacao'
      | 'statusFaturamento'
      | 'embarque',
    limite: number,
  ): Promise<MixPedido[]> {
    const linhas = await this.pedidosRepo
      .createQueryBuilder('p')
      .select(`p.${campoGrupo}`, 'chave')
      .addSelect(`MAX(p.${campoRotulo})`, 'rotulo')
      .addSelect('COALESCE(SUM(CAST(p.valorPedido AS numeric)), 0)', 'valorPedido')
      .addSelect('COUNT(*)', 'pedidos')
      .addSelect('COUNT(DISTINCT p.codigoCliente)', 'clientes')
      .where('p.dataEmissao BETWEEN :inicio AND :fim', { inicio, fim })
      .groupBy(`p.${campoGrupo}`)
      .orderBy('SUM(CAST(p.valorPedido AS numeric))', 'DESC')
      .limit(limite)
      .getRawMany<{
        chave: string;
        rotulo: string;
        valorPedido: string;
        pedidos: string;
        clientes: string;
      }>();

    return linhas.map((linha) => ({
      chave: linha.chave || '',
      rotulo: linha.rotulo || linha.chave || '—',
      valorPedido: paraNumero(linha.valorPedido, 2),
      pedidos: paraNumero(linha.pedidos, 0),
      clientes: paraNumero(linha.clientes, 0),
    }));
  }

  private async metasDoPeriodo(dto: PeriodoDto) {
    const competencia = montarCompetencia(dto.tipoPeriodo, dto.ano, dto.mes);
    const diretas = await this.metas.find({ where: { competencia } });
    const mapa = new Map<number, { metaCaixas: number; metaReais: number }>();

    if (diretas.length || dto.tipoPeriodo === 'mes') {
      for (const meta of diretas) {
        mapa.set(meta.vendedoraId, {
          metaCaixas: paraNumero(meta.metaCaixas, 2),
          metaReais: paraNumero(meta.metaReais, 2),
        });
      }
      return mapa;
    }

    const mensais = await this.metas.find({
      where: { ano: dto.ano, tipoPeriodo: 'mes' },
    });
    for (const meta of mensais) {
      const atual = mapa.get(meta.vendedoraId) ?? { metaCaixas: 0, metaReais: 0 };
      atual.metaCaixas += paraNumero(meta.metaCaixas, 2);
      atual.metaReais += paraNumero(meta.metaReais, 2);
      mapa.set(meta.vendedoraId, atual);
    }
    return mapa;
  }

  private async metasFaturamentoPorCompetencias(competencias: string[]) {
    const mapa = new Map<string, number>();
    if (!competencias.length) return mapa;
    const metas = await this.metasFaturamento
      .createQueryBuilder('m')
      .where('m.competencia IN (:...competencias)', { competencias })
      .getMany();
    for (const meta of metas) {
      mapa.set(meta.competencia, paraNumero(meta.metaReais, 2));
    }
    return mapa;
  }
}

function kpi(atual: number, anterior: number, casas: number) {
  return {
    valor: arredondar(atual, casas),
    anterior: arredondar(anterior, casas),
    variacao: variacaoPercentual(atual, anterior),
  };
}
