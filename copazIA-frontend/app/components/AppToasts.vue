<script setup lang="ts">
const { toasts, dispensar } = useToasts()
</script>

<template>
  <div class="toasts" aria-live="polite">
    <div
      v-for="toast in toasts"
      :key="toast.id"
      class="toast"
      :class="`toast-${toast.tipo}`"
      @click="dispensar(toast.id)"
    >
      {{ toast.mensagem }}
    </div>
  </div>
</template>

<style scoped>
.toasts {
  position: fixed;
  right: 20px;
  bottom: 20px;
  z-index: 80;
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-width: min(360px, calc(100vw - 32px));
}

.toast {
  border-radius: 10px;
  padding: 12px 14px;
  color: #fff;
  box-shadow: var(--shadow);
  cursor: pointer;
  font-size: 14px;
}

.toast-sucesso {
  background: var(--success);
}

.toast-erro {
  background: var(--error);
}

.toast-alerta {
  background: var(--warning);
}
</style>
