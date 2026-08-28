<script setup lang="ts">
import type { EChartsOption } from 'echarts'
import type { SerieGrafico } from '~/utils/analytics-echarts'
import { TEXTO_EIXO, gradeGrafico, tooltipEixo } from '~/utils/analytics-echarts'

const props = withDefaults(
  defineProps<{
    series: SerieGrafico[]
    formatar?: (valor: number) => string
    altura?: number
  }>(),
  { altura: 220 },
)

const formatarValor = computed(() => props.formatar ?? moedaCompacta)

const option = computed<EChartsOption>(() => {
  const categorias = props.series[0]?.pontos.map((ponto) => mesCurto(ponto.rotulo)) ?? []
  return {
    color: props.series.map((serie) => serie.cor),
    tooltip: tooltipEixo(formatarValor.value),
    legend: {
      type: 'scroll',
      bottom: 0,
      icon: 'circle',
      itemWidth: 8,
      itemHeight: 8,
      textStyle: TEXTO_EIXO,
    },
    grid: gradeGrafico(44),
    xAxis: {
      type: 'category',
      data: categorias,
      boundaryGap: false,
      axisTick: { show: false },
      axisLine: { lineStyle: { color: '#e2e8f0' } },
      axisLabel: TEXTO_EIXO,
    },
    yAxis: {
      type: 'value',
      splitLine: { lineStyle: { color: '#e2e8f0', type: 'dashed' } },
      axisLabel: {
        ...TEXTO_EIXO,
        formatter: (valor: number) => formatarValor.value(valor),
      },
    },
    series: props.series.map((serie, indice) => ({
      name: serie.nome,
      type: 'line',
      smooth: true,
      showSymbol: categorias.length <= 6,
      symbol: 'circle',
      symbolSize: 7,
      lineStyle: { width: 2.4 },
      areaStyle: indice === 0 && props.series.length <= 2 ? { opacity: 0.12 } : undefined,
      emphasis: { focus: 'series' },
      data: serie.pontos.map((ponto) => ponto.valor),
    })),
  }
})
</script>

<template>
  <p v-if="!series.length" class="vazio">Sem série para o período.</p>
  <VChart v-else class="grafico" :style="{ height: `${altura}px` }" :option="option" autoresize />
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
