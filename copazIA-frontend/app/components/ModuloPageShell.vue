<script setup lang="ts">
import type { ItemNavModulo } from '~/constants/modulos'

const props = defineProps<{
  titulo: string
  itens: ItemNavModulo[]
}>()

const rota = useRoute()
const recolhida = useState('modulo-sidebar-recolhida', () => false)

function ativo(item: ItemNavModulo) {
  if (item.exato) return rota.path === item.para
  return rota.path === item.para || rota.path.startsWith(`${item.para}/`)
}

const grupos = computed(() => {
  const ordem: { rotulo: string | null; itens: ItemNavModulo[] }[] = []
  for (const item of props.itens) {
    const rotulo = item.grupo ?? null
    const ultimo = ordem.at(-1)
    if (ultimo && ultimo.rotulo === rotulo) {
      ultimo.itens.push(item)
    } else {
      ordem.push({ rotulo, itens: [item] })
    }
  }
  return ordem
})

function alternar() {
  recolhida.value = !recolhida.value
}
</script>

<template>
  <div class="corpo" :class="{ recolhida }">
    <aside>
      <div class="topo-sidebar">
        <p class="marca-modulo">{{ titulo }}</p>
        <button
          type="button"
          class="recolher"
          :title="recolhida ? 'Expandir menu' : 'Recolher menu'"
          :aria-label="recolhida ? 'Expandir menu' : 'Recolher menu'"
          @click="alternar"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polyline v-if="recolhida" points="9 18 15 12 9 6" />
            <polyline v-else points="15 18 9 12 15 6" />
          </svg>
        </button>
      </div>
      <nav>
        <template v-for="(grupo, indice) in grupos" :key="grupo.rotulo ?? `g-${indice}`">
          <p v-if="grupo.rotulo" class="grupo">{{ grupo.rotulo }}</p>
          <NuxtLink
            v-for="item in grupo.itens"
            :key="item.para"
            :to="item.para"
            class="item"
            :class="{ ativo: ativo(item) }"
            :title="recolhida ? item.rotulo : undefined"
          >
            <span class="icone">
              <ModuloNavIcon :nome="item.icone" />
            </span>
            <span class="rotulo">{{ item.rotulo }}</span>
          </NuxtLink>
        </template>
      </nav>
      <NuxtLink to="/processes" class="item voltar" :title="recolhida ? 'Processos' : undefined">
        <span class="icone">
          <ModuloNavIcon nome="voltar" />
        </span>
        <span class="rotulo">Processos</span>
      </NuxtLink>
    </aside>
    <main>
      <slot />
    </main>
  </div>
</template>

<style scoped>
.corpo {
  flex: 1;
  display: grid;
  grid-template-columns: 268px 1fr;
  height: 100%;
  min-height: 0;
  overflow: hidden;
  transition: grid-template-columns 0.25s ease;
}

.corpo.recolhida {
  grid-template-columns: 80px 1fr;
}

aside {
  background: #07111c;
  color: #e2e8f0;
  display: flex;
  flex-direction: column;
  padding: 18px 12px 16px;
  min-width: 0;
  min-height: 0;
  height: 100%;
  overflow: hidden;
}

.topo-sidebar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin: 0 6px 18px;
  min-height: 36px;
  flex-shrink: 0;
}

.marca-modulo {
  margin: 0;
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: rgba(226, 232, 240, 0.5);
  white-space: nowrap;
  overflow: hidden;
}

.recolher {
  flex-shrink: 0;
  width: 36px;
  height: 36px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-left: auto;
  border: 0;
  border-radius: 10px;
  background: transparent;
  color: #94a3b8;
}

.recolher:hover {
  background: var(--navy-soft);
  color: #fff;
}

.recolhida .marca-modulo {
  display: none;
}

nav {
  display: flex;
  flex-direction: column;
  gap: 6px;
  flex: 1;
  min-height: 0;
  overflow-y: auto;
}

.grupo {
  margin: 14px 10px 8px;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: rgba(226, 232, 240, 0.4);
  white-space: nowrap;
}

.recolhida .grupo {
  display: none;
}

.item {
  display: flex;
  align-items: center;
  gap: 12px;
  color: #cbd5e1;
  text-decoration: none;
  padding: 12px 14px;
  border-radius: 12px;
  font-size: 16px;
  font-weight: 500;
  line-height: 1.2;
  white-space: nowrap;
}

.icone {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  flex-shrink: 0;
  color: #94a3b8;
}

.rotulo {
  overflow: hidden;
}

.item:hover,
.item.ativo,
.voltar:hover {
  background: var(--navy-soft);
  color: #fff;
  text-decoration: none;
}

.item:hover .icone,
.item.ativo .icone {
  color: var(--teal-bright);
}

.voltar {
  margin-top: 12px;
  border-top: 1px solid rgba(255, 255, 255, 0.06);
  padding-top: 16px;
  border-radius: 0 0 12px 12px;
  flex-shrink: 0;
}

.recolhida .item {
  justify-content: center;
  padding: 12px;
  gap: 0;
}

.recolhida .rotulo {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
}

main {
  padding: 32px 36px 48px;
  min-width: 0;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
}

@media (max-width: 860px) {
  .corpo,
  .corpo.recolhida {
    grid-template-columns: 1fr;
    grid-template-rows: auto 1fr;
  }

  aside {
    flex-direction: row;
    align-items: center;
    gap: 8px;
    overflow: auto;
    padding: 10px 12px;
    height: auto;
  }

  .topo-sidebar {
    margin: 0;
  }

  .marca-modulo,
  .grupo,
  .recolher {
    display: none;
  }

  nav {
    flex-direction: row;
    flex: 1;
    overflow: visible;
  }

  .item {
    padding: 10px 12px;
    font-size: 15px;
  }

  .voltar {
    margin-top: 0;
    border-top: 0;
    padding-top: 10px;
    border-radius: 12px;
  }

  .recolhida .item {
    justify-content: flex-start;
    gap: 12px;
    padding: 10px 12px;
  }

  .recolhida .rotulo {
    position: static;
    width: auto;
    height: auto;
    clip: auto;
    overflow: visible;
  }

  main {
    padding: 20px 16px 40px;
  }
}
</style>
