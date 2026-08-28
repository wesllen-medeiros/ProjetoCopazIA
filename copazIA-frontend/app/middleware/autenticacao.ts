export default defineNuxtRouteMiddleware(async () => {
  const sessao = useSessao()
  if (!sessao.estaAutenticado.value && sessao.token.value) {
    await sessao.restaurar()
  }
  if (!sessao.estaAutenticado.value) {
    return navigateTo('/login')
  }
})
