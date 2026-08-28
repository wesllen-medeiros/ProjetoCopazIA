<script setup lang="ts">
import { CARTOES_PROCESSOS } from '~/constants/modulos'

definePageMeta({
  layout: 'processos',
  middleware: ['autenticacao'],
})

useHead({ title: 'Processos — CopazIA' })

const router = useRouter()

function abrirModulo(para: string) {
  return router.push(para)
}
</script>

<template>
  <main class="painel-processos">
    <header class="cabeca">
      <h1>Gerenciador de Processos</h1>
      <p>Selecione um fluxo de trabalho para iniciar.</p>
    </header>

    <div class="grelha">
      <button
        v-for="cartao in CARTOES_PROCESSOS"
        :key="cartao.id"
        type="button"
        class="cartao"
        @click="abrirModulo(cartao.para)"
      >
        <div class="cabeca-cartao">
          <div class="icone">
            <svg
              v-if="cartao.id === 'comercial'"
              width="28"
              height="28"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <path d="M3 3v18h18" />
              <path d="m19 9-5 5-4-4-3 3" />
            </svg>
            <svg
              v-else
              width="28"
              height="28"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <path d="M18 20V10" />
              <path d="M12 20V4" />
              <path d="M6 20v-6" />
            </svg>
          </div>
          <div>
            <h2>{{ cartao.titulo }}</h2>
            <p class="subtitulo">{{ cartao.subtitulo }}</p>
          </div>
        </div>
        <p class="descricao">{{ cartao.descricao }}</p>
        <div class="dica">
          <span>{{ cartao.dica }}</span>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="9 18 15 12 9 6" />
          </svg>
        </div>
      </button>
    </div>
  </main>
</template>

<style scoped>
.painel-processos {
  flex: 1;
  padding: 48px 40px 64px;
  width: 100%;
}

.cabeca {
  margin-bottom: 40px;
}

.cabeca h1 {
  margin: 0;
  font-size: 40px;
  font-weight: 800;
  letter-spacing: -0.04em;
  color: var(--navy);
}

.cabeca p {
  margin: 8px 0 0;
  color: var(--muted);
  font-size: 17px;
}

.grelha {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(340px, 1fr));
  gap: 24px;
}

.cartao {
  background: #fff;
  border-radius: 24px;
  border: 1px solid var(--border);
  padding: 32px;
  display: flex;
  flex-direction: column;
  gap: 20px;
  color: inherit;
  cursor: pointer;
  font: inherit;
  text-align: left;
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);
  position: relative;
  overflow: hidden;
  transition: transform 0.35s cubic-bezier(0.16, 1, 0.3, 1), border-color 0.3s ease, box-shadow 0.3s ease;
}

.cartao::after {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 4px;
  background: var(--teal);
  transform: scaleX(0);
  transform-origin: left;
  transition: transform 0.35s ease;
}

.cartao:hover {
  transform: translateY(-8px);
  border-color: var(--teal-bright);
  box-shadow: 0 20px 25px -5px rgba(15, 118, 110, 0.12);
  text-decoration: none;
}

.cartao:hover::after {
  transform: scaleX(1);
}

.cabeca-cartao {
  display: flex;
  align-items: center;
  gap: 18px;
}

.icone {
  width: 64px;
  height: 64px;
  border-radius: 18px;
  background: #f1f5f9;
  color: var(--teal);
  display: flex;
  align-items: center;
  justify-content: center;
  transition: 0.25s ease;
}

.cartao:hover .icone {
  background: var(--teal);
  color: #fff;
}

h2 {
  margin: 0;
  font-size: 24px;
  color: var(--navy);
}

.subtitulo {
  margin: 4px 0 0;
  font-size: 13px;
  color: var(--muted);
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

.descricao {
  margin: 0;
  color: #475569;
  line-height: 1.6;
  flex: 1;
}

.dica {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  font-weight: 600;
  color: var(--teal);
  opacity: 0;
  transform: translateX(-8px);
  transition: 0.25s ease;
}

.cartao:hover .dica {
  opacity: 1;
  transform: translateX(0);
}

@media (max-width: 768px) {
  .painel-processos {
    padding: 28px 16px 48px;
  }

  .cabeca h1 {
    font-size: 28px;
  }

  .grelha {
    grid-template-columns: 1fr;
  }

  .cartao {
    padding: 24px;
  }

  .dica {
    opacity: 1;
    transform: none;
  }
}
</style>
