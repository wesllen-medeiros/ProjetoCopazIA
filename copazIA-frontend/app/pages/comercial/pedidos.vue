<script setup lang="ts">
import type { ImportacaoPedido, ListaPedidos, PrevisaoImportacaoPedido } from '~/types/api'
import { MESES_COMPETENCIA, NAV_COMERCIAL } from '~/constants/modulos'

definePageMeta({
  layout: 'processos',
  middleware: ['autenticacao'],
})

useHead({ title: 'Pedidos — Comercial — CopazIA' })

const { requisitarComercial } = useApi()
const toasts = useToasts()
const { tipoPeriodo, ano, mes, queryPeriodo } = useCompetenciaComercial('ano')
const periodoModal = usePeriodoImportacao('intervalo')

const carregando = ref(true)
const aImportar = ref(false)
const arrastando = ref(false)
const arquivo = ref<File | null>(null)
const busca = ref('')
const codigoVendedor = ref('')
const situacao = ref('')
const statusFaturamento = ref('')
const importacoes = ref<ImportacaoPedido[]>([])
const lista = ref<ListaPedidos | null>(null)
const ultimaImportacao = ref<ImportacaoPedido | null>(null)
const inputArquivo = ref<HTMLInputElement | null>(null)
const aExcluir = ref<ImportacaoPedido | null>(null)
const aExcluirLote = ref(false)
const previsao = ref<PrevisaoImportacaoPedido | null>(null)
const modalImportacaoAberto = ref(false)
const aPrever = ref(false)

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

const situacoes = computed(() => {
  const valores = new Set<string>()
  for (const item of lista.value?.itens ?? []) {
    if (item.situacao) valores.add(item.situacao)
  }
  return [...valores].sort((a, b) => a.localeCompare(b, 'pt-BR'))
})

const statusFaturamentos = computed(() => {
  const valores = new Set<string>()
  for (const item of lista.value?.itens ?? []) {
    if (item.statusFaturamento) valores.add(item.statusFaturamento)
  }
  return [...valores].sort((a, b) => a.localeCompare(b, 'pt-BR'))
})

const filtrados = computed(() => {
  const itens = lista.value?.itens ?? []
  const termo = busca.value.trim().toLowerCase()
  return itens.filter((item) => {
    if (codigoVendedor.value && item.codigoVendedor !== codigoVendedor.value) return false
    if (situacao.value && item.situacao !== situacao.value) return false
    if (statusFaturamento.value && item.statusFaturamento !== statusFaturamento.value) return false
    if (!termo) return true
    return [item.codigoPedido, item.codigoCliente, item.razaoSocial, item.documento, item.nomeVendedor]
      .join(' ')
      .toLowerCase()
      .includes(termo)
  })
})

function escolherArquivo(listaArquivos: FileList | File[] | null) {
  const escolhido = listaArquivos?.[0]
  if (!escolhido) return
  if (!/\.xlsx$/i.test(escolhido.name)) {
    toasts.alerta('Envie um arquivo .xlsx no modelo de pedidos.')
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
      requisitarComercial<ImportacaoPedido[]>('/pedidos/importacoes'),
      requisitarComercial<ListaPedidos>('/pedidos', { query: queryPeriodo.value }),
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
  situacao.value = ''
  statusFaturamento.value = ''
  void carregar()
})

onMounted(carregar)

async function atualizarPrevisao() {
  if (!arquivo.value || !modalImportacaoAberto.value || !periodoModal.intervaloValido.value) return
  aPrever.value = true
  try {
    const corpo = new FormData()
    corpo.append('arquivo', arquivo.value)
    periodoModal.anexarFormData(corpo)
    previsao.value = await requisitarComercial<PrevisaoImportacaoPedido>(
      '/pedidos/prever-importacao',
      { method: 'POST', body: corpo },
    )
  } catch (erro) {
    toasts.erro(extrairMensagemErro(erro))
  } finally {
    aPrever.value = false
  }
}

function fecharModalImportacao() {
  modalImportacaoAberto.value = false
  previsao.value = null
}

async function abrirConfirmacao() {
  if (!arquivo.value) {
    toasts.alerta('Anexe a planilha de pedidos.')
    return
  }
  modalImportacaoAberto.value = true
  await atualizarPrevisao()
}

watch(
  [periodoModal.dataInicio, periodoModal.dataFim],
  () => {
    if (modalImportacaoAberto.value && periodoModal.intervaloValido.value) void atualizarPrevisao()
  },
)

