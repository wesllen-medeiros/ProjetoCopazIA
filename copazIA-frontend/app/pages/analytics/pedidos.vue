<script setup lang="ts">
import type { AnalyticsPedidos } from '~/types/api'
import { NAV_ANALYTICS } from '~/constants/modulos'

definePageMeta({
  layout: 'processos',
  middleware: ['autenticacao'],
})

useHead({ title: 'Pedidos — Analytics — CopazIA' })

const { requisitarComercial } = useApi()
const toasts = useToasts()
const { tipoPeriodo, ano, mes, queryPeriodo } = useCompetenciaComercial('ano')

const carregando = ref(true)
const dados = ref<AnalyticsPedidos | null>(null)

const kpis = computed(() => dados.value?.kpis)
const comparativo = computed(() => dados.value?.comparativo.rotulo)
const totalValor = computed(() => kpis.value?.valorPedido.valor ?? 0)

const seriesValor = computed(() => {
  const evolucao = dados.value?.evolucao ?? []
  if (!evolucao.length) return []
  const atual = {
    nome: dados.value?.periodo.rotulo ?? 'Período',
    cor: '#0f766e',
    pontos: evolucao.map((item) => ({ rotulo: item.rotulo, valor: item.valorPedido })),
  }
  const temAnterior = evolucao.some((item) => item.valorPedidoAnterior != null)
  if (!temAnterior) return [atual]
  return [
    atual,
    {
      nome: dados.value?.comparativo.rotulo ?? 'Período anterior',
      cor: '#94a3b8',
      pontos: evolucao.map((item) => ({ rotulo: item.rotulo, valor: item.valorPedidoAnterior ?? 0 })),
    },
  ]
})

const barrasPedidos = computed(() =>
  (dados.value?.evolucao ?? []).map((item) => ({ rotulo: item.rotulo, valor: item.pedidos })),
)
const porVendedora = computed(() =>
  (dados.value?.porVendedora ?? []).map((item) => ({ rotulo: item.rotulo, valor: item.valorPedido })),
)
const porUf = computed(() =>
  (dados.value?.porUf ?? []).map((item) => ({ rotulo: item.rotulo, valor: item.valorPedido })),
)
const porStatus = computed(() =>
  (dados.value?.porStatusFaturamento ?? []).map((item) => ({ rotulo: item.rotulo, valor: item.valorPedido })),
)
const porSituacao = computed(() =>
  (dados.value?.porSituacao ?? []).map((item) => ({ rotulo: item.rotulo, valor: item.pedidos })),
)
const topClientes = computed(() =>
  (dados.value?.topClientes ?? []).map((item) => ({ rotulo: item.rotulo, valor: item.valorPedido })),
)

const temDados = computed(() => (kpis.value?.pedidos.valor ?? 0) > 0 || totalValor.value > 0)

