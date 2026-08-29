<script setup lang="ts">
const props = defineProps<{
  intervaloRotulo?: string
  mostrarIntervalo?: boolean
  intervaloValido?: boolean
}>()

const dataInicio = defineModel<string>('dataInicio', { required: true })
const dataFim = defineModel<string>('dataFim', { required: true })
</script>

<template>
  <div class="periodo-importacao">
    <p class="descricao">
      Informe o período que a planilha representa. Os registros com data nesse intervalo serão substituídos.
    </p>
    <div class="campos">
      <label class="campo">
        <span>Data inicial</span>
        <input v-model="dataInicio" type="date" required>
      </label>
      <label class="campo">
        <span>Data final</span>
        <input v-model="dataFim" type="date" required>
      </label>
    </div>
    <p v-if="intervaloValido === false" class="erro">
      A data inicial não pode ser posterior à data final.
    </p>
    <p v-else-if="mostrarIntervalo && intervaloRotulo" class="intervalo">
      Serão excluídos e substituídos os registros com data no intervalo
      <strong>{{ intervaloRotulo }}</strong>.
    </p>
  </div>
</template>

<style scoped>
.periodo-importacao {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.descricao {
  margin: 0;
  color: var(--muted);
  font-size: 13px;
  line-height: 1.5;
}

.campos {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: end;
}

.campo input {
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 8px 10px;
}

.erro {
  margin: 0;
  color: var(--danger, #b91c1c);
  font-size: 13px;
}

.intervalo {
  margin: 0;
  color: var(--muted);
  font-size: 13px;
  line-height: 1.5;
}

.intervalo strong {
  color: var(--navy);
}
</style>
