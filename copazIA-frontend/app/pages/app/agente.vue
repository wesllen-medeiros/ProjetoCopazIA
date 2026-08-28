<script setup lang="ts">
import type { ConfiguracaoAgente } from '~/types/api'

definePageMeta({
  layout: 'processos',
  middleware: ['autenticacao'],
})

const sessao = useSessao()
const { requisitar } = useApi()
const toasts = useToasts()
const carregando = ref(true)
const aSalvar = ref(false)
const tipo = 'default'
const podeEditar = computed(() => sessao.temRecurso('agent-config') && sessao.utilizador.value?.funcao === 'admin')

const atual = ref<ConfiguracaoAgente>({})
const versoes = ref<ConfiguracaoAgente[]>([])
const formulario = reactive({
  nome: '',
  instrucaoSistema: '',
  tonalidade: '',
  proatividade: '',
  inovacao: '',
  objetivosEstrategicos: '',
  eAtual: true,
})

function preencher(config: ConfiguracaoAgente) {
  formulario.nome = config.nome ?? ''
  formulario.instrucaoSistema = config.instrucaoSistema ?? ''
  formulario.tonalidade = config.tonalidade ?? ''
  formulario.proatividade = config.proatividade ?? ''
  formulario.inovacao = config.inovacao ?? ''
  formulario.objetivosEstrategicos = (config.objetivosEstrategicos ?? []).join('\n')
  formulario.eAtual = true
}

async function carregar() {
  carregando.value = true
  try {
    atual.value = await requisitar<ConfiguracaoAgente>(`/agent-config/${tipo}`)
    if (sessao.temRecurso('agent-config')) {
      versoes.value = await requisitar<ConfiguracaoAgente[]>(`/agent-config/${tipo}/versoes`)
    }
    preencher(atual.value)
  } catch (erro) {
    toasts.erro(extrairMensagemErro(erro))
  } finally {
    carregando.value = false
  }
}

onMounted(carregar)

async function handleSubmit() {
  aSalvar.value = true
  try {
    await requisitar('/agent-config', {
      method: 'POST',
      body: {
        tipo,
        nome: formulario.nome,
        instrucaoSistema: formulario.instrucaoSistema,
        tonalidade: formulario.tonalidade || undefined,
        proatividade: formulario.proatividade || undefined,
        inovacao: formulario.inovacao || undefined,
        objetivosEstrategicos: formulario.objetivosEstrategicos
          .split('\n')
          .map((item) => item.trim())
          .filter(Boolean),
        eAtual: formulario.eAtual,
      },
    })
    toasts.sucesso('Nova versão do agente criada.')
    await carregar()
  } catch (erro) {
    toasts.erro(extrairMensagemErro(erro))
  } finally {
    aSalvar.value = false
  }
}

async function handleAtivar(id: number) {
  try {
    await requisitar(`/agent-config/${id}/activate`, { method: 'PUT' })
    toasts.sucesso('Versão ativada.')
    await carregar()
  } catch (erro) {
    toasts.erro(extrairMensagemErro(erro))
  }
}

async function handleExcluir(id: number) {
  if (!window.confirm('Tem certeza que deseja excluir esta versão?')) return
  try {
    await requisitar(`/agent-config/${id}`, { method: 'DELETE' })
    toasts.sucesso('Versão excluída.')
    await carregar()
  } catch (erro) {
    toasts.erro(extrairMensagemErro(erro))
  }
}
</script>

<template>
  <div>
    <h1 class="titulo-pagina">Configuração do agente</h1>
    <p class="subtitulo-pagina">Instrução de sistema e histórico de versões do agente padrão.</p>
    <AppSkeleton v-if="carregando" :linhas="8" />
    <div v-else class="grelha">
      <form class="painel grelha-form" @submit.prevent="handleSubmit">
        <label class="campo">
          <span>Nome</span>
          <input v-model="formulario.nome" required :readonly="!podeEditar">
        </label>
        <label class="campo">
          <span>Instrução de sistema</span>
          <textarea v-model="formulario.instrucaoSistema" required :readonly="!podeEditar" />
        </label>
        <label class="campo">
          <span>Tonalidade</span>
          <input v-model="formulario.tonalidade" :readonly="!podeEditar">
        </label>
        <label class="campo">
          <span>Proatividade</span>
          <input v-model="formulario.proatividade" :readonly="!podeEditar">
        </label>
        <label class="campo">
          <span>Inovação</span>
          <input v-model="formulario.inovacao" :readonly="!podeEditar">
        </label>
        <label class="campo">
          <span>Objetivos estratégicos (um por linha)</span>
          <textarea v-model="formulario.objetivosEstrategicos" :readonly="!podeEditar" />
        </label>
        <label v-if="podeEditar" class="check">
          <input v-model="formulario.eAtual" type="checkbox">
          Ativar esta versão imediatamente
        </label>
        <AppButton v-if="podeEditar" tipo="submit" :carregando="aSalvar">Criar versão</AppButton>
      </form>
      <section v-if="versoes.length" class="painel">
        <h2>Versões</h2>
        <div class="tabela-wrap">
          <table>
            <thead>
              <tr>
                <th>Versão</th>
                <th>Nome</th>
                <th>Estado</th>
                <th />
              </tr>
            </thead>
            <tbody>
              <tr v-for="versao in versoes" :key="versao.id">
                <td>v{{ versao.versao }}</td>
                <td>{{ versao.nome }}</td>
                <td>
                  <span class="badge" :class="versao.eAtual ? 'badge-ok' : 'badge-info'">
                    {{ versao.eAtual ? 'Atual' : 'Arquivo' }}
                  </span>
                </td>
                <td class="acoes" v-if="podeEditar && versao.id">
                  <AppButton variante="secundario" @click="handleAtivar(versao.id!)">Ativar</AppButton>
                  <AppButton variante="perigo" @click="handleExcluir(versao.id!)">Excluir</AppButton>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.grelha {
  display: grid;
  gap: 16px;
}

.check {
  display: flex;
  gap: 8px;
  align-items: center;
  font-size: 14px;
}

h2 {
  margin: 0 0 12px;
  font-size: 16px;
}
</style>
