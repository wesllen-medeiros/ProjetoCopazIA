export type IconeNavModulo =
  | 'painel'
  | 'faturamento'
  | 'pedidos'
  | 'comissoes'
  | 'configuracoes'
  | 'vendedores'
  | 'mix'
  | 'voltar'

export type ItemNavModulo = {
  para: string
  rotulo: string
  icone: IconeNavModulo
  exato?: boolean
  grupo?: string
}

export type CartaoProcesso = {
  id: string
  para: string
  titulo: string
  subtitulo: string
  descricao: string
  dica: string
  recurso: string
}

export const CARTOES_PROCESSOS: CartaoProcesso[] = [
  {
    id: 'comercial',
    para: '/comercial',
    titulo: 'Comercial',
    subtitulo: 'Faturamento e comissões',
    descricao:
      'Importe o faturamento, configure as vendedoras e gere as comissões do período.',
    dica: 'Abrir Comercial',
    recurso: 'comercial',
  },
  {
    id: 'analytics',
    para: '/analytics',
    titulo: 'Analytics',
    subtitulo: 'Painéis e indicadores',
    descricao:
      'Painéis de faturamento, pedidos, evolução mensal, vendedoras e mix comercial.',
    dica: 'Abrir Analytics',
    recurso: 'analytics',
  },
]

export const NAV_COMERCIAL: ItemNavModulo[] = [
  { para: '/comercial', rotulo: 'Faturamento', icone: 'faturamento', exato: true },
  { para: '/comercial/pedidos', rotulo: 'Pedidos', icone: 'pedidos' },
  { para: '/comercial/comissoes', rotulo: 'Comissões', icone: 'comissoes' },
  { para: '/comercial/configuracoes', rotulo: 'Configurações', icone: 'configuracoes' },
]

export const NAV_ANALYTICS: ItemNavModulo[] = [
  { para: '/analytics', rotulo: 'Painel', icone: 'painel', exato: true },
  { para: '/analytics/vendedores', rotulo: 'Vendedoras', icone: 'vendedores', grupo: 'Comercial' },
  { para: '/analytics/mix', rotulo: 'Mix comercial', icone: 'mix', grupo: 'Comercial' },
  { para: '/analytics/pedidos', rotulo: 'Pedidos', icone: 'pedidos', grupo: 'Comercial' },
]

export const MESES_COMPETENCIA = [
  { valor: 1, rotulo: 'Janeiro' },
  { valor: 2, rotulo: 'Fevereiro' },
  { valor: 3, rotulo: 'Março' },
  { valor: 4, rotulo: 'Abril' },
  { valor: 5, rotulo: 'Maio' },
  { valor: 6, rotulo: 'Junho' },
  { valor: 7, rotulo: 'Julho' },
  { valor: 8, rotulo: 'Agosto' },
  { valor: 9, rotulo: 'Setembro' },
  { valor: 10, rotulo: 'Outubro' },
  { valor: 11, rotulo: 'Novembro' },
  { valor: 12, rotulo: 'Dezembro' },
]
