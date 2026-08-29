export type RecursoCatalogo = {
  codigo: string
  label: string
  grupo: 'plataforma' | 'admin' | 'modulos'
  hint: string
}

export type UtilizadorSessao = {
  id: number
  nomeUsuario: string
  email?: string
  funcao: string
  perfilId: number | null
  recursos: string[]
  recursosPerfil: string[]
}

export type RespostaSessaoAuth = {
  access_token: string
  user: UtilizadorSessao
}

export type UsuarioResposta = {
  id: number
  nomeUsuario: string
  email: string
  funcao: string
  cargo: string
  descricaoCargo: string
  perfilId: number | null
  estaAtivo: boolean
  fotoGcsKey: string | null
  fotoUrl: string | null
  criadoEm: string
}

export type PerfilResposta = {
  id: number
  nome: string
  descricao: string | null
  criadoEm?: string
  atualizadoEm?: string
  codigosRecursos?: string[]
}

export type EmpresaResposta = {
  id: number
  nomeEmpresa: string | null
  setor: string | null
  missao: string | null
  visao: string | null
  valores: string[] | null
  stackTecnologica: string[] | null
  objetivosEstrategicos: unknown[] | null
  gargalosConhecidos: unknown[] | null
  atualizadoEm: string
}

export type ConfiguracaoAgente = {
  id?: number
  tipo?: string
  nome?: string
  instrucaoSistema?: string
  objetivosEstrategicos?: string[] | null
  tonalidade?: string | null
  proatividade?: string | null
  inovacao?: string | null
  versao?: number
  eAtual?: boolean
  criadoEm?: string
}

export type ConfiguracaoPlataforma = {
  id: number
  smtpHost: string
  smtpPorta: number
  smtpSeguro: boolean
  smtpUsuario: string
  senhaConfigurada: boolean
  emailRemetente: string
  nomeRemetente: string
  urlBaseFrontend: string
  validadeMinutos: number
  assuntoEmail: string
  corpoHtmlEmail: string
  recuperacaoAtiva: boolean
  atualizadoEm: string
}

export type ToastItem = {
  id: number
  tipo: 'sucesso' | 'erro' | 'alerta'
  mensagem: string
}

export type TipoPeriodoComercial = 'mes' | 'ano'
export type TipoPeriodoImportacao = 'intervalo' | 'dia' | 'mes' | 'ano'

export type PeriodoImportacao = {
  tipoPeriodo: TipoPeriodoImportacao
  ano: number
  mes: number | null
  dia: number | null
  competencia: string
  dataInicio: string
  dataFim: string
  rotulo: string
}

export type VendedoraComercial = {
  id: number
  codigoVendedor: string
  nome: string
  percentualComissao: number
  ativa: boolean
  criadoEm: string
  atualizadoEm: string
}

export type MetaVendedoraItem = {
  vendedoraId: number
  codigoVendedor: string
  nome: string
  ativa: boolean
  percentualComissao: number
  metaCaixas: number
  metaReais: number
}

export type MetasCompetencia = {
  competencia: string
  rotulo: string
  itens: MetaVendedoraItem[]
}

export type MetaFaturamentoItem = {
  mes: number
  competencia: string
  rotulo: string
  metaReais: number
}

export type MetasFaturamentoMensais = {
  ano: number
  rotulo: string
  metaReais: number
  itens: MetaFaturamentoItem[]
}

export type ImportacaoFaturamento = {
  id: number
  nomeArquivo: string
  tipoPeriodo: TipoPeriodoImportacao
  ano: number
  mes: number | null
  competencia: string
  dataInicio: string | null
  dataFim: string | null
  rotulo: string
  novos: number
  atualizados: number
  inalterados: number
  erros: number
  errosDetalhe: { linha: number; mensagem: string }[]
  criadoPorNome: string
  criadoEm: string
  planilhaJaImportada?: boolean
  registrosVinculados?: number
  periodoSubstituido?: PeriodoImportacao
}

export type PrevisaoImportacaoFaturamento = {
  periodo: PeriodoImportacao
  registrosAtuais: number
  linhasPlanilha: number
  linhasForaPeriodo: number
  erros: number
  planilhaJaImportada: boolean
}

export type FaturamentoCliente = {
  id: number
  competencia: string
  codigoCliente: string
  razaoSocial: string
  uf: string
  codigoCidade: string
  cidade: string
  quantidade: number
  pesoLiquido: number
  valorNota: number
  dataUltimaCompra: string | null
  codigoRamoAtividade: string
  ramoAtividade: string
  codigoVendedor: string
  nomeVendedor: string
  valorMaiorCompra: number
  dataCadastroCliente: string | null
}

export type ListaFaturamento = {
  competencia: string
  rotulo: string
  total: number
  itens: FaturamentoCliente[]
}

export type PrevisaoImportacaoPedido = PrevisaoImportacaoFaturamento

export type ImportacaoPedido = ImportacaoFaturamento

export type PedidoComercial = {
  id: number
  competencia: string
  codigoPedido: string
  codigoCliente: string
  razaoSocial: string
  uf: string
  embarque: string
  statusFaturamento: string
  situacao: string
  dataEmissao: string | null
  valorProdutos: number
  valorPedido: number
  tipoFrete: string
  codigoVendedor: string
  nomeVendedor: string
  documento: string
  metragemTotal: number
}

