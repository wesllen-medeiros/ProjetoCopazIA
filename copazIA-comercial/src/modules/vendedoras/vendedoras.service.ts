import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { montarCompetencia, rotuloCompetencia } from '../../common/periodo';
import { paraNumero } from '../../common/numeros';
import { Vendedora } from './entities/vendedora.entity';
import { MetaVendedora } from './entities/meta-vendedora.entity';
import { MetaFaturamento } from './entities/meta-faturamento.entity';
import { AtualizarVendedoraDto, CriarVendedoraDto } from './dto/vendedora.dto';
import { SalvarMetasDto } from './dto/salvar-metas.dto';
import { SalvarMetasFaturamentoMensaisDto } from './dto/meta-faturamento.dto';

@Injectable()
export class VendedorasService {
  constructor(
    @InjectRepository(Vendedora)
    private readonly vendedoras: Repository<Vendedora>,
    @InjectRepository(MetaVendedora)
    private readonly metas: Repository<MetaVendedora>,
    @InjectRepository(MetaFaturamento)
    private readonly metasFaturamento: Repository<MetaFaturamento>,
  ) {}

  listar() {
    return this.vendedoras.find({ order: { nome: 'ASC' } }).then((itens) => itens.map(serializarVendedora));
  }

  async obter(id: number) {
    const item = await this.vendedoras.findOne({ where: { id } });
    if (!item) throw new NotFoundException('Vendedora não encontrada.');
    return serializarVendedora(item);
  }

  async criar(dto: CriarVendedoraDto, userId: number) {
    await this.garantirCodigoLivre(dto.codigoVendedor);
    const criada = await this.vendedoras.save(
      this.vendedoras.create({
        codigoVendedor: dto.codigoVendedor,
        nome: dto.nome,
        percentualComissao: String(dto.percentualComissao),
        ativa: dto.ativa ?? true,
        criadoPorUserId: userId,
      }),
    );
    return serializarVendedora(criada);
  }

  async atualizar(id: number, dto: AtualizarVendedoraDto) {
    const item = await this.vendedoras.findOne({ where: { id } });
    if (!item) throw new NotFoundException('Vendedora não encontrada.');
    if (dto.codigoVendedor && dto.codigoVendedor !== item.codigoVendedor) {
      await this.garantirCodigoLivre(dto.codigoVendedor, id);
      item.codigoVendedor = dto.codigoVendedor;
    }
    if (dto.nome != null) item.nome = dto.nome;
    if (dto.percentualComissao != null) item.percentualComissao = String(dto.percentualComissao);
    if (dto.ativa != null) item.ativa = dto.ativa;
    return serializarVendedora(await this.vendedoras.save(item));
  }

  async remover(id: number) {
    const item = await this.vendedoras.findOne({ where: { id } });
    if (!item) throw new NotFoundException('Vendedora não encontrada.');
    await this.vendedoras.remove(item);
    return { ok: true };
  }

  async listarMetas(dto: { tipoPeriodo: 'mes' | 'ano'; ano: number; mes?: number | null }) {
    const competencia = montarCompetencia(dto.tipoPeriodo, dto.ano, dto.mes);
    const [vendedoras, metas] = await Promise.all([
      this.vendedoras.find({ order: { nome: 'ASC' } }),
      this.metas.find({ where: { competencia } }),
    ]);
    const porVendedora = new Map(metas.map((meta) => [meta.vendedoraId, meta]));
    return {
      competencia,
      rotulo: rotuloCompetencia(dto.tipoPeriodo, dto.ano, dto.mes),
      itens: vendedoras.map((vendedora) => {
        const meta = porVendedora.get(vendedora.id);
        return {
          vendedoraId: vendedora.id,
          codigoVendedor: vendedora.codigoVendedor,
          nome: vendedora.nome,
          ativa: vendedora.ativa,
          percentualComissao: paraNumero(vendedora.percentualComissao, 4),
          metaCaixas: meta ? paraNumero(meta.metaCaixas, 2) : 0,
          metaReais: meta ? paraNumero(meta.metaReais, 2) : 0,
        };
      }),
    };
  }

  async salvarMetas(dto: SalvarMetasDto) {
    const competencia = montarCompetencia(dto.tipoPeriodo, dto.ano, dto.mes);
    const mes = dto.tipoPeriodo === 'mes' ? dto.mes ?? null : null;
    for (const item of dto.itens) {
      const vendedora = await this.vendedoras.findOne({ where: { id: item.vendedoraId } });
      if (!vendedora) throw new NotFoundException(`Vendedora #${item.vendedoraId} não encontrada.`);
      let meta = await this.metas.findOne({ where: { vendedoraId: item.vendedoraId, competencia } });
      if (!meta) {
        meta = this.metas.create({
          vendedoraId: item.vendedoraId,
          tipoPeriodo: dto.tipoPeriodo,
          ano: dto.ano,
          mes,
          competencia,
        });
      }
      meta.metaCaixas = String(item.metaCaixas ?? 0);
      meta.metaReais = String(item.metaReais ?? 0);
      await this.metas.save(meta);
    }
    return this.listarMetas(dto);
  }

  async listarMetasFaturamentoMensais(ano: number) {
    const metas = await this.metasFaturamento.find({
      where: { ano },
      order: { mes: 'ASC' },
    });
    const porMes = new Map(metas.map((meta) => [meta.mes, meta]));
    const itens = Array.from({ length: 12 }, (_, indice) => {
      const mes = indice + 1;
      const meta = porMes.get(mes);
      return {
        mes,
        competencia: montarCompetencia('mes', ano, mes),
        rotulo: rotuloCompetencia('mes', ano, mes),
        metaReais: meta ? paraNumero(meta.metaReais, 2) : 0,
      };
    });

    return {
      ano,
      rotulo: rotuloCompetencia('ano', ano),
      metaReais: itens.reduce((acc, item) => acc + item.metaReais, 0),
      itens,
    };
  }

  async salvarMetasFaturamentoMensais(dto: SalvarMetasFaturamentoMensaisDto) {
    for (const item of dto.itens) {
      if (item.mes < 1 || item.mes > 12) continue;
      const competencia = montarCompetencia('mes', dto.ano, item.mes);
      let meta = await this.metasFaturamento.findOne({ where: { competencia } });
      if (!meta) {
        meta = this.metasFaturamento.create({ competencia, ano: dto.ano, mes: item.mes });
      }
      meta.metaReais = String(item.metaReais ?? 0);
      await this.metasFaturamento.save(meta);
    }
    return this.listarMetasFaturamentoMensais(dto.ano);
  }

  private async garantirCodigoLivre(codigo: string, ignorarId?: number) {
    const existente = await this.vendedoras.findOne({ where: { codigoVendedor: codigo } });
    if (existente && existente.id !== ignorarId) {
      throw new ConflictException('Já existe uma vendedora com este código do ERP.');
    }
  }
}

export function serializarVendedora(item: Vendedora) {
  return {
    id: item.id,
    codigoVendedor: item.codigoVendedor,
    nome: item.nome,
    percentualComissao: paraNumero(item.percentualComissao, 4),
    ativa: item.ativa,
    criadoEm: item.criadoEm,
    atualizadoEm: item.atualizadoEm,
  };
}
