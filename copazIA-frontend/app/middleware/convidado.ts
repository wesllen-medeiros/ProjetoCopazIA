export default defineNuxtRouteMiddleware(() => {
  const sessao = useSessao()
  if (sessao.estaAutenticado.value) {
    return navigateTo('/processes', { replace: true })
  }
})
