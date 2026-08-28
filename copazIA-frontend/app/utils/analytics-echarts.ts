import type { EChartsOption } from 'echarts'

export type PontoGrafico = { rotulo: string; valor: number }
export type SerieGrafico = { nome: string; cor: string; pontos: PontoGrafico[] }

export const TEXTO_EIXO = {
  color: '#94a3b8',
  fontSize: 11,
  fontFamily: 'Segoe UI, system-ui, sans-serif',
}

export function tooltipEixo(formatar: (valor: number) => string): EChartsOption['tooltip'] {
  return {
    trigger: 'axis',
    backgroundColor: '#fff',
    borderColor: '#e2e8f0',
    borderWidth: 1,
    textStyle: { color: '#0f172a', fontSize: 12 },
    extraCssText: 'box-shadow: 0 10px 30px rgba(11, 31, 51, 0.08);',
    valueFormatter: (valor) => formatar(Number(valor ?? 0)),
  }
}

export function gradeGrafico(base = 36): EChartsOption['grid'] {
  return {
    top: 12,
    right: 12,
    left: 8,
    bottom: base,
    containLabel: true,
  }
}
