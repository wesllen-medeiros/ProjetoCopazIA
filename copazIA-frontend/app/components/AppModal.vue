<script setup lang="ts">
defineProps<{
  visivel: boolean
  titulo: string
}>()

const emit = defineEmits<{ (e: 'fechar'): void }>()
</script>

<template>
  <Teleport to="body">
    <div v-if="visivel" class="fundo" @click.self="emit('fechar')">
      <section class="modal" role="dialog" aria-modal="true">
        <header>
          <h2>{{ titulo }}</h2>
          <button type="button" class="fechar" aria-label="Fechar" @click="emit('fechar')">×</button>
        </header>
        <div class="corpo">
          <slot />
        </div>
        <footer v-if="$slots.acoes" class="acoes">
          <slot name="acoes" />
        </footer>
      </section>
    </div>
  </Teleport>
</template>

<style scoped>
.fundo {
  position: fixed;
  inset: 0;
  background: rgba(11, 31, 51, 0.45);
  display: grid;
  place-items: center;
  padding: 16px;
  z-index: 60;
}

.modal {
  width: min(640px, 100%);
  background: #fff;
  border-radius: 14px;
  box-shadow: var(--shadow);
  max-height: calc(100vh - 32px);
  display: flex;
  flex-direction: column;
  min-height: 0;
}

header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px;
  border-bottom: 1px solid var(--border);
  flex-shrink: 0;
}

h2 {
  margin: 0;
  font-size: 18px;
}

.fechar {
  border: 0;
  background: transparent;
  font-size: 24px;
  color: var(--muted);
  line-height: 1;
}

.corpo {
  padding: 16px 20px 20px;
  overflow: auto;
  min-height: 0;
}

footer.acoes {
  padding: 12px 20px;
  border-top: 1px solid var(--border);
  flex-shrink: 0;
}
</style>
