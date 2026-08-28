<script setup lang="ts">
definePageMeta({
  layout: 'autenticacao',
  middleware: ['convidado'],
})

const { requisitar } = useApi()
const toasts = useToasts()
const email = ref('')
const carregando = ref(false)
const recuperacaoAtiva = ref(false)
const aVerificar = ref(true)

onMounted(async () => {
  try {
    const resposta = await requisitar<{ ativo: boolean }>('/auth/recuperacao-disponivel')
    recuperacaoAtiva.value = resposta.ativo
  } catch {
    recuperacaoAtiva.value = false
  } finally {
    aVerificar.value = false
  }
})

async function handleSubmit() {
  carregando.value = true
  try {
    const resposta = await requisitar<{ mensagem: string }>('/auth/esqueci-senha', {
      method: 'POST',
      body: { email: email.value.trim() },
    })
    toasts.sucesso(resposta.mensagem)
  } catch (erro) {
    toasts.erro(extrairMensagemErro(erro))
  } finally {
    carregando.value = false
  }
}
</script>

<template>
  <div>
    <AppSkeleton v-if="aVerificar" />
    <form v-else class="grelha-form" @submit.prevent="handleSubmit">
      <h1 class="titulo-pagina">Recuperar senha</h1>
      <p class="subtitulo-pagina">
        {{
          recuperacaoAtiva
            ? 'Informe o e-mail da conta. Se estiver cadastrado, enviaremos um link.'
            : 'A recuperação de senha não está disponível neste momento. Contacte um administrador.'
        }}
      </p>
      <label class="campo">
        <span>E-mail</span>
        <input v-model="email" type="email" required autofocus :disabled="!recuperacaoAtiva">
      </label>
      <AppButton tipo="submit" :carregando="carregando" :desabilitado="!recuperacaoAtiva">
        Enviar link
      </AppButton>
      <NuxtLink to="/login">Voltar ao login</NuxtLink>
    </form>
  </div>
</template>
