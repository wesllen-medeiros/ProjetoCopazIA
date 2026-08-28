<script setup lang="ts">
import type { EmpresaResposta } from '~/types/api'

definePageMeta({
  layout: 'processos',
  middleware: ['autenticacao'],
})

const sessao = useSessao()
const { requisitar } = useApi()
const toasts = useToasts()
const carregando = ref(true)
const aSalvar = ref(false)
const podeEditar = computed(() => sessao.temRecurso('company') && sessao.utilizador.value?.funcao === 'admin')

const formulario = reactive({
  nomeEmpresa: '',
  setor: '',
  missao: '',
  visao: '',
  valores: '',
  stackTecnologica: '',
})

function listaParaTexto(valores: string[] | null | undefined) {
  return (valores ?? []).join('\n')
}

function textoParaLista(valor: string) {
  return valor
    .split('\n')
    .map((item) => item.trim())
    .filter(Boolean)
}

onMounted(async () => {
  try {
    const empresa = await requisitar<EmpresaResposta>('/company/profile')
    formulario.nomeEmpresa = empresa.nomeEmpresa ?? ''
    formulario.setor = empresa.setor ?? ''
    formulario.missao = empresa.missao ?? ''
    formulario.visao = empresa.visao ?? ''
    formulario.valores = listaParaTexto(empresa.valores)
    formulario.stackTecnologica = listaParaTexto(empresa.stackTecnologica)
  } catch (erro) {
    toasts.erro(extrairMensagemErro(erro))
  } finally {
    carregando.value = false
  }
})

async function handleSubmit() {
  aSalvar.value = true
  try {
    await requisitar('/company', {
      method: 'PUT',
      body: {
        nomeEmpresa: formulario.nomeEmpresa,
        setor: formulario.setor,
        missao: formulario.missao,
        visao: formulario.visao,
        valores: textoParaLista(formulario.valores),
        stackTecnologica: textoParaLista(formulario.stackTecnologica),
      },
    })
    toasts.sucesso('Perfil da empresa atualizado.')
  } catch (erro) {
    toasts.erro(extrairMensagemErro(erro))
  } finally {
    aSalvar.value = false
  }
}
</script>

<template>
  <div>
    <h1 class="titulo-pagina">Empresa</h1>
    <p class="subtitulo-pagina">Contexto institucional usado pelos agentes CopazIA.</p>
    <AppSkeleton v-if="carregando" :linhas="8" />
    <form v-else class="painel grelha-form" @submit.prevent="handleSubmit">
      <label class="campo">
        <span>Nome</span>
        <input v-model="formulario.nomeEmpresa" :readonly="!podeEditar">
      </label>
      <label class="campo">
        <span>Setor</span>
        <input v-model="formulario.setor" :readonly="!podeEditar">
      </label>
      <label class="campo">
        <span>Missão</span>
        <textarea v-model="formulario.missao" :readonly="!podeEditar" />
      </label>
      <label class="campo">
        <span>Visão</span>
        <textarea v-model="formulario.visao" :readonly="!podeEditar" />
      </label>
      <label class="campo">
        <span>Valores (um por linha)</span>
        <textarea v-model="formulario.valores" :readonly="!podeEditar" />
      </label>
      <label class="campo">
        <span>Stack tecnológica (um por linha)</span>
        <textarea v-model="formulario.stackTecnologica" :readonly="!podeEditar" />
      </label>
      <AppButton v-if="podeEditar" tipo="submit" :carregando="aSalvar">Guardar</AppButton>
    </form>
  </div>
</template>
