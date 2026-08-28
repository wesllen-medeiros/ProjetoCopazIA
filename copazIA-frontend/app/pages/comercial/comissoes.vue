<script setup lang="ts">
import type { ComissaoVendedoraLinha, FaturamentoCliente, GeracaoComissao, ListaFaturamento } from '~/types/api'
import { MESES_COMPETENCIA, NAV_COMERCIAL } from '~/constants/modulos'

definePageMeta({
  layout: 'processos',
  middleware: ['autenticacao'],
})

useHead({ title: 'Comissões — Comercial — CopazIA' })

const { requisitarComercial } = useApi()
const toasts = useToasts()
const { tipoPeriodo, ano, mes, queryPeriodo, corpoPeriodo } = useCompetenciaComercial('ano')

const carregando = ref(true)
const aGerar = ref(false)
const geracao = ref<GeracaoComissao | null>(null)
const historico = ref<GeracaoComissao[]>([])
const detalhe = ref<ComissaoVendedoraLinha | null>(null)
const clientes = ref<FaturamentoCliente[]>([])
const carregandoClientes = ref(false)

const anos = computed(() => {
  const atual = new Date().getFullYear()
  return [atual, atual - 1, atual - 2, atual + 1]
})

async function carregar() {
  carregando.value = true
  try {
    const [atual, lista] = await Promise.all([
      requisitarComercial<GeracaoComissao | null>('/comissoes/por-competencia', { query: queryPeriodo.value }),
      requisitarComercial<GeracaoComissao[]>('/comissoes'),
    ])
    geracao.value = atual
    historico.value = lista
  } catch (erro) {
    toasts.erro(extrairMensagemErro(erro))
  } finally {
    carregando.value = false
  }
}

watch([tipoPeriodo, ano, mes], () => {
  detalhe.value = null
  clientes.value = []
  void carregar()
})

onMounted(carregar)

async function gerar() {
  aGerar.value = true
  try {
    geracao.value = await requisitarComercial<GeracaoComissao>('/comissoes/gerar', {
      method: 'POST',
      body: corpoPeriodo.value,
    })
    toasts.sucesso(geracao.value.pendencias
      ? `Comissões geradas com ${geracao.value.pendencias} vendedora(s) sem cadastro.`
      : 'Comissões geradas.')
    await carregar()
  } catch (erro) {
    toasts.erro(extrairMensagemErro(erro))
  } finally {
    aGerar.value = false
  }
}

async function abrirDetalhe(linha: ComissaoVendedoraLinha) {
  detalhe.value = linha
  carregandoClientes.value = true
  try {
    const dados = await requisitarComercial<ListaFaturamento>('/faturamento', {
      query: { ...queryPeriodo.value, codigoVendedor: linha.codigoVendedor },
    })
    clientes.value = dados.itens
  } catch (erro) {
    toasts.erro(extrairMensagemErro(erro))
    clientes.value = []
  } finally {
    carregandoClientes.value = false
  }
}
</script>

