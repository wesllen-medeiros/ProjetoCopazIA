<script setup lang="ts">
withDefaults(
  defineProps<{
    variante?: 'primario' | 'secundario' | 'perigo' | 'fantasma'
    carregando?: boolean
    tipo?: 'button' | 'submit'
    desabilitado?: boolean
  }>(),
  {
    variante: 'primario',
    tipo: 'button',
    carregando: false,
    desabilitado: false,
  },
)
</script>

<template>
  <button
    :type="tipo"
    class="botao"
    :class="`botao-${variante}`"
    :disabled="desabilitado || carregando"
  >
    <span v-if="carregando" class="spinner" aria-hidden="true" />
    <slot />
  </button>
</template>

<style scoped>
.botao {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  border: 1px solid transparent;
  border-radius: 10px;
  padding: 10px 14px;
  font-weight: 600;
  transition: transform 0.12s ease, filter 0.12s ease, background 0.12s ease;
}

.botao:hover:not(:disabled) {
  filter: brightness(1.05);
  transform: translateY(-1px);
}

.botao:disabled {
  opacity: 0.65;
  cursor: not-allowed;
}

.botao-primario {
  background: var(--navy);
  color: #fff;
}

.botao-secundario {
  background: #fff;
  color: var(--navy);
  border-color: var(--border);
}

.botao-perigo {
  background: var(--error);
  color: #fff;
}

.botao-fantasma {
  background: transparent;
  color: var(--muted);
}

.spinner {
  width: 14px;
  height: 14px;
  border: 2px solid rgba(255, 255, 255, 0.35);
  border-top-color: #fff;
  border-radius: 50%;
  animation: girar 0.7s linear infinite;
}

.botao-secundario .spinner,
.botao-fantasma .spinner {
  border-color: rgba(11, 31, 51, 0.2);
  border-top-color: var(--navy);
}

@keyframes girar {
  to {
    transform: rotate(360deg);
  }
}
</style>
