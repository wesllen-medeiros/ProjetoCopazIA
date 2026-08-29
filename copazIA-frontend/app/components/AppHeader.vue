<script setup lang="ts">
const sessao = useSessao()
const rota = useRoute()
const menuAberto = ref(false)
const sidebarRecolhida = useState('modulo-sidebar-recolhida', () => false)

const nome = computed(() => sessao.utilizador.value?.nomeUsuario ?? '')
const user = computed(() => sessao.utilizador.value)
const emModulo = computed(
  () => rota.path.startsWith('/comercial') || rota.path.startsWith('/analytics'),
)

const podeAdmin = computed(
  () =>
    sessao.temRecurso('admin-users') ||
    sessao.temRecurso('admin-perfis') ||
    sessao.temRecurso('admin-config'),
)

const podeCopazia = computed(
  () =>
    sessao.temRecurso('copazia') ||
    sessao.temRecurso('company') ||
    sessao.temRecurso('agent-config') ||
    podeAdmin.value,
)

watch(
  () => rota.path,
  () => {
    menuAberto.value = false
  },
)

function toggleMenu() {
  if (emModulo.value && typeof window !== 'undefined' && window.innerWidth > 768) {
    sidebarRecolhida.value = !sidebarRecolhida.value
    return
  }
  menuAberto.value = !menuAberto.value
}
</script>

<template>
  <header :class="{ 'em-modulo': emModulo }">
    <div class="logo">
      <button
        v-if="user"
        type="button"
        class="menu-toggle-btn"
        :class="{ active: menuAberto || (emModulo && !sidebarRecolhida) }"
        aria-label="Abrir menu"
        :aria-expanded="menuAberto"
        @click="toggleMenu"
      >
        <svg v-if="!menuAberto" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <line x1="4" x2="20" y1="12" y2="12" />
          <line x1="4" x2="20" y1="6" y2="6" />
          <line x1="4" x2="20" y1="18" y2="18" />
        </svg>
        <svg v-else width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <line x1="18" x2="6" y1="6" y2="18" />
          <line x1="6" x2="18" y1="6" y2="18" />
        </svg>
      </button>
      <NuxtLink to="/processes" class="brand-link" aria-label="CopazIA">
        <div class="logo-frame" :class="{ recolhida: emModulo && sidebarRecolhida }">
          <img src="/images/logo-copaza-white.png" alt="CopazIA" class="nav-logo" />
        </div>
      </NuxtLink>
    </div>

    <nav v-if="user" class="main-nav">
      <NuxtLink to="/" class="nav-item" exact-active-class="active">Início</NuxtLink>
      <div class="nav-separator" />
      <NuxtLink to="/processes" class="nav-item" exact-active-class="active">Processos</NuxtLink>
      <template v-if="podeCopazia">
        <div class="nav-separator" />
        <NuxtLink to="/app" class="nav-item" :class="{ active: rota.path.startsWith('/app') }">CopazIA</NuxtLink>
      </template>
      <template v-if="podeAdmin">
        <div class="nav-separator" />
        <div class="nav-dropdown">
          <span class="nav-item">Administração</span>
          <div class="dropdown-content">
            <NuxtLink v-if="sessao.temRecurso('admin-users')" to="/app/admin/utilizadores" class="dropdown-item">
              Utilizadores
            </NuxtLink>
            <NuxtLink v-if="sessao.temRecurso('admin-perfis')" to="/app/admin/perfis" class="dropdown-item">
              Perfis de acesso
            </NuxtLink>
            <NuxtLink v-if="sessao.temRecurso('admin-config')" to="/app/admin/configuracoes" class="dropdown-item">
              Configurações
            </NuxtLink>
          </div>
        </div>
      </template>
      <div class="nav-separator" />
      <div class="user-info">
        <span class="welcome-text">Bem-vindo, <strong>{{ nome }}</strong></span>
      </div>
    </nav>

    <div class="header-actions">
      <NuxtLink
        v-if="sessao.temRecurso('admin-config')"
        to="/app/admin/configuracoes"
        class="icon-btn"
        title="Configurações da plataforma"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      </NuxtLink>
      <button v-if="user" type="button" class="logout-btn" title="Encerrar Sessão" @click="sessao.sair()">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
          <polyline points="16 17 21 12 16 7" />
          <line x1="21" y1="12" x2="9" y2="12" />
        </svg>
        <span>Sair</span>
      </button>
    </div>

    <Transition name="sidebar-fade">
      <div v-if="menuAberto && user" class="sidebar-overlay" @click.self="menuAberto = false">
        <aside class="sidebar-menu">
          <div class="sidebar-header">
            <img src="/images/logo-copaza-white.png" alt="CopazIA" class="sidebar-logo" />
            <span class="sidebar-title">Menu Principal</span>
            <button type="button" class="sidebar-close-btn" aria-label="Fechar" @click="menuAberto = false">&times;</button>
          </div>
          <div class="sidebar-content">
            <div class="sidebar-section">
              <label>Fluxos de Trabalho</label>
              <NuxtLink to="/processes" class="sidebar-item" @click="menuAberto = false">
                Gerenciador de Processos
              </NuxtLink>
              <NuxtLink v-if="podeCopazia" to="/app" class="sidebar-item" @click="menuAberto = false">
                CopazIA
              </NuxtLink>
            </div>
            <div v-if="podeAdmin" class="sidebar-section">
              <label>Administração</label>
              <NuxtLink v-if="sessao.temRecurso('admin-users')" to="/app/admin/utilizadores" class="sidebar-item" @click="menuAberto = false">
                Utilizadores
              </NuxtLink>
              <NuxtLink v-if="sessao.temRecurso('admin-perfis')" to="/app/admin/perfis" class="sidebar-item" @click="menuAberto = false">
                Perfis de acesso
              </NuxtLink>
              <NuxtLink v-if="sessao.temRecurso('admin-config')" to="/app/admin/configuracoes" class="sidebar-item" @click="menuAberto = false">
                Configurações
              </NuxtLink>
            </div>
          </div>
        </aside>
      </div>
    </Transition>
  </header>
