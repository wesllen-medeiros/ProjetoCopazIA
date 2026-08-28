---
name: 03-padroes-frontend
description: Padrões de Componentização (Frontend - Vue/Nuxt) para o projeto CopazIA.
---

# Padrões de Componentização Vue/Nuxt

Este guia define como construir componentes consistentes e reutilizáveis no frontend do projeto CopazIA, utilizando Nuxt 4 e Vue 3.

## 🏗 Estrutura do Componente

Sempre utilize a sintaxe `script setup` e Composition API.

```vue
<script setup lang="ts">
// 1. Imports
// 2. Props Definition (sempre tipadas)
// 3. Emits Definition
// 4. State (refs, reactives)
// 5. Computed Properties
// 6. Methods/Functions
// 7. Lifecycle Hooks
</script>

<template>
  <!-- HTML Semântico aqui -->
</template>

<style scoped>
/* CSS Vanilla focado no componente */
</style>
```

## 📏 Regras de Props e Emits

1. **Props**: Devem ser sempre definidas com `defineProps`. Use interfaces TypeScript para objetos complexos.
   - ✅ `const props = defineProps<{ title: string; variant?: 'primary' | 'secondary' }>()`
2. **Emits**: Devem ser documentados com `defineEmits`.
   - ✅ `const emit = defineEmits<{ (e: 'save', data: object): void; (e: 'close'): void }>()`
3. **Eventos**: Siga o padrão `handleEventName` para funções que tratam cliques ou eventos internos.

## 🎨 Estilização e CSS

1. **Escopo**: Sempre use `<style scoped>` para evitar vazamento de estilos.
2. **Variáveis**: Use as variáveis de CSS globais (`assets/css/main.css`) para cores e espaçamentos.
   - ✅ `color: var(--primary-color);`
3. **Nomenclatura**: Use nomes de classes que descrevam a função (ex: `.card-header`, `.submit-button`).

## ✨ Melhores Práticas

- **Single Responsibility**: Se um componente crescer demais (ex: > 300 linhas), divida-o em sub-componentes.
- **Dumb vs Smart Components**: 
  - **Dumb (UI)**: Apenas recebe dados via props e emite eventos. Ficam em `components/`.
  - **Smart (Pages)**: Gerenciam estado, chamam APIs e passam dados para os componentes UI. Ficam em `pages/`.
- **Slots**: Use slots para criar componentes altamente flexíveis (ex: Cards, Modais).
