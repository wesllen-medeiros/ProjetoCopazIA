<script setup lang="ts">
definePageMeta({ layout: false })

const sessao = useSessao()
await navigateTo(sessao.estaAutenticado.value ? '/processes' : '/login', { replace: true })
</script>

<template>
  <div />
</template>
