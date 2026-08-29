import { BadRequestException } from '@nestjs/common';

export const TIPOS_PERIODO = ['mes', 'ano'] as const;
export const TIPOS_PERIODO_IMPORTACAO = ['intervalo', 'dia', 'mes', 'ano'] as const;
export type TipoPeriodo = (typeof TIPOS_PERIODO)[number];
export type TipoPeriodoImportacao = (typeof TIPOS_PERIODO_IMPORTACAO)[number];

export function montarCompetencia(
  tipoPeriodo: TipoPeriodoImportacao,
  ano: number,
  mes?: number | null,
  dia?: number | null,
): string {
  if (!Number.isInteger(ano) || ano < 2000 || ano > 2100) {
    throw new BadRequestException('Informe um ano válido.');
  }
  if (tipoPeriodo === 'ano') return String(ano);
  if (tipoPeriodo === 'dia') {
    if (!mes || !Number.isInteger(mes) || mes < 1 || mes > 12) {
      throw new BadRequestException('Informe o mês da competência.');
    }
    if (!dia || !Number.isInteger(dia) || dia < 1 || dia > 31) {
      throw new BadRequestException('Informe o dia da competência.');
    }
    return `${ano}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
  }
  if (!mes || !Number.isInteger(mes) || mes < 1 || mes > 12) {
    throw new BadRequestException('Informe o mês da competência.');
  }
  return `${ano}-${String(mes).padStart(2, '0')}`;
}

export function rotuloCompetencia(
  tipoPeriodo: TipoPeriodoImportacao,
  ano: number,
  mes?: number | null,
  dia?: number | null,
): string {
  if (tipoPeriodo === 'ano') return String(ano);
  if (tipoPeriodo === 'dia') {
    const competencia = montarCompetencia('dia', ano, mes, dia);
    return dataBr(competencia);
  }
  const nomes = [
    'Janeiro',
    'Fevereiro',
    'Março',
    'Abril',
    'Maio',
    'Junho',
    'Julho',
    'Agosto',
    'Setembro',
    'Outubro',
    'Novembro',
    'Dezembro',
  ];
  return `${nomes[(mes ?? 1) - 1]} ${ano}`;
}

export function dataBr(iso: string | null | undefined): string {
  if (!iso) return '—';
  const [ano, mes, dia] = iso.slice(0, 10).split('-');
  if (!ano || !mes || !dia) return iso;
  return `${dia}/${mes}/${ano}`;
}

export function periodoDaData(iso: string): {
  tipoPeriodo: 'mes';
  ano: number;
  mes: number;
  competencia: string;
} {
  const [anoTexto, mesTexto] = iso.slice(0, 10).split('-');
  const ano = Number(anoTexto);
  const mes = Number(mesTexto);
  if (!Number.isInteger(ano) || !Number.isInteger(mes) || mes < 1 || mes > 12) {
    throw new BadRequestException('Data da última compra inválida.');
  }
  return {
    tipoPeriodo: 'mes',
    ano,
    mes,
    competencia: montarCompetencia('mes', ano, mes),
  };
}

export function validarDataIso(iso: string | null | undefined, rotulo: string): string {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
    throw new BadRequestException(`Informe ${rotulo} válida (AAAA-MM-DD).`);
  }
  const [anoTexto, mesTexto, diaTexto] = iso.split('-');
  const ano = Number(anoTexto);
  const mes = Number(mesTexto);
  const dia = Number(diaTexto);
  const ultimo = new Date(Date.UTC(ano, mes, 0)).getUTCDate();
  if (
    !Number.isInteger(ano) ||
    ano < 2000 ||
    ano > 2100 ||
    !Number.isInteger(mes) ||
    mes < 1 ||
    mes > 12 ||
    !Number.isInteger(dia) ||
    dia < 1 ||
    dia > ultimo
  ) {
    throw new BadRequestException(`Informe ${rotulo} válida.`);
  }
  return iso;
}

export function intervaloImportacao(dto: {
  tipoPeriodo: TipoPeriodoImportacao;
  ano?: number;
  mes?: number | null;
  dia?: number | null;
  dataInicio?: string | null;
  dataFim?: string | null;
}): { inicio: string; fim: string } {
  if (dto.tipoPeriodo === 'intervalo') {
    const inicio = validarDataIso(dto.dataInicio, 'a data inicial');
    const fim = validarDataIso(dto.dataFim, 'a data final');
    if (inicio > fim) {
      throw new BadRequestException('A data inicial não pode ser posterior à data final.');
    }
    return { inicio, fim };
  }
  if (dto.ano == null) {
    throw new BadRequestException('Informe um ano válido.');
  }
  return intervaloPeriodo(dto.tipoPeriodo, dto.ano, dto.mes, dto.dia);
}

export function montarCompetenciaImportacao(
  dto: {
    tipoPeriodo: TipoPeriodoImportacao;
    ano?: number;
    mes?: number | null;
    dia?: number | null;
    dataInicio?: string | null;
    dataFim?: string | null;
  },
  intervalo?: { inicio: string; fim: string },
): string {
  if (dto.tipoPeriodo === 'intervalo') {
    const { inicio, fim } = intervalo ?? intervaloImportacao(dto);
    return `${inicio}_${fim}`;
  }
  return montarCompetencia(dto.tipoPeriodo, dto.ano!, dto.mes, dto.dia);
}

export function rotuloIntervaloImportacao(dataInicio: string, dataFim: string): string {
  if (dataInicio === dataFim) return dataBr(dataInicio);
  return `${dataBr(dataInicio)} a ${dataBr(dataFim)}`;
}

export function intervaloPeriodo(
  tipoPeriodo: TipoPeriodoImportacao,
  ano: number,
  mes?: number | null,
  dia?: number | null,
): { inicio: string; fim: string } {
  if (tipoPeriodo === 'ano') {
    return { inicio: `${ano}-01-01`, fim: `${ano}-12-31` };
  }
  if (tipoPeriodo === 'dia') {
    const iso = montarCompetencia('dia', ano, mes, dia);
    return { inicio: iso, fim: iso };
  }
  const competenciaMes = mes ?? 1;
  const ultimoDia = new Date(Date.UTC(ano, competenciaMes, 0)).getUTCDate();
  return {
    inicio: `${ano}-${String(competenciaMes).padStart(2, '0')}-01`,
    fim: `${ano}-${String(competenciaMes).padStart(2, '0')}-${String(ultimoDia).padStart(2, '0')}`,
  };
}

export function periodoAnterior(
  tipoPeriodo: TipoPeriodo,
  ano: number,
  mes?: number | null,
): { tipoPeriodo: TipoPeriodo; ano: number; mes: number | null } {
  if (tipoPeriodo === 'ano') {
    return { tipoPeriodo: 'ano', ano: ano - 1, mes: null };
  }
  const atual = mes ?? 1;
  if (atual === 1) return { tipoPeriodo: 'mes', ano: ano - 1, mes: 12 };
  return { tipoPeriodo: 'mes', ano, mes: atual - 1 };
}

export function mesesDaSerie(
  tipoPeriodo: TipoPeriodo,
  ano: number,
  mes?: number | null,
  quantidade = 12,
): { ano: number; mes: number; competencia: string; rotulo: string }[] {
  if (tipoPeriodo === 'ano') {
    return Array.from({ length: 12 }, (_, indice) => {
      const mesSerie = indice + 1;
      return {
        ano,
        mes: mesSerie,
        competencia: montarCompetencia('mes', ano, mesSerie),
        rotulo: rotuloCompetencia('mes', ano, mesSerie),
      };
    });
  }

  const itens: { ano: number; mes: number; competencia: string; rotulo: string }[] = [];
  let cursorAno = ano;
  let cursorMes = mes ?? 1;
  for (let i = 0; i < quantidade; i += 1) {
    itens.unshift({
      ano: cursorAno,
      mes: cursorMes,
      competencia: montarCompetencia('mes', cursorAno, cursorMes),
      rotulo: rotuloCompetencia('mes', cursorAno, cursorMes),
    });
    cursorMes -= 1;
    if (cursorMes < 1) {
      cursorMes = 12;
      cursorAno -= 1;
    }
  }
  return itens;
}

export function resumoDatas(datas: string[]): {
  tipoPeriodo: TipoPeriodo;
  ano: number;
  mes: number | null;
  competencia: string;
  dataInicio: string | null;
  dataFim: string | null;
  rotulo: string;
} {
  const ordenadas = [...new Set(datas.filter(Boolean))].sort();
  if (!ordenadas.length) {
    return {
      tipoPeriodo: 'ano',
      ano: new Date().getFullYear(),
      mes: null,
      competencia: 'indefinido',
      dataInicio: null,
      dataFim: null,
      rotulo: 'Sem data de última compra',
    };
  }
  const dataInicio = ordenadas[0];
  const dataFim = ordenadas[ordenadas.length - 1];
  const inicio = periodoDaData(dataInicio);
  const fim = periodoDaData(dataFim);
  const mesmoMes = inicio.competencia === fim.competencia;
  const mesmoAno = inicio.ano === fim.ano;
  const tipoPeriodo: TipoPeriodo = mesmoMes ? 'mes' : 'ano';
  const ano = fim.ano;
  const mes = mesmoMes ? inicio.mes : null;
  const competencia = mesmoMes
    ? inicio.competencia
    : mesmoAno
      ? String(ano)
      : `${inicio.ano}-${fim.ano}`;
  const rotulo =
    dataInicio === dataFim ? dataBr(dataInicio) : `${dataBr(dataInicio)} a ${dataBr(dataFim)}`;
  return { tipoPeriodo, ano, mes, competencia, dataInicio, dataFim, rotulo };
}