</template>

<style scoped>
header {
  padding: 1.2rem 2.5rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: var(--navy);
  backdrop-filter: blur(20px);
  z-index: 1900;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  position: sticky;
  top: 0;
  flex-shrink: 0;
}

/* Em modulos, alinha o simbolo da marca com a coluna da sidebar: quando
   recolhida os icones ficam centrados aos 40px e o simbolo ocupa os
   primeiros ~36px do logo, entao a moldura precisa comecar em ~22px. */
header.em-modulo {
  padding-left: 22px;
}

.logo {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.menu-toggle-btn {
  display: none;
  background: none;
  border: none;
  color: white;
  cursor: pointer;
  opacity: 0.7;
  transition: 0.3s;
  align-items: center;
  justify-content: center;
  padding: 4px;
  border-radius: 6px;
}

.menu-toggle-btn:hover,
.menu-toggle-btn.active {
  opacity: 1;
  color: var(--teal-bright);
  background: rgba(255, 255, 255, 0.05);
}

.brand-link {
  display: flex;
  align-items: center;
  text-decoration: none;
  color: white;
  transition: 0.3s;
}

.brand-link:hover {
  opacity: 0.8;
}

.logo-frame {
  height: 40px;
  width: 138px;
  overflow: hidden;
  transition: width 0.3s ease;
}

.logo-frame.recolhida {
  width: 40px;
}

.nav-logo {
  display: block;
  height: 40px;
  width: 138px;
  max-width: none;
  flex-shrink: 0;
}

.main-nav {
  display: flex;
  align-items: center;
  gap: 1.5rem;
  font-size: 0.9rem;
}

.nav-item {
  text-decoration: none;
  color: white;
  opacity: 0.6;
  transition: 0.3s;
  font-weight: 500;
}

.nav-item:hover,
.nav-item.active,
.nav-item.router-link-active {
  opacity: 1;
  color: var(--teal-bright);
}

.nav-separator {
  width: 1px;
  height: 16px;
  background: rgba(255, 255, 255, 0.08);
}

.nav-dropdown {
  position: relative;
  cursor: pointer;
  display: flex;
  align-items: center;
  padding: 1rem 0;
}

.dropdown-content {
  position: absolute;
  top: 90%;
  left: 0;
  min-width: 160px;
  background: var(--navy);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 12px;
  padding: 0.5rem;
  display: none;
  flex-direction: column;
  gap: 0.5rem;
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.5);
  z-index: 1950;
}

.nav-dropdown:hover .dropdown-content,
.nav-dropdown:focus-within .dropdown-content {
  display: flex;
}

