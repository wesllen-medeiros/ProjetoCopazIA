import { BadRequestException } from '@nestjs/common';
import * as ExcelJS from 'exceljs';
import { codigoComoTexto, paraNumero } from '../../common/numeros';
import { periodoDaData } from '../../common/periodo';

export type LinhaPedidoParseada = {
  linha: number;
  embarque: string;
  statusFaturamento: string;
  situacao: string;
  codigoPedido: string;
  dataEmissao: string | null;
  codigoCliente: string;
  razaoSocial: string;
  uf: string;
  valorProdutos: number;
  valorPedido: number;
  tipoFrete: string;
  codigoVendedor: string;
  nomeVendedor: string;
  documento: string;
  metragemTotal: number;
};

export type ErroParseLinhaPedido = {
  linha: number;
  mensagem: string;
};

const CABECALHOS: Record<string, keyof LinhaPedidoParseada | 'linha'> = {
  embarque: 'embarque',
  faturamento: 'statusFaturamento',
  situacao: 'situacao',
  codigo: 'codigoPedido',
  'codigo pedido': 'codigoPedido',
  emissao: 'dataEmissao',
  cliente: 'codigoCliente',
  'codigo do cliente': 'codigoCliente',
  'razao social': 'razaoSocial',
  uf: 'uf',
  'r produtos': 'valorProdutos',
  'r pedido': 'valorPedido',
  'tipo frete': 'tipoFrete',
  vendedor: 'codigoVendedor',
  'codigo vendedor': 'codigoVendedor',
  'nome vendedor': 'nomeVendedor',
  documento: 'documento',
  'metragem total': 'metragemTotal',
};

const OBRIGATORIOS = [
  'codigoPedido',
  'codigoCliente',
  'razaoSocial',
  'dataEmissao',
  'valorPedido',
  'codigoVendedor',
  'nomeVendedor',
] as const;

function normalizarCabecalho(valor: string): string {
  return valor
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/r\$/g, 'r ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function textoCelula(valor: ExcelJS.CellValue): string {
  if (valor == null) return '';
  if (typeof valor === 'string' || typeof valor === 'number' || typeof valor === 'boolean') {
    return String(valor).trim();
  }
  if (valor instanceof Date) return valor.toISOString();
  if (typeof valor === 'object') {
    const objeto = valor as {
      text?: string;
      result?: ExcelJS.CellValue;
      richText?: { text: string }[];
      formula?: string;
    };
    if (Array.isArray(objeto.richText)) return objeto.richText.map((t) => t.text).join('').trim();
    if (objeto.text) return String(objeto.text).trim();
    if (objeto.result != null) return textoCelula(objeto.result);
  }
  return String(valor).trim();
}

