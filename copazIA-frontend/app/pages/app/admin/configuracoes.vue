<script setup lang="ts">
import type { ConfiguracaoPlataforma } from '~/types/api'

definePageMeta({
  layout: 'processos',
  middleware: ['autenticacao'],
})

const { requisitar } = useApi()
const toasts = useToasts()
const carregando = ref(true)
const aSalvar = ref(false)
const aTestar = ref(false)
const emailTeste = ref('')
const formulario = reactive({
  smtpHost: '',
  smtpPorta: 587,
  smtpSeguro: true,
  smtpUsuario: '',
  smtpSenha: '',
  emailRemetente: '',
  nomeRemetente: '',
  urlBaseFrontend: '',
  validadeMinutos: 60,
  assuntoEmail: '',
  corpoHtmlEmail: '',
  recuperacaoAtiva: false,
  senhaConfigurada: false,
})

onMounted(async () => {
  try {
    const config = await requisitar<ConfiguracaoPlataforma>('/configuracoes-plataforma')
    Object.assign(formulario, {
      smtpHost: config.smtpHost,
      smtpPorta: config.smtpPorta,
      smtpSeguro: config.smtpSeguro,
      smtpUsuario: config.smtpUsuario,
      emailRemetente: config.emailRemetente,
      nomeRemetente: config.nomeRemetente,
      urlBaseFrontend: config.urlBaseFrontend,
      validadeMinutos: config.validadeMinutos,
      assuntoEmail: config.assuntoEmail,
      corpoHtmlEmail: config.corpoHtmlEmail,
      recuperacaoAtiva: config.recuperacaoAtiva,
      senhaConfigurada: config.senhaConfigurada,
      smtpSenha: '',
    })
  } catch (erro) {
    toasts.erro(extrairMensagemErro(erro))
  } finally {
    carregando.value = false
  }
})

async function handleSubmit() {
  aSalvar.value = true
  try {
    const corpo: Record<string, unknown> = { ...formulario }
    delete corpo.senhaConfigurada
    if (!formulario.smtpSenha.trim()) delete corpo.smtpSenha
    const atualizado = await requisitar<ConfiguracaoPlataforma>('/configuracoes-plataforma', {
      method: 'PUT',
      body: corpo,
    })
    formulario.senhaConfigurada = atualizado.senhaConfigurada
    formulario.smtpSenha = ''
    toasts.sucesso('Configurações guardadas.')
  } catch (erro) {
    toasts.erro(extrairMensagemErro(erro))
  } finally {
    aSalvar.value = false
  }
}

async function handleTeste() {
  aTestar.value = true
  try {
    const resposta = await requisitar<{ mensagem: string }>('/configuracoes-plataforma/testar-email', {
      method: 'POST',
      body: { email: emailTeste.value || undefined },
    })
    toasts.sucesso(resposta.mensagem)
  } catch (erro) {
    toasts.erro(extrairMensagemErro(erro))
  } finally {
    aTestar.value = false
  }
}
</script>

<template>
  <div>
    <h1 class="titulo-pagina">Configurações da plataforma</h1>
    <p class="subtitulo-pagina">SMTP e e-mail de redefinição de senha.</p>
    <AppSkeleton v-if="carregando" :linhas="10" />
    <form v-else class="painel grelha-form" @submit.prevent="handleSubmit">
      <label class="check">
        <input v-model="formulario.recuperacaoAtiva" type="checkbox">
        Recuperação de senha ativa
      </label>
      <label class="campo">
        <span>SMTP host</span>
        <input v-model="formulario.smtpHost">
      </label>
      <label class="campo">
        <span>Porta</span>
        <input v-model.number="formulario.smtpPorta" type="number" min="1" max="65535">
      </label>
      <label class="check">
        <input v-model="formulario.smtpSeguro" type="checkbox">
        Conexão segura (TLS)
      </label>
      <label class="campo">
        <span>Utilizador SMTP</span>
        <input v-model="formulario.smtpUsuario">
      </label>
      <label class="campo">
        <span>Senha SMTP {{ formulario.senhaConfigurada ? '(já configurada — deixe em branco para manter)' : '' }}</span>
        <input v-model="formulario.smtpSenha" type="password">
      </label>
      <label class="campo">
        <span>E-mail remetente</span>
        <input v-model="formulario.emailRemetente" type="email">
      </label>
      <label class="campo">
        <span>Nome remetente</span>
        <input v-model="formulario.nomeRemetente">
      </label>
      <label class="campo">
        <span>URL base do frontend</span>
        <input v-model="formulario.urlBaseFrontend" placeholder="http://localhost:3000">
      </label>
      <label class="campo">
        <span>Validade do link (minutos)</span>
        <input v-model.number="formulario.validadeMinutos" type="number" min="5" max="1440">
      </label>
      <label class="campo">
        <span>Assunto do e-mail</span>
        <input v-model="formulario.assuntoEmail">
      </label>
      <label class="campo">
        <span>Corpo HTML</span>
        <textarea v-model="formulario.corpoHtmlEmail" class="html" />
      </label>
      <AppButton tipo="submit" :carregando="aSalvar">Guardar</AppButton>
    </form>

    <section class="painel teste">
      <h2>E-mail de teste</h2>
      <div class="acoes">
        <label class="campo cresce">
          <span>Destino (opcional)</span>
          <input v-model="emailTeste" type="email" placeholder="Usa o e-mail da sessão se vazio">
        </label>
        <AppButton :carregando="aTestar" @click="handleTeste">Enviar teste</AppButton>
      </div>
    </section>
  </div>
</template>

<style scoped>
.check {
  display: flex;
  gap: 8px;
  align-items: center;
}

.html {
  min-height: 220px;
  font-family: ui-monospace, Consolas, monospace;
  font-size: 13px;
}

.teste {
  margin-top: 16px;
}

h2 {
  margin: 0 0 12px;
  font-size: 16px;
}

.cresce {
  flex: 1;
}

.acoes {
  align-items: flex-end;
}
</style>