async function importar() {
  if (!arquivo.value) {
    toasts.alerta('Anexe a planilha de pedidos.')
    return
  }
  aImportar.value = true
  try {
    const corpo = new FormData()
    corpo.append('arquivo', arquivo.value)
    periodoModal.anexarFormData(corpo)
    const resultado = await requisitarComercial<ImportacaoPedido>('/pedidos/importar', {
      method: 'POST',
      body: corpo,
    })
    ultimaImportacao.value = resultado
    arquivo.value = null
    fecharModalImportacao()
    if (inputArquivo.value) inputArquivo.value.value = ''
    const rotuloPeriodo = resultado.periodoSubstituido?.rotulo ?? resultado.rotulo
    if (resultado.planilhaJaImportada) {
      toasts.alerta(
        rotuloPeriodo
          ? `Esta planilha no período ${rotuloPeriodo} já estava no histórico. Nada foi duplicado.`
          : 'Esta planilha (mesmo conteúdo e período) já foi importada. Nada foi duplicado.',
      )
    } else {
      toasts.sucesso(
        rotuloPeriodo
          ? `Importação concluída: ${rotuloPeriodo} substituído (${resultado.novos} registros).`
          : `Importação concluída: ${resultado.novos} novos, ${resultado.atualizados} atualizados, ${resultado.inalterados} inalterados.`,
      )
    }
    await carregar()
  } catch (erro) {
    toasts.erro(extrairMensagemErro(erro))
  } finally {
    aImportar.value = false
  }
}

async function excluirLote() {
  if (!aExcluir.value) return
  aExcluirLote.value = true
  try {
    const resultado = await requisitarComercial<{ id: number; registrosExcluidos: number }>(
      `/pedidos/importacoes/${aExcluir.value.id}`,
      { method: 'DELETE' },
    )
    if (ultimaImportacao.value?.id === aExcluir.value.id) ultimaImportacao.value = null
    toasts.sucesso(
      `Lote excluído: ${resultado.registrosExcluidos} registro${resultado.registrosExcluidos === 1 ? '' : 's'} removido${resultado.registrosExcluidos === 1 ? '' : 's'}.`,
    )
    aExcluir.value = null
    await carregar()
  } catch (erro) {
    toasts.erro(extrairMensagemErro(erro))
  } finally {
    aExcluirLote.value = false
  }
}
</script>

