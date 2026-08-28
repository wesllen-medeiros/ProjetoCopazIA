<template>
  <div class="pagina-processos">
    <AppHeader />
    <div class="conteudo">
      <slot />
    </div>
  </div>
</template>

<style scoped>
.pagina-processos {
  height: 100vh;
  height: 100dvh;
  display: flex;
  flex-direction: column;
  background: #f1f5f9;
  overflow: hidden;
}

.conteudo {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: 0;
  overflow: auto;
  padding: 32px 36px 48px;
}

.conteudo:has(.corpo),
.conteudo:has(.painel-processos) {
  padding: 0;
}

.conteudo:has(.corpo) {
  overflow: hidden;
}
</style>