function dataCelula(valor: ExcelJS.CellValue): string | null {
  if (valor == null || valor === '') return null;
  if (valor instanceof Date && !Number.isNaN(valor.getTime())) {
    const y = valor.getUTCFullYear();
    const m = String(valor.getUTCMonth() + 1).padStart(2, '0');
    const d = String(valor.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  if (typeof valor === 'object' && valor && 'result' in valor) {
    return dataCelula((valor as { result?: ExcelJS.CellValue }).result ?? null);
  }
  if (typeof valor === 'number' && valor > 20000 && valor < 80000) {
    const utc = Date.UTC(1899, 11, 30) + Math.round(valor * 86400000);
    return new Date(utc).toISOString().slice(0, 10);
  }
  const texto = textoCelula(valor);
  if (!texto) return null;
  const iso = texto.match(/^(\d{4}-\d{2}-\d{2})/);
  if (iso) return iso[1];
  const br = texto.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (br) return `${br[3]}-${br[2].padStart(2, '0')}-${br[1].padStart(2, '0')}`;
  return null;
}

function valorBruto(celula: ExcelJS.Cell): ExcelJS.CellValue {
  const valor = celula.value;
  if (valor && typeof valor === 'object' && 'result' in valor) {
    return (valor as { result?: ExcelJS.CellValue }).result ?? null;
  }
  return valor;
}

export async function parsearPlanilhaPedidos(buffer: Buffer): Promise<{
  linhas: LinhaPedidoParseada[];
  erros: ErroParseLinhaPedido[];
}> {
  const workbook = new ExcelJS.Workbook();
  try {
    await workbook.xlsx.load(buffer as unknown as ArrayBuffer);
  } catch {
    throw new BadRequestException('Não foi possível ler o Excel. Envie um arquivo .xlsx válido.');
  }

  const sheet = workbook.worksheets[0];
  if (!sheet) throw new BadRequestException('A planilha está vazia.');

  const headerRow = sheet.getRow(1);
  const mapa = new Map<number, keyof LinhaPedidoParseada>();
  headerRow.eachCell((celula, col) => {
    const chave = normalizarCabecalho(textoCelula(celula.value));
    const campo = CABECALHOS[chave];
    if (campo && campo !== 'linha') mapa.set(col, campo);
  });

  const presentes = new Set(mapa.values());
  const faltando = OBRIGATORIOS.filter((campo) => !presentes.has(campo));
  if (faltando.length) {
    throw new BadRequestException(
      'O arquivo não segue o modelo de pedidos. Confira os cabeçalhos (código, cliente, razão social, emissão, R$ pedido, código e nome do vendedor).',
    );
  }

  /** Dedup na planilha: mesmo código do pedido (última linha vence). */
  const porChave = new Map<string, LinhaPedidoParseada>();
  const erros: ErroParseLinhaPedido[] = [];

  sheet.eachRow((row, numero) => {
    if (numero === 1) return;
    const bruto: Partial<LinhaPedidoParseada> = { linha: numero };
    mapa.forEach((campo, col) => {
      const valor = valorBruto(row.getCell(col));
      if (campo === 'valorProdutos' || campo === 'valorPedido') {
        (bruto as Record<string, unknown>)[campo] = paraNumero(valor, 2);
      } else if (campo === 'metragemTotal') {
        (bruto as Record<string, unknown>)[campo] = paraNumero(valor, 4);
      } else if (campo === 'dataEmissao') {
        (bruto as Record<string, unknown>)[campo] = dataCelula(valor);
      } else if (campo === 'codigoPedido' || campo === 'codigoCliente' || campo === 'codigoVendedor' || campo === 'documento') {
        (bruto as Record<string, unknown>)[campo] = codigoComoTexto(valor);
      } else {
        (bruto as Record<string, unknown>)[campo] = textoCelula(valor);
      }
    });

    const codigoPedido = bruto.codigoPedido?.trim() ?? '';
    const razaoSocial = bruto.razaoSocial?.trim() ?? '';
    if (!codigoPedido && !razaoSocial) return;
    if (!codigoPedido) {
      erros.push({ linha: numero, mensagem: 'Código do pedido em branco.' });
      return;
    }
    if (!bruto.dataEmissao) {
      erros.push({ linha: numero, mensagem: 'Data de emissão em branco ou inválida.' });
      return;
    }

    try {
      periodoDaData(bruto.dataEmissao);
    } catch {
      erros.push({ linha: numero, mensagem: 'Data de emissão inválida.' });
      return;
    }

    porChave.set(codigoPedido, {
      linha: numero,
      embarque: (bruto.embarque ?? '').trim().toUpperCase(),
      statusFaturamento: (bruto.statusFaturamento ?? '').trim().toUpperCase(),
      situacao: (bruto.situacao ?? '').trim().toUpperCase(),
      codigoPedido,
      dataEmissao: bruto.dataEmissao ?? null,
      codigoCliente: bruto.codigoCliente?.trim() ?? '',
      razaoSocial,
      uf: (bruto.uf ?? '').toUpperCase(),
      valorProdutos: bruto.valorProdutos ?? 0,
      valorPedido: bruto.valorPedido ?? 0,
      tipoFrete: (bruto.tipoFrete ?? '').trim().toUpperCase(),
      codigoVendedor: bruto.codigoVendedor ?? '',
      nomeVendedor: (bruto.nomeVendedor ?? '').trim(),
      documento: bruto.documento ?? '',
      metragemTotal: bruto.metragemTotal ?? 0,
    });
  });

  if (porChave.size === 0 && erros.length === 0) {
    throw new BadRequestException('Nenhum pedido encontrado na planilha.');
  }

  return { linhas: [...porChave.values()], erros };
}
