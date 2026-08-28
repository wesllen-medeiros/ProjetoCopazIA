<script setup lang="ts">
import type { AnalyticsVendedoraLinha, AnalyticsVendedores } from '~/types/api'
import { NAV_ANALYTICS } from '~/constants/modulos'

definePageMeta({
  layout: 'processos',
  middleware: ['autenticacao'],
})

useHead({ title: 'Vendedoras — Analytics — CopazIA' })

const CORES = ['#0f766e', '#14324f', '#14b8a6', '#d97706', '#7c3aed', '#0284c7']

const { requisitarComercial } = useApi()
const toasts = useToasts()
const { tipoPeriodo, ano, mes, queryPeriodo } = useCompetenciaComercial('ano')

const carregando = ref(true)
const dados = ref<AnalyticsVendedores | null>(null)

const kpis = computed(() => dados.value?.kpis)
const comparativo = computed(() => dados.value?.comparativo.rotulo)

const seriesEvolucao = computed(() => {
  if (!dados.value) return []
  return dados.value.evolucao.series
    .map((serie, indice) => ({
      nome: serie.nome,
      cor: CORES[indice % CORES.length],
      pontos: dados.value!.evolucao.meses.map((mes) => ({
        rotulo: mes.rotulo,
        valor: mes.valores[serie.codigoVendedor] ?? 0,
      })),
    }))
    .filter((serie) => serie.pontos.some((ponto) => ponto.valor > 0))
})

const participacao = computed(() =>
  (dados.value?.ranking ?? [])
    .filter((item) => item.faturamento > 0)
    .slice(0, 8)
    .map((item) => ({ rotulo: item.nome, valor: item.faturamento })),
)

const comMeta = computed(() => (dados.value?.ranking ?? []).filter((item) => item.metaReais > 0).length)
const bateramMeta = computed(
  () => (dados.value?.ranking ?? []).filter((item) => (item.percentualMetaReais ?? 0) >= 1).length,
)

const cartasPodio = computed(() =>
  (dados.value?.ranking ?? [])
    .filter((item) => item.faturamento > 0)
    .slice(0, 3)
    .map((item, indice) => ({ lugar: (indice + 1) as 1 | 2 | 3, item })),
)

function iniciais(nome: string) {
  const partes = nome.trim().split(/\s+/).filter(Boolean)
  if (!partes.length) return '?'
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase()
  return `${partes[0][0] ?? ''}${partes[partes.length - 1]?.[0] ?? ''}`.toUpperCase()
}

function rotuloLugar(lugar: 1 | 2 | 3) {
  return `${lugar}º`
}

function detalheCarta(item: AnalyticsVendedoraLinha) {
  if (item.clientes > 0) return `${numeroBr(item.clientes)} cliente${item.clientes === 1 ? '' : 's'}`
  return item.cadastrada ? 'Vendedora' : 'Sem cadastro'
}

function barraMeta(valor: number | null) {
  if (valor == null) return 0
  return Math.min(100, Math.max(4, valor * 100))
}

