<script setup lang="ts">
import type { MetasFaturamentoMensais, MetaVendedoraItem, MetasCompetencia, VendedoraComercial } from '~/types/api'
import { MESES_COMPETENCIA, NAV_COMERCIAL } from '~/constants/modulos'

definePageMeta({
  layout: 'processos',
  middleware: ['autenticacao'],
})

useHead({ title: 'Configurações — Comercial — CopazIA' })

const { requisitarComercial } = useApi()
const toasts = useToasts()
const { tipoPeriodo, ano, mes, queryPeriodo, corpoPeriodo } = useCompetenciaComercial('mes')

const anoMetaFaturamento = ref(new Date().getFullYear())

const carregando = ref(true)
const aSalvar = ref(false)
const aSalvarMetas = ref(false)
const aSalvarMetaFaturamento = ref(false)
const modalAberto = ref(false)
const aExcluir = ref<VendedoraComercial | null>(null)
const editandoId = ref<number | null>(null)
const vendedoras = ref<VendedoraComercial[]>([])
const metas = ref<MetaVendedoraItem[]>([])
const metasFaturamento = ref<MetasFaturamentoMensais | null>(null)

const formulario = reactive({
  codigoVendedor: '',
  nome: '',
  percentualComissao: 0,
  ativa: true,
})

const anos = computed(() => {
  const atual = new Date().getFullYear()
  return [atual, atual - 1, atual - 2, atual + 1]
})

function resetarFormulario() {
  editandoId.value = null
  formulario.codigoVendedor = ''
  formulario.nome = ''
  formulario.percentualComissao = 0
  formulario.ativa = true
}

function abrirCriacao() {
  resetarFormulario()
  modalAberto.value = true
}

function abrirEdicao(item: VendedoraComercial) {
  editandoId.value = item.id
  formulario.codigoVendedor = item.codigoVendedor
  formulario.nome = item.nome
  formulario.percentualComissao = item.percentualComissao
  formulario.ativa = item.ativa
  modalAberto.value = true
}

async function carregarVendedoras() {
  vendedoras.value = await requisitarComercial<VendedoraComercial[]>('/vendedoras')
}

async function carregarMetas() {
  const dados = await requisitarComercial<MetasCompetencia>('/metas', { query: queryPeriodo.value })
  metas.value = dados.itens
}

async function carregarMetasFaturamento() {
  metasFaturamento.value = await requisitarComercial<MetasFaturamentoMensais>('/metas-faturamento', {
    query: { ano: anoMetaFaturamento.value },
  })
}

async function carregar() {
  carregando.value = true
  try {
    await Promise.all([carregarVendedoras(), carregarMetas(), carregarMetasFaturamento()])
  } catch (erro) {
    toasts.erro(extrairMensagemErro(erro))
  } finally {
    carregando.value = false
  }
}

watch([tipoPeriodo, ano, mes], () => {
  void carregarMetas().catch((erro) => toasts.erro(extrairMensagemErro(erro)))
})

watch(anoMetaFaturamento, () => {
  void carregarMetasFaturamento().catch((erro) => toasts.erro(extrairMensagemErro(erro)))
})

onMounted(carregar)

async function handleSubmit() {
  aSalvar.value = true
  try {
    if (editandoId.value) {
      await requisitarComercial(`/vendedoras/${editandoId.value}`, {
        method: 'PATCH',
        body: { ...formulario },
      })
      toasts.sucesso('Vendedora atualizada.')
    } else {
      await requisitarComercial('/vendedoras', { method: 'POST', body: { ...formulario } })
      toasts.sucesso('Vendedora cadastrada.')
    }
    modalAberto.value = false
    await carregar()
  } catch (erro) {
    toasts.erro(extrairMensagemErro(erro))
  } finally {
    aSalvar.value = false
  }
}

