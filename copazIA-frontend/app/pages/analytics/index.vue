<script setup lang="ts">
import type { AnalyticsVisaoGeral } from '~/types/api'
import { NAV_ANALYTICS } from '~/constants/modulos'

definePageMeta({
  layout: 'processos',
  middleware: ['autenticacao'],
})

useHead({ title: 'Analytics — CopazIA' })

const { requisitarComercial } = useApi()
const toasts = useToasts()
const { tipoPeriodo, ano, mes, queryPeriodo } = useCompetenciaComercial('ano')

const carregando = ref(true)
const dados = ref<AnalyticsVisaoGeral | null>(null)

const kpis = computed(() => dados.value?.kpis)
const comparativo = computed(() => dados.value?.comparativo.rotulo)

const seriesFaturamento = computed(() => {
  const evolucao = dados.value?.evolucao ?? []
  if (!evolucao.length) return []
  const atual = {
    nome: dados.value?.periodo.rotulo ?? 'Período',
    cor: '#0f766e',
    pontos: evolucao.map((item) => ({ rotulo: item.rotulo, valor: item.faturamento })),
  }
  const temAnterior = evolucao.some((item) => item.faturamentoAnterior != null)
  if (!temAnterior) return [atual]
  return [
    atual,
    {
      nome: dados.value?.comparativo.rotulo ?? 'Período anterior',
      cor: '#94a3b8',
      pontos: evolucao.map((item) => ({ rotulo: item.rotulo, valor: item.faturamentoAnterior ?? 0 })),
    },
  ]
})

const barrasCaixas = computed(() =>
  (dados.value?.evolucao ?? []).map((item) => ({ rotulo: item.rotulo, valor: item.caixas })),
)

const temDados = computed(() => (kpis.value?.faturamento.valor ?? 0) > 0 || (kpis.value?.clientes.valor ?? 0) > 0)

async function carregar() {
  carregando.value = true
  try {
    dados.value = await requisitarComercial<AnalyticsVisaoGeral>('/analytics/visao-geral', {
      query: queryPeriodo.value,
    })
  } catch (erro) {
    dados.value = null
    toasts.erro(extrairMensagemErro(erro))
  } finally {
    carregando.value = false
  }
}

watch([tipoPeriodo, ano, mes], () => {
  void carregar()
})

onMounted(carregar)
</script>

<template>
  <ModuloPageShell titulo="Analytics" :itens="NAV_ANALYTICS">
    <div class="cabeca">
      <div>
        <h1 class="titulo-pagina">Painel comercial</h1>
        <p class="subtitulo-pagina">
          Faturamento, vendas e evolução em relação a {{ comparativo || 'períodos anteriores' }}.
        </p>
      </div>
      <AnalyticsFiltroPeriodo v-model:tipo-periodo="tipoPeriodo" v-model:ano="ano" v-model:mes="mes" />
    </div>

    <AppSkeleton v-if="carregando" :linhas="8" />
    <template v-else-if="kpis">
      <section class="kpis">
        <AnalyticsKpi
          rotulo="Faturamento"
          :valor="moedaBr(kpis.faturamento.valor)"
          :variacao="kpis.faturamento.variacao"
          :comparativo="comparativo"
        />
        <AnalyticsKpi
          rotulo="Caixas"
          :valor="numeroBr(kpis.caixas.valor)"
          :variacao="kpis.caixas.variacao"
          :comparativo="comparativo"
        />
        <AnalyticsKpi
          rotulo="Ticket médio"
          :valor="moedaBr(kpis.ticketMedio.valor)"
          :variacao="kpis.ticketMedio.variacao"
          :comparativo="comparativo"
        />
        <AnalyticsKpi
          rotulo="Clientes ativos"
          :valor="numeroBr(kpis.clientes.valor)"
          :variacao="kpis.clientes.variacao"
          :comparativo="comparativo"
        />
        <AnalyticsKpi
          rotulo="Clientes novos"
          :valor="numeroBr(kpis.novos.valor)"
          :variacao="kpis.novos.variacao"
          :comparativo="comparativo"
        />
        <AnalyticsKpi
          rotulo="Caixas por cliente"
          :valor="numeroBr(kpis.caixasPorCliente.valor, 1)"
          :variacao="kpis.caixasPorCliente.variacao"
          :comparativo="comparativo"
        />
      </section>

      <p v-if="!temDados" class="vazio painel">
        Importe o faturamento no Comercial para popular estes indicadores.
      </p>

      <section v-else class="grelha">
        <article class="painel">
          <h2>Evolução do faturamento</h2>
          <p class="ajuda">Comparação mês a mês{{ tipoPeriodo === 'ano' ? ' com o ano anterior' : ' nos últimos 12 meses' }}.</p>
          <AnalyticsGraficoLinha :series="seriesFaturamento" />
        </article>
        <article class="painel">
          <h2>Caixas vendidas</h2>
          <p class="ajuda">Volume físico no mesmo recorte da evolução.</p>
          <AnalyticsGraficoBarras :itens="barrasCaixas" :formatar="(valor) => numeroBr(valor)" />
        </article>
      </section>

      <article v-if="temDados" class="painel tabela-wrap">
        <h2>Comparativo mensal</h2>
        <table>
          <thead>
            <tr>
              <th>Mês</th>
              <th class="num">Faturamento</th>
              <th v-if="tipoPeriodo === 'ano'" class="num">Ano anterior</th>
              <th class="num">Caixas</th>
              <th class="num">Clientes</th>
              <th class="num">Peso (kg)</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="linha in dados?.evolucao" :key="linha.competencia">
              <td>{{ linha.rotulo }}</td>
              <td class="num">{{ moedaBr(linha.faturamento) }}</td>
              <td v-if="tipoPeriodo === 'ano'" class="num">
                {{ linha.faturamentoAnterior == null ? '—' : moedaBr(linha.faturamentoAnterior) }}
              </td>
              <td class="num">{{ numeroBr(linha.caixas) }}</td>
              <td class="num">{{ numeroBr(linha.clientes) }}</td>
              <td class="num">{{ numeroBr(linha.peso, 1) }}</td>
            </tr>
          </tbody>
        </table>
      </article>
    </template>
    <p v-else class="vazio painel">Não foi possível carregar os indicadores deste período.</p>
  </ModuloPageShell>
</template>

<style scoped>
.cabeca {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  align-items: start;
  flex-wrap: wrap;
  margin-bottom: 8px;
}

.cabeca .subtitulo-pagina {
  margin-bottom: 0;
}

.grelha {
  display: grid;
  grid-template-columns: 1.3fr 1fr;
  gap: 16px;
  margin-bottom: 16px;
}

h2 {
  margin: 0 0 4px;
  font-size: 16px;
  color: var(--navy);
}

.ajuda {
  margin: 0 0 16px;
  color: var(--muted);
  font-size: 13px;
}

.tabela-wrap {
  margin-top: 0;
}

@media (max-width: 980px) {
  .grelha {
    grid-template-columns: 1fr;
  }
}
</style>