async function carregar() {
  carregando.value = true
  try {
    dados.value = await requisitarComercial<AnalyticsVendedores>('/analytics/vendedores', {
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
        <h1 class="titulo-pagina">Vendedoras</h1>
        <p class="subtitulo-pagina">
          Ranking, participação e metas no recorte de {{ dados?.periodo.rotulo || 'faturamento' }}.
        </p>
      </div>
      <AnalyticsFiltroPeriodo v-model:tipo-periodo="tipoPeriodo" v-model:ano="ano" v-model:mes="mes" />
    </div>

    <AppSkeleton v-if="carregando" :linhas="8" />
    <template v-else-if="kpis">
      <section class="kpis">
        <AnalyticsKpi
          icone="faturamento"
          rotulo="Faturamento da equipe"
          :valor="moedaBr(kpis.faturamento.valor)"
          :variacao="kpis.faturamento.variacao"
          :comparativo="comparativo"
        />
        <AnalyticsKpi
          icone="equipe"
          rotulo="Vendedoras com venda"
          :valor="numeroBr(kpis.vendedorasComVenda.valor)"
          :variacao="kpis.vendedorasComVenda.variacao"
          :comparativo="comparativo"
        />
        <AnalyticsKpi
          icone="media"
          rotulo="Média por vendedora"
          :valor="moedaBr(kpis.ticketMedioEquipe.valor)"
          :variacao="kpis.ticketMedioEquipe.variacao"
          :comparativo="comparativo"
        />
        <AnalyticsKpi
          icone="meta"
          rotulo="Bateram a meta em R$"
          :valor="comMeta ? `${bateramMeta} de ${comMeta}` : '—'"
          :detalhe="comMeta ? percentualBr(kpis.coberturaMeta.valor) + ' das metas cadastradas' : 'Cadastre metas em Comercial'"
        />
      </section>

      <section class="dupla">
        <section v-if="cartasPodio.length" class="podio painel">
          <header class="podio-cabeca">
            <h2>Pódio do período</h2>
            <p>As vendedoras com maior faturamento no recorte.</p>
          </header>
          <div class="podio-cartas">
            <article
              v-for="carta in cartasPodio"
              :key="carta.item.codigoVendedor"
              class="carta"
              :class="`carta-${carta.lugar}`"
            >
              <div class="avatar-wrap">
                <div class="avatar" aria-hidden="true">{{ iniciais(carta.item.nome) }}</div>
                <span class="lugar">{{ rotuloLugar(carta.lugar) }}</span>
              </div>
              <strong class="nome">{{ carta.item.nome }}</strong>
              <span class="cargo">{{ detalheCarta(carta.item) }}</span>
              <p class="valor">{{ moedaCompacta(carta.item.faturamento) }}</p>
              <span class="premio">{{ percentualBr(carta.item.participacao) }}</span>
            </article>
          </div>
        </section>

        <article class="painel participacao">
          <h2>Participação no faturamento</h2>
          <p class="ajuda">Quem mais concentra as vendas no recorte.</p>
          <AnalyticsGraficoBarras horizontal :itens="participacao" />
        </article>
      </section>

      <article class="painel evolucao">
        <h2>Evolução das principais vendedoras</h2>
        <p class="ajuda">Faturamento mês a mês das seis maiores. Passe o mouse sobre o mês para comparar.</p>
        <AnalyticsGraficoLinha :series="seriesEvolucao" :altura="300" />
      </article>

      <article class="painel tabela-wrap">
        <h2>Ranking</h2>
        <p v-if="!dados?.ranking.length" class="vazio">Nenhuma vendedora com faturamento neste período.</p>
        <table v-else>
          <thead>
            <tr>
              <th>#</th>
              <th>Vendedora</th>
              <th class="num">Faturamento</th>
              <th class="num">Var.</th>
              <th class="num">Caixas</th>
              <th class="num">Clientes</th>
              <th class="num">Part.</th>
              <th>Meta R$</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(linha, indice) in dados?.ranking" :key="linha.codigoVendedor">
              <td>{{ indice + 1 }}</td>
              <td>
                <strong>{{ linha.nome }}</strong>
                <small>{{ linha.codigoVendedor || 'sem código' }}{{ linha.cadastrada ? '' : ' · sem cadastro' }}</small>
              </td>
              <td class="num">{{ moedaBr(linha.faturamento) }}</td>
              <td class="num" :class="{ alta: (linha.variacaoFaturamento ?? 0) > 0, baixa: (linha.variacaoFaturamento ?? 0) < 0 }">
                {{ variacaoBr(linha.variacaoFaturamento) }}
              </td>
              <td class="num">{{ numeroBr(linha.caixas) }}</td>
              <td class="num">{{ numeroBr(linha.clientes) }}</td>
              <td class="num">{{ percentualBr(linha.participacao) }}</td>
              <td>
                <div v-if="linha.metaReais > 0" class="meta">
                  <div class="trilha">
                    <div
                      class="preenchimento"
                      :class="{ ok: (linha.percentualMetaReais ?? 0) >= 1 }"
                      :style="{ width: `${barraMeta(linha.percentualMetaReais)}%` }"
                    />
                  </div>
                  <small>{{ percentualBr(linha.percentualMetaReais) }} de {{ moedaCompacta(linha.metaReais) }}</small>
                </div>
                <span v-else class="muted">Sem meta</span>
              </td>
            </tr>
          </tbody>
        </table>
      </article>
    </template>
    <p v-else class="vazio painel">Não foi possível carregar o ranking das vendedoras.</p>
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

.dupla {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
  margin-bottom: 16px;
  align-items: stretch;
}

.podio,
.participacao {
  display: flex;
  flex-direction: column;
  min-width: 0;
  margin: 0;
}

.podio-cabeca {
  margin-bottom: 12px;
}

.podio-cabeca p {
  margin: 0;
  color: var(--muted);
  font-size: 13px;
}

.podio-cartas {
  display: flex;
  flex-direction: row;
  align-items: flex-end;
  justify-content: center;
  gap: 8px;
  flex: 1;
}

.carta {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  flex: 1;
  min-width: 0;
  padding: 12px 8px 10px;
  border-radius: 12px;
  background: #f8fafc;
  border: 1px solid var(--border);
}

.carta-1 {
  order: 2;
  padding: 16px 8px 12px;
  background: linear-gradient(180deg, #fffbeb 0%, #f8fafc 55%);
  border-color: #e8c547;
  box-shadow: 0 6px 16px rgba(232, 197, 71, 0.16);
}

.carta-2 {
  order: 1;
}

.carta-3 {
  order: 3;
}

.avatar-wrap {
  position: relative;
  margin-bottom: 8px;
}

.avatar {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background: #e2e8f0;
  color: var(--navy-soft);
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.02em;
  border: 2px solid #cbd5e1;
}

.carta-1 .avatar {
  width: 52px;
  height: 52px;
  font-size: 15px;
  background: #fef3c7;
  color: #a16207;
  border-color: #e8c547;
  box-shadow: 0 0 0 3px rgba(232, 197, 71, 0.16);
}

.carta-2 .avatar {
  border-color: #94a3b8;
  color: #475569;
}

.carta-3 .avatar {
  border-color: #c9844a;
  color: #9a3412;
  background: #ffedd5;
}

.lugar {
  position: absolute;
  top: -3px;
  right: -3px;
  min-width: 20px;
  height: 16px;
  padding: 0 4px;
  display: grid;
  place-items: center;
  border-radius: 5px;
  background: #94a3b8;
  color: #fff;
  font-size: 9px;
  font-weight: 800;
  line-height: 1;
}

.carta-1 .lugar {
  background: #e8c547;
  color: #713f12;
}

.carta-3 .lugar {
  background: #c9844a;
  color: #fff;
}

.nome {
  display: block;
  max-width: 100%;
  font-size: 12px;
  font-weight: 700;
  color: var(--navy);
  line-height: 1.25;
  overflow-wrap: anywhere;
}

.cargo {
  margin-top: 2px;
  color: var(--muted);
  font-size: 11px;
}

.valor {
  margin: 8px 0 6px;
  max-width: 100%;
  font-size: 13px;
  font-weight: 800;
  letter-spacing: -0.03em;
  color: var(--navy);
  font-variant-numeric: tabular-nums;
  overflow-wrap: anywhere;
}

.carta-1 .valor {
  color: #b45309;
  font-size: 15px;
}

.premio {
  display: inline-flex;
  align-items: center;
  padding: 3px 7px;
  border-radius: 999px;
  background: #ecfdf5;
  color: var(--success);
  font-size: 10px;
  font-weight: 600;
}

.ajuda,
.muted,
td small {
  color: var(--muted);
  font-size: 13px;
}

.evolucao {
  margin-bottom: 16px;
}

@media (max-width: 980px) {
  .dupla {
    grid-template-columns: 1fr;
  }
}

.dupla:not(:has(.podio)) {
  grid-template-columns: 1fr;
}

h2 {
  margin: 0 0 4px;
  font-size: 16px;
  color: var(--navy);
}

.ajuda {
  margin: 0 0 16px;
}

td strong {
  display: block;
}

.alta {
  color: var(--success);
  font-weight: 600;
}

.baixa {
  color: var(--error);
  font-weight: 600;
}

.meta {
  min-width: 140px;
}

.trilha {
  height: 8px;
  background: #f1f5f9;
  border-radius: 99px;
  overflow: hidden;
  margin-bottom: 4px;
}

.preenchimento {
  height: 100%;
  background: var(--teal);
  border-radius: inherit;
}

.preenchimento.ok {
  background: var(--success);
}

</style>
