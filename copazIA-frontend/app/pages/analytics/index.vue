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

/** Só meses com movimento no período atual — esconde futuros e vazios. */
const evolucaoComDados = computed(() =>
  (dados.value?.evolucao ?? []).filter(
    (item) => item.faturamento > 0 || item.caixas > 0 || item.clientes > 0 || item.peso > 0,
  ),
)

const temMeta = computed(() =>
  (dados.value?.evolucao ?? []).some((item) => item.metaReais > 0),
)

const seriesFaturamento = computed(() => {
  const evolucao = evolucaoComDados.value
  if (!evolucao.length) return []
  const atual = {
    nome: dados.value?.periodo.rotulo ?? 'Período',
    cor: '#0f766e',
    pontos: evolucao.map((item) => ({ rotulo: item.rotulo, valor: item.faturamento })),
  }
  const series = [atual]
  if (evolucao.some((item) => item.metaReais > 0)) {
    series.push({
      nome: 'Meta',
      cor: '#f59e0b',
      pontos: evolucao.map((item) => ({ rotulo: item.rotulo, valor: item.metaReais })),
    })
  }
  const temAnterior = evolucao.some((item) => item.faturamentoAnterior != null)
  if (temAnterior) {
    series.push({
      nome: dados.value?.comparativo.rotulo ?? 'Período anterior',
      cor: '#94a3b8',
      pontos: evolucao.map((item) => ({ rotulo: item.rotulo, valor: item.faturamentoAnterior ?? 0 })),
    })
  }
  return series
})

const barrasCaixas = computed(() =>
  evolucaoComDados.value.map((item) => ({ rotulo: item.rotulo, valor: item.caixas })),
)

const crescimentoMensal = computed(() => {
  const linhas = evolucaoComDados.value.map((item) => {
    const anterior = item.faturamentoAnterior
    let variacao: number | null = null
    if (anterior == null) variacao = null
    else if (anterior === 0) variacao = item.faturamento === 0 ? 0 : null
    else variacao = (item.faturamento - anterior) / anterior
    return { ...item, variacao }
  })
  const maxAbs = Math.max(0.01, ...linhas.map((item) => Math.abs(item.variacao ?? 0)))
  return linhas.map((item) => ({
    ...item,
    barra: item.variacao == null ? 0 : Math.round((Math.abs(item.variacao) / maxAbs) * 100),
  }))
})

const resumoCrescimento = computed(() => {
  const comVar = crescimentoMensal.value.filter((item): item is typeof item & { variacao: number } => item.variacao != null)
  if (!comVar.length) return null
  const media = comVar.reduce((acc, item) => acc + item.variacao, 0) / comVar.length
  const melhor = comVar.reduce((acc, item) => (item.variacao > acc.variacao ? item : acc))
  const pior = comVar.reduce((acc, item) => (item.variacao < acc.variacao ? item : acc))
  return { media, melhor, pior }
})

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

function classeVariacao(valor: number | null | undefined) {
  if (valor == null || valor === 0) return ''
  return valor > 0 ? 'alta' : 'baixa'
}

