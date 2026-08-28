<script setup lang="ts">
import type { PerfilResposta, RecursoCatalogo } from '~/types/api'

definePageMeta({
  layout: 'processos',
  middleware: ['autenticacao'],
})

const { requisitar } = useApi()
const toasts = useToasts()
const carregando = ref(true)
const aSalvar = ref(false)
const perfis = ref<PerfilResposta[]>([])
const catalogo = ref<RecursoCatalogo[]>([])
const modalAberto = ref(false)
const aExcluir = ref<PerfilResposta | null>(null)
const editandoId = ref<number | null>(null)
const formulario = reactive({
  nome: '',
  descricao: '',
  codigos: [] as string[],
})

function resetar() {
  editandoId.value = null
  formulario.nome = ''
  formulario.descricao = ''
  formulario.codigos = []
}

function abrirCriacao() {
  resetar()
  modalAberto.value = true
}

async function abrirEdicao(perfil: PerfilResposta) {
  const detalhe = await requisitar<PerfilResposta>(`/perfis/${perfil.id}`)
  editandoId.value = detalhe.id
  formulario.nome = detalhe.nome
  formulario.descricao = detalhe.descricao ?? ''
  formulario.codigos = [...(detalhe.codigosRecursos ?? [])]
  modalAberto.value = true
}

async function carregar() {
  carregando.value = true
  try {
    ;[perfis.value, catalogo.value] = await Promise.all([
      requisitar<PerfilResposta[]>('/perfis'),
      requisitar<RecursoCatalogo[]>('/perfis/catalogo-recursos'),
    ])
  } catch (erro) {
    toasts.erro(extrairMensagemErro(erro))
  } finally {
    carregando.value = false
  }
}

onMounted(carregar)

function alternarCodigo(codigo: string, marcado: boolean) {
  if (marcado) {
    formulario.codigos = [...new Set([...formulario.codigos, codigo])]
    return
  }
  formulario.codigos = formulario.codigos.filter((item) => item !== codigo)
}

async function handleSubmit() {
  aSalvar.value = true
  try {
    if (editandoId.value) {
      await requisitar(`/perfis/${editandoId.value}`, {
        method: 'PUT',
        body: { nome: formulario.nome, descricao: formulario.descricao },
      })
      await requisitar(`/perfis/${editandoId.value}/recursos`, {
        method: 'PUT',
        body: { codigos: formulario.codigos },
      })
      toasts.sucesso('Perfil atualizado.')
    } else {
      const criado = await requisitar<PerfilResposta>('/perfis', {
        method: 'POST',
        body: { nome: formulario.nome, descricao: formulario.descricao },
      })
      await requisitar(`/perfis/${criado.id}/recursos`, {
        method: 'PUT',
        body: { codigos: formulario.codigos },
      })
      toasts.sucesso('Perfil criado.')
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
    await requisitar(`/perfis/${aExcluir.value.id}`, { method: 'DELETE' })
    toasts.sucesso('Perfil excluído.')
    aExcluir.value = null
    await carregar()
  } catch (erro) {
    toasts.erro(extrairMensagemErro(erro))
  }
}

const grupos = computed(() => {
  const mapa = new Map<string, RecursoCatalogo[]>()
  for (const recurso of catalogo.value) {
    const lista = mapa.get(recurso.grupo) ?? []
    lista.push(recurso)
    mapa.set(recurso.grupo, lista)
  }
  return [...mapa.entries()]
})
</script>

<template>
  <div>
    <div class="cabeca">
      <div>
        <h1 class="titulo-pagina">Perfis de acesso</h1>
        <p class="subtitulo-pagina">Permissões por módulo da plataforma.</p>
      </div>
      <AppButton @click="abrirCriacao">Novo perfil</AppButton>
    </div>
    <AppSkeleton v-if="carregando" :linhas="5" />
    <div v-else class="painel tabela-wrap">
      <p v-if="perfis.length === 0" class="vazio">Ainda não há perfis para mostrar.</p>
      <table v-else>
        <thead>
          <tr>
            <th>Nome</th>
            <th>Descrição</th>
            <th />
          </tr>
        </thead>
        <tbody>
          <tr v-for="perfil in perfis" :key="perfil.id">
            <td>{{ perfil.nome }}</td>
            <td>{{ perfil.descricao || '—' }}</td>
            <td class="acoes">
              <AppButton variante="secundario" @click="abrirEdicao(perfil)">Editar</AppButton>
              <AppButton variante="perigo" @click="aExcluir = perfil">Excluir</AppButton>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <AppModal :visivel="modalAberto" :titulo="editandoId ? 'Editar perfil' : 'Novo perfil'" @fechar="modalAberto = false">
      <form class="grelha-form" @submit.prevent="handleSubmit">
        <label class="campo">
          <span>Nome</span>
          <input v-model="formulario.nome" required autofocus>
        </label>
        <label class="campo">
          <span>Descrição</span>
          <textarea v-model="formulario.descricao" />
        </label>
        <section v-for="[grupo, recursos] in grupos" :key="grupo">
          <h3>{{ grupo }}</h3>
          <label v-for="recurso in recursos" :key="recurso.codigo" class="check">
            <input
              type="checkbox"
              :checked="formulario.codigos.includes(recurso.codigo)"
              @change="alternarCodigo(recurso.codigo, ($event.target as HTMLInputElement).checked)"
            >
            <span>
              <strong>{{ recurso.label }}</strong>
              <small>{{ recurso.hint }}</small>
            </span>
          </label>
        </section>
        <div class="acoes">
          <AppButton tipo="submit" :carregando="aSalvar">Guardar</AppButton>
          <AppButton variante="secundario" @click="modalAberto = false">Cancelar</AppButton>
        </div>
      </form>
    </AppModal>

    <AppModal :visivel="Boolean(aExcluir)" titulo="Excluir perfil" @fechar="aExcluir = null">
      <p>Tem certeza que deseja excluir o perfil {{ aExcluir?.nome }}?</p>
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

h3 {
  margin: 8px 0;
  text-transform: capitalize;
  font-size: 13px;
  color: var(--muted);
}

.check {
  display: flex;
  gap: 10px;
  align-items: flex-start;
  margin-bottom: 8px;
}

.check small {
  display: block;
  color: var(--muted);
}
</style>
