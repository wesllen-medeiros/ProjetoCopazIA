<script setup lang="ts">
import type { TipoPeriodoComercial } from '~/types/api'
import { MESES_COMPETENCIA } from '~/constants/modulos'

const tipoPeriodo = defineModel<TipoPeriodoComercial>('tipoPeriodo', { required: true })
const ano = defineModel<number>('ano', { required: true })
const mes = defineModel<number>('mes', { required: true })

const anos = computed(() => {
  const atual = new Date().getFullYear()
  return [atual, atual - 1, atual - 2, atual + 1]
})
</script>

<template>
  <div class="acoes">
    <label class="campo">
      <span>Período</span>
      <select v-model="tipoPeriodo">
        <option value="ano">Ano</option>
        <option value="mes">Mês</option>
      </select>
    </label>
    <label class="campo">
      <span>Ano</span>
      <select v-model.number="ano">
        <option v-for="item in anos" :key="item" :value="item">{{ item }}</option>
      </select>
    </label>
    <label v-if="tipoPeriodo === 'mes'" class="campo">
      <span>Mês</span>
      <select v-model.number="mes">
        <option v-for="item in MESES_COMPETENCIA" :key="item.valor" :value="item.valor">{{ item.rotulo }}</option>
      </select>
    </label>
  </div>
</template>