function classeMeta(valor: number | null | undefined) {
  if (valor == null) return ''
  if (valor >= 1) return 'alta'
  if (valor >= 0.8) return ''
  return 'baixa'
}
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
          icone="faturamento"
          :valor="moedaBr(kpis.faturamento.valor)"
          :variacao="kpis.faturamento.variacao"
          :comparativo="comparativo"
        />
        <AnalyticsKpi
          rotulo="Caixas"
          icone="caixas"
          :valor="numeroBr(kpis.caixas.valor)"
          :variacao="kpis.caixas.variacao"
          :comparativo="comparativo"
        />
        <AnalyticsKpi
          rotulo="Ticket médio"
          icone="ticket"
          :valor="moedaBr(kpis.ticketMedio.valor)"
          :variacao="kpis.ticketMedio.variacao"
          :comparativo="comparativo"
        />
        <AnalyticsKpi
          rotulo="Clientes ativos"
          icone="clientes"
          :valor="numeroBr(kpis.clientes.valor)"
          :variacao="kpis.clientes.variacao"
          :comparativo="comparativo"
        />
        <AnalyticsKpi
          rotulo="Clientes novos"
          icone="meta"
          :valor="numeroBr(kpis.novos.valor)"
          :variacao="kpis.novos.variacao"
          :comparativo="comparativo"
        />
        <AnalyticsKpi
          v-if="temMeta && kpis.metaFaturamento.percentual != null"
          rotulo="% da meta"
          icone="meta"
          :valor="percentualBr(kpis.metaFaturamento.percentual)"
          :detalhe="`Meta ${moedaBr(kpis.metaFaturamento.valor)}`"
        />
        <AnalyticsKpi
          rotulo="Caixas por cliente"
          icone="pedidos"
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
          <p class="ajuda">Comparação mês a mês{{ tipoPeriodo === 'ano' ? ' com o ano anterior' : ' nos últimos 12 meses' }}.{{ temMeta ? ' A linha laranja é a meta cadastrada.' : '' }}</p>
          <AnalyticsGraficoLinha :series="seriesFaturamento" />
        </article>
        <article class="painel">
          <h2>Caixas vendidas</h2>
          <p class="ajuda">Volume físico no mesmo recorte da evolução.</p>
          <AnalyticsGraficoBarras :itens="barrasCaixas" :formatar="(valor) => numeroBr(valor)" />
        </article>
      </section>

      <section v-if="temDados" class="grelha-comparativo">
        <article class="painel tabela-wrap tabela-compacta">
          <h2>Comparativo mensal</h2>
          <p class="ajuda">Meses com faturamento no período. Futuros e vazios ficam de fora.</p>
          <p v-if="!evolucaoComDados.length" class="vazio">Nenhum mês com movimento neste recorte.</p>
          <table v-else>
            <thead>
              <tr>
                <th>Mês</th>
                <th class="num">Faturamento</th>
                <th v-if="temMeta" class="num">Meta</th>
                <th v-if="temMeta" class="num">% da meta</th>
                <th v-if="tipoPeriodo === 'ano'" class="num">Ano anterior</th>
                <th class="num">Caixas</th>
                <th class="num">Clientes</th>
                <th class="num">Peso (kg)</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="linha in evolucaoComDados" :key="linha.competencia">
                <td>{{ linha.rotulo }}</td>
                <td class="num">{{ moedaBr(linha.faturamento) }}</td>
                <td v-if="temMeta" class="num">
                  {{ linha.metaReais > 0 ? moedaBr(linha.metaReais) : '—' }}
                </td>
                <td v-if="temMeta" class="num" :class="classeMeta(linha.percentualMeta)">
                  {{ linha.percentualMeta == null ? '—' : percentualBr(linha.percentualMeta) }}
                </td>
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

        <article class="painel crescimento">
          <h2>Crescimento vs ano anterior</h2>
          <p class="ajuda">Faturamento de cada mês contra o mesmo mês do ano anterior.</p>

          <div v-if="resumoCrescimento" class="resumo-crescimento">
            <div class="kpi-mini">
              <span>Média</span>
              <strong :class="classeVariacao(resumoCrescimento.media)">{{ variacaoBr(resumoCrescimento.media) }}</strong>
            </div>
            <div class="kpi-mini">
              <span>Melhor</span>
              <strong class="alta">{{ mesCurto(resumoCrescimento.melhor.rotulo) }} {{ variacaoBr(resumoCrescimento.melhor.variacao) }}</strong>
            </div>
            <div class="kpi-mini">
              <span>Mais fraco</span>
              <strong :class="classeVariacao(resumoCrescimento.pior.variacao)">{{ mesCurto(resumoCrescimento.pior.rotulo) }} {{ variacaoBr(resumoCrescimento.pior.variacao) }}</strong>
            </div>
          </div>

          <ul v-if="crescimentoMensal.length" class="lista-crescimento">
            <li v-for="linha in crescimentoMensal" :key="linha.competencia">
              <span class="mes">{{ mesCurto(linha.rotulo) }}</span>
              <div class="trilha" aria-hidden="true">
                <div
                  class="preenchimento"
                  :class="classeVariacao(linha.variacao)"
                  :style="{ width: `${linha.barra}%` }"
                />
              </div>
              <span class="pct" :class="classeVariacao(linha.variacao)">
                {{ linha.variacao == null ? (linha.faturamento > 0 ? 'Novo' : '—') : variacaoBr(linha.variacao) }}
              </span>
            </li>
          </ul>
          <p v-else class="vazio">Sem meses para comparar.</p>
        </article>
      </section>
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
  margin-bottom: 20px;
}

.cabeca .subtitulo-pagina {
  margin-bottom: 0;
}

.grelha {
  display: grid;
  grid-template-columns: 1.3fr 1fr;
  gap: 20px;
  margin-bottom: 20px;
}

h2 {
  margin: 0 0 4px;
  font-size: 16px;
  font-weight: 700;
  color: var(--navy);
}

.ajuda {
  margin: 0 0 18px;
  color: var(--muted);
  font-size: 13px;
}

.tabela-wrap {
  margin-top: 0;
}

.grelha-comparativo {
  display: grid;
  grid-template-columns: 1.15fr 0.85fr;
  gap: 20px;
  align-items: stretch;
}

.grelha-comparativo .painel {
  display: flex;
  flex-direction: column;
}

.tabela-compacta :deep(th),
.tabela-compacta :deep(td) {
  padding: 8px 8px;
  font-size: 13px;
}

.crescimento {
  min-width: 0;
}

.resumo-crescimento {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
  margin-bottom: 18px;
}

.kpi-mini {
  background: #f8fafc;
  border: 1px solid var(--border);
  border-radius: 10px;
  padding: 10px 10px 8px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.kpi-mini span {
  color: var(--muted);
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.kpi-mini strong {
  font-size: 13px;
  color: var(--navy);
  line-height: 1.25;
  overflow-wrap: anywhere;
}

.kpi-mini strong.alta {
  color: var(--success);
}

.kpi-mini strong.baixa {
  color: var(--error);
}

.lista-crescimento {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex: 1;
  flex-direction: column;
  justify-content: space-between;
  gap: 10px;
}

.lista-crescimento li {
  display: grid;
  grid-template-columns: 42px 1fr 72px;
  gap: 10px;
  align-items: center;
}

.lista-crescimento .mes {
  font-size: 13px;
  font-weight: 600;
  color: var(--navy);
}

.trilha {
  height: 8px;
  background: #f1f5f9;
  border-radius: 999px;
  overflow: hidden;
}

.preenchimento {
  height: 100%;
  border-radius: 999px;
  background: var(--muted);
}

.preenchimento.alta {
  background: var(--success);
}

.preenchimento.baixa {
  background: var(--error);
}

.pct {
  font-size: 13px;
  font-weight: 700;
  text-align: right;
  font-variant-numeric: tabular-nums;
  color: var(--muted);
}

.alta {
  color: var(--success);
}

.baixa {
  color: var(--error);
}

@media (max-width: 980px) {
  .grelha,
  .grelha-comparativo {
    grid-template-columns: 1fr;
  }

  .resumo-crescimento {
    grid-template-columns: 1fr;
  }
}
</style>
