<script setup lang="ts">
definePageMeta({
  layout: 'autenticacao',
  middleware: ['convidado'],
})

const rota = useRoute()
const { requisitar } = useApi()
const toasts = useToasts()
const senha = ref('')
const confirmacao = ref('')
const carregando = ref(false)
const token = computed(() => String(rota.query.token ?? ''))

async function handleSubmit() {
  if (senha.value !== confirmacao.value) {
    toasts.alerta('As senhas não coincidem.')
    return
  }
  carregando.value = true
  try {
    const resposta = await requisitar<{ mensagem: string }>('/auth/redefinir-senha', {
      method: 'POST',
      body: { token: token.value, senha: senha.value },
    })
    toasts.sucesso(resposta.mensagem)
    await navigateTo('/login')
  } catch (erro) {
    toasts.erro(extrairMensagemErro(erro))
  } finally {
    carregando.value = false
  }
}
</script>

<template>
  <form class="grelha-form" @submit.prevent="handleSubmit">
    <h1 class="titulo-pagina">Nova senha</h1>
    <p class="subtitulo-pagina">Defina uma senha com pelo menos 12 caracteres.</p>
    <p v-if="!token" class="vazio">Link inválido. Solicite uma nova redefinição.</p>
    <template v-else>
      <label class="campo">
        <span>Senha</span>
        <input v-model="senha" type="password" minlength="12" required autofocus>
      </label>
      <label class="campo">
        <span>Confirmar senha</span>
        <input v-model="confirmacao" type="password" minlength="12" required>
      </label>
      <AppButton tipo="submit" :carregando="carregando">Guardar senha</AppButton>
    </template>
    <NuxtLink to="/login">Voltar ao login</NuxtLink>
  </form>
</template>
