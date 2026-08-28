import type { RespostaSessaoAuth, UtilizadorSessao } from '~/types/api'

export function useSessao() {
  const token = useCookie<string | null>('copazia_token', {
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 30,
    watch: true,
  })
  const utilizador = useState<UtilizadorSessao | null>('utilizador-sessao', () => null)
  const aRestaurar = useState('sessao-a-restaurar', () => false)

  const estaAutenticado = computed(() => Boolean(token.value && utilizador.value))

  function aplicarSessao(resposta: RespostaSessaoAuth) {
    token.value = resposta.access_token
    utilizador.value = resposta.user
  }

  async function entrar(email: string, senha: string) {
    const { requisitar } = useApi()
    const resposta = await requisitar<RespostaSessaoAuth>('/auth/login', {
      method: 'POST',
      body: { email, password: senha },
    })
    aplicarSessao(resposta)
    return resposta
  }

  async function restaurar() {
    if (!token.value) {
      utilizador.value = null
      return
    }
    aRestaurar.value = true
    try {
      const { requisitar } = useApi()
      const resposta = await requisitar<RespostaSessaoAuth>('/auth/me')
      aplicarSessao(resposta)
    } catch {
      token.value = null
      utilizador.value = null
    } finally {
      aRestaurar.value = false
    }
  }

  function sair() {
    token.value = null
    utilizador.value = null
    return navigateTo('/login')
  }

  function temRecurso(codigo: string) {
    if (utilizador.value?.funcao === 'admin') return true
    return Boolean(utilizador.value?.recursos?.includes(codigo))
  }

  return {
    token,
    utilizador,
    aRestaurar,
    estaAutenticado,
    entrar,
    restaurar,
    sair,
    aplicarSessao,
    temRecurso,
  }
}
