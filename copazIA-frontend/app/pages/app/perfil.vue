<script setup lang="ts">
import type { UsuarioResposta } from '~/types/api'

definePageMeta({
  layout: 'processos',
  middleware: ['autenticacao'],
})

const sessao = useSessao()
const { requisitar } = useApi()
const toasts = useToasts()
const carregando = ref(true)
const aSalvar = ref(false)
const aEnviarFoto = ref(false)
const perfil = ref<UsuarioResposta | null>(null)
const formulario = reactive({
  nomeUsuario: '',
  email: '',
  senha: '',
})

onMounted(async () => {
  try {
    perfil.value = await requisitar<UsuarioResposta>('/users/profile')
    formulario.nomeUsuario = perfil.value.nomeUsuario
    formulario.email = perfil.value.email
  } catch (erro) {
    toasts.erro(extrairMensagemErro(erro))
  } finally {
    carregando.value = false
  }
})

async function handleSubmit() {
  if (!perfil.value) return
  aSalvar.value = true
  try {
    const corpo: Record<string, string> = {
      nomeUsuario: formulario.nomeUsuario,
      email: formulario.email,
    }
    if (formulario.senha.trim()) corpo.senha = formulario.senha
    perfil.value = await requisitar<UsuarioResposta>(`/users/${perfil.value.id}`, {
      method: 'PUT',
      body: corpo,
    })
    formulario.senha = ''
    toasts.sucesso('Perfil atualizado.')
    await sessao.restaurar()
  } catch (erro) {
    toasts.erro(extrairMensagemErro(erro))
  } finally {
    aSalvar.value = false
  }
}

async function handleFoto(evento: Event) {
  const input = evento.target as HTMLInputElement
  const arquivo = input.files?.[0]
  if (!arquivo || !perfil.value) return
  aEnviarFoto.value = true
  try {
    const dados = new FormData()
    dados.append('foto', arquivo)
    perfil.value = await requisitar<UsuarioResposta>(`/users/${perfil.value.id}/foto`, {
      method: 'POST',
      body: dados,
    })
    toasts.sucesso('Foto atualizada.')
  } catch (erro) {
    toasts.erro(extrairMensagemErro(erro))
  } finally {
    aEnviarFoto.value = false
    input.value = ''
  }
}

async function handleRemoverFoto() {
  if (!perfil.value) return
  if (!window.confirm('Tem certeza que deseja remover a foto?')) return
  try {
    perfil.value = await requisitar<UsuarioResposta>(`/users/${perfil.value.id}/foto`, {
      method: 'DELETE',
    })
    toasts.sucesso('Foto removida.')
  } catch (erro) {
    toasts.erro(extrairMensagemErro(erro))
  }
}

function urlFoto(caminho: string | null) {
  if (!caminho) return ''
  if (caminho.startsWith('http')) return caminho
  return `/api${caminho.startsWith('/') ? '' : '/'}${caminho}`
}
</script>

<template>
  <div>
    <h1 class="titulo-pagina">Meu perfil</h1>
    <p class="subtitulo-pagina">Dados da conta autenticada.</p>
    <AppSkeleton v-if="carregando" />
    <form v-else class="painel grelha-form" @submit.prevent="handleSubmit">
      <div class="foto">
        <img v-if="perfil?.fotoUrl" :src="urlFoto(perfil.fotoUrl)" alt="Foto de perfil">
        <div v-else class="placeholder">{{ formulario.nomeUsuario.slice(0, 1) }}</div>
        <div class="acoes">
          <label class="botao-ficheiro">
            {{ aEnviarFoto ? 'A enviar…' : 'Alterar foto' }}
            <input type="file" accept="image/*" :disabled="aEnviarFoto" @change="handleFoto">
          </label>
          <AppButton v-if="perfil?.fotoUrl" variante="fantasma" @click="handleRemoverFoto">
            Remover
          </AppButton>
        </div>
      </div>
      <label class="campo">
        <span>Nome</span>
        <input v-model="formulario.nomeUsuario" required>
      </label>
      <label class="campo">
        <span>E-mail</span>
        <input v-model="formulario.email" type="email" required>
      </label>
      <label class="campo">
        <span>Nova senha (opcional, mín. 12)</span>
        <input v-model="formulario.senha" type="password" minlength="12">
      </label>
      <p class="muted">Função: {{ perfil?.funcao }} · Cargo: {{ perfil?.cargo || '—' }}</p>
      <AppButton tipo="submit" :carregando="aSalvar">Guardar</AppButton>
    </form>
  </div>
</template>

<style scoped>
.foto {
  display: flex;
  align-items: center;
  gap: 16px;
}

img,
.placeholder {
  width: 72px;
  height: 72px;
  border-radius: 50%;
  object-fit: cover;
}

.placeholder {
  display: grid;
  place-items: center;
  background: var(--navy);
  color: #fff;
  font-weight: 700;
  font-size: 24px;
}

.botao-ficheiro {
  position: relative;
  overflow: hidden;
  border: 1px solid var(--border);
  border-radius: 10px;
  padding: 8px 12px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.botao-ficheiro input {
  position: absolute;
  inset: 0;
  opacity: 0;
  cursor: pointer;
}

.muted {
  color: var(--muted);
  margin: 0;
}
</style>
