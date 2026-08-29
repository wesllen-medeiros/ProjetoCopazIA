<script setup lang="ts">
const sessao = useSessao()
const rota = useRoute()

function visivel(recurso: string | null) {
  if (!recurso) return true
  if (recurso === 'company') {
    return sessao.temRecurso('company') || sessao.temRecurso('copazia')
  }
  if (recurso === 'agent-config') {
    return sessao.temRecurso('agent-config') || sessao.temRecurso('copazia')
  }
  return sessao.temRecurso(recurso)
}

const itens = computed(() => {
  const lista = [
    { para: '/processes', rotulo: 'Processos', recurso: null },
    { para: '/app', rotulo: 'CopazIA', recurso: null },
    { para: '/app/empresa', rotulo: 'Empresa', recurso: 'company' },
    { para: '/app/agente', rotulo: 'Agente', recurso: 'agent-config' },
    { para: '/app/admin/utilizadores', rotulo: 'Utilizadores', recurso: 'admin-users' },
    { para: '/app/admin/perfis', rotulo: 'Perfis', recurso: 'admin-perfis' },
    { para: '/app/admin/configuracoes', rotulo: 'Configurações', recurso: 'admin-config' },
  ]
  return lista.filter((item) => visivel(item.recurso))
})

const nome = computed(() => sessao.utilizador.value?.nomeUsuario ?? '')
</script>

<template>
  <div class="shell">
    <aside>
      <div class="marca">
        <img src="/images/logo-copaza-white.png" alt="CopazIA" />
      </div>
      <nav>
        <NuxtLink
          v-for="item in itens"
          :key="item.para"
          :to="item.para"
          :class="{ ativo: rota.path === item.para }"
        >
          {{ item.rotulo }}
        </NuxtLink>
        <NuxtLink to="/app/perfil" :class="{ ativo: rota.path === '/app/perfil' }">
          Meu perfil
        </NuxtLink>
      </nav>
      <div class="rodape">
        <strong>{{ nome }}</strong>
        <AppButton variante="fantasma" @click="sessao.sair()">Sair</AppButton>
      </div>
    </aside>
    <main>
      <slot />
    </main>
  </div>
</template>

<style scoped>
.shell {
  min-height: 100vh;
  display: grid;
  grid-template-columns: 240px 1fr;
}

aside {
  background: var(--navy);
  color: #e2e8f0;
  display: flex;
  flex-direction: column;
  padding: 22px 16px;
}

.marca {
  margin-bottom: 28px;
  padding: 0 12px;
}

.marca img {
  height: 28px;
  width: auto;
  display: block;
}

nav {
  display: flex;
  flex-direction: column;
  gap: 4px;
  flex: 1;
}

nav a {
  color: #cbd5e1;
  text-decoration: none;
  padding: 10px 12px;
  border-radius: 10px;
}

nav a:hover,
nav a.ativo {
  background: var(--navy-soft);
  color: #fff;
  text-decoration: none;
}

.rodape {
  display: flex;
  flex-direction: column;
  gap: 8px;
  font-size: 13px;
}

.rodape :deep(.botao) {
  color: #94a3b8;
  justify-content: flex-start;
  padding-left: 0;
}

main {
  padding: 32px;
}

@media (max-width: 860px) {
  .shell {
    grid-template-columns: 1fr;
  }

  aside {
    flex-direction: row;
    align-items: center;
    gap: 16px;
    overflow: auto;
  }

  nav {
    flex-direction: row;
    flex: 1;
  }

  .rodape {
    flex-direction: row;
    align-items: center;
  }

  main {
    padding: 20px 16px 40px;
  }
}
</style>
