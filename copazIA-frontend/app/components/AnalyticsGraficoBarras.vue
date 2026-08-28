<script setup lang="ts">
import type { EChartsOption } from 'echarts'
import type { PontoGrafico } from '~/utils/analytics-echarts'
import { TEXTO_EIXO } from '~/utils/analytics-echarts'

const props = withDefaults(
  defineProps<{
    itens: PontoGrafico[]
    horizontal?: boolean
    formatar?: (valor: number) => string
    cor?: string
    altura?: number
  }>(),
  { horizontal: false, cor: '#0f766e', altura: 220 },
)

const formatarValor = computed(() => props.formatar ?? moedaCompacta)
const alturaPx = computed(() =>
  props.horizontal ? Math.max(180, Math.min(360, props.itens.length * 28 + 24)) : props.altura,
)

const option = computed<EChartsOption>(() => {
  const rotulos = props.itens.map((item) => item.rotulo)
  const valores = props.itens.map((item) => item.valor)
  const eixoValor = {
    type: 'value' as const,
    splitLine: { lineStyle: { color: '#e2e8f0', type: 'dashed' as const } },
    axisLabel: {
      ...TEXTO_EIXO,
      formatter: (valor: number) => formatarValor.value(valor),
    },
  }
  const eixoCategoria = {
    type: 'category' as const,
    data: props.horizontal ? rotulos : rotulos.map((rotulo) => mesCurto(rotulo)),
    inverse: props.horizontal,
    axisTick: { show: false },
    axisLine: { show: !props.horizontal, lineStyle: { color: '#e2e8f0' } },
    axisLabel: {
      ...TEXTO_EIXO,
      width: props.horizontal ? 118 : undefined,
      overflow: 'truncate' as const,
    },
  }

  return {
    color: [props.cor],
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: props.horizontal ? 'shadow' : 'line' },
      backgroundColor: '#fff',
      borderColor: '#e2e8f0',
      borderWidth: 1,
      textStyle: { color: '#0f172a', fontSize: 12 },
      extraCssText: 'box-shadow: 0 10px 30px rgba(11, 31, 51, 0.08);',
      formatter: (params: unknown) => {
        const item = Array.isArray(params) ? params[0] : params
        const ponto = item as { name?: string; value?: number }
        return `${ponto.name ?? ''}<br/><strong>${formatarValor.value(Number(ponto.value ?? 0))}</strong>`
      },
    },
    grid: {
      top: 8,
      right: props.horizontal ? 56 : 8,
      left: 8,
      bottom: 8,
      containLabel: true,
    },
    xAxis: props.horizontal ? eixoValor : eixoCategoria,
    yAxis: props.horizontal ? eixoCategoria : eixoValor,
    series: [
      {
        type: 'bar',
        data: valores,
        barMaxWidth: props.horizontal ? 16 : 28,
        itemStyle: {
          borderRadius: props.horizontal ? [0, 4, 4, 0] : [4, 4, 0, 0],
        },
        emphasis: { itemStyle: { opacity: 0.9 } },
      },
    ],
  }
})
</script>

<template>
  <p v-if="itens.length === 0" class="vazio">Sem dados para o período.</p>
  <VChart v-else class="grafico" :style="{ height: `${alturaPx}px` }" :option="option" autoresize />
</template>

<style scoped>
.grafico {
  width: 100%;
}

.vazio {
  margin: 0;
  padding: 36px 16px;
  text-align: center;
  color: var(--muted);
}
</style>
