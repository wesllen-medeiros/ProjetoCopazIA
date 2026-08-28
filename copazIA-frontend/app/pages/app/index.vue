<script setup lang="ts">
import type { ConfiguracaoAgente, EmpresaResposta } from '~/types/api'

definePageMeta({
  layout: 'processos',
  middleware: ['autenticacao'],
})

const sessao = useSessao()
const { requisitar } = useApi()
const carregando = ref(true)
const empresa = ref<EmpresaResposta | null>(null)
const agente = ref<ConfiguracaoAgente | null>(null)

const atalhos = computed(() =>
  [
    { para: '/processes', rotulo: 'Processos', detalhe: 'Módulos Comercial e Analytics', recurso: null },
    { para: '/app/empresa', rotulo: 'Empresa', detalhe: 'Missão, visão e contexto', recurso: 'company' },
    { para: '/app/agente', rotulo: 'Agente', detalhe: 'Instruções e versões', recurso: 'agent-config' },
    { para: '/app/admin/utilizadores', rotulo: 'Utilizadores', detalhe: 'Contas e acessos', recurso: 'admin-users' },
    { para: '/app/admin/perfis', rotulo: 'Perfis', detalhe: 'Permissões por módulo', recurso: 'admin-perfis' },
    { para: '/app/admin/configuracoes', rotulo: 'Configurações', detalhe: 'SMTP e recuperação', recurso: 'admin-config' },
  ].filter((item) => !item.recurso || sessao.temRecurso(item.recurso)),
)

onMounted(async () => {
  try {
    if (sessao.temRecurso('company') || sessao.temRecurso('copazia')) {
      empresa.value = await requisitar<EmpresaResposta>('/company/profile')
    }
  } catch {
    empresa.value = null
  }
  try {
    if (sessao.temRecurso('copazia') || sessao.temRecurso('agent-config')) {
      agente.value = await requisitar<ConfiguracaoAgente>('/agent-config/default')
    }
  } catch {
    agente.value = null
  } finally {
    carregando.value = false
  }
})
</script>

<template>
  <div>
    <h1 class="titulo-pagina">Olá, {{ sessao.utilizador.value?.nomeUsuario }}</h1>
    <p class="subtitulo-pagina">Painel CopazIA — escolha um módulo para continuar.</p>
    <AppSkeleton v-if="carregando" :linhas="6" />
    <div v-else class="cartoes">
      <article class="painel resumo">
        <h2>{{ empresa?.nomeEmpresa || 'CopazIA' }}</h2>
        <p>{{ empresa?.setor || 'Plataforma de agentes e operação.' }}</p>
        <p v-if="agente?.nome" class="muted">Agente ativo: {{ agente.nome }} (v{{ agente.versao }})</p>
        <p v-else class="muted">Nenhuma configuração de agente ativa ainda.</p>
      </article>
      <NuxtLink v-for="atalho in atalhos" :key="atalho.para" :to="atalho.para" class="painel cartao">
        <strong>{{ atalho.rotulo }}</strong>
        <span>{{ atalho.detalhe }}</span>
      </NuxtLink>
      <p v-if="atalhos.length === 0" class="vazio">
        O seu perfil ainda não tem módulos atribuídos. Peça acesso a um administrador.
      </p>
    </div>
  </div>
</template>

<style scoped>
.cartoes {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 16px;
}

.resumo {
  grid-column: 1 / -1;
}

h2 {
  margin: 0 0 8px;
}

.muted {
  color: var(--muted);
}

.cartao {
  display: flex;
  flex-direction: column;
  gap: 6px;
  color: inherit;
  text-decoration: none;
  transition: transform 0.12s ease, border-color 0.12s ease;
}

.cartao:hover {
  transform: translateY(-2px);
  border-color: var(--teal-bright);
  text-decoration: none;
}

.cartao span {
  color: var(--muted);
  font-size: 14px;
}
</style>
