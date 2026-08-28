<script setup lang="ts">
import type { ImportacaoFaturamento, ListaFaturamento } from '~/types/api'
import { MESES_COMPETENCIA, NAV_COMERCIAL } from '~/constants/modulos'

definePageMeta({
  layout: 'processos',
  middleware: ['autenticacao'],
})

useHead({ title: 'Faturamento — Comercial — CopazIA' })

const { requisitarComercial } = useApi()
const toasts = useToasts()
const { tipoPeriodo, ano, mes, queryPeriodo } = useCompetenciaComercial('ano')

const carregando = ref(true)
const aImportar = ref(false)
const arrastando = ref(false)
const arquivo = ref<File | null>(null)
const busca = ref('')
const codigoVendedor = ref('')
const importacoes = ref<ImportacaoFaturamento[]>([])
const lista = ref<ListaFaturamento | null>(null)
const ultimaImportacao = ref<ImportacaoFaturamento | null>(null)
const inputArquivo = ref<HTMLInputElement | null>(null)

const anos = computed(() => {
  const atual = new Date().getFullYear()
  return [atual, atual - 1, atual - 2, atual + 1]
})

const vendedores = computed(() => {
  const mapa = new Map<string, string>()
  for (const item of lista.value?.itens ?? []) {
    if (item.codigoVendedor) mapa.set(item.codigoVendedor, item.nomeVendedor || item.codigoVendedor)
  }
  return [...mapa.entries()].sort((a, b) => a[1].localeCompare(b[1], 'pt-BR'))
})

const filtrados = computed(() => {
  const itens = lista.value?.itens ?? []
  const termo = busca.value.trim().toLowerCase()
  return itens.filter((item) => {
    if (codigoVendedor.value && item.codigoVendedor !== codigoVendedor.value) return false
    if (!termo) return true
    return [item.codigoCliente, item.razaoSocial, item.cidade, item.nomeVendedor]
      .join(' ')
      .toLowerCase()
      .includes(termo)
  })
})

function escolherArquivo(listaArquivos: FileList | File[] | null) {
  const escolhido = listaArquivos?.[0]
  if (!escolhido) return
  if (!/\.xlsx$/i.test(escolhido.name)) {
    toasts.alerta('Envie um arquivo .xlsx no modelo de faturamento.')
    return
  }
  arquivo.value = escolhido
}

function onDrop(evento: DragEvent) {
  arrastando.value = false
  escolherArquivo(evento.dataTransfer?.files ?? null)
}

async function carregar() {
  carregando.value = true
  try {
    const [historico, dados] = await Promise.all([
      requisitarComercial<ImportacaoFaturamento[]>('/faturamento/importacoes'),
      requisitarComercial<ListaFaturamento>('/faturamento', { query: queryPeriodo.value }),
    ])
    importacoes.value = historico
    lista.value = dados
  } catch (erro) {
    toasts.erro(extrairMensagemErro(erro))
  } finally {
    carregando.value = false
  }
}

watch([tipoPeriodo, ano, mes], () => {
  codigoVendedor.value = ''
  void carregar()
})

onMounted(carregar)

async function importar() {
  if (!arquivo.value) {
    toasts.alerta('Anexe a planilha de faturamento.')
    return
  }
  aImportar.value = true
  try {
    const corpo = new FormData()
    corpo.append('arquivo', arquivo.value)
    const resultado = await requisitarComercial<ImportacaoFaturamento>('/faturamento/importar', {
      method: 'POST',
      body: corpo,
    })
    ultimaImportacao.value = resultado
    arquivo.value = null
    if (inputArquivo.value) inputArquivo.value.value = ''
    toasts.sucesso(
      `Importação concluída: ${resultado.novos} novos, ${resultado.atualizados} atualizados.`,
    )
    await carregar()
  } catch (erro) {
    toasts.erro(extrairMensagemErro(erro))
  } finally {
    aImportar.value = false
  }
}
</script>