<template>
  <ModuloPageShell titulo="Comercial" :itens="NAV_COMERCIAL">
    <div class="cabeca">
      <div>
        <h1 class="titulo-pagina">Comissões</h1>
        <p class="subtitulo-pagina">
          A comissão usa o R$ Nota dos clientes cuja <strong>data de última compra</strong> cai no período que você escolher.
        </p>
      </div>
    </div>

    <section class="painel barra">
      <label class="campo">
        <span>Período</span>
        <select v-model="tipoPeriodo">
          <option value="ano">Ano</option>
          <option value="mes">Mês</option>
        </select>
      </label>
      <label class="campo">
        <span>Ano</span>
        <select v-model.number="ano">
          <option v-for="item in anos" :key="item" :value="item">{{ item }}</option>
        </select>
      </label>
      <label v-if="tipoPeriodo === 'mes'" class="campo">
        <span>Mês</span>
        <select v-model.number="mes">
          <option v-for="item in MESES_COMPETENCIA" :key="item.valor" :value="item.valor">{{ item.rotulo }}</option>
        </select>
      </label>
      <AppButton :carregando="aGerar" @click="gerar">
        {{ geracao ? 'Regenerar comissões' : 'Gerar comissões' }}
      </AppButton>
    </section>

    <AppSkeleton v-if="carregando" :linhas="5" />
    <template v-else>
      <section v-if="geracao" class="kpis">
        <article class="kpi">
          <span>Faturamento</span>
          <strong>{{ moedaBr(geracao.totalFaturamento) }}</strong>
        </article>
        <article class="kpi">
          <span>Comissões</span>
          <strong>{{ moedaBr(geracao.totalComissao) }}</strong>
        </article>
        <article class="kpi">
          <span>Caixas</span>
          <strong>{{ numeroBr(geracao.totalCaixas, 0) }}</strong>
        </article>
        <article class="kpi">
          <span>Clientes</span>
          <strong>{{ geracao.totalClientes }}</strong>
        </article>
      </section>

      <p v-if="geracao?.pendencias" class="alerta">
        {{ geracao.pendencias }} código(s) de vendedor no faturamento ainda não estão em Configurações. A comissão desses registros fica pendente.
      </p>

      <div v-if="geracao?.linhas?.length" class="painel tabela-wrap">
        <table>
          <thead>
            <tr>
              <th>Vendedora</th>
              <th class="num">Clientes</th>
              <th class="num">Caixas</th>
              <th class="num">Faturamento</th>
              <th class="num">% Meta R$</th>
              <th class="num">%</th>
              <th class="num">Comissão</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="linha in geracao.linhas"
              :key="linha.id"
              class="clicavel"
              @click="abrirDetalhe(linha)"
            >
              <td>
                <strong>{{ linha.nomeVendedora }}</strong>
                <small>{{ linha.codigoVendedor || 'sem código' }}</small>
                <span v-if="linha.pendente" class="badge badge-off">Pendente</span>
              </td>
              <td class="num">{{ linha.clientes }}</td>
              <td class="num">{{ numeroBr(linha.caixas, 0) }}</td>
              <td class="num">{{ moedaBr(linha.faturamento) }}</td>
              <td class="num">{{ percentualBr(linha.percentualMetaReais) }}</td>
              <td class="num">{{ numeroBr(linha.percentualComissao, 2) }}%</td>
              <td class="num">{{ moedaBr(linha.valorComissao) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-else class="vazio painel">Nenhuma comissão gerada para este período. Importe o faturamento e gere as comissões pela data de última compra.</p>
    </template>

    <h2 class="secao">Gerações anteriores</h2>
    <div class="painel tabela-wrap">
      <p v-if="historico.length === 0" class="vazio">Ainda não há gerações salvas.</p>
      <table v-else>
        <thead>
          <tr>
            <th>Competência</th>
            <th class="num">Faturamento</th>
            <th class="num">Comissões</th>
            <th>Quando</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="item in historico" :key="item.id">
            <td>{{ item.rotulo }}</td>
            <td class="num">{{ moedaBr(item.totalFaturamento) }}</td>
            <td class="num">{{ moedaBr(item.totalComissao) }}</td>
            <td>{{ new Date(item.criadoEm).toLocaleString('pt-BR') }}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <AppModal :visivel="!!detalhe" :titulo="detalhe ? `Faturamento — ${detalhe.nomeVendedora}` : ''" @fechar="detalhe = null">
      <p v-if="detalhe" class="resumo-modal">
        {{ detalhe.clientes }} clientes · {{ moedaBr(detalhe.faturamento) }} · comissão {{ moedaBr(detalhe.valorComissao) }}
      </p>
      <AppSkeleton v-if="carregandoClientes" :linhas="4" />
      <div v-else class="tabela-wrap">
        <p v-if="clientes.length === 0" class="vazio">Nenhum cliente neste recorte.</p>
        <table v-else>
          <thead>
            <tr>
              <th>Cliente</th>
              <th>Última compra</th>
              <th>Cliente desde</th>
              <th class="num">Caixas</th>
              <th class="num">R$ Nota</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="cliente in clientes" :key="cliente.id">
              <td>{{ cliente.razaoSocial }}</td>
              <td>{{ dataBr(cliente.dataUltimaCompra) }}</td>
              <td>{{ dataBr(cliente.dataCadastroCliente) }}</td>
              <td class="num">{{ numeroBr(cliente.quantidade, 0) }}</td>
              <td class="num">{{ moedaBr(cliente.valorNota) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </AppModal>
  </ModuloPageShell>
</template>

<style scoped>
.cabeca {
  display: flex;
  justify-content: space-between;
  gap: 16px;
}

.barra {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: end;
  margin-bottom: 20px;
}

.alerta {
  background: #fff7ed;
  border: 1px solid #fdba74;
  color: #9a3412;
  border-radius: 10px;
  padding: 10px 14px;
  margin-bottom: 16px;
}

.clicavel {
  cursor: pointer;
}

.clicavel:hover {
  background: #f8fafc;
}

td strong {
  display: block;
}

td small {
  display: block;
  color: var(--muted);
  font-size: 12px;
}

.secao {
  margin: 28px 0 12px;
  font-size: 16px;
  color: var(--navy);
}

.resumo-modal {
  margin: 0 0 12px;
  color: var(--muted);
}
</style>
