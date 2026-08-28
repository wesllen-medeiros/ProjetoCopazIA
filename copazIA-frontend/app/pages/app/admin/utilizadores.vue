<script setup lang="ts">
import type { PerfilResposta, UsuarioResposta } from '~/types/api'

definePageMeta({
  layout: 'processos',
  middleware: ['autenticacao'],
})

const { requisitar } = useApi()
const toasts = useToasts()
const carregando = ref(true)
const aSalvar = ref(false)
const utilizadores = ref<UsuarioResposta[]>([])
const perfis = ref<PerfilResposta[]>([])
const modalAberto = ref(false)
const aExcluir = ref<UsuarioResposta | null>(null)
const editandoId = ref<number | null>(null)

const formulario = reactive({
  nomeUsuario: '',
  email: '',
  senha: '',
  funcao: 'user' as 'user' | 'admin',
  cargo: '',
  descricaoCargo: '',
  perfilId: '' as string | number | '',
  estaAtivo: true,
})

function nomePerfil(id: number | null) {
  return perfis.value.find((item) => item.id === id)?.nome ?? '—'
}

function resetarFormulario() {
  editandoId.value = null
  formulario.nomeUsuario = ''
  formulario.email = ''
  formulario.senha = ''
  formulario.funcao = 'user'
  formulario.cargo = ''
  formulario.descricaoCargo = ''
  formulario.perfilId = ''
  formulario.estaAtivo = true
}

function abrirCriacao() {
  resetarFormulario()
  modalAberto.value = true
}

function abrirEdicao(usuario: UsuarioResposta) {
  editandoId.value = usuario.id
  formulario.nomeUsuario = usuario.nomeUsuario
  formulario.email = usuario.email
  formulario.senha = ''
  formulario.funcao = usuario.funcao === 'admin' ? 'admin' : 'user'
  formulario.cargo = usuario.cargo ?? ''
  formulario.descricaoCargo = usuario.descricaoCargo ?? ''
  formulario.perfilId = usuario.perfilId ?? ''
  formulario.estaAtivo = usuario.estaAtivo
  modalAberto.value = true
}

async function carregar() {
  carregando.value = true
  try {
    ;[utilizadores.value, perfis.value] = await Promise.all([
      requisitar<UsuarioResposta[]>('/users'),
      requisitar<PerfilResposta[]>('/perfis'),
    ])
  } catch (erro) {
    toasts.erro(extrairMensagemErro(erro))
  } finally {
    carregando.value = false
  }
}

onMounted(carregar)

function corpoFormulario() {
  const corpo: Record<string, unknown> = {
    nomeUsuario: formulario.nomeUsuario,
    email: formulario.email,
    funcao: formulario.funcao,
    cargo: formulario.cargo,
    descricaoCargo: formulario.descricaoCargo,
    perfilId: formulario.perfilId === '' ? null : Number(formulario.perfilId),
    estaAtivo: formulario.estaAtivo,
  }
  if (formulario.senha.trim()) corpo.senha = formulario.senha
  return corpo
}