async function handleExcluir() {
  if (!aExcluir.value) return
  try {
    await requisitarComercial(`/vendedoras/${aExcluir.value.id}`, { method: 'DELETE' })
    toasts.sucesso('Vendedora excluída.')
    aExcluir.value = null
    await carregar()
  } catch (erro) {
    toasts.erro(extrairMensagemErro(erro))
  }
}

async function salvarMetas() {
  aSalvarMetas.value = true
  try {
    const dados = await requisitarComercial<MetasCompetencia>('/metas', {
      method: 'PUT',
      body: {
        ...corpoPeriodo.value,
        itens: metas.value.map((item) => ({
          vendedoraId: item.vendedoraId,
          metaCaixas: Number(item.metaCaixas) || 0,
          metaReais: Number(item.metaReais) || 0,
        })),
      },
    })
    metas.value = dados.itens
    toasts.sucesso('Metas guardadas.')
  } catch (erro) {
    toasts.erro(extrairMensagemErro(erro))
  } finally {
    aSalvarMetas.value = false
  }
}

async function salvarMetasFaturamento() {
  aSalvarMetaFaturamento.value = true
  try {
    metasFaturamento.value = await requisitarComercial<MetasFaturamentoMensais>('/metas-faturamento', {
      method: 'PUT',
      body: {
        ano: anoMetaFaturamento.value,
        itens: (metasFaturamento.value?.itens ?? []).map((item) => ({
          mes: item.mes,
          metaReais: Number(item.metaReais) || 0,
        })),
      },
    })
    toasts.sucesso('Metas de faturamento guardadas.')
  } catch (erro) {
    toasts.erro(extrairMensagemErro(erro))
  } finally {
    aSalvarMetaFaturamento.value = false
  }
}
</script>

