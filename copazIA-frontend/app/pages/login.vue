<script setup lang="ts">
definePageMeta({
  layout: 'autenticacao',
  middleware: ['convidado'],
})

const sessao = useSessao()
const toasts = useToasts()

const email = ref('')
const senha = ref('')
const carregando = ref(false)

async function handleSubmit() {
  carregando.value = true
  try {
    await sessao.entrar(email.value.trim(), senha.value)
    toasts.sucesso('Sessão iniciada.')
    await navigateTo('/processes', { replace: true })
  } catch (erro) {
    toasts.erro(extrairMensagemErro(erro))
  } finally {
    carregando.value = false
  }
}
</script>

<template>
  <form class="grelha-form" @submit.prevent="handleSubmit">
    <div class="cabecalho-form">
      <h1 class="titulo-pagina">Entrar</h1>
      <p class="subtitulo-pagina">Aceda à plataforma com a sua conta.</p>
    </div>
    <label class="campo">
      <span>E-mail</span>
      <div class="campo-com-icone">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M4 6h16v12H4z" />
          <path d="m4 7 8 6 8-6" />
        </svg>
        <input v-model="email" type="email" autocomplete="username" required autofocus placeholder="voce@empresa.com">
      </div>
    </label>
    <label class="campo">
      <span>Senha</span>
      <div class="campo-com-icone">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <rect x="5" y="11" width="14" height="9" rx="2" />
          <path d="M8 11V7a4 4 0 0 1 8 0v4" />
        </svg>
        <input v-model="senha" type="password" autocomplete="current-password" required placeholder="••••••••">
      </div>
    </label>
    <AppButton tipo="submit" class="botao-entrar" :carregando="carregando">Entrar</AppButton>
    <p class="rodape-form">
      <NuxtLink to="/esqueci-senha">Esqueci a senha</NuxtLink>
    </p>
  </form>
</template>

<style scoped>
.grelha-form {
  gap: 18px;
}

.cabecalho-form {
  text-align: center;
  margin-bottom: 4px;
}

.subtitulo-pagina {
  margin-bottom: 8px;
}

.campo-com-icone {
  position: relative;
  display: flex;
  align-items: center;
}

.campo-com-icone svg {
  position: absolute;
  left: 14px;
  width: 18px;
  height: 18px;
  color: var(--muted);
  pointer-events: none;
  transition: color 0.15s ease;
}

.campo-com-icone input {
  width: 100%;
  padding: 12px 14px 12px 42px;
}

.campo-com-icone:focus-within svg {
  color: var(--teal);
}

.botao-entrar {
  width: 100%;
  padding: 12px 14px;
  font-size: 15px;
  margin-top: 4px;
}

.rodape-form {
  margin: 4px 0 0;
  text-align: center;
}

.rodape-form a {
  font-size: 14px;
  font-weight: 500;
  color: var(--muted);
}

.rodape-form a:hover {
  color: var(--teal);
}
</style>
