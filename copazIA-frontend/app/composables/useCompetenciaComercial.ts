import type { TipoPeriodoComercial } from '~/types/api'

export function useCompetenciaComercial(tipoInicial: TipoPeriodoComercial = 'ano') {
  const agora = new Date()
  const tipoPeriodo = ref<TipoPeriodoComercial>(tipoInicial)
  const ano = ref(agora.getFullYear())
  const mes = ref(agora.getMonth() + 1)

  const queryPeriodo = computed(() => {
    const query: Record<string, string | number> = {
      tipoPeriodo: tipoPeriodo.value,
      ano: ano.value,
    }
    if (tipoPeriodo.value === 'mes') query.mes = mes.value
    return query
  })

  const corpoPeriodo = computed(() => ({
    tipoPeriodo: tipoPeriodo.value,
    ano: ano.value,
    ...(tipoPeriodo.value === 'mes' ? { mes: mes.value } : {}),
  }))

  return { tipoPeriodo, ano, mes, queryPeriodo, corpoPeriodo }
}

export function moedaBr(valor: number | null | undefined) {
  if (valor == null) return '—'
  return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

export function numeroBr(valor: number | null | undefined, casas = 0) {
  if (valor == null) return '—'
  return valor.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas })
}

export function percentualBr(valor: number | null | undefined, casas = 1) {
  if (valor == null) return '—'
  return `${(valor * 100).toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas })}%`
}

export function variacaoBr(valor: number | null | undefined, casas = 1) {
  if (valor == null) return '—'
  const texto = percentualBr(Math.abs(valor), casas)
  if (valor > 0) return `+${texto}`
  if (valor < 0) return `−${texto}`
  return texto
}

export function moedaCompacta(valor: number | null | undefined) {
  if (valor == null) return '—'
  const abs = Math.abs(valor)
  if (abs >= 1_000_000) {
    return `R$ ${(valor / 1_000_000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mi`
  }
  if (abs >= 1_000) {
    return `R$ ${(valor / 1_000).toLocaleString('pt-BR', { maximumFractionDigits: 0 })} mil`
  }
  return moedaBr(valor)
}

export function mesCurto(rotulo: string) {
  return rotulo.replace(/\s+\d{4}$/, '').slice(0, 3)
}

export function dataBr(valor: string | null | undefined) {
  if (!valor) return '—'
  const [ano, mes, dia] = valor.slice(0, 10).split('-')
  if (!ano || !mes || !dia) return valor
  return `${dia}/${mes}/${ano}`
}