<template>
  <ModuloPageShell titulo="Comercial" :itens="NAV_COMERCIAL">
    <div class="cabeca">
      <div>
        <h1 class="titulo-pagina">Configurações</h1>
        <p class="subtitulo-pagina">Cadastre as vendedoras, o percentual de comissão e as metas da competência.</p>
      </div>
      <AppButton @click="abrirCriacao">Nova vendedora</AppButton>
    </div>

    <AppSkeleton v-if="carregando" :linhas="5" />
    <div v-else class="painel tabela-wrap">
      <p v-if="vendedoras.length === 0" class="vazio">Nenhuma vendedora cadastrada. Use o código do vendedor do ERP.</p>
      <table v-else>
        <thead>
          <tr>
            <th>Código</th>
            <th>Nome</th>
            <th class="num">% Comissão</th>
            <th>Estado</th>
            <th class="acoes-col" />
          </tr>
        </thead>
        <tbody>
          <tr v-for="item in vendedoras" :key="item.id">
            <td>{{ item.codigoVendedor }}</td>
            <td>{{ item.nome }}</td>
            <td class="num">{{ numeroBr(item.percentualComissao, 2) }}%</td>
            <td>
              <span class="badge" :class="item.ativa ? 'badge-ok' : 'badge-off'">
                {{ item.ativa ? 'Ativa' : 'Inativa' }}
              </span>
            </td>
            <td class="acoes">
              <AppButton variante="secundario" @click="abrirEdicao(item)">Editar</AppButton>
              <AppButton variante="perigo" @click="aExcluir = item">Excluir</AppButton>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="cabeca metas-cabeca">
      <div>
        <h2 class="secao">Metas de faturamento mensal</h2>
        <p class="subtitulo-pagina">Informe o valor de faturamento total de cada mês para comparar com o realizado no Analytics.</p>
      </div>
      <div class="filtros">
        <label class="campo">
          <span>Ano</span>
          <select v-model.number="anoMetaFaturamento">
            <option v-for="item in anos" :key="item" :value="item">{{ item }}</option>
          </select>
        </label>
        <AppButton :carregando="aSalvarMetaFaturamento" @click="salvarMetasFaturamento">
          Guardar metas
        </AppButton>
      </div>
    </div>

    <div class="painel meta-faturamento tabela-wrap">
      <table>
        <thead>
          <tr>
            <th>Mês</th>
            <th class="num">Meta de faturamento (R$)</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="item in metasFaturamento?.itens ?? []" :key="item.mes">
            <td>{{ item.rotulo }}</td>
            <td class="num">
              <input v-model.number="item.metaReais" type="number" min="0" step="0.01">
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="cabeca metas-cabeca">
      <div>
        <h2 class="secao">Metas por vendedora</h2>
        <p class="subtitulo-pagina">Usadas para mostrar o % atingido na geração das comissões.</p>
      </div>
      <div class="filtros">
        <label class="campo">
          <span>Período</span>
          <select v-model="tipoPeriodo">
            <option value="mes">Mês</option>
            <option value="ano">Ano</option>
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
        <AppButton :carregando="aSalvarMetas" :desabilitado="metas.length === 0" @click="salvarMetas">
          Guardar metas
        </AppButton>
      </div>
    </div>

    <div class="painel tabela-wrap">
      <p v-if="metas.length === 0" class="vazio">Cadastre vendedoras para informar as metas.</p>
      <table v-else>
        <thead>
          <tr>
            <th>Vendedora</th>
            <th class="num">Meta caixas</th>
            <th class="num">Meta R$</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="item in metas" :key="item.vendedoraId">
            <td>
              {{ item.nome }}
              <small>{{ item.codigoVendedor }}</small>
            </td>
            <td class="num">
              <input v-model.number="item.metaCaixas" type="number" min="0" step="1">
            </td>
            <td class="num">
              <input v-model.number="item.metaReais" type="number" min="0" step="0.01">
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <AppModal :visivel="modalAberto" :titulo="editandoId ? 'Editar vendedora' : 'Nova vendedora'" @fechar="modalAberto = false">
      <form class="grelha-form" @submit.prevent="handleSubmit">
        <label class="campo">
          <span>Código do vendedor (ERP)</span>
          <input v-model="formulario.codigoVendedor" required maxlength="32">
        </label>
        <label class="campo">
          <span>Nome</span>
          <input v-model="formulario.nome" required minlength="2">
        </label>
        <label class="campo">
          <span>Percentual de comissão</span>
          <input v-model.number="formulario.percentualComissao" type="number" min="0" max="100" step="0.01" required>
        </label>
        <label class="campo check">
          <input v-model="formulario.ativa" type="checkbox">
          <span>Ativa</span>
        </label>
      </form>
      <template #acoes>
        <AppButton :carregando="aSalvar" @click="handleSubmit">Guardar</AppButton>
        <AppButton variante="secundario" @click="modalAberto = false">Cancelar</AppButton>
      </template>
    </AppModal>

    <AppModal :visivel="!!aExcluir" titulo="Excluir vendedora" @fechar="aExcluir = null">
      <p>Excluir {{ aExcluir?.nome }}? As metas desta vendedora também serão removidas.</p>
      <template #acoes>
        <AppButton variante="perigo" @click="handleExcluir">Excluir</AppButton>
        <AppButton variante="secundario" @click="aExcluir = null">Cancelar</AppButton>
      </template>
    </AppModal>
  </ModuloPageShell>
</template>

<style scoped>
.cabeca {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  align-items: flex-start;
  flex-wrap: wrap;
}

.metas-cabeca {
  margin-top: 32px;
  align-items: end;
}

.secao {
  margin: 0 0 6px;
  font-size: 18px;
  color: var(--navy);
}

.filtros {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: end;
}

.check {
  flex-direction: row;
  align-items: center;
  gap: 8px;
}

td small {
  display: block;
  color: var(--muted);
  font-size: 12px;
}

.acoes-col {
  width: 1%;
  white-space: nowrap;
}

td.acoes {
  width: 1%;
  white-space: nowrap;
  flex-wrap: nowrap;
}

td input {
  width: 100%;
  max-width: 160px;
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 8px 10px;
  text-align: right;
}

.meta-faturamento {
  margin-bottom: 8px;
}
</style>