<template>
  <ModuloPageShell titulo="Comercial" :itens="NAV_COMERCIAL">
    <h1 class="titulo-pagina">Pedidos</h1>
    <p class="subtitulo-pagina">
      Importe a planilha de pedidos pendentes informando o <strong>período que ela substitui</strong>
      ao confirmar (dia, mês ou ano). O mesmo conteúdo no mesmo período não cria lote novo.
      Se o período estiver errado, exclua o lote no histórico e importe novamente.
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
        <strong>{{ arquivo ? arquivo.name : 'Anexar planilha de pedidos' }}</strong>
        <span>Arraste o .xlsx ou clique para escolher. O período é definido na confirmação da importação.</span>
      </label>

      <AppButton class="botao-importar" :carregando="aPrever" :desabilitado="!arquivo || aImportar" @click="abrirConfirmacao">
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
    <p class="subtitulo-historico">Cada lote pode ser excluído: saem o histórico e todos os registros ainda vinculados a ele.</p>
    <div class="painel tabela-wrap">
      <p v-if="!carregando && importacoes.length === 0" class="vazio">Nenhuma planilha importada ainda.</p>
      <table v-else>
        <thead>
          <tr>
            <th>Arquivo</th>
            <th>Período</th>
            <th class="num">Novos</th>
            <th class="num">Atualizados</th>
            <th class="num">Inalterados</th>
            <th class="num">Vinculados</th>
            <th>Quando</th>
            <th />
          </tr>
        </thead>
        <tbody>
          <tr v-for="item in importacoes" :key="item.id">
            <td>{{ item.nomeArquivo }}</td>
            <td>{{ item.rotulo }}</td>
            <td class="num">{{ item.novos }}</td>
            <td class="num">{{ item.atualizados }}</td>
            <td class="num">{{ item.inalterados }}</td>
            <td class="num">{{ item.registrosVinculados ?? 0 }}</td>
            <td>{{ new Date(item.criadoEm).toLocaleString('pt-BR') }}</td>
            <td class="acoes-lote">
              <AppButton variante="perigo" @click="aExcluir = item">Excluir lote</AppButton>
            </td>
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
          <input v-model="busca" type="search" placeholder="Pedido, cliente ou vendedora">
        </label>
        <label class="campo">
          <span class="sr">Vendedora</span>
          <select v-model="codigoVendedor">
            <option value="">Todas as vendedoras</option>
            <option v-for="[codigo, nome] in vendedores" :key="codigo" :value="codigo">{{ nome }}</option>
          </select>
        </label>
        <label class="campo">
          <span class="sr">Situação</span>
          <select v-model="situacao">
            <option value="">Todas as situações</option>
            <option v-for="item in situacoes" :key="item" :value="item">{{ item }}</option>
          </select>
        </label>
        <label class="campo">
          <span class="sr">Faturamento</span>
          <select v-model="statusFaturamento">
            <option value="">Todos os status</option>
            <option v-for="item in statusFaturamentos" :key="item" :value="item">{{ item }}</option>
          </select>
        </label>
      </div>
    </div>

    <AppSkeleton v-if="carregando" :linhas="6" />
    <div v-else class="painel tabela-wrap">
      <p v-if="filtrados.length === 0" class="vazio">Nenhum pedido com emissão neste período.</p>
      <table v-else>
        <thead>
          <tr>
            <th>Pedido</th>
            <th>Cliente</th>
            <th>UF</th>
            <th>Situação</th>
            <th>Embarque</th>
            <th>Faturamento</th>
            <th class="num">R$ Pedido</th>
            <th class="num">Metragem</th>
            <th>Vendedora</th>
            <th>Emissão</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="item in filtrados" :key="item.id">
            <td>
              <strong>{{ item.codigoPedido }}</strong>
              <small>{{ item.documento || '—' }}</small>
            </td>
            <td>
              <strong>{{ item.razaoSocial }}</strong>
              <small>{{ item.codigoCliente }}</small>
            </td>
            <td>{{ item.uf || '—' }}</td>
            <td>{{ item.situacao || '—' }}</td>
            <td>{{ item.embarque || '—' }}</td>
            <td>{{ item.statusFaturamento || '—' }}</td>
            <td class="num">{{ moedaBr(item.valorPedido) }}</td>
            <td class="num">{{ numeroBr(item.metragemTotal, 0) }}</td>
            <td>{{ item.nomeVendedor || item.codigoVendedor || '—' }}</td>
            <td>{{ dataBr(item.dataEmissao) }}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <AppModal :visivel="modalImportacaoAberto" titulo="Confirmar importação" @fechar="fecharModalImportacao">
      <ImportacaoPeriodoForm
        v-model:data-inicio="periodoModal.dataInicio"
        v-model:data-fim="periodoModal.dataFim"
        :intervalo-rotulo="periodoModal.intervaloRotulo"
        :intervalo-valido="periodoModal.intervaloValido"
        mostrar-intervalo
        class="modal-periodo"
      />
      <p v-if="previsao?.planilhaJaImportada">
        Esta planilha no período escolhido já está no histórico.
        <strong>Nada será duplicado</strong> se confirmar.
      </p>
      <p v-else-if="previsao">
        Há {{ previsao.registrosAtuais }} registro{{ previsao.registrosAtuais === 1 ? '' : 's' }} atual{{ previsao.registrosAtuais === 1 ? '' : 'is' }} nesse intervalo.
        A planilha traz {{ previsao.linhasPlanilha }} linha{{ previsao.linhasPlanilha === 1 ? '' : 's' }} válida{{ previsao.linhasPlanilha === 1 ? '' : 's' }}.
      </p>
      <p v-if="previsao && previsao.linhasForaPeriodo > 0" class="aviso-erros">
        {{ previsao.linhasForaPeriodo }} linha{{ previsao.linhasForaPeriodo === 1 ? '' : 's' }}
        t{{ previsao.linhasForaPeriodo === 1 ? 'em' : 'êm' }} emissão fora do período escolhido (serão gravadas mesmo assim).
      </p>
      <p v-if="previsao && previsao.erros > 0" class="aviso-erros">
        {{ previsao.erros }} linha{{ previsao.erros === 1 ? '' : 's' }} com erro será{{ previsao.erros === 1 ? '' : 'ão' }} ignorada{{ previsao.erros === 1 ? '' : 's' }}.
      </p>
      <template #acoes>
        <AppButton
          :carregando="aImportar"
          :desabilitado="aPrever || !previsao || !periodoModal.intervaloValido"
          @click="importar"
        >
          Substituir e importar
        </AppButton>
        <AppButton variante="secundario" :desabilitado="aImportar" @click="fecharModalImportacao">Cancelar</AppButton>
      </template>
    </AppModal>

    <AppModal :visivel="Boolean(aExcluir)" titulo="Excluir lote de importação" @fechar="aExcluir = null">
      <p>
        Excluir <strong>{{ aExcluir?.nomeArquivo }}</strong> remove o histórico e
        <strong>{{ aExcluir?.registrosVinculados ?? 0 }}</strong>
        registro{{ (aExcluir?.registrosVinculados ?? 0) === 1 ? '' : 's' }} ainda vinculado{{ (aExcluir?.registrosVinculados ?? 0) === 1 ? '' : 's' }} a este lote.
        Esta ação não pode ser desfeita.
      </p>
      <template #acoes>
        <AppButton variante="perigo" :carregando="aExcluirLote" @click="excluirLote">Excluir lote</AppButton>
        <AppButton variante="secundario" :desabilitado="aExcluirLote" @click="aExcluir = null">Cancelar</AppButton>
      </template>
    </AppModal>
  </ModuloPageShell>
</template>

<style scoped>
.importar {
  display: flex;
  flex-direction: column;
  gap: 18px;
  margin-bottom: 24px;
}

.filtros-importacao {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: end;
}

.modal-periodo {
  margin-bottom: 16px;
}

.aviso-erros {
  color: var(--warning, #b45309);
  font-size: 13px;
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

.subtitulo-historico {
  margin: -4px 0 12px;
  color: var(--muted);
  font-size: 13px;
}

.acoes-lote {
  text-align: right;
  white-space: nowrap;
}
</style>
