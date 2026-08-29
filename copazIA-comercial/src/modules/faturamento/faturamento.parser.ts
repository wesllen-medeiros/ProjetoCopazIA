import { BadRequestException } from '@nestjs/common';
import * as ExcelJS from 'exceljs';
import { codigoComoTexto, paraNumero } from '../../common/numeros';
import { periodoDaData } from '../../common/periodo';

export type LinhaFaturamentoParseada = {
  linha: number;
  codigoCliente: string;
  razaoSocial: string;
  uf: string;
  codigoCidade: string;
  cidade: string;
  quantidade: number;
  pesoLiquido: number;
  valorNota: number;
  dataUltimaCompra: string | null;
  codigoRamoAtividade: string;
  ramoAtividade: string;
  codigoVendedor: string;
  nomeVendedor: string;
  valorMaiorCompra: number;
  dataCadastroCliente: string | null;
};

export type ErroParseLinha = {
  linha: number;
  mensagem: string;
};

const CABECALHOS: Record<string, keyof LinhaFaturamentoParseada | 'linha'> = {
  'codigo do cliente': 'codigoCliente',
  'razao social': 'razaoSocial',
  uf: 'uf',
  'codigo cidade': 'codigoCidade',
  cidade: 'cidade',
  quantidade: 'quantidade',
  'peso liquido total': 'pesoLiquido',
  'r nota': 'valorNota',
  'data ultima compra': 'dataUltimaCompra',
  'codigo ramo atividade': 'codigoRamoAtividade',
  ramo: 'ramoAtividade',
  'ramo atividade': 'ramoAtividade',
  'codigo vendedor': 'codigoVendedor',
  'nome vendedor': 'nomeVendedor',
  'valor maior compra': 'valorMaiorCompra',
  'data cadastro cliente': 'dataCadastroCliente',
};

const OBRIGATORIOS = [
  'codigoCliente',
  'razaoSocial',
  'quantidade',
  'valorNota',
  'dataUltimaCompra',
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

export async function parsearPlanilhaFaturamento(buffer: Buffer): Promise<{
  linhas: LinhaFaturamentoParseada[];
  erros: ErroParseLinha[];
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
  const mapa = new Map<number, keyof LinhaFaturamentoParseada>();
  headerRow.eachCell((celula, col) => {
    const chave = normalizarCabecalho(textoCelula(celula.value));
    const campo = CABECALHOS[chave];
    if (campo && campo !== 'linha') mapa.set(col, campo);
  });

  const presentes = new Set(mapa.values());
  const faltando = OBRIGATORIOS.filter((campo) => !presentes.has(campo));
  if (faltando.length) {
    throw new BadRequestException(
      'O arquivo não segue o modelo de faturamento. Confira os cabeçalhos (código do cliente, razão social, quantidade, R$ nota, data última compra, código e nome do vendedor).',
    );
  }

  /** Dedup na planilha: mesmo cliente + competência (última linha vence). */
  const porChave = new Map<string, LinhaFaturamentoParseada>();
  const erros: ErroParseLinha[] = [];

  sheet.eachRow((row, numero) => {
    if (numero === 1) return;
    const bruto: Partial<LinhaFaturamentoParseada> = { linha: numero };
    mapa.forEach((campo, col) => {
      const valor = valorBruto(row.getCell(col));
      if (
        campo === 'quantidade' ||
        campo === 'pesoLiquido' ||
        campo === 'valorNota' ||
        campo === 'valorMaiorCompra'
      ) {
        (bruto as Record<string, unknown>)[campo] = paraNumero(valor, campo === 'pesoLiquido' ? 4 : 3);
      } else if (campo === 'dataUltimaCompra' || campo === 'dataCadastroCliente') {
        (bruto as Record<string, unknown>)[campo] = dataCelula(valor);
      } else if (campo === 'codigoCliente' || campo === 'codigoVendedor' || campo === 'codigoCidade' || campo === 'codigoRamoAtividade') {
        (bruto as Record<string, unknown>)[campo] = codigoComoTexto(valor);
      } else {
        (bruto as Record<string, unknown>)[campo] = textoCelula(valor);
      }
    });

    const codigoCliente = bruto.codigoCliente?.trim() ?? '';
    const razaoSocial = bruto.razaoSocial?.trim() ?? '';
    if (!codigoCliente && !razaoSocial) return;
    if (!codigoCliente) {
      erros.push({ linha: numero, mensagem: 'Código do cliente em branco.' });
      return;
    }
    if (!bruto.dataUltimaCompra) {
      erros.push({ linha: numero, mensagem: 'Data da última compra em branco ou inválida.' });
      return;
    }

    try {
      periodoDaData(bruto.dataUltimaCompra);
    } catch {
      erros.push({ linha: numero, mensagem: 'Data da última compra inválida.' });
      return;
    }

    const competencia = periodoDaData(bruto.dataUltimaCompra as string).competencia;
    const chaveDedup = `${codigoCliente}|${competencia}`;

    porChave.set(chaveDedup, {
      linha: numero,
      codigoCliente,
      razaoSocial,
      uf: (bruto.uf ?? '').toUpperCase(),
      codigoCidade: bruto.codigoCidade ?? '',
      cidade: bruto.cidade ?? '',
      quantidade: bruto.quantidade ?? 0,
      pesoLiquido: bruto.pesoLiquido ?? 0,
      valorNota: bruto.valorNota ?? 0,
      dataUltimaCompra: bruto.dataUltimaCompra ?? null,
      codigoRamoAtividade: bruto.codigoRamoAtividade ?? '',
      ramoAtividade: bruto.ramoAtividade ?? '',
      codigoVendedor: bruto.codigoVendedor ?? '',
      nomeVendedor: bruto.nomeVendedor ?? '',
      valorMaiorCompra: bruto.valorMaiorCompra ?? 0,
      dataCadastroCliente: bruto.dataCadastroCliente ?? null,
    });
  });

  if (porChave.size === 0 && erros.length === 0) {
    throw new BadRequestException('Nenhum registro de faturamento encontrado na planilha.');
  }

  return { linhas: [...porChave.values()], erros };
}
