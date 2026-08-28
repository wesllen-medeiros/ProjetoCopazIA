<script setup lang="ts">
import type { AnalyticsMix } from '~/types/api'
import { NAV_ANALYTICS } from '~/constants/modulos'

definePageMeta({
  layout: 'processos',
  middleware: ['autenticacao'],
})

useHead({ title: 'Mix comercial — Analytics — CopazIA' })

const { requisitarComercial } = useApi()
const toasts = useToasts()
const { tipoPeriodo, ano, mes, queryPeriodo } = useCompetenciaComercial('ano')

const carregando = ref(true)
const dados = ref<AnalyticsMix | null>(null)

const concentracao = computed(() => dados.value?.concentracao)

const topClientes = computed(() =>
  (dados.value?.topClientes ?? []).map((item) => ({ rotulo: item.rotulo, valor: item.faturamento })),
)
const porUf = computed(() =>
  (dados.value?.porUf ?? []).map((item) => ({ rotulo: item.rotulo, valor: item.faturamento })),
)
const porRamo = computed(() =>
  (dados.value?.porRamo ?? []).map((item) => ({ rotulo: item.rotulo, valor: item.faturamento })),
)
const porCidade = computed(() =>
  (dados.value?.porCidade ?? []).map((item) => ({ rotulo: item.rotulo, valor: item.faturamento })),
)

async function carregar() {
  carregando.value = true
  try {
    dados.value = await requisitarComercial<AnalyticsMix>('/analytics/mix', {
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
        <h1 class="titulo-pagina">Mix comercial</h1>
        <p class="subtitulo-pagina">
          Concentração de clientes, ramos, UFs e cidades a partir do faturamento importado.
        </p>
      </div>
      <AnalyticsFiltroPeriodo v-model:tipo-periodo="tipoPeriodo" v-model:ano="ano" v-model:mes="mes" />
    </div>

    <AppSkeleton v-if="carregando" :linhas="8" />
    <template v-else-if="concentracao">
      <section class="kpis">
        <AnalyticsKpi
          rotulo="Top 5 clientes"
          :valor="percentualBr(concentracao.top5)"
          detalhe="do faturamento do período"
        />
        <AnalyticsKpi
          rotulo="Top 10 clientes"
          :valor="percentualBr(concentracao.top10)"
          detalhe="concentração dos maiores clientes"
        />
        <AnalyticsKpi
          rotulo="Top 20 clientes"
          :valor="percentualBr(concentracao.top20)"
          detalhe="participação acumulada"
        />
        <AnalyticsKpi
          rotulo="Clientes no recorte"
          :valor="numeroBr(concentracao.clientes)"
          :detalhe="moedaBr(concentracao.faturamento)"
        />
      </section>

      <section class="grelha">
        <article class="painel">
          <h2>Maiores clientes</h2>
          <p class="ajuda">Quem mais fatura no período selecionado.</p>
          <AnalyticsGraficoBarras horizontal :itens="topClientes" />
        </article>
        <article class="painel">
          <h2>Por ramo de atividade</h2>
          <p class="ajuda">Mix de segmentos na base faturada.</p>
          <AnalyticsGraficoBarras horizontal cor="#14324f" :itens="porRamo" />
        </article>
      </section>

      <section class="grelha">
        <article class="painel">
          <h2>Por UF</h2>
          <p class="ajuda">Distribuição geográfica do faturamento.</p>
          <AnalyticsGraficoBarras horizontal cor="#14b8a6" :itens="porUf" />
        </article>
        <article class="painel">
          <h2>Por cidade</h2>
          <p class="ajuda">Praças com maior volume em R$ Nota.</p>
          <AnalyticsGraficoBarras horizontal cor="#d97706" :itens="porCidade" />
        </article>
      </section>

      <article class="painel tabela-wrap">
        <h2>Detalhe dos maiores clientes</h2>
        <p v-if="!dados?.topClientes.length" class="vazio">Nenhum cliente no período.</p>
        <table v-else>
          <thead>
            <tr>
              <th>#</th>
              <th>Cliente</th>
              <th class="num">Faturamento</th>
              <th class="num">Caixas</th>
              <th class="num">Part.</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(item, indice) in dados?.topClientes" :key="item.chave">
              <td>{{ indice + 1 }}</td>
              <td>
                <strong>{{ item.rotulo }}</strong>
                <small>{{ item.chave }}</small>
              </td>
              <td class="num">{{ moedaBr(item.faturamento) }}</td>
              <td class="num">{{ numeroBr(item.caixas) }}</td>
              <td class="num">
                {{ concentracao.faturamento ? percentualBr(item.faturamento / concentracao.faturamento) : '—' }}
              </td>
            </tr>
          </tbody>
        </table>
      </article>
    </template>
    <p v-else class="vazio painel">Não foi possível carregar o mix comercial.</p>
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
  grid-template-columns: 1fr 1fr;
  gap: 16px;
  margin-bottom: 16px;
}

h2 {
  margin: 0 0 4px;
  font-size: 16px;
  color: var(--navy);
}

.ajuda,
td small {
  color: var(--muted);
  font-size: 13px;
}

.ajuda {
  margin: 0 0 16px;
}

td strong {
  display: block;
}

@media (max-width: 980px) {
  .grelha {
    grid-template-columns: 1fr;
  }
}
</style>
