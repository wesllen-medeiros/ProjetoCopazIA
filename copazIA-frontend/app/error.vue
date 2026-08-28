<script setup lang="ts">
const erro = useError()
const mensagem = computed(() => erro.value?.statusMessage || 'Algo correu mal.')
</script>

<template>
  <div class="erro">
    <h1>CopazIA</h1>
    <p>{{ mensagem }}</p>
    <NuxtLink to="/">Voltar ao início</NuxtLink>
  </div>
</template>

<style scoped>
.erro {
  min-height: 100vh;
  display: grid;
  place-content: center;
  text-align: center;
  gap: 8px;
}
</style>