async function handleSubmit() {
  aSalvar.value = true
  try {
    if (editandoId.value) {
      await requisitar(`/users/${editandoId.value}`, { method: 'PUT', body: corpoFormulario() })
      toasts.sucesso('Utilizador atualizado.')
    } else {
      if (!formulario.senha.trim()) {
        toasts.alerta('A senha é obrigatória na criação.')
        return
      }
      await requisitar('/users', { method: 'POST', body: corpoFormulario() })
      toasts.sucesso('Utilizador criado.')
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
    await requisitar(`/users/${aExcluir.value.id}`, { method: 'DELETE' })
    toasts.sucesso('Utilizador excluído.')
    aExcluir.value = null
    await carregar()
  } catch (erro) {
    toasts.erro(extrairMensagemErro(erro))
  }
}
</script>

<template>
  <div>
    <div class="cabeca">
      <div>
        <h1 class="titulo-pagina">Utilizadores</h1>
        <p class="subtitulo-pagina">Contas da plataforma e respetivos perfis.</p>
      </div>
      <AppButton @click="abrirCriacao">Novo utilizador</AppButton>
    </div>
    <AppSkeleton v-if="carregando" :linhas="6" />
    <div v-else class="painel tabela-wrap">
      <p v-if="utilizadores.length === 0" class="vazio">Ainda não há utilizadores para mostrar.</p>
      <table v-else>
        <thead>
          <tr>
            <th>Nome</th>
            <th>E-mail</th>
            <th>Função</th>
            <th>Perfil</th>
            <th>Estado</th>
            <th />
          </tr>
        </thead>
        <tbody>
          <tr v-for="usuario in utilizadores" :key="usuario.id">
            <td>{{ usuario.nomeUsuario }}</td>
            <td>{{ usuario.email }}</td>
            <td>{{ usuario.funcao }}</td>
            <td>{{ nomePerfil(usuario.perfilId) }}</td>
            <td>
              <span class="badge" :class="usuario.estaAtivo ? 'badge-ok' : 'badge-off'">
                {{ usuario.estaAtivo ? 'Ativo' : 'Inativo' }}
              </span>
            </td>
            <td class="acoes">
              <AppButton variante="secundario" @click="abrirEdicao(usuario)">Editar</AppButton>
              <AppButton variante="perigo" @click="aExcluir = usuario">Excluir</AppButton>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <AppModal :visivel="modalAberto" :titulo="editandoId ? 'Editar utilizador' : 'Novo utilizador'" @fechar="modalAberto = false">
      <form class="grelha-form" @submit.prevent="handleSubmit">
        <label class="campo">
          <span>Nome</span>
          <input v-model="formulario.nomeUsuario" required autofocus>
        </label>
        <label class="campo">
          <span>E-mail</span>
          <input v-model="formulario.email" type="email" required>
        </label>
        <label class="campo">
          <span>{{ editandoId ? 'Nova senha (opcional)' : 'Senha' }}</span>
          <input v-model="formulario.senha" type="password" :required="!editandoId" minlength="12">
        </label>
        <label class="campo">
          <span>Função</span>
          <select v-model="formulario.funcao">
            <option value="user">user</option>
            <option value="admin">admin</option>
          </select>
        </label>
        <label class="campo">
          <span>Perfil de acesso</span>
          <select v-model="formulario.perfilId">
            <option value="">Sem perfil</option>
            <option v-for="perfil in perfis" :key="perfil.id" :value="perfil.id">{{ perfil.nome }}</option>
          </select>
        </label>
        <label class="campo">
          <span>Cargo</span>
          <input v-model="formulario.cargo">
        </label>
        <label class="campo">
          <span>Descrição do cargo</span>
          <textarea v-model="formulario.descricaoCargo" />
        </label>
        <label class="check">
          <input v-model="formulario.estaAtivo" type="checkbox">
          Conta ativa
        </label>
        <div class="acoes">
          <AppButton tipo="submit" :carregando="aSalvar">Guardar</AppButton>
          <AppButton variante="secundario" @click="modalAberto = false">Cancelar</AppButton>
        </div>
      </form>
    </AppModal>

    <AppModal :visivel="Boolean(aExcluir)" titulo="Excluir utilizador" @fechar="aExcluir = null">
      <p>Tem certeza que deseja excluir {{ aExcluir?.nomeUsuario }}?</p>
      <template #acoes>
        <AppButton variante="perigo" @click="handleExcluir">Excluir</AppButton>
        <AppButton variante="secundario" @click="aExcluir = null">Cancelar</AppButton>
      </template>
    </AppModal>
  </div>
</template>

<style scoped>
.cabeca {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  align-items: flex-start;
  flex-wrap: wrap;
}

.check {
  display: flex;
  gap: 8px;
  align-items: center;
}
</style>
