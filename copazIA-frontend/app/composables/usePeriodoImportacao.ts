import type { TipoPeriodoImportacao } from '~/types/api'
import { dataBr } from '~/composables/useCompetenciaComercial'

function pad2(valor: number) {
  return String(valor).padStart(2, '0')
}

function isoHoje() {
  const agora = new Date()
  return `${agora.getFullYear()}-${pad2(agora.getMonth() + 1)}-${pad2(agora.getDate())}`
}

function inicioMes(referencia = new Date()) {
  return `${referencia.getFullYear()}-${pad2(referencia.getMonth() + 1)}-01`
}

export function calcularIntervaloImportacao(
  tipoPeriodo: TipoPeriodoImportacao,
  ano: number,
  mes: number,
  dia: number,
): { inicio: string; fim: string } {
  if (tipoPeriodo === 'intervalo') {
    throw new Error('Use dataInicio e dataFim para tipo intervalo.')
  }
  if (tipoPeriodo === 'ano') {
    return { inicio: `${ano}-01-01`, fim: `${ano}-12-31` }
  }
  if (tipoPeriodo === 'dia') {
    const iso = `${ano}-${pad2(mes)}-${pad2(dia)}`
    return { inicio: iso, fim: iso }
  }
  const ultimoDia = new Date(ano, mes, 0).getDate()
  return {
    inicio: `${ano}-${pad2(mes)}-01`,
    fim: `${ano}-${pad2(mes)}-${pad2(ultimoDia)}`,
  }
}

export function ultimoDiaDoMes(ano: number, mes: number) {
  return new Date(ano, mes, 0).getDate()
}

export function usePeriodoImportacao(tipoInicial: TipoPeriodoImportacao = 'intervalo') {
  const agora = new Date()
  const tipoPeriodo = ref<TipoPeriodoImportacao>(tipoInicial)
  const ano = ref(agora.getFullYear())
  const mes = ref(agora.getMonth() + 1)
  const dia = ref(agora.getDate())
  const dataInicio = ref(inicioMes(agora))
  const dataFim = ref(isoHoje())

  const maxDia = computed(() => ultimoDiaDoMes(ano.value, mes.value))

  function ajustarLimites() {
    if (mes.value < 1) mes.value = 1
    if (mes.value > 12) mes.value = 12
    if (dia.value < 1) dia.value = 1
    if (dia.value > maxDia.value) dia.value = maxDia.value
  }

  watch([ano, mes], ajustarLimites)
  watch(dia, ajustarLimites)

  function copiarPeriodo(origem: {
    tipoPeriodo: TipoPeriodoImportacao
    ano: number
    mes: number | null
    dia: number | null
    dataInicio?: string | null
    dataFim?: string | null
  }) {
    tipoPeriodo.value = origem.tipoPeriodo
    if (origem.tipoPeriodo === 'intervalo') {
      dataInicio.value = origem.dataInicio ?? inicioMes()
      dataFim.value = origem.dataFim ?? isoHoje()
      return
    }
    ano.value = origem.ano
    mes.value = origem.mes ?? agora.getMonth() + 1
    dia.value = origem.dia ?? agora.getDate()
    ajustarLimites()
  }

  const intervalo = computed(() => {
    if (tipoPeriodo.value === 'intervalo') {
      return { inicio: dataInicio.value, fim: dataFim.value }
    }
    return calcularIntervaloImportacao(tipoPeriodo.value, ano.value, mes.value, dia.value)
  })

  const intervaloValido = computed(() => {
    if (tipoPeriodo.value !== 'intervalo') return true
    const { inicio, fim } = intervalo.value
    return Boolean(inicio && fim && inicio <= fim)
  })

  const intervaloRotulo = computed(() => {
    const { inicio, fim } = intervalo.value
    if (!inicio || !fim || !intervaloValido.value) return ''
    return `de ${dataBr(inicio)} até ${dataBr(fim)}`
  })

  const queryPeriodo = computed(() => {
    const query: Record<string, string | number> = {
      tipoPeriodo: tipoPeriodo.value,
      ano: ano.value,
    }
    if (tipoPeriodo.value !== 'ano') query.mes = mes.value
    if (tipoPeriodo.value === 'dia') query.dia = dia.value
    return query
  })

  const rotulo = computed(() => {
    if (tipoPeriodo.value === 'intervalo') {
      const { inicio, fim } = intervalo.value
      if (!inicio || !fim) return '—'
      if (inicio === fim) return dataBr(inicio)
      return `${dataBr(inicio)} a ${dataBr(fim)}`
    }
    if (tipoPeriodo.value === 'ano') return String(ano.value)
    if (tipoPeriodo.value === 'dia') {
      return dataBr(intervalo.value.inicio)
    }
    const nomes = [
      'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
      'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
    ]
    return `${nomes[mes.value - 1] ?? mes.value} ${ano.value}`
  })

  function anexarFormData(corpo: FormData) {
    if (tipoPeriodo.value === 'intervalo') {
      if (!intervaloValido.value) return
      corpo.append('tipoPeriodo', 'intervalo')
      corpo.append('dataInicio', dataInicio.value)
      corpo.append('dataFim', dataFim.value)
      return
    }
    ajustarLimites()
    corpo.append('tipoPeriodo', tipoPeriodo.value)
    corpo.append('ano', String(ano.value))
    if (tipoPeriodo.value !== 'ano') {
      corpo.append('mes', String(mes.value))
    }
    if (tipoPeriodo.value === 'dia') {
      corpo.append('dia', String(dia.value))
    }
  }

  return {
    tipoPeriodo,
    ano,
    mes,
    dia,
    dataInicio,
    dataFim,
    maxDia,
    intervalo,
    intervaloValido,
    intervaloRotulo,
    rotulo,
    queryPeriodo,
    copiarPeriodo,
    anexarFormData,
  }
}
