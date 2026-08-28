export default defineNuxtRouteMiddleware((para) => {
  const codigo = para.meta.recurso
  if (typeof codigo !== 'string' || !codigo) return

  const sessao = useSessao()
  if (!sessao.temRecurso(codigo)) {
    return navigateTo('/processes')
  }
})