.dropdown-item {
  text-decoration: none;
  color: white;
  opacity: 0.7;
  padding: 0.6rem 1rem;
  border-radius: 8px;
  font-size: 0.85rem;
  transition: 0.3s;
}

.dropdown-item:hover,
.dropdown-item.router-link-active {
  opacity: 1;
  background: rgba(20, 184, 166, 0.1);
  color: var(--teal-bright);
}

.user-info {
  display: flex;
  align-items: center;
}

.welcome-text {
  opacity: 0.8;
  color: white;
}

.welcome-text strong {
  color: var(--teal-bright);
  font-weight: 600;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.logout-btn {
  font-size: 0.8rem;
  opacity: 0.6;
  background: none;
  border: 1px solid rgba(255, 255, 255, 0.08);
  padding: 6px 14px;
  border-radius: 8px;
  color: white;
  cursor: pointer;
  transition: 0.3s;
  display: flex;
  align-items: center;
  gap: 8px;
}

.logout-btn:hover {
  opacity: 1;
  border-color: var(--error);
  color: var(--error);
  background: rgba(225, 29, 72, 0.05);
}

.icon-btn {
  background: transparent;
  border: none;
  color: white;
  opacity: 0.4;
  cursor: pointer;
  transition: 0.3s;
  display: flex;
  align-items: center;
  justify-content: center;
  text-decoration: none;
}

.icon-btn:hover {
  opacity: 1;
  color: var(--teal-bright);
  transform: rotate(90deg);
}

.sidebar-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100vh;
  background: rgba(0, 0, 0, 0.4);
  backdrop-filter: blur(4px);
  z-index: 2000;
}

.sidebar-menu {
  width: 320px;
  height: 100%;
  background: var(--navy);
  border-right: 1px solid rgba(255, 255, 255, 0.08);
  display: flex;
  flex-direction: column;
  box-shadow: 20px 0 50px rgba(0, 0, 0, 0.5);
  animation: slide-in 0.3s cubic-bezier(0.16, 1, 0.3, 1);
}

@keyframes slide-in {
  from { transform: translateX(-100%); }
  to { transform: translateX(0); }
}

.sidebar-header {
  padding: 2rem;
  display: flex;
  align-items: center;
  gap: 1rem;
  border-bottom: 1px solid rgba(255, 255, 255, 0.05);
}

.sidebar-logo {
  height: 28px;
  width: auto;
}

.sidebar-title {
  font-size: 1rem;
  font-weight: 600;
  color: white;
  flex: 1;
}

.sidebar-close-btn {
  background: none;
  border: none;
  color: white;
  font-size: 1.5rem;
  cursor: pointer;
  opacity: 0.5;
}

.sidebar-content {
  flex: 1;
  padding: 1.5rem;
  overflow-y: auto;
}

.sidebar-section {
  margin-bottom: 2rem;
}

.sidebar-section label {
  display: block;
  font-size: 0.7rem;
  text-transform: uppercase;
  letter-spacing: 1px;
  color: var(--teal-bright);
  margin-bottom: 0.8rem;
  padding-left: 0.5rem;
  font-weight: 700;
}

.sidebar-item {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 0.8rem 1rem;
  color: rgba(255, 255, 255, 0.7);
  text-decoration: none;
  border-radius: 8px;
  transition: 0.2s;
  font-size: 0.95rem;
}

.sidebar-item:hover,
.sidebar-item.router-link-active {
  background: rgba(255, 255, 255, 0.05);
  color: white;
}

.sidebar-fade-enter-active,
.sidebar-fade-leave-active {
  transition: opacity 0.3s ease;
}

.sidebar-fade-enter-from,
.sidebar-fade-leave-to {
  opacity: 0;
}

@media (max-width: 768px) {
  header,
  header.em-modulo {
    padding: 0.75rem 1rem;
  }

  .main-nav {
    display: none;
  }

  .menu-toggle-btn {
    display: flex;
  }

  .logo-frame {
    height: 32px;
    width: 110px;
  }

  .logo-frame.recolhida {
    width: 32px;
  }

  .nav-logo {
    height: 32px;
    width: 110px;
  }

  .logout-btn span {
    display: none;
  }

  .logout-btn {
    padding: 6px 8px;
  }

  .sidebar-menu {
    width: 85vw;
    max-width: 320px;
  }
}
</style>
