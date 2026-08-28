<script setup lang="ts">
defineProps<{
  linhas?: number
}>()
</script>

<template>
  <div class="esqueleto" aria-hidden="true">
    <div v-for="n in linhas ?? 4" :key="n" class="barra" />
  </div>
</template>

<style scoped>
.esqueleto {
  display: grid;
  gap: 10px;
}

.barra {
  height: 14px;
  border-radius: 8px;
  background: linear-gradient(90deg, #e8edf3 25%, #f8fafc 37%, #e8edf3 63%);
  background-size: 400% 100%;
  animation: brilho 1.2s ease infinite;
}

.barra:first-child {
  width: 40%;
  height: 22px;
}

@keyframes brilho {
  0% {
    background-position: 100% 0;
  }
  100% {
    background-position: 0 0;
  }
}
</style>