<template>
  <ModuloPageShell titulo="Comercial" :itens="NAV_COMERCIAL">
    <h1 class="titulo-pagina">Faturamento</h1>
    <p class="subtitulo-pagina">
      Importe a planilha de faturamento. O período de cada cliente vem da <strong>data da última compra</strong>;
      a <strong>data de cadastro</strong> é desde quando o cliente é cliente. Reimportar o mesmo cliente atualiza o registro, sem duplicar.
    </p>

    <section class="painel importar">
      <label
        class="anexo"
        :class="{ arrastando, preenchido: !!arquivo }"
        @dragover.prevent="arrastando = true"
        @dragleave.prevent="arrastando = false"
        @drop.prevent="onDrop"
      >
        <input
          ref="inputArquivo"
          type="file"
          accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          @change="escolherArquivo(($event.target as HTMLInputElement).files)"
        >
        <svg class="anexo-icone" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
          <path d="M4 16.5V18a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-1.5" />
          <path d="M7 9l5-5 5 5" />
          <path d="M12 4v12" />
        </svg>
        <strong>{{ arquivo ? arquivo.name : 'Anexar planilha de faturamento' }}</strong>
        <span>Arraste o .xlsx ou clique para escolher. O modelo é o mesmo da extração de faturamento; as datas da planilha definem o recorte.</span>
      </label>

      <AppButton class="botao-importar" :carregando="aImportar" :desabilitado="!arquivo" @click="importar">
        Importar planilha
      </AppButton>
    </section>

    <section v-if="ultimaImportacao" class="resultado kpis">
      <article class="kpi">
        <span>Novos</span>
        <strong>{{ ultimaImportacao.novos }}</strong>
      </article>
      <article class="kpi">
        <span>Atualizados</span>
        <strong>{{ ultimaImportacao.atualizados }}</strong>
      </article>
      <article class="kpi">
        <span>Inalterados</span>
        <strong>{{ ultimaImportacao.inalterados }}</strong>
      </article>
      <article class="kpi">
        <span>Erros</span>
        <strong>{{ ultimaImportacao.erros }}</strong>
      </article>
    </section>
    <ul v-if="ultimaImportacao?.errosDetalhe?.length" class="erros">
      <li v-for="erro in ultimaImportacao.errosDetalhe" :key="`${erro.linha}-${erro.mensagem}`">
        Linha {{ erro.linha }}: {{ erro.mensagem }}
      </li>
    </ul>

    <h2 class="secao">Histórico de importações</h2>
    <div class="painel tabela-wrap">
      <p v-if="!carregando && importacoes.length === 0" class="vazio">Nenhuma planilha importada ainda.</p>
      <table v-else>
        <thead>
          <tr>
            <th>Arquivo</th>
            <th>Últimas compras</th>
            <th class="num">Novos</th>
            <th class="num">Atualizados</th>
            <th class="num">Inalterados</th>
            <th class="num">Erros</th>
            <th>Quando</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="item in importacoes" :key="item.id">
            <td>{{ item.nomeArquivo }}</td>
            <td>{{ item.rotulo }}</td>
            <td class="num">{{ item.novos }}</td>
            <td class="num">{{ item.atualizados }}</td>
            <td class="num">{{ item.inalterados }}</td>
            <td class="num">{{ item.erros }}</td>
            <td>{{ new Date(item.criadoEm).toLocaleString('pt-BR') }}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="cabeca-lista">
      <h2 class="secao">Registros do período</h2>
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
        <label class="campo busca">
          <span class="sr">Buscar</span>
          <input v-model="busca" type="search" placeholder="Cliente, cidade ou vendedora">
        </label>
        <label class="campo">
          <span class="sr">Vendedora</span>
          <select v-model="codigoVendedor">
            <option value="">Todas as vendedoras</option>
            <option v-for="[codigo, nome] in vendedores" :key="codigo" :value="codigo">{{ nome }}</option>
          </select>
        </label>
      </div>
    </div>

    <AppSkeleton v-if="carregando" :linhas="6" />
    <div v-else class="painel tabela-wrap">
      <p v-if="filtrados.length === 0" class="vazio">Nenhum faturamento com última compra neste período.</p>
      <table v-else>
        <thead>
          <tr>
            <th>Cliente</th>
            <th>UF</th>
            <th class="num">Caixas</th>
            <th class="num">R$ Nota</th>
            <th>Vendedora</th>
            <th>Última compra</th>
            <th>Cliente desde</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="item in filtrados" :key="item.id">
            <td>
              <strong>{{ item.razaoSocial }}</strong>
              <small>{{ item.codigoCliente }} · {{ item.cidade }}</small>
            </td>
            <td>{{ item.uf || '—' }}</td>
            <td class="num">{{ numeroBr(item.quantidade, 0) }}</td>
            <td class="num">{{ moedaBr(item.valorNota) }}</td>
            <td>{{ item.nomeVendedor || item.codigoVendedor || '—' }}</td>
            <td>{{ dataBr(item.dataUltimaCompra) }}</td>
            <td>{{ dataBr(item.dataCadastroCliente) }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </ModuloPageShell>
</template>

<style scoped>
.importar {
  display: flex;
  flex-direction: column;
  gap: 18px;
  margin-bottom: 24px;
}

.filtros {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  align-items: end;
}

.anexo {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  text-align: center;
  border: 1.5px dashed var(--border);
  border-radius: 12px;
  padding: 32px 20px;
  cursor: pointer;
  background: #f8fafc;
  color: var(--muted);
  transition: border-color 0.15s ease, background 0.15s ease;
}

.anexo:hover {
  border-color: var(--teal);
  background: #f0fdfa;
}

.anexo input {
  display: none;
}

.anexo-icone {
  color: var(--teal);
  margin-bottom: 4px;
}

.anexo strong {
  color: var(--navy);
  font-size: 15px;
}

.anexo span {
  color: var(--muted);
  font-size: 13px;
}

.anexo.arrastando,
.anexo.preenchido {
  border-color: var(--teal);
  background: #f0fdfa;
}

.botao-importar {
  align-self: flex-end;
  min-width: 220px;
}

.erros {
  color: var(--error);
  font-size: 13px;
  margin: 8px 0 16px;
}

.secao {
  margin: 28px 0 12px;
  font-size: 16px;
  color: var(--navy);
}

.cabeca-lista {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  align-items: end;
  flex-wrap: wrap;
}

.acoes {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: end;
}

.busca {
  min-width: 240px;
}

.sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
}

td strong {
  display: block;
}

td small {
  color: var(--muted);
  font-size: 12px;
}
</style>
