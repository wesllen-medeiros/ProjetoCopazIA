<script setup lang="ts">
export type IconeKpi =
  | 'faturamento'
  | 'equipe'
  | 'media'
  | 'meta'
  | 'caixas'
  | 'clientes'
  | 'pedidos'
  | 'ticket'

const props = defineProps<{
  rotulo: string
  valor: string
  detalhe?: string
  variacao?: number | null
  comparativo?: string
  icone?: IconeKpi
}>()

const tom = computed(() => {
  switch (props.icone) {
    case 'equipe':
    case 'clientes':
      return 'navy'
    case 'media':
    case 'ticket':
      return 'amber'
    case 'meta':
      return 'green'
    case 'pedidos':
      return 'violet'
    case 'caixas':
      return 'sky'
    default:
      return 'teal'
  }
})
</script>

<template>
  <article class="painel kpi" :class="`kpi-${tom}`">
    <header class="topo">
      <span>{{ rotulo }}</span>
      <span v-if="icone" class="icone" aria-hidden="true">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <template v-if="icone === 'faturamento'">
            <rect width="20" height="12" x="2" y="6" rx="2" />
            <circle cx="12" cy="12" r="2" />
            <path d="M6 12h.01" />
            <path d="M18 12h.01" />
          </template>
          <template v-else-if="icone === 'equipe'">
            <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
            <path d="M16 3.13a4 4 0 0 1 0 7.75" />
          </template>
          <template v-else-if="icone === 'media'">
            <path d="M3 3v16a2 2 0 0 0 2 2h16" />
            <path d="M7 16c.5-2 1.5-7 4-7s3.5 7 6 7 2.5-4 4-4" />
          </template>
          <template v-else-if="icone === 'meta'">
            <circle cx="12" cy="12" r="10" />
            <circle cx="12" cy="12" r="6" />
            <circle cx="12" cy="12" r="2" />
          </template>
          <template v-else-if="icone === 'caixas'">
            <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
            <path d="m3.3 7 8.7 5 8.7-5" />
            <path d="M12 22V12" />
          </template>
          <template v-else-if="icone === 'clientes'">
            <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
            <circle cx="12" cy="7" r="4" />
          </template>
          <template v-else-if="icone === 'pedidos'">
            <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
            <path d="M3 6h18" />
            <path d="M16 10a4 4 0 0 1-8 0" />
          </template>
          <template v-else>
            <path d="M3 3v16a2 2 0 0 0 2 2h16" />
            <rect x="7" y="13" width="3" height="5" rx="1" />
            <rect x="12" y="9" width="3" height="9" rx="1" />
            <rect x="17" y="5" width="3" height="13" rx="1" />
          </template>
        </svg>
      </span>
    </header>
    <strong>{{ valor }}</strong>
    <small v-if="variacao != null" class="variacao" :class="{ alta: variacao > 0, baixa: variacao < 0 }">
      {{ variacaoBr(variacao) }}
      <template v-if="comparativo"> vs {{ comparativo }}</template>
    </small>
    <small v-else-if="detalhe" class="detalhe">{{ detalhe }}</small>
  </article>
</template>

<style scoped>
.kpi {
  position: relative;
  overflow: hidden;
  gap: 10px;
  padding: 16px 16px 14px;
  transition: box-shadow 0.16s ease, transform 0.16s ease;
}

.kpi::before {
  content: '';
  position: absolute;
  inset: 0 auto 0 0;
  width: 3px;
  background: var(--teal);
}

.kpi-navy::before {
  background: var(--navy-soft);
}

.kpi-amber::before {
  background: var(--warning);
}

.kpi-green::before {
  background: var(--success);
}

.kpi-violet::before {
  background: #7c3aed;
}

.kpi-sky::before {
  background: #0284c7;
}

.kpi:hover {
  transform: translateY(-1px);
  box-shadow: 0 14px 28px rgba(11, 31, 51, 0.1);
}

.topo {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
}

.topo span:first-child {
  padding-top: 2px;
}

.icone {
  flex-shrink: 0;
  width: 36px;
  height: 36px;
  display: grid;
  place-items: center;
  border-radius: 10px;
  background: #ecfdf5;
  color: var(--teal);
  text-transform: none;
  letter-spacing: 0;
}

.kpi-navy .icone {
  background: #e8eef5;
  color: var(--navy-soft);
}

.kpi-amber .icone {
  background: #fffbeb;
  color: var(--warning);
}

.kpi-green .icone {
  background: #ecfdf5;
  color: var(--success);
}

.kpi-violet .icone {
  background: #f5f3ff;
  color: #7c3aed;
}

.kpi-sky .icone {
  background: #e0f2fe;
  color: #0284c7;
}

.kpi strong {
  font-size: 22px;
  letter-spacing: -0.03em;
}

.variacao,
.detalhe {
  width: fit-content;
  font-size: 12px;
}

.variacao {
  font-weight: 600;
  border-radius: 999px;
  padding: 3px 8px;
  background: #f1f5f9;
  color: var(--muted);
}

.variacao.alta {
  background: #ecfdf5;
  color: var(--success);
}

.variacao.baixa {
  background: #fff1f2;
  color: var(--error);
}

.detalhe {
  color: var(--muted);
}
</style>