export type ListaPedidos = {
  competencia: string
  rotulo: string
  total: number
  itens: PedidoComercial[]
}

export type ComissaoVendedoraLinha = {
  id: number
  vendedoraId: number | null
  codigoVendedor: string
  nomeVendedora: string
  clientes: number
  caixas: number
  peso: number
  faturamento: number
  percentualComissao: number
  valorComissao: number
  metaCaixas: number | null
  metaReais: number | null
  percentualMetaCaixas: number | null
  percentualMetaReais: number | null
  pendente: boolean
}

export type GeracaoComissao = {
  id: number
  tipoPeriodo: TipoPeriodoComercial
  ano: number
  mes: number | null
  competencia: string
  rotulo: string
  totalFaturamento: number
  totalComissao: number
  totalCaixas: number
  totalClientes: number
  pendencias: number
  criadoPorNome: string
  criadoEm: string
  linhas?: ComissaoVendedoraLinha[]
}

export type AnalyticsKpiValor = {
  valor: number
  anterior: number
  variacao: number | null
}

export type AnalyticsVisaoGeral = {
  periodo: { tipoPeriodo: TipoPeriodoComercial; competencia: string; rotulo: string; inicio: string; fim: string }
  comparativo: { competencia: string; rotulo: string }
  kpis: {
    faturamento: AnalyticsKpiValor
    caixas: AnalyticsKpiValor
    peso: AnalyticsKpiValor
    clientes: AnalyticsKpiValor
    novos: AnalyticsKpiValor
    ticketMedio: AnalyticsKpiValor
    caixasPorCliente: AnalyticsKpiValor
    metaFaturamento: {
      valor: number
      percentual: number | null
    }
  }
  evolucao: {
    competencia: string
    rotulo: string
    faturamento: number
    caixas: number
    peso: number
    clientes: number
    faturamentoAnterior: number | null
    metaReais: number
    percentualMeta: number | null
  }[]
}

export type AnalyticsVendedoraLinha = {
  codigoVendedor: string
  nome: string
  cadastrada: boolean
  ativa: boolean
  faturamento: number
  caixas: number
  peso: number
  clientes: number
  ticketMedio: number
  participacao: number
  metaReais: number
  metaCaixas: number
  percentualMetaReais: number | null
  percentualMetaCaixas: number | null
  variacaoFaturamento: number | null
}

export type AnalyticsVendedores = {
  periodo: { tipoPeriodo: TipoPeriodoComercial; competencia: string; rotulo: string }
  comparativo: { rotulo: string }
  kpis: {
    vendedorasComVenda: AnalyticsKpiValor
    faturamento: AnalyticsKpiValor
    ticketMedioEquipe: AnalyticsKpiValor
    coberturaMeta: AnalyticsKpiValor
  }
  lider: { codigoVendedor: string; nome: string; faturamento: number; participacao: number } | null
  ranking: AnalyticsVendedoraLinha[]
  evolucao: {
    series: { codigoVendedor: string; nome: string }[]
    meses: { competencia: string; rotulo: string; valores: Record<string, number>; outros: number }[]
  }
}

export type AnalyticsMixItem = {
  chave: string
  rotulo: string
  faturamento: number
  caixas: number
  clientes: number
}

export type AnalyticsMix = {
  periodo: { tipoPeriodo: TipoPeriodoComercial; competencia: string; rotulo: string }
  concentracao: {
    top5: number
    top10: number
    top20: number
    clientes: number
    faturamento: number
  }
  topClientes: AnalyticsMixItem[]
  porUf: AnalyticsMixItem[]
  porRamo: AnalyticsMixItem[]
  porCidade: AnalyticsMixItem[]
}

export type AnalyticsPedidoMixItem = {
  chave: string
  rotulo: string
  valorPedido: number
  pedidos: number
  clientes: number
}

export type AnalyticsPedidos = {
  periodo: { tipoPeriodo: TipoPeriodoComercial; competencia: string; rotulo: string; inicio: string; fim: string }
  comparativo: { competencia: string; rotulo: string }
  kpis: {
    valorPedido: AnalyticsKpiValor
    pedidos: AnalyticsKpiValor
    clientes: AnalyticsKpiValor
    metragem: AnalyticsKpiValor
    ticketMedio: AnalyticsKpiValor
    valorProdutos: AnalyticsKpiValor
    bloqueados: AnalyticsKpiValor
    aguardandoFaturamento: AnalyticsKpiValor
  }
  evolucao: {
    competencia: string
    rotulo: string
    valorPedido: number
    pedidos: number
    metragem: number
    clientes: number
    valorPedidoAnterior: number | null
  }[]
  porVendedora: AnalyticsPedidoMixItem[]
  porUf: AnalyticsPedidoMixItem[]
  topClientes: AnalyticsPedidoMixItem[]
  porSituacao: AnalyticsPedidoMixItem[]
  porStatusFaturamento: AnalyticsPedidoMixItem[]
  porEmbarque: AnalyticsPedidoMixItem[]
}