async function carregar() {
  carregando.value = true
  try {
    dados.value = await requisitarComercial<AnalyticsPedidos>('/analytics/pedidos', {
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
        <h1 class="titulo-pagina">Pedidos</h1>
        <p class="subtitulo-pagina">
          Carteira de pedidos emitidos, status e mix em relação a {{ comparativo || 'períodos anteriores' }}.
        </p>
      </div>
      <AnalyticsFiltroPeriodo v-model:tipo-periodo="tipoPeriodo" v-model:ano="ano" v-model:mes="mes" />
    </div>

    <AppSkeleton v-if="carregando" :linhas="8" />
    <template v-else-if="kpis">
      <section class="kpis">
        <AnalyticsKpi
          rotulo="Valor em pedidos"
          :valor="moedaBr(kpis.valorPedido.valor)"
          :variacao="kpis.valorPedido.variacao"
          :comparativo="comparativo"
        />
        <AnalyticsKpi
          rotulo="Pedidos"
          :valor="numeroBr(kpis.pedidos.valor)"
          :variacao="kpis.pedidos.variacao"
          :comparativo="comparativo"
        />
        <AnalyticsKpi
          rotulo="Ticket médio"
          :valor="moedaBr(kpis.ticketMedio.valor)"
          :variacao="kpis.ticketMedio.variacao"
          :comparativo="comparativo"
        />
        <AnalyticsKpi
          rotulo="Clientes"
          :valor="numeroBr(kpis.clientes.valor)"
          :variacao="kpis.clientes.variacao"
          :comparativo="comparativo"
        />
        <AnalyticsKpi
          rotulo="Metragem"
          :valor="numeroBr(kpis.metragem.valor)"
          :variacao="kpis.metragem.variacao"
          :comparativo="comparativo"
        />
        <AnalyticsKpi
          rotulo="R$ produtos"
          :valor="moedaBr(kpis.valorProdutos.valor)"
          :variacao="kpis.valorProdutos.variacao"
          :comparativo="comparativo"
        />
        <AnalyticsKpi
          rotulo="Aguardando faturamento"
          :valor="percentualBr(kpis.aguardandoFaturamento.valor)"
          :variacao="kpis.aguardandoFaturamento.variacao"
          :comparativo="comparativo"
        />
        <AnalyticsKpi
          rotulo="Bloqueados"
          :valor="percentualBr(kpis.bloqueados.valor)"
          :variacao="kpis.bloqueados.variacao"
          :comparativo="comparativo"
        />
      </section>

      <p v-if="!temDados" class="vazio painel">
        Importe a planilha de pedidos no Comercial para popular estes indicadores.
      </p>

      <template v-else>
        <section class="grelha grelha-evolucao">
          <article class="painel">
            <h2>Evolução do valor em pedidos</h2>
            <p class="ajuda">
              Comparação mês a mês{{ tipoPeriodo === 'ano' ? ' com o ano anterior' : ' nos últimos 12 meses' }}.
            </p>
            <AnalyticsGraficoLinha :series="seriesValor" />
          </article>
          <article class="painel">
            <h2>Pedidos emitidos</h2>
            <p class="ajuda">Quantidade de pedidos no mesmo recorte da evolução.</p>
            <AnalyticsGraficoBarras :itens="barrasPedidos" :formatar="(valor) => numeroBr(valor)" />
          </article>
        </section>

        <section class="grelha">
          <article class="painel">
            <h2>Por vendedora</h2>
            <p class="ajuda">Carteira em R$ pedido no período.</p>
            <AnalyticsGraficoBarras horizontal :itens="porVendedora" />
          </article>
          <article class="painel">
            <h2>Por UF</h2>
            <p class="ajuda">Distribuição geográfica da carteira.</p>
            <AnalyticsGraficoBarras horizontal cor="#14b8a6" :itens="porUf" />
          </article>
        </section>

        <section class="grelha">
          <article class="painel">
            <h2>Status de faturamento</h2>
            <p class="ajuda">Quanto da carteira ainda aguarda ou já faturou parcialmente.</p>
            <AnalyticsGraficoBarras horizontal cor="#d97706" :itens="porStatus" />
          </article>
          <article class="painel">
            <h2>Situação</h2>
            <p class="ajuda">Pedidos normais versus bloqueados, em quantidade.</p>
            <AnalyticsGraficoBarras horizontal cor="#14324f" :itens="porSituacao" :formatar="(valor) => numeroBr(valor)" />
          </article>
        </section>

        <section class="grelha">
          <article class="painel">
            <h2>Maiores clientes</h2>
            <p class="ajuda">Quem mais concentra valor em pedidos abertos.</p>
            <AnalyticsGraficoBarras horizontal cor="#7c3aed" :itens="topClientes" />
          </article>
          <article class="painel tabela-wrap">
            <h2>Detalhe das vendedoras</h2>
            <p v-if="!dados?.porVendedora.length" class="vazio">Nenhuma vendedora no período.</p>
            <table v-else>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Vendedora</th>
                  <th class="num">Pedidos</th>
                  <th class="num">R$ Pedido</th>
                  <th class="num">Part.</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(item, indice) in dados?.porVendedora" :key="item.chave">
                  <td>{{ indice + 1 }}</td>
                  <td>{{ item.rotulo }}</td>
                  <td class="num">{{ numeroBr(item.pedidos) }}</td>
                  <td class="num">{{ moedaBr(item.valorPedido) }}</td>
                  <td class="num">
                    {{ totalValor ? percentualBr(item.valorPedido / totalValor) : '—' }}
                  </td>
                </tr>
              </tbody>
            </table>
          </article>
        </section>

        <article class="painel tabela-wrap">
          <h2>Comparativo mensal</h2>
          <table>
            <thead>
              <tr>
                <th>Mês</th>
                <th class="num">R$ Pedido</th>
                <th v-if="tipoPeriodo === 'ano'" class="num">Ano anterior</th>
                <th class="num">Pedidos</th>
                <th class="num">Clientes</th>
                <th class="num">Metragem</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="linha in dados?.evolucao" :key="linha.competencia">
                <td>{{ linha.rotulo }}</td>
                <td class="num">{{ moedaBr(linha.valorPedido) }}</td>
                <td v-if="tipoPeriodo === 'ano'" class="num">
                  {{ linha.valorPedidoAnterior == null ? '—' : moedaBr(linha.valorPedidoAnterior) }}
                </td>
                <td class="num">{{ numeroBr(linha.pedidos) }}</td>
                <td class="num">{{ numeroBr(linha.clientes) }}</td>
                <td class="num">{{ numeroBr(linha.metragem) }}</td>
              </tr>
            </tbody>
          </table>
        </article>
      </template>
    </template>
    <p v-else class="vazio painel">Não foi possível carregar os indicadores de pedidos deste período.</p>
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

.grelha-evolucao {
  grid-template-columns: 1.3fr 1fr;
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
  .grelha,
  .grelha-evolucao {
    grid-template-columns: 1fr;
  }
}
</style>
