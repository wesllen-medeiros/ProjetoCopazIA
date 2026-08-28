export function extrairMensagemErro(erro: unknown): string {
  const corpo = erro as {
    data?: { message?: string | string[] }
    message?: string
    statusMessage?: string
  }
  const mensagem = corpo?.data?.message ?? corpo?.message ?? corpo?.statusMessage
  if (Array.isArray(mensagem)) {
    return mensagem.filter(Boolean).join(' ')
  }
  if (typeof mensagem === 'string' && mensagem.trim()) {
    return mensagem
  }
  return 'Não foi possível concluir a operação. Tente novamente em instantes.'
}

export function useApi() {
  const config = useRuntimeConfig()
  const sessao = useSessao()

  function comAuth(opcoes: Parameters<typeof $fetch>[1] = {}) {
    const headers = new Headers(opcoes.headers as HeadersInit | undefined)
    if (sessao.token.value) {
      headers.set('Authorization', `Bearer ${sessao.token.value}`)
    }
    return { ...opcoes, headers }
  }

  function requisitar<T>(caminho: string, opcoes: Parameters<typeof $fetch>[1] = {}) {
    return $fetch<T>(caminho, {
      baseURL: config.public.apiBase,
      ...comAuth(opcoes),
    })
  }

  function requisitarComercial<T>(caminho: string, opcoes: Parameters<typeof $fetch>[1] = {}) {
    return $fetch<T>(caminho, {
      baseURL: config.public.comercialApiBase,
      ...comAuth(opcoes),
    })
  }

  return { requisitar, requisitarComercial }
}
