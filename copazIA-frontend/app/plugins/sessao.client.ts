export default defineNuxtPlugin(async () => {
  const sessao = useSessao()
  await sessao.restaurar()
})
